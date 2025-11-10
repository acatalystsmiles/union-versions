/**
 * Union v2.8 Backend - Google Civic Information API Integration
 *
 * Official Google API for ZIP code to congressional district mapping
 * Provides comprehensive civic information including representatives
 */

const axios = require('axios');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class GoogleCivicAPI {
  constructor() {
    this.logger = createLogger();
    this.baseURL = config.congressional.googleCivicBaseUrl;
    this.apiKey = config.congressional.googleCivicApiKey;

    // Configure axios client
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: config.congressional.timeout,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Union-v2.8-Civic-Platform/2.8.0'
      }
    });

    // Statistics tracking
    this.stats = {
      requests: 0,
      errors: 0,
      lastRequest: null,
      rateLimitRemaining: null
    };

    this.logger.info('Google Civic Information API service initialized', {
      baseURL: this.baseURL,
      hasApiKey: !!this.apiKey,
      timeout: config.congressional.timeout
    });
  }

  /**
   * Get representatives and district info for a ZIP code
   * @param {string} zipCode - 5-digit ZIP code
   * @returns {Promise<Object>} Representative and district data
   */
  async getRepresentativesByZip(zipCode) {
    const params = {
      key: this.apiKey,
      address: zipCode,
      includeOffices: true,
      levels: ['country'],
      roles: ['legislatorLowerBody', 'legislatorUpperBody']
    };

    try {
      this.stats.requests++;
      this.stats.lastRequest = new Date().toISOString();

      const response = await this.client.get('/representatives', { params });

      this.logger.debug('Retrieved representatives from Google Civic API', {
        zipCode,
        divisions: Object.keys(response.data.divisions || {}).length,
        officials: response.data.officials?.length || 0
      });

      return this.transformCivicData(response.data, zipCode);

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Google Civic API representatives request failed', {
        zipCode,
        error: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      throw new Error(`Google Civic API error: ${error.message}`);
    }
  }

  /**
   * Get electoral districts for a ZIP code
   * @param {string} zipCode - 5-digit ZIP code
   * @returns {Promise<Object>} District mapping information
   */
  async getDistrictsByZip(zipCode) {
    try {
      const response = await this.getRepresentativesByZip(zipCode);

      return {
        zipCode,
        state: response.state,
        stateCode: response.stateCode,
        congressionalDistrict: response.congressionalDistrict,
        divisions: response.divisions,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Failed to get districts for ZIP code', {
        zipCode,
        error: error.message
      });

      throw error;
    }
  }

  /**
   * Transform Google Civic API response to Union format
   * @param {Object} civicData - Raw Google Civic API response
   * @param {string} zipCode - Original ZIP code query
   * @returns {Object} Union-formatted data
   */
  transformCivicData(civicData, zipCode) {
    const result = {
      zipCode,
      representatives: [],
      divisions: {},
      state: null,
      stateCode: null,
      congressionalDistrict: null,
      data_source: 'Google Civic Information API'
    };

    // Extract division information
    if (civicData.divisions) {
      for (const [divisionId, division] of Object.entries(civicData.divisions)) {
        result.divisions[divisionId] = {
          name: division.name,
          officeIndices: division.officeIndices || []
        };

        // Extract state and congressional district info
        if (divisionId.includes('state:')) {
          const stateMatch = divisionId.match(/state:([a-z]{2})/);
          if (stateMatch) {
            result.stateCode = stateMatch[1].toUpperCase();
            result.state = this.getFullStateName(result.stateCode);
          }
        }

        if (divisionId.includes('cd:')) {
          const districtMatch = divisionId.match(/cd:(\d+)/);
          if (districtMatch) {
            result.congressionalDistrict = parseInt(districtMatch[1]);
          }
        }
      }
    }

    // Process offices and officials
    if (civicData.offices && civicData.officials) {
      for (const office of civicData.offices) {
        // Focus on federal legislative positions
        if (this.isFederalLegislativeOffice(office.name)) {
          for (const officialIndex of office.officialIndices || []) {
            const official = civicData.officials[officialIndex];
            if (official) {
              result.representatives.push(this.transformOfficial(official, office));
            }
          }
        }
      }
    }

    return result;
  }

  /**
   * Transform Google Civic official to Union representative format
   * @param {Object} official - Google Civic official data
   * @param {Object} office - Google Civic office data
   * @returns {Object} Union representative format
   */
  transformOfficial(official, office) {
    const role = this.determineRole(office.name);
    const party = this.normalizePartyName(official.party);

    return {
      id: this.generateOfficialId(official.name, office.name),
      name: official.name,
      role: role,
      party: party,
      office: office.name,
      photo_url: official.photoUrl || this.getDefaultPhotoUrl(role),
      contact: {
        phone: this.extractPhone(official.phones),
        email: this.extractEmail(official.emails),
        office: this.extractAddress(official.address),
        urls: official.urls || []
      },
      social: {
        channels: official.channels || []
      },
      data_source: 'Google Civic Information API',
      confidence: 0.9 // Slightly lower than Congress.gov since it's not the primary legislative source
    };
  }

  /**
   * Determine if an office is federal legislative
   * @param {string} officeName - Office name from Google Civic API
   * @returns {boolean} True if federal legislative office
   */
  isFederalLegislativeOffice(officeName) {
    const federalOffices = [
      'United States Senate',
      'United States House of Representatives'
    ];

    return federalOffices.some(office =>
      officeName.toLowerCase().includes(office.toLowerCase())
    );
  }

  /**
   * Determine role from office name
   * @param {string} officeName - Office name
   * @returns {string} Representative role
   */
  determineRole(officeName) {
    if (officeName.toLowerCase().includes('senate')) {
      return 'Senator';
    }
    if (officeName.toLowerCase().includes('house')) {
      return 'Representative';
    }
    return 'Unknown';
  }

  /**
   * Normalize party name for consistency
   * @param {string} party - Raw party name from API
   * @returns {string} Normalized party name
   */
  normalizePartyName(party) {
    if (!party) return 'Unknown';

    if (party.toLowerCase().includes('democratic') || party.toLowerCase().includes('democrat')) {
      return 'Democrat';
    }
    if (party.toLowerCase().includes('republican')) {
      return 'Republican';
    }
    if (party.toLowerCase().includes('independent')) {
      return 'Independent';
    }
    return party;
  }

  /**
   * Generate unique ID for official
   * @param {string} name - Official name
   * @param {string} office - Office name
   * @returns {string} Generated ID
   */
  generateOfficialId(name, office) {
    const role = this.determineRole(office);
    const cleanName = name.replace(/[^a-zA-Z0-9]/g, '');
    return `${role.toLowerCase()}_${cleanName.toLowerCase()}`;
  }

  /**
   * Extract primary phone number
   * @param {Array} phones - Array of phone numbers
   * @returns {string} Primary phone number
   */
  extractPhone(phones) {
    if (!phones || phones.length === 0) {
      return '(202) 224-3121'; // Capitol switchboard
    }
    return phones[0];
  }

  /**
   * Extract primary email
   * @param {Array} emails - Array of emails
   * @returns {string} Primary email
   */
  extractEmail(emails) {
    if (!emails || emails.length === 0) {
      return 'contact@congress.gov';
    }
    return emails[0];
  }

  /**
   * Extract office address
   * @param {Array} addresses - Array of addresses
   * @returns {string} Office address
   */
  extractAddress(addresses) {
    if (!addresses || addresses.length === 0) {
      return 'U.S. Capitol Building, Washington, DC 20515';
    }

    const address = addresses[0];
    return `${address.line1 || ''} ${address.line2 || ''} ${address.city || ''}, ${address.state || ''} ${address.zip || ''}`.trim();
  }

  /**
   * Convert state code to full state name
   * @param {string} stateCode - Two-letter state code
   * @returns {string} Full state name
   */
  getFullStateName(stateCode) {
    const stateMap = {
      'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas', 'CA': 'California',
      'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware', 'FL': 'Florida', 'GA': 'Georgia',
      'HI': 'Hawaii', 'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa',
      'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
      'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi', 'MO': 'Missouri',
      'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada', 'NH': 'New Hampshire', 'NJ': 'New Jersey',
      'NM': 'New Mexico', 'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio',
      'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
      'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah', 'VT': 'Vermont',
      'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia', 'WI': 'Wisconsin', 'WY': 'Wyoming'
    };

    return stateMap[stateCode.toUpperCase()] || stateCode;
  }

  /**
   * Get default photo URL when none available
   * @param {string} role - Representative role
   * @returns {string} Default photo URL
   */
  getDefaultPhotoUrl(role) {
    return 'https://images.unsplash.com/photo-1507003211169-0a1dd7bf7b1c?w=400&h=400&fit=crop&crop=face';
  }

  /**
   * Get API statistics
   * @returns {Object} Service statistics
   */
  getStats() {
    return {
      ...this.stats,
      configured: !!this.apiKey,
      baseURL: this.baseURL
    };
  }

  /**
   * Health check
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    if (!this.apiKey) {
      return {
        status: 'warning',
        message: 'Google Civic API key not configured - using fallback methods'
      };
    }

    try {
      // Test with a small request
      await this.getDistrictsByZip('10001');

      return {
        status: 'healthy',
        message: 'Google Civic Information API is accessible',
        lastRequest: this.stats.lastRequest,
        totalRequests: this.stats.requests,
        errors: this.stats.errors
      };

    } catch (error) {
      return {
        status: 'warning',
        message: `Google Civic API health check failed: ${error.message} - using fallback methods`
      };
    }
  }
}

module.exports = GoogleCivicAPI;