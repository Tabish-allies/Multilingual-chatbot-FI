const { getPool, sql } = require('./database');

/**
 * Get investorId from InvestorBasicDetail using PAN
 */
async function getInvestorId(pan) {
  const pool = getPool();
  const req = pool.request();
  req.input('pan', sql.VarChar(10), pan.trim().toUpperCase());
  const result = await req.query(
    'SELECT ibd.InvestorID FROM InvestorBasicDetail ibd WHERE pan = @pan'
  );
  if (!result.recordset || result.recordset.length === 0) return null;
  return result.recordset[0].InvestorID;
}

/**
 * Get onboarding status from Restartability table.
 * @param {string} pan - Investor PAN
 * @param {'MF'|'EQ'} productType - Filter direction
 */
async function getOnboardingStatus(pan, productType) {
  const pool = getPool();

  // Step 1: Get investorId
  console.log(`[Onboarding] Looking up investorId for PAN: ${pan}`);
  const investorId = await getInvestorId(pan);
  console.log(`[Onboarding] investorId found: ${investorId}`);

  if (!investorId) {
    return { found: false, investorId: null, steps: [] };
  }

  // Step 2: Query Restartability using the correct IN subquery
  console.log(`[Onboarding] Querying Restartability for investorId: ${investorId}`);
  const req = pool.request();
  req.input('pan', sql.VarChar(10), pan.trim().toUpperCase());
  const result = await req.query(
    `SELECT * FROM Restartability
     WHERE investorId IN (
       SELECT ibd.InvestorID
       FROM InvestorBasicDetail ibd
       WHERE pan = @pan
     )`
  );

  console.log(`[Onboarding] Restartability rows returned: ${result.recordset ? result.recordset.length : 0}`);
  if (result.recordset && result.recordset.length > 0) {
    console.log(`[Onboarding] Columns found:`, Object.keys(result.recordset[0]));
  }

  if (!result.recordset || result.recordset.length === 0) {
    return { found: true, investorId, steps: [], noRecords: true };
  }

  const row = result.recordset[0];
  const steps = parseRestartabilitySteps(row, productType);

  return {
    found: true,
    investorId,
    steps,
    productType
  };
}


/**
 * Parse row columns into onboarding steps.
 * - For MF: exclude any column with 'eq' in its name (case-insensitive)
 * - For EQ: include only columns with 'eq' in their name
 * - Skip system/id columns (investorId, id, etc.)
 * - null value = pending, date/non-null = completed
 */
function parseRestartabilitySteps(row, productType) {
  const SKIP_COLS = new Set(['investorid', 'id', 'pan', 'createdat', 'updatedat', 'createddate', 'updateddate']);
  const steps = [];

  for (const [colName, value] of Object.entries(row)) {
    const lower = colName.toLowerCase();

    // Skip system/id columns
    if (SKIP_COLS.has(lower)) continue;

    const hasEq = lower.includes('eq');

    if (productType === 'MF' && hasEq) continue;   // MF: skip Eq columns
    if (productType === 'EQ' && !hasEq) continue;   // EQ: only Eq columns

    // Determine status
    let status;
    let completedAt = null;

    if (value === null || value === undefined || value === '') {
      status = 'PENDING';
    } else {
      status = 'COMPLETED';
      // Check if the value looks like a date
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        completedAt = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      }
    }

    steps.push({
      name: formatColumnName(colName),
      rawColumn: colName,
      status,
      completedAt
    });
  }

  return steps;
}

/**
 * Convert camelCase/PascalCase column names to human-readable labels.
 * e.g. "mfProfileCreatedDate" → "MF Profile Created"
 */
function formatColumnName(col) {
  return col
    .replace(/([A-Z])/g, ' $1')
    .replace(/Date$|date$/g, '')
    .replace(/^(mf|eq|MF|EQ)/i, match => match.toUpperCase() + ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Build a summary string for AI context.
 */
function buildOnboardingContext(result, pan) {
  if (!result.found) {
    return {
      onboardingFound: false,
      pan,
      onboardingSummary: `No investor record found in the database for PAN ${pan}.`
    };
  }

  if (result.noRecords) {
    return {
      onboardingFound: true,
      pan,
      investorId: result.investorId,
      steps: [],
      productType: result.productType,
      onboardingSummary: `Investor exists (ID: ${result.investorId}) but no onboarding record found in Restartability for PAN ${pan}.`
    };
  }

  const completed = result.steps.filter(s => s.status === 'COMPLETED');
  const pending   = result.steps.filter(s => s.status === 'PENDING');

  const completedList = completed.map(s => `✅ ${s.name}${s.completedAt ? ' (on ' + s.completedAt + ')' : ''}`).join('\n');
  const pendingList   = pending.map(s => `⏳ ${s.name} — PENDING`).join('\n');

  const summary = [
    `Onboarding status for PAN ${pan} (${result.productType}):`,
    `Total steps: ${result.steps.length}, Completed: ${completed.length}, Pending: ${pending.length}`,
    completed.length ? '\nCompleted Steps:\n' + completedList : '',
    pending.length   ? '\nPending Steps:\n'   + pendingList   : ''
  ].join('\n');

  return {
    onboardingFound: true,
    pan,
    investorId: result.investorId,
    productType: result.productType,
    steps: result.steps,
    completedCount: completed.length,
    pendingCount: pending.length,
    onboardingSummary: summary
  };
}

/**
 * Detect product type (MF or EQ) from user message.
 * Returns 'MF', 'EQ', or null if not detected.
 */
function detectProductType(message) {
  if (!message) return null;
  const lower = message.toLowerCase();
  if (/\b(mutual funds?|mf|mf onboarding|mutual fund)\b/.test(lower)) return 'MF';
  if (/\b(equity|eq|eq onboarding|stocks?)\b/.test(lower)) return 'EQ';
  return null;
}

/**
 * Returns the product type clarification prompt in the given language.
 */
function getProductTypePrompt(language) {
  const prompts = {
    en: '📋 Are you asking about your onboarding status for:\n1️⃣ Mutual Funds (MF)\n2️⃣ Equity (EQ)\n\nPlease reply with MF or Equity.',
    hi: '📋 Aap kis ke liye onboarding status jaanna chahte hain:\n1️⃣ Mutual Funds (MF)\n2️⃣ Equity (EQ)\n\nKripya MF ya Equity type karein.',
    ta: '📋 Neenga yetharku onboarding status ketkireenga:\n1️⃣ Mutual Funds (MF)\n2️⃣ Equity (EQ)\n\nMF ya Equity endru sollungal.',
    te: '📋 Meeru enta onboarding status adugutunnaru:\n1️⃣ Mutual Funds (MF)\n2️⃣ Equity (EQ)\n\nMF ya Equity ani cheppandi.',
    kn: '📋 Neevu yaavudu onboarding status keladiri:\n1️⃣ Mutual Funds (MF)\n2️⃣ Equity (EQ)\n\nMF athava Equity endi helabahudu.'
  };
  return prompts[language] || prompts['en'];
}

module.exports = {
  getOnboardingStatus,
  buildOnboardingContext,
  detectProductType,
  getProductTypePrompt
};
