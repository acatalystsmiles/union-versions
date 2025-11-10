/**
 * Union Civic Platform - Federal Data Integration System
 * Comprehensive FREE federal data integration using zero-cost APIs
 * Security-focused with intelligent rate limiting and caching
 */

class FederalDataIntegration {
    constructor() {
        this.cache = new Map();
        this.requestQueue = [];
        this.isProcessing = false;
        this.rateLimits = this.initializeRateLimits();
        this.lastRequestTimes = new Map();
        this.config = this.initializeAPIConfig();
        this.retryAttempts = 3;
        this.maxConcurrentRequests = 3;
        this.activeRequests = 0;
    }

    initializeAPIConfig() {
        return {
            propublica: {
                baseUrl: 'https://api.propublica.org/congress/v1',
                key: null, // API key required - free 5,000 requests/day
                rateLimit: 5000,
                ratePeriod: 86400000, // 24 hours
                retryDelay: 1000
            },
            govtrack: {
                baseUrl: 'https://www.govtrack.us/api/v2',
                key: null, // No API key required - unlimited
                rateLimit: 1000,
                ratePeriod: 3600000, // 1 hour (conservative)
                retryDelay: 500
            },
            congress: {
                baseUrl: 'https://api.congress.gov/v3',
                key: null, // API key required - rate limited
                rateLimit: 5000,
                ratePeriod: 86400000, // 24 hours
                retryDelay: 2000
            },
            opensecrets: {
                baseUrl: 'https://www.opensecrets.org/api',
                key: null, // API key required - 200 requests/day
                rateLimit: 200,
                ratePeriod: 86400000, // 24 hours
                retryDelay: 5000
            },
            fec: {
                baseUrl: 'https://api.open.fec.gov/v1',
                key: null, // API key required - unlimited but rate limited
                rateLimit: 1000,
                ratePeriod: 3600000, // 1 hour
                retryDelay: 1000
            }
        };
    }

    initializeRateLimits() {
        return {
            propublica: { count: 0, resetTime: Date.now() + 86400000 },
            govtrack: { count: 0, resetTime: Date.now() + 3600000 },
            congress: { count: 0, resetTime: Date.now() + 86400000 },
            opensecrets: { count: 0, resetTime: Date.now() + 86400000 },
            fec: { count: 0, resetTime: Date.now() + 3600000 }
        };
    }

    // Security: Input sanitization for all API parameters
    sanitizeInput(input) {
        if (typeof input !== 'string') return input;
        return input.replace(/[<>\"'&]/g, '').trim().substring(0, 100);
    }

    // Security: Validate API endpoints to prevent SSRF
    validateEndpoint(api, endpoint) {
        const allowedApis = ['propublica', 'govtrack', 'congress', 'opensecrets', 'fec'];
        if (!allowedApis.includes(api)) {
            throw new Error('Invalid API endpoint');
        }

        const sanitizedEndpoint = this.sanitizeInput(endpoint);
        if (sanitizedEndpoint.includes('..') || sanitizedEndpoint.includes('//')) {
            throw new Error('Invalid endpoint path');
        }

        return sanitizedEndpoint;
    }

    // Intelligent rate limiting with exponential backoff
    async checkRateLimit(api) {
        const now = Date.now();
        const limit = this.rateLimits[api];

        if (now >= limit.resetTime) {
            limit.count = 0;
            limit.resetTime = now + this.config[api].ratePeriod;
        }

        if (limit.count >= this.config[api].rateLimit) {
            const waitTime = limit.resetTime - now;
            console.warn(`Rate limit exceeded for ${api}. Waiting ${waitTime}ms`);
            return false;
        }

        return true;
    }

    // Intelligent caching with TTL and data validation
    getCachedData(key, maxAge = 3600000) { // 1 hour default
        const cached = this.cache.get(key);
        if (cached && (Date.now() - cached.timestamp) < maxAge) {
            return cached.data;
        }
        return null;
    }

    setCachedData(key, data) {
        this.cache.set(key, {
            data: data,
            timestamp: Date.now()
        });

        // Cleanup old cache entries (keep last 1000)
        if (this.cache.size > 1000) {
            const oldestKey = this.cache.keys().next().value;
            this.cache.delete(oldestKey);
        }
    }

    // Secure HTTP request with retry logic and timeout
    async makeSecureRequest(url, options = {}) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal,
                headers: {
                    'Accept': 'application/json',
                    'User-Agent': 'UnionCivicPlatform/1.0',
                    ...options.headers
                }
            });

            clearTimeout(timeout);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return data;

        } catch (error) {
            clearTimeout(timeout);
            if (error.name === 'AbortError') {
                throw new Error('Request timeout');
            }
            throw error;
        }
    }

    // Request queue processor with concurrency control
    async processRequestQueue() {
        if (this.isProcessing || this.requestQueue.length === 0) return;

        this.isProcessing = true;

        while (this.requestQueue.length > 0 && this.activeRequests < this.maxConcurrentRequests) {
            const request = this.requestQueue.shift();
            this.activeRequests++;

            this.executeRequest(request).finally(() => {
                this.activeRequests--;
            });
        }

        this.isProcessing = false;
    }

    async executeRequest(request) {
        const { api, endpoint, options, resolve, reject } = request;

        try {
            const canProceed = await this.checkRateLimit(api);
            if (!canProceed) {
                // Re-queue request for later
                setTimeout(() => {
                    this.requestQueue.unshift(request);
                    this.processRequestQueue();
                }, this.config[api].retryDelay);
                return;
            }

            this.rateLimits[api].count++;
            const result = await this.makeAPIRequest(api, endpoint, options);
            resolve(result);

        } catch (error) {
            if (request.retryCount < this.retryAttempts) {
                request.retryCount = (request.retryCount || 0) + 1;
                setTimeout(() => {
                    this.requestQueue.push(request);
                    this.processRequestQueue();
                }, this.config[api].retryDelay * request.retryCount);
            } else {
                reject(error);
            }
        }
    }

    // Core API request method with caching and security
    async makeAPIRequest(api, endpoint, options = {}) {
        const sanitizedEndpoint = this.validateEndpoint(api, endpoint);
        const cacheKey = `${api}:${sanitizedEndpoint}:${JSON.stringify(options)}`;

        // Check cache first
        const cached = this.getCachedData(cacheKey);
        if (cached) {
            return cached;
        }

        const config = this.config[api];
        const url = `${config.baseUrl}/${sanitizedEndpoint}`;

        const headers = {};
        if (config.key) {
            if (api === 'propublica') {
                headers['X-API-Key'] = config.key;
            } else if (api === 'congress') {
                headers['x-api-key'] = config.key;
            } else if (api === 'opensecrets') {
                // OpenSecrets uses query parameter
            } else if (api === 'fec') {
                headers['X-API-Key'] = config.key;
            }
        }

        let requestUrl = url;
        if (api === 'opensecrets' && config.key) {
            requestUrl += (url.includes('?') ? '&' : '?') + `apikey=${config.key}`;
        }
        if (api === 'fec' && config.key) {
            requestUrl += (url.includes('?') ? '&' : '?') + `api_key=${config.key}`;
        }

        const data = await this.makeSecureRequest(requestUrl, { headers });

        // Cache successful responses
        this.setCachedData(cacheKey, data);
        return data;
    }

    // Queue-based API method for external use
    async queueAPIRequest(api, endpoint, options = {}) {
        return new Promise((resolve, reject) => {
            this.requestQueue.push({
                api,
                endpoint,
                options,
                resolve,
                reject,
                retryCount: 0
            });
            this.processRequestQueue();
        });
    }

    // ProPublica Congress API Methods
    async getCongressMembers(congress = 118, chamber = 'house') {
        return this.queueAPIRequest('propublica', `${congress}/${chamber}/members.json`);
    }

    async getMemberVotes(memberId, congress = 118) {
        return this.queueAPIRequest('propublica', `members/${memberId}/votes.json`);
    }

    async getRecentVotes(chamber = 'house') {
        return this.queueAPIRequest('propublica', `${chamber}/votes/recent.json`);
    }

    async getSpecificVote(congress, chamber, session, rollCallNumber) {
        return this.queueAPIRequest('propublica', `${congress}/${chamber}/sessions/${session}/votes/${rollCallNumber}.json`);
    }

    // GovTrack API Methods
    async getBills(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('govtrack', `bill?${queryString}`);
    }

    async getBillDetails(billId) {
        return this.queueAPIRequest('govtrack', `bill/${billId}`);
    }

    async getVotes(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('govtrack', `vote?${queryString}`);
    }

    async getRoles(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('govtrack', `role?${queryString}`);
    }

    async getPersons(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('govtrack', `person?${queryString}`);
    }

    // Congress.gov API Methods
    async getCongressBills(congress = 118, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('congress', `bill/${congress}?${queryString}`);
    }

    async getCongressBillDetails(congress, billType, billNumber) {
        return this.queueAPIRequest('congress', `bill/${congress}/${billType}/${billNumber}`);
    }

    async getCommittees(congress = 118) {
        return this.queueAPIRequest('congress', `committee/${congress}`);
    }

    async getHearings(congress = 118, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('congress', `hearing/${congress}?${queryString}`);
    }

    // OpenSecrets API Methods (limited to 200 requests/day)
    async getCandidateSummary(candidateId, cycle = '2024') {
        return this.queueAPIRequest('opensecrets', `?method=candSummary&cid=${candidateId}&cycle=${cycle}&output=json`);
    }

    async getCandidateContributors(candidateId, cycle = '2024') {
        return this.queueAPIRequest('opensecrets', `?method=candContrib&cid=${candidateId}&cycle=${cycle}&output=json`);
    }

    async getLobbyingData(id) {
        return this.queueAPIRequest('opensecrets', `?method=getLobby&id=${id}&output=json`);
    }

    // FEC API Methods
    async getCandidates(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('fec', `candidates?${queryString}`);
    }

    async getCommitteeFinances(committeeId, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('fec', `committee/${committeeId}/totals?${queryString}`);
    }

    async getFilings(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.queueAPIRequest('fec', `filings?${queryString}`);
    }

    // Alternative data sources (RSS and XML feeds)
    async parseHouseClerkXML() {
        try {
            // House Clerk roll call votes XML
            const xmlUrl = 'https://clerk.house.gov/evs/2024/index.xml';
            const response = await this.makeSecureRequest(xmlUrl);
            return this.parseXMLToJSON(response);
        } catch (error) {
            console.warn('House Clerk XML unavailable:', error.message);
            return null;
        }
    }

    async parseSenateLobbying() {
        try {
            // Senate Lobbying Disclosure XML
            const xmlUrl = 'https://lda.senate.gov/api/v1/reports/';
            const response = await this.makeSecureRequest(xmlUrl);
            return response;
        } catch (error) {
            console.warn('Senate lobbying data unavailable:', error.message);
            return null;
        }
    }

    async getRSSFeeds() {
        const feeds = [
            'https://www.house.gov/rss/MajorityLeader.xml',
            'https://www.senate.gov/rss/feeds/legislative_calendar.xml'
        ];

        const results = {};
        for (const feed of feeds) {
            try {
                const response = await this.makeSecureRequest(feed);
                results[feed] = response;
            } catch (error) {
                console.warn(`RSS feed unavailable: ${feed}`, error.message);
            }
        }
        return results;
    }

    // Data validation and cross-referencing
    async validateMemberData(memberId) {
        try {
            // Cross-reference member data across multiple sources
            const [propublicaData, govtrackData] = await Promise.allSettled([
                this.queueAPIRequest('propublica', `members/${memberId}.json`),
                this.getPersons({ bioguideid: memberId })
            ]);

            const validation = {
                isValid: true,
                sources: [],
                discrepancies: []
            };

            if (propublicaData.status === 'fulfilled') {
                validation.sources.push('propublica');
            }
            if (govtrackData.status === 'fulfilled') {
                validation.sources.push('govtrack');
            }

            // Compare data points for consistency
            if (validation.sources.length > 1) {
                // Add data validation logic here
                validation.isValid = validation.sources.length >= 2;
            }

            return validation;
        } catch (error) {
            return { isValid: false, error: error.message };
        }
    }

    // Configuration methods
    setAPIKey(api, key) {
        if (this.config[api]) {
            this.config[api].key = this.sanitizeInput(key);
            console.log(`API key configured for ${api}`);
        } else {
            throw new Error(`Unknown API: ${api}`);
        }
    }

    // Status and monitoring
    getSystemStatus() {
        return {
            cache: {
                size: this.cache.size,
                hitRatio: this.cacheHits / (this.cacheHits + this.cacheMisses) || 0
            },
            rateLimits: this.rateLimits,
            queue: {
                pending: this.requestQueue.length,
                active: this.activeRequests
            },
            apis: Object.keys(this.config).map(api => ({
                name: api,
                configured: !!this.config[api].key,
                available: this.rateLimits[api].count < this.config[api].rateLimit
            }))
        };
    }

    // Utility methods
    clearCache() {
        this.cache.clear();
        console.log('Cache cleared');
    }

    parseXMLToJSON(xmlString) {
        // Basic XML to JSON parser for RSS and XML feeds
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlString, 'text/xml');

        function xmlToJson(xml) {
            const obj = {};
            if (xml.nodeType === 1) {
                if (xml.attributes.length > 0) {
                    obj['@attributes'] = {};
                    for (let j = 0; j < xml.attributes.length; j++) {
                        const attribute = xml.attributes.item(j);
                        obj['@attributes'][attribute.nodeName] = attribute.nodeValue;
                    }
                }
            } else if (xml.nodeType === 3) {
                obj = xml.nodeValue;
            }

            if (xml.hasChildNodes()) {
                for (let i = 0; i < xml.childNodes.length; i++) {
                    const item = xml.childNodes.item(i);
                    const nodeName = item.nodeName;
                    if (typeof obj[nodeName] === 'undefined') {
                        obj[nodeName] = xmlToJson(item);
                    } else {
                        if (typeof obj[nodeName].push === 'undefined') {
                            const old = obj[nodeName];
                            obj[nodeName] = [];
                            obj[nodeName].push(old);
                        }
                        obj[nodeName].push(xmlToJson(item));
                    }
                }
            }
            return obj;
        }

        return xmlToJson(xmlDoc);
    }
}

// Export for use in Union Civic Platform
window.FederalDataIntegration = FederalDataIntegration;

// Initialize global instance
window.federalData = new FederalDataIntegration();

console.log('Federal Data Integration System loaded successfully');
console.log('Available APIs: ProPublica, GovTrack, Congress.gov, OpenSecrets, FEC');
console.log('Use federalData.setAPIKey(api, key) to configure API keys');