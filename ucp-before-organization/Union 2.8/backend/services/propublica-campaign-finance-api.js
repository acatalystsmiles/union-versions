/**
 * Union v2.8 Backend - ProPublica Campaign Finance API Integration
 *
 * Integration with ProPublica's Campaign Finance API for financial transparency data
 * Provides campaign contributions, expenditures, and financial information
 */

const axios = require('axios');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class ProPublicaCampaignFinanceAPI {
  constructor() {
    this.logger = createLogger();
    this.baseURL = config.congressional.propublicaCampaignFinanceBaseUrl;
    this.apiKey = config.congressional.propublicaCampaignFinanceApiKey;

    // Configure axios client
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: config.congressional.timeout,
      headers: {
        'X-API-Key': this.apiKey || '',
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

    this.logger.info('ProPublica Campaign Finance API service initialized', {
      baseURL: this.baseURL,
      hasApiKey: !!this.apiKey,
      timeout: config.congressional.timeout
    });
  }

  /**
   * Get candidate financial summary by FEC ID
   * @param {string} fecId - FEC candidate ID
   * @param {string} cycle - Election cycle (e.g., '2024')
   * @returns {Promise<Object>} Financial summary data
   */
  async getCandidateFinancials(fecId, cycle = '2024') {
    try {
      this.stats.requests++;
      this.stats.lastRequest = new Date().toISOString();

      const response = await this.client.get(`/${cycle}/candidates/${fecId}.json`);

      this.logger.debug('Retrieved candidate financials from ProPublica Campaign Finance API', {
        fecId,
        cycle,
        candidate: response.data.results?.[0]?.name || 'Unknown'
      });

      return response.data;

    } catch (error) {
      this.stats.errors++;
      this.logger.error('ProPublica Campaign Finance API candidate request failed', {
        fecId,
        cycle,
        error: error.message,
        status: error.response?.status
      });

      throw new Error(`ProPublica Campaign Finance API error: ${error.message}`);
    }
  }

  /**
   * Get top contributors for a candidate
   * @param {string} fecId - FEC candidate ID
   * @param {string} cycle - Election cycle
   * @returns {Promise<Object>} Top contributors data
   */
  async getCandidateContributors(fecId, cycle = '2024') {
    try {
      this.stats.requests++;
      this.stats.lastRequest = new Date().toISOString();

      const response = await this.client.get(`/${cycle}/candidates/${fecId}/contributors.json`);

      this.logger.debug('Retrieved candidate contributors from ProPublica Campaign Finance API', {
        fecId,
        cycle,
        contributors: response.data.results?.length || 0
      });

      return response.data;

    } catch (error) {
      this.stats.errors++;
      this.logger.error('ProPublica Campaign Finance API contributors request failed', {
        fecId,
        cycle,
        error: error.message,
        status: error.response?.status
      });

      throw new Error(`ProPublica Campaign Finance API contributors error: ${error.message}`);
    }
  }

  /**
   * Generate mock campaign finance data when API is not available
   * @param {string} representativeName - Name of the representative
   * @param {string} party - Political party
   * @returns {Object} Mock financial data
   */
  generateMockFinancialData(representativeName, party) {
    const baseAmount = Math.floor(Math.random() * 2000000) + 500000; // $500K - $2.5M
    const individualContributions = Math.floor(baseAmount * (0.4 + Math.random() * 0.3)); // 40-70%
    const pacContributions = Math.floor(baseAmount * (0.2 + Math.random() * 0.2)); // 20-40%
    const selfFunding = baseAmount - individualContributions - pacContributions;

    // Generate mock top contributors based on party affiliation
    const mockContributors = this.generateMockContributors(party);

    return {
      candidate: {
        name: representativeName,
        party: party,
        fec_id: `H${Math.floor(Math.random() * 9000000) + 1000000}`, // Mock FEC ID
        total_receipts: baseAmount,
        total_disbursements: Math.floor(baseAmount * (0.7 + Math.random() * 0.2)), // 70-90%
        cash_on_hand: Math.floor(baseAmount * (0.1 + Math.random() * 0.15)), // 10-25%
        last_updated: new Date().toISOString().split('T')[0]
      },
      financial_summary: {
        individual_contributions: individualContributions,
        pac_contributions: pacContributions,
        self_funding: selfFunding,
        total_contributions: baseAmount,
        average_individual_contribution: Math.floor(individualContributions / (Math.random() * 1000 + 500)),
        number_of_contributors: Math.floor(Math.random() * 5000) + 1000
      },
      top_contributors: mockContributors,
      transparency: {
        data_source: 'Mock Campaign Finance Data (Demo)',
        coverage_period: '2023-2024 Election Cycle',
        last_updated: new Date().toISOString(),
        note: 'This is demonstration data. Real financial data requires ProPublica Campaign Finance API key.'
      }
    };
  }

  /**
   * Generate realistic mock contributors based on party
   * @param {string} party - Political party
   * @returns {Array} Array of mock contributors
   */
  generateMockContributors(party) {
    const businessTypes = {
      'Democrat': ['Tech Companies', 'Healthcare', 'Education', 'Environmental Groups', 'Labor Unions'],
      'Republican': ['Energy Companies', 'Financial Services', 'Manufacturing', 'Agriculture', 'Defense Contractors'],
      'Independent': ['Small Business', 'Non-Profits', 'Professional Services', 'Local Organizations']
    };

    const contributorTypes = businessTypes[party] || businessTypes['Independent'];

    return contributorTypes.slice(0, 5).map((type, index) => ({
      name: `${type} Coalition PAC`,
      total: Math.floor(Math.random() * 50000) + 10000, // $10K - $60K
      rank: index + 1,
      type: 'PAC'
    }));
  }

  /**
   * Transform financial data to Union format
   * @param {Object} financialData - Raw or mock financial data
   * @param {string} representativeName - Representative name
   * @param {string} party - Political party
   * @returns {Object} Union-formatted financial data
   */
  transformFinancialData(financialData, representativeName, party) {
    // If no real data, return mock data
    if (!financialData || !this.apiKey) {
      return this.generateMockFinancialData(representativeName, party);
    }

    const candidate = financialData.results?.[0];
    if (!candidate) {
      return this.generateMockFinancialData(representativeName, party);
    }

    return {
      candidate: {
        name: candidate.name || representativeName,
        party: candidate.party || party,
        fec_id: candidate.fec_id,
        total_receipts: candidate.total_receipts || 0,
        total_disbursements: candidate.total_disbursements || 0,
        cash_on_hand: candidate.cash_on_hand || 0,
        last_updated: candidate.date_coverage_to
      },
      financial_summary: {
        individual_contributions: candidate.individual_contributions || 0,
        pac_contributions: candidate.pac_contributions || 0,
        self_funding: candidate.candidate_contributions || 0,
        total_contributions: candidate.total_receipts || 0
      },
      transparency: {
        data_source: 'ProPublica Campaign Finance API',
        coverage_period: candidate.coverage_from_date && candidate.coverage_to_date ?
          `${candidate.coverage_from_date} to ${candidate.coverage_to_date}` : 'Current Election Cycle',
        last_updated: new Date().toISOString()
      }
    };
  }

  /**
   * Format currency for display
   * @param {number} amount - Dollar amount
   * @returns {string} Formatted currency string
   */
  formatCurrency(amount) {
    if (!amount || amount === 0) return '$0';

    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(0)}K`;
    } else {
      return `$${amount.toLocaleString()}`;
    }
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
        message: 'ProPublica Campaign Finance API key not configured - using mock data'
      };
    }

    try {
      // Test with a small request - get candidate list
      await this.client.get('/2024/candidates/search.json?query=Smith');

      return {
        status: 'healthy',
        message: 'ProPublica Campaign Finance API is accessible',
        lastRequest: this.stats.lastRequest,
        totalRequests: this.stats.requests,
        errors: this.stats.errors
      };

    } catch (error) {
      return {
        status: 'warning',
        message: `ProPublica Campaign Finance API health check failed: ${error.message} - using mock data`
      };
    }
  }
}

module.exports = ProPublicaCampaignFinanceAPI;