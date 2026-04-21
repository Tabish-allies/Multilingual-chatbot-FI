const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import database
const { initializeDatabase, testConnection, closeConnection } = require('./src/database');

// Import PAN validator
const {
  validatePan,
  getPanPrompt,
  getInvalidPanMessage,
  getPanConfirmedMessage
} = require('./src/panValidator');

// Import KYC service
const { getKycStatus, buildKycContext } = require('./src/kycService');

// Import Onboarding service
const {
  getOnboardingStatus,
  buildOnboardingContext,
  detectProductType,
  getProductTypePrompt
} = require('./src/onboardingService');

const app = express();
const PORT = process.env.PORT || 5000;

// In-memory session store: sessionId -> { pan, language }
const sessions = new Map();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

// Import chatbot modules
const { detectLanguage } = require('./src/languageDetection');
const { translateText } = require('./src/translation');
const { identifyIntent } = require('./src/intentRecognition');
const { generateResponse } = require('./src/responseGenerator');
const { shouldEscalate } = require('./src/escalation');

// -------------------------------------------------------------------
// PAN Verification Endpoint
// -------------------------------------------------------------------
app.post('/api/verify-pan', (req, res) => {
  const { pan, sessionId, language = 'en' } = req.body;

  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required' });
  }

  const cleanPan = (pan || '').trim().toUpperCase();

  if (!validatePan(cleanPan)) {
    return res.json({
      valid: false,
      message: getInvalidPanMessage(language)
    });
  }

  // Store PAN in session (awaitingProductType tracks onboarding multi-turn)
  sessions.set(sessionId, { pan: cleanPan, language, awaitingProductType: false });

  return res.json({
    valid: true,
    pan: cleanPan,
    message: getPanConfirmedMessage(cleanPan, language)
  });
});

// -------------------------------------------------------------------
// Chat Endpoint
// -------------------------------------------------------------------
app.post('/api/chat', async (req, res) => {
  try {
    const { message, language, sessionId } = req.body;

    // Detect language if not provided
    const detectedLanguage = language || detectLanguage(message);

    // ---- PAN Gate ----
    if (!sessionId || !sessions.has(sessionId)) {
      return res.json({
        needsPan: true,
        response: getPanPrompt(detectedLanguage),
        language: detectedLanguage
      });
    }

    const session = sessions.get(sessionId);
    const pan = session.pan;

    // ---- Onboarding Multi-turn: user is responding with product type ----
    if (session.awaitingProductType) {
      const productType = detectProductType(message);

      if (!productType) {
        // Still can't determine — ask again
        return res.json({
          response: getProductTypePrompt(detectedLanguage),
          language: detectedLanguage,
          intent: 'ONBOARDING_STATUS',
          escalated: false
        });
      }

      // Got the product type — clear the flag and fetch onboarding data
      session.awaitingProductType = false;
      sessions.set(sessionId, session);

      let onboardingCtx = {};
      try {
        const onboardingResult = await getOnboardingStatus(pan, productType);
        onboardingCtx = buildOnboardingContext(onboardingResult, pan);
        console.log('Onboarding lookup result:', onboardingCtx);
      } catch (dbErr) {
        console.error('Onboarding DB error:', dbErr.message);
        onboardingCtx = {
          onboardingFound: false,
          pan,
          productType,
          onboardingSummary: 'Unable to retrieve onboarding status at this time.'
        };
      }

      const response = await generateResponse('ONBOARDING_STATUS', detectedLanguage, false, message, {
        englishMessage: message,
        originalMessage: message,
        pan,
        previousMessages: [],
        ...onboardingCtx
      });

      const finalResponse = await translateText(response, 'en', detectedLanguage);
      return res.json({
        response: finalResponse,
        language: detectedLanguage,
        intent: 'ONBOARDING_STATUS',
        escalated: false,
        pan
      });
    }

    // Translate to English for processing
    const englishMessage = await translateText(message, detectedLanguage, 'en');

    // Identify intent
    const intent = identifyIntent(englishMessage);

    // Check if escalation is needed
    const escalate = shouldEscalate(intent, englishMessage);

    // ---- KYC DB Lookup ----
    let kycContext = {};
    if (intent === 'KYC_STATUS') {
      try {
        const kycResult = await getKycStatus(pan);
        kycContext = buildKycContext(kycResult, pan);
        console.log('KYC lookup result:', kycContext);
      } catch (dbErr) {
        console.error('KYC DB error (non-fatal):', dbErr.message);
        kycContext = {
          kycFound: false,
          pan,
          kycSummary: 'Unable to retrieve KYC status from the database at this time.'
        };
      }
    }

    // ---- Onboarding Status Lookup ----
    let onboardingContext = {};
    if (intent === 'ONBOARDING_STATUS') {
      const productType = detectProductType(englishMessage);

      if (!productType) {
        // Product type not mentioned — ask the user
        session.awaitingProductType = true;
        sessions.set(sessionId, session);
        return res.json({
          response: getProductTypePrompt(detectedLanguage),
          language: detectedLanguage,
          intent: 'ONBOARDING_STATUS',
          escalated: false
        });
      }

      // Product type identified in the original message
      try {
        const onboardingResult = await getOnboardingStatus(pan, productType);
        onboardingContext = buildOnboardingContext(onboardingResult, pan);
        console.log('Onboarding lookup result:', onboardingContext);
      } catch (dbErr) {
        console.error('Onboarding DB error (non-fatal):', dbErr.message);
        onboardingContext = {
          onboardingFound: false,
          pan,
          productType,
          onboardingSummary: 'Unable to retrieve onboarding status at this time.'
        };
      }
    }

    // Generate response using AI
    const response = await generateResponse(intent, detectedLanguage, escalate, englishMessage, {
      englishMessage,
      originalMessage: message,
      pan,
      previousMessages: [],
      ...kycContext,
      ...onboardingContext
    });

    // Translate response back to user's language
    const finalResponse = await translateText(response, 'en', detectedLanguage);

    res.json({
      response: finalResponse,
      language: detectedLanguage,
      intent: intent,
      escalated: escalate,
      originalMessage: message,
      englishMessage: englishMessage,
      pan: pan
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// -------------------------------------------------------------------
// Language detection endpoint
// -------------------------------------------------------------------
app.post('/api/detect-language', (req, res) => {
  try {
    const { text } = req.body;
    const language = detectLanguage(text);
    res.json({ language });
  } catch (error) {
    res.status(500).json({ error: 'Language detection failed' });
  }
});

// -------------------------------------------------------------------
// Get supported languages
// -------------------------------------------------------------------
app.get('/api/languages', (req, res) => {
  res.json({
    languages: [
      { code: 'hi', name: 'Hindi', native: ' Hindi' },
      { code: 'ta', name: 'Tamil', native: ' Tamil' },
      { code: 'te', name: 'Telugu', native: ' Telugu' },
      { code: 'kn', name: 'Kannada', native: ' Kannada' },
      { code: 'en', name: 'English', native: 'English' }
    ]
  });
});

// -------------------------------------------------------------------
// Database test endpoint
// -------------------------------------------------------------------
app.get('/api/db-test', async (req, res) => {
  try {
    const result = await testConnection();
    res.json({
      success: true,
      message: 'Database connection successful',
      version: result.version
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// -------------------------------------------------------------------
// Serve static client files (fallback)
// -------------------------------------------------------------------
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

// -------------------------------------------------------------------
// Start Server
// -------------------------------------------------------------------
async function startServer() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
