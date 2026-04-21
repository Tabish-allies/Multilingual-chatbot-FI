const { generateResponse: generateTemplateResponse, responseTemplates } = require('./templateResponses');
const aiService = require('./aiService');

async function generateResponse(intent, language, escalated = false, message = '', context = {}) {
  try {
    // Use AI service for dynamic responses
    const aiResponse = await aiService.generateResponse(intent, message, language, {
      escalated,
      ...context
    });
    
    // Validate AI response
    const isValidResponse = await aiService.validateResponse(aiResponse, intent);
    
    if (isValidResponse) {
      return aiResponse;
    } else {
      console.warn('AI response validation failed, using template fallback');
      return kycTemplateFallback(intent, language, escalated, context);
    }
  } catch (error) {
    console.error('Error generating AI response:', error);
    return kycTemplateFallback(intent, language, escalated, context);
  }
}

/**
 * Template fallback that injects real KYC data when available.
 */
function kycTemplateFallback(intent, language, escalated, context = {}) {
  if (intent === 'KYC_STATUS' && context.kycFound !== undefined) {
    const name = context.investorName || 'Dear Customer';
    if (context.kycFound === false) {
      return `Dear Customer, we could not find any record for PAN ${context.pan}. Please ensure your PAN is registered with us.`;
    }
    if (context.kycCompleted) {
      return `Dear ${name}, your KYC is complete and your account is active. You can freely make transactions. Thank you for investing with FundsIndia!`;
    } else {
      return `Dear ${name}, your KYC is currently pending. Kindly complete your KYC process at the earliest. Once submitted, please allow 2-3 working days for activation. Thank you for your patience.`;
    }
  }
  return generateTemplateResponse(intent, language, escalated);
}


// Synchronous version for backward compatibility
function generateResponseSync(intent, language, escalated = false) {
  return generateTemplateResponse(intent, language, escalated);
}

module.exports = { 
  generateResponse, 
  generateResponseSync,
  responseTemplates: require('./templateResponses').responseTemplates 
};
