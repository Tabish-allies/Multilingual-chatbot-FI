const { getPool, sql } = require('./database');

/**
 * Look up KYC status from InvestorBasicDetail for the given PAN.
 * Returns { found, investorName, allowTransact } or throws on DB error.
 */
async function getKycStatus(pan) {
  try {
    const pool = getPool();
    const request = pool.request();
    request.input('pan', sql.VarChar(10), pan.trim().toUpperCase());

    const result = await request.query(
      'SELECT InvestorName, AllowTransact FROM InvestorBasicDetail WHERE pan = @pan'
    );

    if (!result.recordset || result.recordset.length === 0) {
      return { found: false, investorName: null, allowTransact: null };
    }

    const row = result.recordset[0];
    return {
      found: true,
      investorName: row.InvestorName || null,
      allowTransact: row.AllowTransact || null  // 'A' = active/completed, null = pending
    };
  } catch (error) {
    console.error('KYC DB lookup error:', error);
    throw error;
  }
}

/**
 * Build a rich context object for the AI describing the KYC status.
 */
function buildKycContext(kycResult, pan) {
  const { found, investorName, allowTransact } = kycResult;

  if (!found) {
    return {
      kycFound: false,
      pan,
      kycSummary: `No record found in the database for PAN ${pan}. The PAN may not be registered.`
    };
  }

  const isCompleted = allowTransact === 'A';

  return {
    kycFound: true,
    pan,
    investorName,
    allowTransact,
    kycCompleted: isCompleted,
    kycSummary: isCompleted
      ? `KYC is COMPLETED for ${investorName} (PAN: ${pan}). AllowTransact = 'A', meaning the account is active and transactions are allowed.`
      : `KYC is PENDING/INCOMPLETE for ${investorName} (PAN: ${pan}). AllowTransact is null/not set. The investor needs to complete KYC and wait 2-3 working days for activation.`
  };
}

module.exports = { getKycStatus, buildKycContext };
