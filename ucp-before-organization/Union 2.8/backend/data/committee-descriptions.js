/**
 * Congressional Committee Descriptions
 * Brief, plain-language descriptions of major congressional committees
 */

const COMMITTEE_DESCRIPTIONS = {
  // Senate Committees
  'Committee on Agriculture, Nutrition, and Forestry': 'Oversees farming, nutrition programs, and forest management',
  'Committee on Appropriations': 'Controls federal spending and budget allocations',
  'Committee on Armed Services': 'Oversees military and defense policy',
  'Committee on Banking, Housing, and Urban Affairs': 'Regulates financial institutions and housing policy',
  'Committee on the Budget': 'Creates the federal budget framework',
  'Committee on Commerce, Science, and Transportation': 'Oversees trade, technology, and transportation',
  'Committee on Energy and Natural Resources': 'Manages energy policy and public lands',
  'Committee on Environment and Public Works': 'Handles environmental protection and infrastructure',
  'Committee on Finance': 'Controls tax policy and revenue programs',
  'Committee on Foreign Relations': 'Manages international relations and treaties',
  'Committee on Health, Education, Labor, and Pensions': 'Oversees healthcare, education, and worker rights',
  'Committee on Homeland Security and Governmental Affairs': 'Manages national security and government operations',
  'Committee on the Judiciary': 'Handles courts, law, and constitutional amendments',
  'Committee on Rules and Administration': 'Sets Senate rules and election procedures',
  'Committee on Small Business and Entrepreneurship': 'Supports small business development',
  'Committee on Veterans\' Affairs': 'Serves veterans and military families',
  'Select Committee on Intelligence': 'Oversees intelligence agencies and national security',
  'Select Committee on Ethics': 'Enforces Senate ethics rules',
  'Special Committee on Aging': 'Addresses issues affecting older Americans',
  'Committee on Indian Affairs': 'Addresses Native American policy and tribal affairs',

  // House Committees
  'Committee on Agriculture': 'Oversees farming, food programs, and rural development',
  'Committee on Appropriations': 'Controls federal spending and budget allocations',
  'Committee on Armed Services': 'Oversees military and defense policy',
  'Committee on the Budget': 'Creates the federal budget framework',
  'Committee on Education and the Workforce': 'Handles education policy and labor laws',
  'Committee on Energy and Commerce': 'Regulates energy, health, and telecommunications',
  'Committee on Ethics': 'Enforces House ethics rules',
  'Committee on Financial Services': 'Regulates banking and financial markets',
  'Committee on Foreign Affairs': 'Manages international relations and foreign aid',
  'Committee on Homeland Security': 'Protects against terrorism and national threats',
  'Committee on House Administration': 'Manages House operations and elections',
  'Committee on the Judiciary': 'Handles courts, law, and constitutional amendments',
  'Committee on Natural Resources': 'Manages public lands and natural resources',
  'Committee on Oversight and Accountability': 'Investigates government operations and waste',
  'Committee on Rules': 'Sets House rules and debate procedures',
  'Committee on Science, Space, and Technology': 'Oversees research, space, and technology policy',
  'Committee on Small Business': 'Supports small business development',
  'Committee on Transportation and Infrastructure': 'Manages highways, aviation, and public works',
  'Committee on Veterans\' Affairs': 'Serves veterans and military families',
  'Committee on Ways and Means': 'Controls tax policy and revenue programs',
  'Permanent Select Committee on Intelligence': 'Oversees intelligence agencies and national security',
  'Select Committee on the Climate Crisis': 'Addresses climate change and environmental policy',
  'Select Committee on Economic Disparity and Fairness in Growth': 'Studies economic inequality',
  'Select Committee on the Modernization of Congress': 'Improves House operations and procedures',

  // Joint Committees
  'Joint Economic Committee': 'Studies economic conditions and policy',
  'Joint Committee on Taxation': 'Analyzes tax legislation and policy',
  'Joint Committee on the Library': 'Oversees the Library of Congress',
  'Joint Committee on Printing': 'Manages government printing and documents',

  // Common shorter names
  'Agriculture': 'Oversees farming, food programs, and rural development',
  'Appropriations': 'Controls federal spending and budget allocations',
  'Armed Services': 'Oversees military and defense policy',
  'Banking': 'Regulates financial institutions and housing policy',
  'Budget': 'Creates the federal budget framework',
  'Commerce': 'Oversees trade, technology, and transportation',
  'Education': 'Handles education policy and labor laws',
  'Energy': 'Manages energy policy and public lands',
  'Environment': 'Handles environmental protection and infrastructure',
  'Finance': 'Controls tax policy and revenue programs',
  'Foreign Affairs': 'Manages international relations and treaties',
  'Foreign Relations': 'Manages international relations and treaties',
  'Health': 'Oversees healthcare policy and programs',
  'Homeland Security': 'Protects against terrorism and national threats',
  'Judiciary': 'Handles courts, law, and constitutional amendments',
  'Intelligence': 'Oversees intelligence agencies and national security',
  'Rules': 'Sets legislative rules and procedures',
  'Small Business': 'Supports small business development',
  'Transportation': 'Manages highways, aviation, and public works',
  'Veterans': 'Serves veterans and military families',
  'Ways and Means': 'Controls tax policy and revenue programs'
};

/**
 * Get description for a committee
 * @param {string} committeeName - Full or partial committee name
 * @returns {string} Description or default message
 */
function getCommitteeDescription(committeeName) {
  if (!committeeName) return 'Congressional committee';

  // Try exact match first
  if (COMMITTEE_DESCRIPTIONS[committeeName]) {
    return COMMITTEE_DESCRIPTIONS[committeeName];
  }

  // Try finding by partial match
  const lowerName = committeeName.toLowerCase();
  for (const [key, value] of Object.entries(COMMITTEE_DESCRIPTIONS)) {
    if (key.toLowerCase().includes(lowerName) || lowerName.includes(key.toLowerCase())) {
      return value;
    }
  }

  // Default
  return 'Congressional committee';
}

module.exports = {
  COMMITTEE_DESCRIPTIONS,
  getCommitteeDescription
};
