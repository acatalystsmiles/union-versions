/**
 * Union v2.8 Backend - Geocodio API Integration
 *
 * Primary ZIP code to congressional district mapping service
 * Replaces deprecated Google Civic Information API
 * Provides high-accuracy district mapping with representative contact info
 */

const axios = require('axios');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class GeocodioAPI {
  constructor() {
    this.logger = createLogger();
    this.baseURL = config.congressional.geocodioBaseUrl;
    this.apiKey = config.congressional.geocodioApiKey;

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
      rateLimitRemaining: null,
      totalLookups: 0
    };

    this.logger.info('Geocodio API service initialized', {
      baseURL: this.baseURL,
      hasApiKey: !!this.apiKey,
      timeout: config.congressional.timeout
    });
  }

  /**
   * Get congressional district and representatives for a ZIP code
   * @param {string} zipCode - 5-digit ZIP code
   * @returns {Promise<Object>} District and representative data
   */
  async getDistrictsByZip(zipCode) {
    const params = {
      api_key: this.apiKey,
      fields: 'cd119', // Congressional districts for current (119th) Congress
      format: 'json'
    };

    try {
      this.stats.requests++;
      this.stats.lastRequest = new Date().toISOString();

      const response = await this.client.get(`/geocode?q=${encodeURIComponent(zipCode)}`, { params });

      // Update rate limit tracking if provided
      if (response.headers['x-ratelimit-remaining']) {
        this.stats.rateLimitRemaining = parseInt(response.headers['x-ratelimit-remaining']);
      }

      this.logger.debug('Retrieved district data from Geocodio API', {
        zipCode,
        results: response.data.results?.length || 0,
        rateLimitRemaining: this.stats.rateLimitRemaining
      });

      return this.transformDistrictData(response.data, zipCode);

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Geocodio API district request failed', {
        zipCode,
        error: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      throw new Error(`Geocodio API error: ${error.message}`);
    }
  }

  /**
   * Get representatives with contact info for a ZIP code
   * @param {string} zipCode - 5-digit ZIP code
   * @returns {Promise<Array>} Array of representatives with contact info
   */
  async getRepresentativesByZip(zipCode) {
    const params = {
      api_key: this.apiKey,
      fields: 'cd119', // Congressional districts + representative info
      format: 'json'
    };

    try {
      this.stats.requests++;
      this.stats.totalLookups++;
      this.stats.lastRequest = new Date().toISOString();

      const response = await this.client.get(`/geocode?q=${encodeURIComponent(zipCode)}`, { params });

      // Update rate limit tracking if provided
      if (response.headers['x-ratelimit-remaining']) {
        this.stats.rateLimitRemaining = parseInt(response.headers['x-ratelimit-remaining']);
      }

      this.logger.debug('Retrieved representatives from Geocodio API', {
        zipCode,
        results: response.data.results?.length || 0,
        rateLimitRemaining: this.stats.rateLimitRemaining
      });

      return this.transformRepresentativeData(response.data, zipCode);

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Geocodio API representatives request failed', {
        zipCode,
        error: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      throw new Error(`Geocodio API error: ${error.message}`);
    }
  }

  /**
   * Transform Geocodio district data to Union format
   * @param {Object} geocodioData - Raw Geocodio API response
   * @param {string} zipCode - Original ZIP code
   * @returns {Object} Transformed district data
   */
  transformDistrictData(geocodioData, zipCode) {
    if (!geocodioData.results || geocodioData.results.length === 0) {
      throw new Error('No results found for ZIP code');
    }

    // Use the first (most accurate) result
    const result = geocodioData.results[0];
    const congressionalDistricts = result.fields?.congressional_districts;

    if (!congressionalDistricts || congressionalDistricts.length === 0) {
      throw new Error('No congressional district data found');
    }

    // Use the first congressional district (highest proportion)
    const cdData = congressionalDistricts[0];
    const stateCode = result.address_components.state;
    const district = parseInt(cdData.district_number);

    return {
      zipCode,
      stateCode,
      state: this.getStateName(stateCode),
      congressionalDistrict: district,
      accuracy: result.accuracy,
      confidence: result.accuracy_type === 'rooftop' ? 1.0 : 0.9,
      source: 'Geocodio API',
      timestamp: new Date().toISOString(),
      divisions: {
        congressional: cdData.ocd_id
      },
      geocodio_raw: {
        proportion: cdData.proportion,
        congress_number: cdData.congress_number,
        congress_years: cdData.congress_years
      }
    };
  }

  /**
   * Transform Geocodio data to Union representative format
   * @param {Object} geocodioData - Raw Geocodio API response
   * @param {string} zipCode - Original ZIP code
   * @returns {Array} Array of representatives in Union format
   */
  transformRepresentativeData(geocodioData, zipCode) {
    if (!geocodioData.results || geocodioData.results.length === 0) {
      throw new Error('No results found for ZIP code');
    }

    const representatives = [];
    const seenBioguideIds = new Set();

    // Process each result (Geocodio returns multiple if ZIP crosses districts)
    for (const result of geocodioData.results) {
      const congressionalDistricts = result.fields?.congressional_districts;
      if (!congressionalDistricts || congressionalDistricts.length === 0) continue;

      // Process each congressional district for this location
      for (const cdData of congressionalDistricts) {
        const stateCode = result.address_components.state;
        const district = parseInt(cdData.district_number);

        // Process current legislators in this district
        if (cdData.current_legislators) {
          for (const legislator of cdData.current_legislators) {
            // Skip if we've already processed this legislator
            if (seenBioguideIds.has(legislator.references.bioguide_id)) {
              continue;
            }
            seenBioguideIds.add(legislator.references.bioguide_id);

            // Transform to Union format
            const representative = {
              id: legislator.references.bioguide_id,
              name: `${legislator.bio.last_name}, ${legislator.bio.first_name}`,
              role: legislator.type === 'representative' ? 'Representative' : 'Senator',
              state: stateCode,
              district: legislator.type === 'representative' ? district : null,
              party: legislator.bio.party,
              photo_url: legislator.bio.photo_url,
              contact: {
                phone: legislator.contact.phone,
                email: null, // Not provided by Geocodio
                office: legislator.contact.address
              },
              term: {
                start: null, // Not provided by Geocodio
                end: null,
                length: legislator.type === 'representative' ? 2 : 6
              },
              committees: [], // Not provided by Geocodio
              data_source: 'Geocodio API (Complete Congressional Data)',
              last_updated: new Date().toISOString(),
              confidence: cdData.proportion || 1.0,
              bioguide_id: legislator.references.bioguide_id,

              // Additional Geocodio-specific data
              geocodio_data: {
                accuracy: result.accuracy_type,
                proportion: cdData.proportion,
                congress_number: cdData.congress_number,
                congress_years: cdData.congress_years,
                seniority: legislator.seniority,
                social: legislator.social,
                references: legislator.references
              }
            };

            representatives.push(representative);
          }
        }
      }
    }

    // Sort by role (Senators first, then Representatives) and return top 3
    representatives.sort((a, b) => {
      if (a.role === 'Senator' && b.role === 'Representative') return -1;
      if (a.role === 'Representative' && b.role === 'Senator') return 1;
      return 0;
    });

    return representatives.slice(0, 3);
  }

  /**
   * Remove duplicate representatives (same role and state/district)
   * @param {Array} representatives - Array of representatives
   * @returns {Array} Deduplicated array
   */
  removeDuplicates(representatives) {
    const seen = new Set();
    return representatives.filter(rep => {
      const key = `${rep.role}_${rep.state}_${rep.district || 'state'}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Get full state name from state code
   * @param {string} stateCode - 2-letter state code
   * @returns {string} Full state name
   */
  getStateName(stateCode) {
    const stateNames = {
      'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
      'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
      'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
      'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
      'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
      'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
      'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
      'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
      'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
      'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
      'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
      'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
      'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia'
    };
    return stateNames[stateCode] || stateCode;
  }

  /**
   * Get service statistics
   * @returns {Object} Service statistics
   */
  getStats() {
    return {
      requests: this.stats.requests,
      errors: this.stats.errors,
      errorRate: this.stats.requests > 0 ?
        ((this.stats.errors / this.stats.requests) * 100).toFixed(2) + '%' : '0%',
      lastRequest: this.stats.lastRequest,
      rateLimitRemaining: this.stats.rateLimitRemaining,
      totalLookups: this.stats.totalLookups,
      dailyQuotaUsed: this.stats.totalLookups > 2500 ? 'Exceeded' :
        `${this.stats.totalLookups}/2500 (${((this.stats.totalLookups / 2500) * 100).toFixed(1)}%)`
    };
  }

  /**
   * Health check for Geocodio service
   * @returns {Object} Health status
   */
  async healthCheck() {
    try {
      const stats = this.getStats();

      return {
        status: 'healthy',
        apiKey: !!this.apiKey,
        baseURL: this.baseURL,
        requests: stats.requests,
        errors: stats.errors,
        errorRate: stats.errorRate,
        rateLimitRemaining: stats.rateLimitRemaining,
        message: 'Geocodio API service operational'
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message
      };
    }
  }
}

module.exports = GeocodioAPI;