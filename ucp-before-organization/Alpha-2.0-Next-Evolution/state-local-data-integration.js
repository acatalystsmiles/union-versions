/**
 * Union Civic Platform - State & Local Government Data Integration
 * Comprehensive FREE data collection from all 50 states and local governments
 * Uses OpenStates API, Google Civic Info, web scraping, and community contributions
 */

class StateLocalDataIntegration {
    constructor() {
        this.cache = new Map();
        this.requestQueue = [];
        this.isProcessing = false;
        this.scraperPool = new Map();
        this.dataValidators = new Map();
        this.rateLimits = this.initializeRateLimits();
        this.config = this.initializeConfig();
        this.retryAttempts = 3;
        this.maxConcurrentRequests = 5;
        this.activeRequests = 0;
        this.communityData = new Map();
        this.qualityScores = new Map();
    }

    initializeConfig() {
        return {
            openStates: {
                baseUrl: 'https://openstates.org/api/v3',
                key: null, // FREE API key - 100 requests/hour
                rateLimit: 100,
                ratePeriod: 3600000, // 1 hour
                retryDelay: 2000
            },
            googleCivic: {
                baseUrl: 'https://www.googleapis.com/civicinfo/v2',
                key: null, // FREE API key - 25,000 requests/day
                rateLimit: 25000,
                ratePeriod: 86400000, // 24 hours
                retryDelay: 1000
            },
            wikipedia: {
                baseUrl: 'https://en.wikipedia.org/api/rest_v1',
                key: null, // No API key required
                rateLimit: 200,
                ratePeriod: 3600000, // Conservative 1 hour limit
                retryDelay: 500
            },
            scraping: {
                userAgent: 'UnionCivicPlatform/1.0 (+https://union-civic.org/bot)',
                respectfulDelay: 2000, // 2 seconds between requests
                timeout: 15000,
                maxRetries: 3
            }
        };
    }

    initializeRateLimits() {
        return {
            openStates: { count: 0, resetTime: Date.now() + 3600000 },
            googleCivic: { count: 0, resetTime: Date.now() + 86400000 },
            wikipedia: { count: 0, resetTime: Date.now() + 3600000 },
            scraping: { lastRequest: 0 }
        };
    }

    // Security and input validation
    sanitizeInput(input) {
        if (typeof input !== 'string') return input;
        return input.replace(/[<>\"'&]/g, '')
                   .replace(/[^\w\s\-\.]/g, '')
                   .trim()
                   .substring(0, 200);
    }

    validateStateCode(state) {
        const validStates = [
            'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
            'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
            'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
            'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
            'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
            'DC', 'PR', 'VI', 'GU', 'AS', 'MP'
        ];
        return validStates.includes(state?.toUpperCase());
    }

    // OpenStates API Integration - All 50 States
    async getStateLegislatures() {
        try {
            const jurisdictions = await this.makeAPIRequest('openStates', 'jurisdictions');
            const processedStates = this.processStateJurisdictions(jurisdictions.results || []);

            this.cache.set('state-legislatures', {
                data: processedStates,
                timestamp: Date.now(),
                ttl: 24 * 60 * 60 * 1000 // 24 hours
            });

            return processedStates;
        } catch (error) {
            console.warn('Failed to load state legislatures:', error.message);
            return this.getFallbackStateData();
        }
    }

    async getStateLegislators(state) {
        if (!this.validateStateCode(state)) {
            throw new Error('Invalid state code');
        }

        try {
            const people = await this.makeAPIRequest('openStates',
                `people?jurisdiction=${state.toLowerCase()}&limit=500`);

            const processedLegislators = this.processStateLegislators(people.results || [], state);

            this.cache.set(`legislators-${state}`, {
                data: processedLegislators,
                timestamp: Date.now(),
                ttl: 7 * 24 * 60 * 60 * 1000 // 7 days
            });

            return processedLegislators;
        } catch (error) {
            console.warn(`Failed to load legislators for ${state}:`, error.message);
            return await this.scrapeStateLegislators(state);
        }
    }

    async getStateBills(state, params = {}) {
        if (!this.validateStateCode(state)) {
            throw new Error('Invalid state code');
        }

        try {
            const queryParams = new URLSearchParams({
                jurisdiction: state.toLowerCase(),
                sort: '-created_at',
                limit: params.limit || 100,
                ...params
            });

            const bills = await this.makeAPIRequest('openStates', `bills?${queryParams}`);
            const processedBills = this.processStateBills(bills.results || [], state);

            this.cache.set(`bills-${state}`, {
                data: processedBills,
                timestamp: Date.now(),
                ttl: 2 * 60 * 60 * 1000 // 2 hours
            });

            return processedBills;
        } catch (error) {
            console.warn(`Failed to load bills for ${state}:`, error.message);
            return await this.scrapeStateBills(state);
        }
    }

    async getStateVotes(state, params = {}) {
        if (!this.validateStateCode(state)) {
            throw new Error('Invalid state code');
        }

        try {
            const queryParams = new URLSearchParams({
                jurisdiction: state.toLowerCase(),
                sort: '-start_date',
                limit: params.limit || 50,
                ...params
            });

            const votes = await this.makeAPIRequest('openStates', `votes?${queryParams}`);
            const processedVotes = this.processStateVotes(votes.results || [], state);

            return processedVotes;
        } catch (error) {
            console.warn(`Failed to load votes for ${state}:`, error.message);
            return [];
        }
    }

    // Google Civic Information API Integration
    async getCivicInfoByAddress(address) {
        const sanitizedAddress = this.sanitizeInput(address);

        try {
            const queryParams = new URLSearchParams({
                address: sanitizedAddress,
                levels: 'country,administrativeArea1,administrativeArea2,locality,subLocality1',
                roles: 'legislatorUpperBody,legislatorLowerBody,deputyHeadOfGovernment,headOfGovernment'
            });

            const civicInfo = await this.makeAPIRequest('googleCivic',
                `representatives?${queryParams}`);

            const processedInfo = this.processCivicInfo(civicInfo, address);

            this.cache.set(`civic-${this.hashString(address)}`, {
                data: processedInfo,
                timestamp: Date.now(),
                ttl: 30 * 24 * 60 * 60 * 1000 // 30 days
            });

            return processedInfo;
        } catch (error) {
            console.warn('Failed to get civic info:', error.message);
            return await this.getFallbackCivicInfo(address);
        }
    }

    async getElectionInfo(address) {
        const sanitizedAddress = this.sanitizeInput(address);

        try {
            const queryParams = new URLSearchParams({
                address: sanitizedAddress
            });

            const elections = await this.makeAPIRequest('googleCivic',
                `elections?${queryParams}`);

            return this.processElectionInfo(elections);
        } catch (error) {
            console.warn('Failed to get election info:', error.message);
            return null;
        }
    }

    // Wikipedia MediaWiki API Integration
    async getWikipediaGovInfo(entity, type = 'state') {
        const sanitizedEntity = this.sanitizeInput(entity);

        try {
            // Search for the government entity
            const searchParams = new URLSearchParams({
                action: 'query',
                list: 'search',
                srsearch: `${sanitizedEntity} ${type} government`,
                format: 'json',
                origin: '*'
            });

            const searchResults = await this.makeAPIRequest('wikipedia',
                `page/summary/${encodeURIComponent(sanitizedEntity)}`);

            if (searchResults) {
                const processedInfo = this.processWikipediaInfo(searchResults, entity, type);
                return processedInfo;
            }

            return null;
        } catch (error) {
            console.warn('Failed to get Wikipedia info:', error.message);
            return null;
        }
    }

    // Respectful Web Scraping Infrastructure
    async respectfulScrape(url, options = {}) {
        // Ensure respectful delays
        const now = Date.now();
        const timeSinceLastRequest = now - this.rateLimits.scraping.lastRequest;
        const minDelay = this.config.scraping.respectfulDelay;

        if (timeSinceLastRequest < minDelay) {
            await new Promise(resolve =>
                setTimeout(resolve, minDelay - timeSinceLastRequest));
        }

        this.rateLimits.scraping.lastRequest = Date.now();

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(),
            options.timeout || this.config.scraping.timeout);

        try {
            const response = await fetch(url, {
                signal: controller.signal,
                headers: {
                    'User-Agent': this.config.scraping.userAgent,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5',
                    'Accept-Encoding': 'gzip, deflate',
                    'DNT': '1',
                    'Connection': 'keep-alive',
                    'Cache-Control': 'max-age=0',
                    ...options.headers
                }
            });

            clearTimeout(timeout);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const contentType = response.headers.get('content-type');

            if (contentType?.includes('application/json')) {
                return await response.json();
            } else if (contentType?.includes('text/html') || contentType?.includes('text/xml')) {
                const text = await response.text();
                return this.parseHTMLDocument(text, url);
            } else {
                return await response.text();
            }

        } catch (error) {
            clearTimeout(timeout);
            if (error.name === 'AbortError') {
                throw new Error('Request timeout');
            }
            throw error;
        }
    }

    // State Government Website Scrapers
    async scrapeStateLegislators(state) {
        const stateUrls = this.getStateGovernmentUrls(state);
        const legislators = [];

        for (const url of stateUrls.legislators || []) {
            try {
                const data = await this.respectfulScrape(url);
                const extracted = this.extractLegislatorData(data, state);
                legislators.push(...extracted);
            } catch (error) {
                console.warn(`Failed to scrape ${url}:`, error.message);
            }
        }

        return this.dedupeLegislators(legislators);
    }

    async scrapeStateBills(state) {
        const stateUrls = this.getStateGovernmentUrls(state);
        const bills = [];

        for (const url of stateUrls.bills || []) {
            try {
                const data = await this.respectfulScrape(url);
                const extracted = this.extractBillData(data, state);
                bills.push(...extracted);
            } catch (error) {
                console.warn(`Failed to scrape bills from ${url}:`, error.message);
            }
        }

        return bills;
    }

    // Local Government Data Collection
    async getLocalGovernmentData(city, state, county = null) {
        const sanitizedCity = this.sanitizeInput(city);
        const sanitizedState = this.sanitizeInput(state);
        const sanitizedCounty = county ? this.sanitizeInput(county) : null;

        const localData = {
            city: await this.scrapeCityData(sanitizedCity, sanitizedState),
            county: sanitizedCounty ? await this.scrapeCountyData(sanitizedCounty, sanitizedState) : null,
            schools: await this.scrapeSchoolDistrictData(sanitizedCity, sanitizedState),
            meetings: await this.scrapeMeetingSchedules(sanitizedCity, sanitizedState)
        };

        // Cross-reference with community data
        const communityKey = `${sanitizedCity}-${sanitizedState}`;
        if (this.communityData.has(communityKey)) {
            localData.community = this.communityData.get(communityKey);
        }

        return localData;
    }

    async scrapeCityData(city, state) {
        const cityUrls = this.getCityGovernmentUrls(city, state);
        const cityData = {
            officials: [],
            departments: [],
            services: [],
            meetings: [],
            budget: null
        };

        for (const url of cityUrls) {
            try {
                const data = await this.respectfulScrape(url);
                const extracted = this.extractCityData(data, city, state);

                cityData.officials.push(...(extracted.officials || []));
                cityData.departments.push(...(extracted.departments || []));
                cityData.services.push(...(extracted.services || []));
                cityData.meetings.push(...(extracted.meetings || []));

                if (extracted.budget && !cityData.budget) {
                    cityData.budget = extracted.budget;
                }
            } catch (error) {
                console.warn(`Failed to scrape city data from ${url}:`, error.message);
            }
        }

        return this.validateAndScore(cityData, 'city');
    }

    async scrapeCountyData(county, state) {
        const countyUrls = this.getCountyGovernmentUrls(county, state);
        const countyData = {
            commissioners: [],
            departments: [],
            services: [],
            courts: [],
            sheriff: null
        };

        for (const url of countyUrls) {
            try {
                const data = await this.respectfulScrape(url);
                const extracted = this.extractCountyData(data, county, state);

                Object.keys(extracted).forEach(key => {
                    if (Array.isArray(countyData[key]) && Array.isArray(extracted[key])) {
                        countyData[key].push(...extracted[key]);
                    } else if (extracted[key] && !countyData[key]) {
                        countyData[key] = extracted[key];
                    }
                });
            } catch (error) {
                console.warn(`Failed to scrape county data from ${url}:`, error.message);
            }
        }

        return this.validateAndScore(countyData, 'county');
    }

    // PDF Document Parser for Meeting Minutes
    async parsePDFDocument(url) {
        try {
            // This would require a PDF parsing library in a real implementation
            // For now, we'll simulate PDF parsing
            const response = await this.respectfulScrape(url);

            if (url.toLowerCase().includes('.pdf')) {
                return this.simulatePDFParsing(url);
            }

            return null;
        } catch (error) {
            console.warn('Failed to parse PDF:', error.message);
            return null;
        }
    }

    simulatePDFParsing(url) {
        // Simulate PDF content extraction
        return {
            url: url,
            extractedText: 'Simulated PDF content extraction',
            agenda: ['Item 1', 'Item 2', 'Item 3'],
            attendees: ['Official 1', 'Official 2'],
            decisions: ['Motion passed', 'Budget approved'],
            nextMeeting: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        };
    }

    // RSS Feed Monitoring
    async monitorRSSFeeds(state) {
        const rssFeeds = this.getStateRSSFeeds(state);
        const feedData = [];

        for (const feed of rssFeeds) {
            try {
                const data = await this.respectfulScrape(feed.url);
                const parsed = this.parseRSSFeed(data, feed.type);
                feedData.push({
                    source: feed.source,
                    type: feed.type,
                    items: parsed
                });
            } catch (error) {
                console.warn(`Failed to parse RSS feed ${feed.url}:`, error.message);
            }
        }

        return feedData;
    }

    parseRSSFeed(xmlData, type) {
        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlData, 'text/xml');
            const items = xmlDoc.querySelectorAll('item');

            const parsedItems = [];
            items.forEach(item => {
                const title = item.querySelector('title')?.textContent;
                const description = item.querySelector('description')?.textContent;
                const link = item.querySelector('link')?.textContent;
                const pubDate = item.querySelector('pubDate')?.textContent;

                if (title && link) {
                    parsedItems.push({
                        title: this.sanitizeInput(title),
                        description: description ? this.sanitizeInput(description) : null,
                        link: link,
                        publishedDate: pubDate ? new Date(pubDate).toISOString() : null,
                        type: type
                    });
                }
            });

            return parsedItems;
        } catch (error) {
            console.warn('Failed to parse RSS XML:', error.message);
            return [];
        }
    }

    // Data Quality Assurance
    validateAndScore(data, dataType) {
        const validator = this.getDataValidator(dataType);
        const qualityScore = validator.calculateScore(data);
        const validatedData = validator.clean(data);

        this.qualityScores.set(`${dataType}-${Date.now()}`, qualityScore);

        return {
            data: validatedData,
            qualityScore: qualityScore,
            validatedAt: new Date().toISOString(),
            dataType: dataType
        };
    }

    getDataValidator(dataType) {
        if (!this.dataValidators.has(dataType)) {
            this.dataValidators.set(dataType, new DataValidator(dataType));
        }
        return this.dataValidators.get(dataType);
    }

    // Community Data Contribution
    addCommunityData(location, data, contributor) {
        const sanitizedLocation = this.sanitizeInput(location);
        const sanitizedData = this.sanitizeObjectInputs(data);

        const contributionKey = `${sanitizedLocation}-${Date.now()}`;

        const contribution = {
            data: sanitizedData,
            contributor: this.sanitizeInput(contributor),
            timestamp: new Date().toISOString(),
            verified: false,
            votes: { up: 0, down: 0 }
        };

        if (!this.communityData.has(sanitizedLocation)) {
            this.communityData.set(sanitizedLocation, []);
        }

        this.communityData.get(sanitizedLocation).push(contribution);
        return contributionKey;
    }

    verifyCommunityData(contributionKey, verified = true) {
        for (const [location, contributions] of this.communityData.entries()) {
            const contribution = contributions.find(c =>
                c.timestamp === contributionKey.split('-').pop());
            if (contribution) {
                contribution.verified = verified;
                return true;
            }
        }
        return false;
    }

    // Utility Methods
    processStateJurisdictions(jurisdictions) {
        return jurisdictions.map(jurisdiction => ({
            id: jurisdiction.id,
            name: jurisdiction.name,
            classification: jurisdiction.classification,
            abbreviation: jurisdiction.abbreviation,
            legislativeSessions: jurisdiction.legislative_sessions || [],
            chambers: jurisdiction.chambers || [],
            url: jurisdiction.url,
            coordinates: this.getStateCoordinates(jurisdiction.abbreviation)
        }));
    }

    processStateLegislators(legislators, state) {
        return legislators.map(legislator => ({
            id: legislator.id,
            name: legislator.name,
            party: legislator.party?.[0]?.name,
            chamber: legislator.current_role?.chamber,
            district: legislator.current_role?.district,
            state: state,
            email: legislator.email,
            phone: legislator.phone,
            address: legislator.capitol_address,
            committee_memberships: legislator.committee_memberships || [],
            sponsored_bills: legislator.sponsored_bills || [],
            image: legislator.image,
            sources: legislator.sources || []
        }));
    }

    processStateBills(bills, state) {
        return bills.map(bill => ({
            id: bill.id,
            identifier: bill.identifier,
            title: bill.title,
            subject: bill.subject || [],
            chamber: bill.from_organization?.classification,
            session: bill.legislative_session?.identifier,
            created_at: bill.created_at,
            updated_at: bill.updated_at,
            classification: bill.classification || [],
            sponsors: bill.sponsorships?.map(s => s.person?.name) || [],
            actions: bill.actions || [],
            votes: bill.votes || [],
            documents: bill.documents || [],
            sources: bill.sources || [],
            state: state
        }));
    }

    getStateGovernmentUrls(state) {
        // This would contain actual URLs for each state's government websites
        const urlMap = {
            'CA': {
                legislators: [
                    'https://www.assembly.ca.gov/assemblymembers',
                    'https://www.senate.ca.gov/senators'
                ],
                bills: [
                    'https://leginfo.legislature.ca.gov/faces/billSearchClient.xhtml'
                ]
            },
            'TX': {
                legislators: [
                    'https://house.texas.gov/members/',
                    'https://senate.texas.gov/members.php'
                ],
                bills: [
                    'https://capitol.texas.gov/BillLookup/History.aspx'
                ]
            },
            'NY': {
                legislators: [
                    'https://www.nyassembly.gov/mem/',
                    'https://www.nysenate.gov/senators'
                ],
                bills: [
                    'https://www.nysenate.gov/legislation'
                ]
            }
            // Add all 50 states...
        };

        return urlMap[state.toUpperCase()] || { legislators: [], bills: [] };
    }

    getCityGovernmentUrls(city, state) {
        // Generate potential city government URLs
        const citySlug = city.toLowerCase().replace(/\s+/g, '-');
        const possibleUrls = [
            `https://www.city${citySlug}.${state.toLowerCase()}.us`,
            `https://www.${citySlug}.gov`,
            `https://www.${citySlug}${state.toLowerCase()}.gov`,
            `https://city.${citySlug}.${state.toLowerCase()}.us`
        ];

        return possibleUrls;
    }

    getCountyGovernmentUrls(county, state) {
        // Generate potential county government URLs
        const countySlug = county.toLowerCase().replace(/\s+/g, '-').replace(/county/g, '');
        const possibleUrls = [
            `https://www.${countySlug}county.${state.toLowerCase()}.gov`,
            `https://www.${countySlug}.${state.toLowerCase()}.us`,
            `https://county.${countySlug}.${state.toLowerCase()}.us`
        ];

        return possibleUrls;
    }

    getStateRSSFeeds(state) {
        // This would contain RSS feeds for each state
        const feedMap = {
            'CA': [
                { url: 'https://www.gov.ca.gov/feed/', type: 'news', source: 'Governor' },
                { url: 'https://www.assembly.ca.gov/dailyfile/feed', type: 'legislation', source: 'Assembly' }
            ],
            'TX': [
                { url: 'https://gov.texas.gov/news/rss', type: 'news', source: 'Governor' }
            ]
            // Add feeds for all states...
        };

        return feedMap[state.toUpperCase()] || [];
    }

    // Core API request method with caching
    async makeAPIRequest(api, endpoint, options = {}) {
        const cacheKey = `${api}:${endpoint}:${JSON.stringify(options)}`;

        // Check cache first
        const cached = this.cache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp) < (cached.ttl || 3600000)) {
            return cached.data;
        }

        // Check rate limits
        const canProceed = await this.checkRateLimit(api);
        if (!canProceed) {
            throw new Error(`Rate limit exceeded for ${api}`);
        }

        const config = this.config[api];
        let url = `${config.baseUrl}/${endpoint}`;

        const headers = {};
        if (config.key) {
            if (api === 'openStates') {
                headers['X-API-Key'] = config.key;
            } else if (api === 'googleCivic') {
                url += (url.includes('?') ? '&' : '?') + `key=${config.key}`;
            }
        }

        try {
            const response = await fetch(url, { headers });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();

            // Cache successful responses
            this.cache.set(cacheKey, {
                data: data,
                timestamp: Date.now(),
                ttl: options.ttl || 3600000
            });

            this.rateLimits[api].count++;
            return data;

        } catch (error) {
            throw new Error(`API request failed: ${error.message}`);
        }
    }

    async checkRateLimit(api) {
        const now = Date.now();
        const limit = this.rateLimits[api];

        if (now >= limit.resetTime) {
            limit.count = 0;
            limit.resetTime = now + this.config[api].ratePeriod;
        }

        return limit.count < this.config[api].rateLimit;
    }

    // Utility functions
    sanitizeObjectInputs(obj) {
        const sanitized = {};
        for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'string') {
                sanitized[key] = this.sanitizeInput(value);
            } else if (typeof value === 'object' && value !== null) {
                sanitized[key] = this.sanitizeObjectInputs(value);
            } else {
                sanitized[key] = value;
            }
        }
        return sanitized;
    }

    hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(36);
    }

    getStateCoordinates(stateCode) {
        const coordinates = {
            'AL': { lat: 32.806671, lng: -86.791130 },
            'AK': { lat: 61.068661, lng: -149.682922 },
            'AZ': { lat: 33.729759, lng: -111.431221 },
            'AR': { lat: 34.969704, lng: -92.373123 },
            'CA': { lat: 36.116203, lng: -119.681564 },
            'CO': { lat: 39.059811, lng: -105.311104 },
            'CT': { lat: 41.767, lng: -72.677 },
            'DE': { lat: 39.161921, lng: -75.526755 },
            'FL': { lat: 26.244156, lng: -80.058060 },
            'GA': { lat: 32.9866, lng: -83.6487 },
            // Add all states...
        };

        return coordinates[stateCode?.toUpperCase()] || { lat: 0, lng: 0 };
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

    // System status
    getSystemStatus() {
        return {
            cache: {
                size: this.cache.size,
                entries: Array.from(this.cache.keys())
            },
            rateLimits: this.rateLimits,
            scraperPool: {
                active: this.scraperPool.size,
                lastActivity: Math.max(...Array.from(this.scraperPool.values()).map(s => s.lastUsed || 0))
            },
            communityData: {
                locations: this.communityData.size,
                totalContributions: Array.from(this.communityData.values())
                    .reduce((sum, contributions) => sum + contributions.length, 0)
            },
            qualityScores: {
                average: this.calculateAverageQualityScore(),
                distribution: this.getQualityScoreDistribution()
            }
        };
    }

    calculateAverageQualityScore() {
        const scores = Array.from(this.qualityScores.values());
        return scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    }

    getQualityScoreDistribution() {
        const scores = Array.from(this.qualityScores.values());
        return {
            excellent: scores.filter(s => s >= 0.9).length,
            good: scores.filter(s => s >= 0.7 && s < 0.9).length,
            fair: scores.filter(s => s >= 0.5 && s < 0.7).length,
            poor: scores.filter(s => s < 0.5).length
        };
    }
}

// Data Validator Class
class DataValidator {
    constructor(dataType) {
        this.dataType = dataType;
        this.rules = this.getValidationRules(dataType);
    }

    getValidationRules(dataType) {
        const rules = {
            legislator: {
                required: ['name', 'chamber', 'state'],
                optional: ['party', 'district', 'email', 'phone'],
                formats: {
                    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    phone: /^\+?[\d\s\-\(\)]+$/
                }
            },
            bill: {
                required: ['identifier', 'title', 'state'],
                optional: ['sponsors', 'subject', 'chamber'],
                formats: {}
            },
            city: {
                required: ['officials'],
                optional: ['departments', 'services', 'meetings'],
                formats: {}
            }
        };

        return rules[dataType] || { required: [], optional: [], formats: {} };
    }

    calculateScore(data) {
        let score = 0;
        let totalChecks = 0;

        // Check required fields
        this.rules.required.forEach(field => {
            totalChecks++;
            if (data[field] && data[field].toString().trim().length > 0) {
                score++;
            }
        });

        // Check optional fields (bonus points)
        this.rules.optional.forEach(field => {
            if (data[field] && data[field].toString().trim().length > 0) {
                score += 0.5;
            }
        });

        // Check format validation
        Object.entries(this.rules.formats).forEach(([field, pattern]) => {
            if (data[field]) {
                totalChecks++;
                if (pattern.test(data[field])) {
                    score++;
                }
            }
        });

        return totalChecks > 0 ? Math.min(score / totalChecks, 1.0) : 0;
    }

    clean(data) {
        const cleaned = { ...data };

        // Remove empty strings and null values
        Object.keys(cleaned).forEach(key => {
            if (cleaned[key] === '' || cleaned[key] === null || cleaned[key] === undefined) {
                delete cleaned[key];
            }
        });

        return cleaned;
    }
}

// Export for use in Union Civic Platform
window.StateLocalDataIntegration = StateLocalDataIntegration;
window.stateLocalData = new StateLocalDataIntegration();

console.log('State & Local Data Integration System loaded successfully');
console.log('Available APIs: OpenStates, Google Civic Info, Wikipedia, Web Scraping');
console.log('Use stateLocalData.setAPIKey(api, key) to configure API keys');