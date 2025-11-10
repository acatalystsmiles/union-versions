/**
 * Union v2.8 Backend - Congress.gov Bills API Integration
 *
 * Extends Congress.gov API for bill tracking, voting records, and legislative activity
 * Provides real-time legislative tracking and voting analysis
 */

const axios = require('axios');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class CongressBillsAPI {
  constructor() {
    this.logger = createLogger();
    this.baseURL = config.congressional.congressGovBaseUrl;
    this.apiKey = config.congressional.congressGovApiKey;

    // Configure axios client
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: config.congressional.timeout,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Union-v2.8-Legislative-Platform/2.8.0'
      }
    });

    // Statistics tracking
    this.stats = {
      requests: 0,
      errors: 0,
      lastRequest: null,
      billsTracked: 0,
      votesAnalyzed: 0
    };

    this.logger.info('Congress Bills API service initialized', {
      baseURL: this.baseURL,
      hasApiKey: !!this.apiKey,
      timeout: config.congressional.timeout
    });
  }

  /**
   * Get current bills with automatic pagination
   * @param {Object} options - Query options
   * @param {number} options.congress - Congress number (default: 119)
   * @param {string} options.type - Bill type (hr, s, hjres, sjres, etc.)
   * @param {string} options.sort - Sort order (updateDate, introducedDate)
   * @param {number} options.limit - Results per page (max 250)
   * @returns {Promise<Object>} Bills data
   */
  async getBills(options = {}) {
    const params = {
      api_key: this.apiKey,
      format: 'json',
      congress: options.congress || 119,
      limit: options.limit || 20,
      offset: options.offset || 0,
      sort: options.sort || 'updateDate'
    };

    if (options.type) {
      params.type = options.type;
    }

    try {
      this.stats.requests++;
      this.stats.lastRequest = new Date().toISOString();

      const response = await this.client.get('/bill', { params });
      const bills = response.data.bills || [];

      this.stats.billsTracked += bills.length;

      this.logger.debug('Retrieved bills from Congress.gov API', {
        count: bills.length,
        congress: params.congress,
        type: params.type || 'all',
        sort: params.sort
      });

      return {
        bills: bills.map(bill => this.transformBillData(bill)),
        pagination: response.data.pagination,
        metadata: {
          congress: params.congress,
          totalCount: response.data.pagination?.count || bills.length,
          source: 'Congress.gov Bills API'
        }
      };

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Congress.gov Bills API request failed', {
        error: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      throw new Error(`Congress Bills API error: ${error.message}`);
    }
  }

  /**
   * Get specific bill details
   * @param {number} congress - Congress number
   * @param {string} billType - Bill type (hr, s, etc.)
   * @param {number} billNumber - Bill number
   * @returns {Promise<Object>} Detailed bill information
   */
  async getBill(congress, billType, billNumber) {
    const params = {
      api_key: this.apiKey,
      format: 'json'
    };

    try {
      this.stats.requests++;
      this.stats.lastRequest = new Date().toISOString();

      const response = await this.client.get(`/bill/${congress}/${billType}/${billNumber}`, { params });
      const bill = response.data.bill;

      this.logger.debug('Retrieved bill details from Congress.gov API', {
        congress,
        billType,
        billNumber,
        title: bill?.title?.slice(0, 100)
      });

      return this.transformDetailedBillData(bill);

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Congress.gov Bill details request failed', {
        congress,
        billType,
        billNumber,
        error: error.message,
        status: error.response?.status
      });

      throw new Error(`Congress Bill details error: ${error.message}`);
    }
  }

  /**
   * Get bill actions (legislative history)
   * @param {number} congress - Congress number
   * @param {string} billType - Bill type
   * @param {number} billNumber - Bill number
   * @returns {Promise<Array>} Bill actions/history
   */
  async getBillActions(congress, billType, billNumber) {
    const params = {
      api_key: this.apiKey,
      format: 'json',
      limit: 250
    };

    try {
      this.stats.requests++;
      const response = await this.client.get(`/bill/${congress}/${billType}/${billNumber}/actions`, { params });

      const actions = response.data.actions || [];

      this.logger.debug('Retrieved bill actions from Congress.gov API', {
        congress,
        billType,
        billNumber,
        actionsCount: actions.length
      });

      return actions.map(action => this.transformBillAction(action));

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Congress.gov Bill actions request failed', {
        congress,
        billType,
        billNumber,
        error: error.message
      });

      throw new Error(`Bill actions error: ${error.message}`);
    }
  }

  /**
   * Get votes for a specific bill
   * @param {number} congress - Congress number
   * @param {string} chamber - 'house' or 'senate'
   * @param {string} voteNumber - Vote number
   * @returns {Promise<Object>} Vote details
   */
  async getVote(congress, chamber, voteNumber) {
    const params = {
      api_key: this.apiKey,
      format: 'json'
    };

    try {
      this.stats.requests++;
      this.stats.votesAnalyzed++;

      const response = await this.client.get(`/vote/${congress}/${chamber}/${voteNumber}`, { params });
      const vote = response.data.vote;

      this.logger.debug('Retrieved vote details from Congress.gov API', {
        congress,
        chamber,
        voteNumber,
        result: vote?.result
      });

      return this.transformVoteData(vote);

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Congress.gov Vote request failed', {
        congress,
        chamber,
        voteNumber,
        error: error.message
      });

      throw new Error(`Vote details error: ${error.message}`);
    }
  }

  /**
   * Get recent votes by chamber
   * @param {string} chamber - 'house' or 'senate'
   * @param {number} congress - Congress number (default: 119)
   * @param {number} limit - Number of votes to retrieve
   * @returns {Promise<Array>} Recent votes
   */
  async getRecentVotes(chamber, congress = 119, limit = 20) {
    const params = {
      api_key: this.apiKey,
      format: 'json',
      limit,
      sort: 'date'
    };

    try {
      this.stats.requests++;

      const response = await this.client.get(`/vote/${congress}/${chamber}`, { params });
      const votes = response.data.votes || [];

      this.stats.votesAnalyzed += votes.length;

      this.logger.debug('Retrieved recent votes from Congress.gov API', {
        chamber,
        congress,
        votesCount: votes.length
      });

      return votes.map(vote => this.transformVoteData(vote));

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Congress.gov Recent votes request failed', {
        chamber,
        congress,
        error: error.message
      });

      throw new Error(`Recent votes error: ${error.message}`);
    }
  }

  /**
   * Transform bill data to Union format
   * @param {Object} congressBill - Raw Congress.gov bill data
   * @returns {Object} Union-formatted bill data
   */
  transformBillData(congressBill) {
    return {
      id: `${congressBill.congress}-${congressBill.type}-${congressBill.number}`,
      congress: congressBill.congress,
      type: congressBill.type,
      number: congressBill.number,
      title: congressBill.title,
      shortTitle: this.extractShortTitle(congressBill.title),
      introducedDate: congressBill.introducedDate,
      updateDate: congressBill.updateDate,
      latestAction: {
        date: congressBill.latestAction?.actionDate,
        text: congressBill.latestAction?.text
      },
      sponsor: congressBill.sponsors?.[0] ? {
        name: congressBill.sponsors[0].fullName,
        state: congressBill.sponsors[0].state,
        party: congressBill.sponsors[0].party,
        bioguideId: congressBill.sponsors[0].bioguideId
      } : null,
      cosponsorsCount: congressBill.cosponsors?.countIncludingWithdrawnCosponsors || 0,
      subjects: congressBill.policyArea?.name ? [congressBill.policyArea.name] : [],
      url: congressBill.url,
      data_source: 'Congress.gov Bills API',
      last_updated: new Date().toISOString()
    };
  }

  /**
   * Transform detailed bill data
   * @param {Object} congressBill - Raw detailed bill data
   * @returns {Object} Union-formatted detailed bill data
   */
  transformDetailedBillData(congressBill) {
    const basicData = this.transformBillData(congressBill);

    return {
      ...basicData,
      summary: congressBill.summaries?.length > 0 ? {
        text: congressBill.summaries[0].text,
        date: congressBill.summaries[0].updateDate,
        name: congressBill.summaries[0].name
      } : null,
      committees: congressBill.committees?.map(committee => ({
        name: committee.name,
        chamber: committee.chamber,
        systemCode: committee.systemCode
      })) || [],
      cosponsors: congressBill.cosponsors?.map(cosponsor => ({
        name: cosponsor.fullName,
        state: cosponsor.state,
        party: cosponsor.party,
        bioguideId: cosponsor.bioguideId,
        sponsorshipDate: cosponsor.sponsorshipDate
      })) || [],
      subjects: congressBill.subjects?.legislativeSubjects?.map(subject => subject.name) || [],
      relatedBills: congressBill.relatedBills?.map(related => ({
        title: related.title,
        type: related.type,
        number: related.number,
        congress: related.congress,
        relationshipDetails: related.relationshipDetails
      })) || [],
      laws: congressBill.laws || [],
      notes: congressBill.notes,
      textVersions: congressBill.textVersions?.map(version => ({
        type: version.type,
        date: version.date,
        formats: version.formats
      })) || []
    };
  }

  /**
   * Transform bill action data
   * @param {Object} action - Raw action data
   * @returns {Object} Union-formatted action data
   */
  transformBillAction(action) {
    return {
      date: action.actionDate,
      text: action.text,
      type: action.type,
      committee: action.committees?.[0]?.name,
      sourceSystem: action.sourceSystem?.name,
      actionCode: action.actionCode
    };
  }

  /**
   * Transform vote data
   * @param {Object} vote - Raw vote data
   * @returns {Object} Union-formatted vote data
   */
  transformVoteData(vote) {
    return {
      id: `${vote.congress}-${vote.chamber}-${vote.number}`,
      congress: vote.congress,
      chamber: vote.chamber,
      number: vote.number,
      date: vote.date,
      question: vote.question,
      description: vote.description,
      result: vote.result,
      counts: {
        yea: vote.counts?.yea || 0,
        nay: vote.counts?.nay || 0,
        present: vote.counts?.present || 0,
        notVoting: vote.counts?.notVoting || 0
      },
      bill: vote.bill ? {
        congress: vote.bill.congress,
        type: vote.bill.type,
        number: vote.bill.number,
        title: vote.bill.title
      } : null,
      amendment: vote.amendment,
      url: vote.url,
      data_source: 'Congress.gov Votes API',
      last_updated: new Date().toISOString()
    };
  }

  /**
   * Extract short title from full bill title
   * @param {string} fullTitle - Full bill title
   * @returns {string} Short title
   */
  extractShortTitle(fullTitle) {
    if (!fullTitle) return '';

    // Common patterns to extract short titles
    const patterns = [
      /^(.*?)\s*\./,  // Everything before first period
      /^(.{1,80})\s/,  // First 80 characters
      /^(.*?)\s*(?:Act|Bill|Resolution)/i  // Everything before Act/Bill/Resolution
    ];

    for (const pattern of patterns) {
      const match = fullTitle.match(pattern);
      if (match && match[1].length > 10) {
        return match[1].trim();
      }
    }

    // Fallback: truncate at 80 characters
    return fullTitle.length > 80 ? fullTitle.substring(0, 80) + '...' : fullTitle;
  }

  /**
   * Get API statistics
   * @returns {Object} Service statistics
   */
  getStats() {
    return {
      ...this.stats,
      configured: !!this.apiKey,
      baseURL: this.baseURL,
      billsPerRequest: this.stats.billsTracked / Math.max(this.stats.requests, 1),
      votesPerRequest: this.stats.votesAnalyzed / Math.max(this.stats.requests, 1)
    };
  }

  /**
   * Health check for bills API
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    if (!this.apiKey) {
      return {
        status: 'error',
        message: 'Congress.gov API key not configured'
      };
    }

    try {
      // Test with a small request
      await this.getBills({ limit: 1 });

      return {
        status: 'healthy',
        message: 'Congress Bills API is accessible',
        lastRequest: this.stats.lastRequest,
        totalRequests: this.stats.requests,
        billsTracked: this.stats.billsTracked,
        votesAnalyzed: this.stats.votesAnalyzed
      };

    } catch (error) {
      return {
        status: 'error',
        message: `Congress Bills API health check failed: ${error.message}`
      };
    }
  }
}

module.exports = CongressBillsAPI;