/**
 * Bill Status Mapping
 * Maps Congress.gov latestAction text to user-friendly status with styling
 */

const BILL_STATUSES = {
  INTRODUCED: {
    label: 'Introduced',
    color: 'gray',
    keywords: ['introduced', 'referred to', 'read twice']
  },
  IN_COMMITTEE: {
    label: 'In Committee Review',
    color: 'yellow',
    keywords: ['committee', 'subcommittee', 'ordered to be reported', 'reported']
  },
  PASSED_ONE_CHAMBER: {
    label: 'Passed One Chamber',
    color: 'blue',
    keywords: ['passed house', 'passed senate', 'received in the']
  },
  PASSED_BOTH: {
    label: 'Passed Congress',
    color: 'purple',
    keywords: ['presented to president', 'resolving differences']
  },
  BECAME_LAW: {
    label: 'Enacted',
    color: 'green',
    keywords: ['became law', 'became public law', 'signed by president']
  },
  FAILED: {
    label: 'Did Not Pass',
    color: 'red',
    keywords: ['failed', 'vetoed', 'motion to reconsider', 'not agreed to']
  }
};

/**
 * Determine bill status from latest action text
 * @param {string} actionText - Latest action text from Congress.gov
 * @returns {Object} Status with label and color
 */
function getBillStatus(actionText) {
  if (!actionText) {
    return { label: 'Status Unknown', color: 'gray' };
  }

  const lowerText = actionText.toLowerCase();

  // Check in priority order (most specific first)
  if (BILL_STATUSES.BECAME_LAW.keywords.some(kw => lowerText.includes(kw))) {
    return BILL_STATUSES.BECAME_LAW;
  }

  if (BILL_STATUSES.FAILED.keywords.some(kw => lowerText.includes(kw))) {
    return BILL_STATUSES.FAILED;
  }

  if (BILL_STATUSES.PASSED_BOTH.keywords.some(kw => lowerText.includes(kw))) {
    return BILL_STATUSES.PASSED_BOTH;
  }

  if (BILL_STATUSES.PASSED_ONE_CHAMBER.keywords.some(kw => lowerText.includes(kw))) {
    return BILL_STATUSES.PASSED_ONE_CHAMBER;
  }

  if (BILL_STATUSES.IN_COMMITTEE.keywords.some(kw => lowerText.includes(kw))) {
    return BILL_STATUSES.IN_COMMITTEE;
  }

  if (BILL_STATUSES.INTRODUCED.keywords.some(kw => lowerText.includes(kw))) {
    return BILL_STATUSES.INTRODUCED;
  }

  // Default to introduced
  return BILL_STATUSES.INTRODUCED;
}

/**
 * Format bill number for display
 * @param {string} type - Bill type (hr, s, hjres, sjres, etc.)
 * @param {number} number - Bill number
 * @returns {string} Formatted bill number (e.g., "H.R. 1234", "S. 567")
 */
function formatBillNumber(type, number) {
  const typeMap = {
    'hr': 'H.R.',
    's': 'S.',
    'hjres': 'H.J.Res.',
    'sjres': 'S.J.Res.',
    'hconres': 'H.Con.Res.',
    'sconres': 'S.Con.Res.',
    'hres': 'H.Res.',
    'sres': 'S.Res.'
  };

  const formattedType = typeMap[type.toLowerCase()] || type.toUpperCase();
  return `${formattedType} ${number}`;
}

/**
 * Truncate bill title if too long
 * @param {string} title - Full bill title
 * @param {number} maxLength - Maximum length (default 80)
 * @returns {string} Truncated title with "..." if needed
 */
function truncateTitle(title, maxLength = 80) {
  if (!title || title.length <= maxLength) {
    return title || 'No title available';
  }

  return title.substring(0, maxLength).trim() + '...';
}

/**
 * Generate congress.gov URL for a bill
 * @param {string} congress - Congress number (e.g., "119")
 * @param {string} type - Bill type (hr, s, etc.)
 * @param {number} number - Bill number
 * @returns {string} Full URL to bill on congress.gov
 */
function getBillUrl(congress, type, number) {
  return `https://www.congress.gov/bill/${congress}th-congress/${type.toLowerCase()}-bill/${number}`;
}

module.exports = {
  BILL_STATUSES,
  getBillStatus,
  formatBillNumber,
  truncateTitle,
  getBillUrl
};
