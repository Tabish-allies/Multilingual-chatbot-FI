// PAN Validation Module

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

/**
 * Validate a PAN number.
 * Format: 5 uppercase letters + 4 digits + 1 uppercase letter (e.g. ABCDE1234F)
 */
function validatePan(pan) {
  if (!pan || typeof pan !== 'string') return false;
  return PAN_REGEX.test(pan.trim().toUpperCase());
}

/**
 * Returns a PAN request prompt in the given language.
 */
function getPanPrompt(language) {
  const prompts = {
    en: '🔐 To assist you, please provide your PAN number first.\nFormat: ABCDE1234F (5 letters + 4 digits + 1 letter)',
    hi: '🔐 Aapki sahayata ke liye, pehle aapka PAN number dijiye.\nFormat: ABCDE1234F (5 akshar + 4 ank + 1 akshar)',
    ta: '🔐 Ungalukku help pannathukku, ungal PAN number kudungal.\nFormat: ABCDE1234F (5 ezhutthu + 4 enkam + 1 ezhutthu)',
    te: '🔐 Miku help cheyyataniki, mundhu mi PAN number ivvandi.\nFormat: ABCDE1234F (5 aksharam + 4 ankelu + 1 aksharam)',
    kn: '🔐 Nimmage sahaya madabahude, mundhe nimma PAN number kodi.\nFormat: ABCDE1234F (5 aksharas + 4 angegalu + 1 akshara)'
  };
  return prompts[language] || prompts['en'];
}

/**
 * Returns an invalid PAN error message in the given language.
 */
function getInvalidPanMessage(language) {
  const messages = {
    en: '❌ Invalid PAN format. Please enter a valid PAN like ABCDE1234F (5 uppercase letters + 4 digits + 1 uppercase letter).',
    hi: '❌ Galat PAN format. Kripya sahi PAN dijiye jaise ABCDE1234F (5 bade akshar + 4 ank + 1 bada akshar).',
    ta: '❌ Thappu PAN format. ABCDE1234F pola valid PAN kudungal (5 periya ezhutthu + 4 enkam + 1 periya ezhutthu).',
    te: '❌ Thappu PAN format. ABCDE1234F laga valid PAN ivvandi (5 peddha aksharlu + 4 ankelu + 1 peddha aksharam).',
    kn: '❌ Thappu PAN format. ABCDE1234F tara valid PAN kodi (5 dodda aksharas + 4 angegalu + 1 dodda akshara).'
  };
  return messages[language] || messages['en'];
}

/**
 * Returns a PAN confirmation message.
 */
function getPanConfirmedMessage(pan, language) {
  const messages = {
    en: `✅ PAN verified: ${pan}. How can I help you today?`,
    hi: `✅ PAN verified: ${pan}. Aaj main aapki kya madad kar sakta hun?`,
    ta: `✅ PAN verified: ${pan}. Ippo naan ungalukku eppadi help seivathu?`,
    te: `✅ PAN verified: ${pan}. Ipudu nenu miku ela help cheyagalanu?`,
    kn: `✅ PAN verified: ${pan}. Illi naanu nimmage hege help madabahudu?`
  };
  return messages[language] || messages['en'];
}

module.exports = {
  validatePan,
  getPanPrompt,
  getInvalidPanMessage,
  getPanConfirmedMessage
};
