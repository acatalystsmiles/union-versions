/**
 * Ethical Web Scraping System for Union Civic Platform
 * Implements respectful, compliant, and robust data collection from government websites
 * Prioritizes transparency, legality, and civic benefit while respecting website owners
 */

class EthicalWebScrapingSystem {
    constructor() {
        this.scrapers = new Map();
        this.rateLimiters = new Map();
        this.robotsCache = new Map();
        this.siteStructures = new Map();
        this.scrapingQueues = new Map();
        this.healthMonitors = new Map();

        this.config = {
            // Ethical guidelines and compliance
            ethics: {
                respectRobotsTxt: true,
                minDelayBetweenRequests: 2000,     // 2 seconds minimum
                maxConcurrentRequests: 1,          // Only 1 request at a time per domain
                maxRequestsPerHour: 100,           // Conservative rate limit
                maxRequestsPerDay: 1000,           // Daily limit per domain
                respectCrawlDelay: true,           // Honor Crawl-delay directive
                identifyAsBot: true,               // Always identify as bot in User-Agent
                respectNoIndex: true,              // Don't scrape pages with noindex
                honorTakedownRequests: true        // Process takedown requests immediately
            },

            // User agent identification
            userAgent: {
                name: 'UnionCivicBot',
                version: '1.0',
                purpose: 'civic-transparency',
                contact: 'scraping@unioncivic.org',
                website: 'https://unioncivic.org/scraping-policy',
                full: 'UnionCivicBot/1.0 (+https://unioncivic.org/scraping-policy; scraping@unioncivic.org) Purpose: Civic Transparency'
            },

            // Request configuration
            requestConfig: {
                timeout: 30000,                    // 30 second timeout
                maxRetries: 3,                     // Maximum retry attempts
                retryDelay: 5000,                  // Base retry delay (5 seconds)
                retryBackoff: 'exponential',       // Exponential backoff strategy
                followRedirects: true,             // Follow redirects
                maxRedirects: 5,                   // Maximum redirect depth
                validateSSL: true,                 // Validate SSL certificates
                compression: true                  // Accept gzip compression
            },

            // Site-specific configurations
            siteTypes: {
                city_government: {
                    commonPaths: ['/city-council', '/meetings', '/officials', '/departments'],
                    dataTypes: ['meetings', 'officials', 'documents', 'agendas'],
                    updateFrequency: 'weekly',
                    priority: 'high'
                },
                county_government: {
                    commonPaths: ['/board-meetings', '/commissioners', '/departments'],
                    dataTypes: ['meetings', 'officials', 'budgets', 'ordinances'],
                    updateFrequency: 'bi-weekly',
                    priority: 'high'
                },
                state_legislature: {
                    commonPaths: ['/legislators', '/bills', '/committees', '/sessions'],
                    dataTypes: ['legislators', 'bills', 'votes', 'committees'],
                    updateFrequency: 'daily',
                    priority: 'critical'
                },
                school_district: {
                    commonPaths: ['/board', '/meetings', '/policies', '/budget'],
                    dataTypes: ['board_members', 'meetings', 'policies', 'financials'],
                    updateFrequency: 'monthly',
                    priority: 'medium'
                }
            },

            // Data validation rules
            validation: {
                minContentLength: 100,             // Minimum content length
                maxContentLength: 10000000,       // Maximum content length (10MB)
                requiredFields: ['url', 'timestamp', 'content'],
                contentTypes: ['text/html', 'application/pdf', 'text/plain'],
                encoding: 'utf-8'
            },

            // Storage configuration
            storage: {
                rawDataRetention: '1 year',        // Keep raw scraped data for 1 year
                processedDataRetention: 'permanent', // Keep processed data permanently
                compressionEnabled: true,          // Compress stored data
                encryptionEnabled: false,          // Don't encrypt (public data)
                backupFrequency: 'daily'          // Daily backups
            }
        };

        this.initializeSystem();
    }

    async initializeSystem() {
        await this.loadEthicsGuidelines();
        await this.initializeRateLimiters();
        await this.setupHealthMonitoring();
        await this.loadSiteStructures();
        this.startPeriodicTasks();
        console.log('Ethical Web Scraping System initialized');
    }

    // Ethics and Compliance Framework
    async loadEthicsGuidelines() {
        const guidelines = {
            legalCompliance: {
                respectCopyright: true,
                respectTermsOfService: true,
                respectPrivacyPolicies: true,
                noPersonalDataCollection: true,
                publicDataOnly: true
            },

            technicalEthics: {
                respectServerResources: true,
                minimizeServerLoad: true,
                respectBandwidthLimits: true,
                gracefulErrorHandling: true,
                transparentIdentification: true
            },

            civicPurpose: {
                transparencyGoals: true,
                publicBenefit: true,
                nonCommercialUse: true,
                dataSharing: true,
                communityService: true
            },

            responsiveness: {
                honorTakedownRequests: true,
                respondToComplaints: true,
                provideClearContact: true,
                explainPurpose: true,
                offerOptOut: true
            }
        };

        // Validate all scrapers against these guidelines
        await this.validateScrapersAgainstGuidelines(guidelines);
        return guidelines;
    }

    async checkRobotsTxt(domain) {
        const cacheKey = `robots_${domain}`;

        // Check cache first
        if (this.robotsCache.has(cacheKey)) {
            const cached = this.robotsCache.get(cacheKey);
            if (Date.now() - cached.timestamp < 24 * 60 * 60 * 1000) { // 24 hours
                return cached.data;
            }
        }

        try {
            const robotsUrl = `https://${domain}/robots.txt`;
            const response = await this.makeRequest(robotsUrl, { respectRobots: false });

            if (response.status === 200) {
                const robotsText = await response.text();
                const parsed = this.parseRobotsTxt(robotsText);

                // Cache the result
                this.robotsCache.set(cacheKey, {
                    data: parsed,
                    timestamp: Date.now()
                });

                return parsed;
            }
        } catch (error) {
            console.warn(`Failed to fetch robots.txt for ${domain}:`, error.message);
        }

        // Default permissive robots.txt if not found
        return {
            userAgent: '*',
            disallow: [],
            allow: ['*'],
            crawlDelay: this.config.ethics.minDelayBetweenRequests / 1000,
            sitemaps: []
        };
    }

    parseRobotsTxt(robotsText) {
        const lines = robotsText.split('\n');
        const rules = {
            userAgent: '*',
            disallow: [],
            allow: [],
            crawlDelay: null,
            sitemaps: []
        };

        let currentUserAgent = '*';
        let relevantSection = false;

        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('#') || !trimmed) continue;

            const [directive, value] = trimmed.split(':').map(s => s.trim());

            switch (directive.toLowerCase()) {
                case 'user-agent':
                    currentUserAgent = value;
                    relevantSection = value === '*' ||
                                    value.toLowerCase().includes('unioncivicbot') ||
                                    value === this.config.userAgent.name.toLowerCase();
                    break;

                case 'disallow':
                    if (relevantSection) {
                        rules.disallow.push(value);
                    }
                    break;

                case 'allow':
                    if (relevantSection) {
                        rules.allow.push(value);
                    }
                    break;

                case 'crawl-delay':
                    if (relevantSection) {
                        rules.crawlDelay = parseInt(value);
                    }
                    break;

                case 'sitemap':
                    rules.sitemaps.push(value);
                    break;
            }
        }

        return rules;
    }

    async isPathAllowed(url) {
        const urlObj = new URL(url);
        const domain = urlObj.hostname;
        const path = urlObj.pathname;

        const robots = await this.checkRobotsTxt(domain);

        // Check disallow rules
        for (const disallowPath of robots.disallow) {
            if (disallowPath === '') continue; // Empty disallow means allow all

            if (path.startsWith(disallowPath) ||
                (disallowPath.endsWith('*') && path.startsWith(disallowPath.slice(0, -1)))) {
                // Check if there's a more specific allow rule
                for (const allowPath of robots.allow) {
                    if (path.startsWith(allowPath)) {
                        return true;
                    }
                }
                return false;
            }
        }

        return true;
    }

    // Rate Limiting and Request Management
    async initializeRateLimiters() {
        const rateLimiters = {
            perDomain: new Map(),
            global: {
                requestCount: 0,
                windowStart: Date.now(),
                windowSize: 60 * 60 * 1000, // 1 hour
                maxRequests: 1000
            }
        };

        this.rateLimiters.set('main', rateLimiters);
        return rateLimiters;
    }

    async checkRateLimit(domain) {
        const rateLimiters = this.rateLimiters.get('main');

        // Check global rate limit
        const now = Date.now();
        if (now - rateLimiters.global.windowStart > rateLimiters.global.windowSize) {
            rateLimiters.global.requestCount = 0;
            rateLimiters.global.windowStart = now;
        }

        if (rateLimiters.global.requestCount >= rateLimiters.global.maxRequests) {
            return {
                allowed: false,
                reason: 'global_rate_limit',
                waitTime: rateLimiters.global.windowSize - (now - rateLimiters.global.windowStart)
            };
        }

        // Check domain-specific rate limit
        if (!rateLimiters.perDomain.has(domain)) {
            rateLimiters.perDomain.set(domain, {
                lastRequest: 0,
                requestCount: 0,
                windowStart: now
            });
        }

        const domainLimiter = rateLimiters.perDomain.get(domain);

        // Check requests per hour for domain
        if (now - domainLimiter.windowStart > 60 * 60 * 1000) {
            domainLimiter.requestCount = 0;
            domainLimiter.windowStart = now;
        }

        if (domainLimiter.requestCount >= this.config.ethics.maxRequestsPerHour) {
            return {
                allowed: false,
                reason: 'domain_hourly_limit',
                waitTime: 60 * 60 * 1000 - (now - domainLimiter.windowStart)
            };
        }

        // Check minimum delay between requests
        const timeSinceLastRequest = now - domainLimiter.lastRequest;
        const minDelay = this.config.ethics.minDelayBetweenRequests;

        if (timeSinceLastRequest < minDelay) {
            return {
                allowed: false,
                reason: 'min_delay_not_met',
                waitTime: minDelay - timeSinceLastRequest
            };
        }

        // Check robots.txt crawl-delay
        const robots = await this.checkRobotsTxt(domain);
        if (robots.crawlDelay) {
            const robotsDelay = robots.crawlDelay * 1000;
            if (timeSinceLastRequest < robotsDelay) {
                return {
                    allowed: false,
                    reason: 'robots_crawl_delay',
                    waitTime: robotsDelay - timeSinceLastRequest
                };
            }
        }

        return { allowed: true };
    }

    async makeRequest(url, options = {}) {
        const urlObj = new URL(url);
        const domain = urlObj.hostname;

        // Check if path is allowed by robots.txt
        if (options.respectRobots !== false) {
            const pathAllowed = await this.isPathAllowed(url);
            if (!pathAllowed) {
                throw new Error(`Path not allowed by robots.txt: ${url}`);
            }
        }

        // Check rate limits
        const rateCheck = await this.checkRateLimit(domain);
        if (!rateCheck.allowed) {
            console.log(`Rate limit hit for ${domain}: ${rateCheck.reason}, waiting ${rateCheck.waitTime}ms`);
            await new Promise(resolve => setTimeout(resolve, rateCheck.waitTime));
        }

        // Update rate limiters
        const rateLimiters = this.rateLimiters.get('main');
        rateLimiters.global.requestCount++;

        const domainLimiter = rateLimiters.perDomain.get(domain);
        domainLimiter.lastRequest = Date.now();
        domainLimiter.requestCount++;

        // Make the request with retries
        return await this.makeRequestWithRetries(url, options);
    }

    async makeRequestWithRetries(url, options = {}) {
        const maxRetries = options.maxRetries || this.config.requestConfig.maxRetries;
        let lastError;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const requestOptions = {
                    method: options.method || 'GET',
                    headers: {
                        'User-Agent': this.config.userAgent.full,
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                        'Accept-Language': 'en-US,en;q=0.5',
                        'Accept-Encoding': 'gzip, deflate',
                        'DNT': '1',
                        'Connection': 'keep-alive',
                        'Upgrade-Insecure-Requests': '1',
                        ...options.headers
                    },
                    timeout: this.config.requestConfig.timeout,
                    redirect: 'follow',
                    ...options
                };

                console.log(`Making request to ${url} (attempt ${attempt + 1}/${maxRetries + 1})`);
                const response = await fetch(url, requestOptions);

                // Log the request for monitoring
                await this.logRequest(url, response.status, attempt);

                if (response.ok) {
                    return response;
                } else if (response.status === 429) {
                    // Rate limited - wait longer
                    const retryAfter = response.headers.get('Retry-After');
                    const waitTime = retryAfter ? parseInt(retryAfter) * 1000 :
                                   this.calculateBackoffDelay(attempt) * 2;

                    console.log(`Rate limited, waiting ${waitTime}ms before retry`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                    continue;
                } else if (response.status >= 500) {
                    // Server error - retry with backoff
                    const waitTime = this.calculateBackoffDelay(attempt);
                    console.log(`Server error ${response.status}, waiting ${waitTime}ms before retry`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                    continue;
                } else {
                    // Client error - don't retry
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

            } catch (error) {
                lastError = error;

                if (attempt < maxRetries) {
                    const waitTime = this.calculateBackoffDelay(attempt);
                    console.log(`Request failed, waiting ${waitTime}ms before retry:`, error.message);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                } else {
                    console.error(`Request failed after ${maxRetries + 1} attempts:`, error.message);
                }
            }
        }

        throw lastError;
    }

    calculateBackoffDelay(attempt) {
        const baseDelay = this.config.requestConfig.retryDelay;
        return baseDelay * Math.pow(2, attempt); // Exponential backoff
    }

    // Modular Scrapers for Different Site Types
    async createScraper(siteType, config) {
        const scraper = {
            id: this.generateScraperId(),
            siteType,
            config: {
                ...this.config.siteTypes[siteType],
                ...config
            },
            status: 'initialized',
            lastRun: null,
            successRate: 0,
            totalRuns: 0,
            successfulRuns: 0,
            errors: []
        };

        // Assign scraper-specific methods based on site type
        switch (siteType) {
            case 'city_government':
                scraper.scrapeMethod = this.scrapeCityGovernment.bind(this);
                break;
            case 'county_government':
                scraper.scrapeMethod = this.scrapeCountyGovernment.bind(this);
                break;
            case 'state_legislature':
                scraper.scrapeMethod = this.scrapeStateLegislature.bind(this);
                break;
            case 'school_district':
                scraper.scrapeMethod = this.scrapeSchoolDistrict.bind(this);
                break;
            default:
                scraper.scrapeMethod = this.scrapeGenericGovernment.bind(this);
                break;
        }

        this.scrapers.set(scraper.id, scraper);
        return scraper;
    }

    async scrapeCityGovernment(url, scraper) {
        const results = {
            url,
            timestamp: Date.now(),
            dataType: 'city_government',
            content: {},
            errors: []
        };

        try {
            // Get main page
            const response = await this.makeRequest(url);
            const html = await response.text();
            const dom = this.parseHTML(html);

            // Extract officials
            results.content.officials = await this.extractOfficials(dom, 'city');

            // Extract meetings
            results.content.meetings = await this.extractMeetings(dom, 'city');

            // Extract documents
            results.content.documents = await this.extractDocuments(dom, url);

            // Look for common city government sections
            const commonSections = [
                { path: '/city-council', extractor: this.extractCityCouncilInfo },
                { path: '/mayor', extractor: this.extractMayorInfo },
                { path: '/departments', extractor: this.extractDepartmentInfo },
                { path: '/meetings', extractor: this.extractMeetingInfo }
            ];

            for (const section of commonSections) {
                try {
                    const sectionUrl = new URL(section.path, url).href;
                    const pathAllowed = await this.isPathAllowed(sectionUrl);

                    if (pathAllowed) {
                        const sectionResponse = await this.makeRequest(sectionUrl);
                        const sectionHtml = await sectionResponse.text();
                        const sectionDom = this.parseHTML(sectionHtml);

                        const sectionData = await section.extractor.call(this, sectionDom, sectionUrl);
                        Object.assign(results.content, sectionData);
                    }
                } catch (error) {
                    results.errors.push({
                        section: section.path,
                        error: error.message
                    });
                }
            }

        } catch (error) {
            results.errors.push({
                section: 'main',
                error: error.message
            });
        }

        return results;
    }

    async scrapeCountyGovernment(url, scraper) {
        // Similar structure to city government but with county-specific sections
        const results = {
            url,
            timestamp: Date.now(),
            dataType: 'county_government',
            content: {},
            errors: []
        };

        try {
            const response = await this.makeRequest(url);
            const html = await response.text();
            const dom = this.parseHTML(html);

            // County-specific sections
            const countySections = [
                { path: '/board-of-commissioners', extractor: this.extractCommissioners },
                { path: '/board-meetings', extractor: this.extractBoardMeetings },
                { path: '/ordinances', extractor: this.extractOrdinances },
                { path: '/budget', extractor: this.extractBudgetInfo }
            ];

            for (const section of countySections) {
                try {
                    const sectionUrl = new URL(section.path, url).href;
                    const pathAllowed = await this.isPathAllowed(sectionUrl);

                    if (pathAllowed) {
                        const sectionResponse = await this.makeRequest(sectionUrl);
                        const sectionHtml = await sectionResponse.text();
                        const sectionDom = this.parseHTML(sectionHtml);

                        const sectionData = await section.extractor.call(this, sectionDom, sectionUrl);
                        Object.assign(results.content, sectionData);
                    }
                } catch (error) {
                    results.errors.push({
                        section: section.path,
                        error: error.message
                    });
                }
            }

        } catch (error) {
            results.errors.push({
                section: 'main',
                error: error.message
            });
        }

        return results;
    }

    // HTML Parsing and Data Extraction
    parseHTML(html) {
        // This would use a proper HTML parser like jsdom or cheerio
        // For now, we'll simulate the DOM structure
        return {
            html,
            querySelector: (selector) => this.simulateQuerySelector(html, selector),
            querySelectorAll: (selector) => this.simulateQuerySelectorAll(html, selector),
            textContent: html.replace(/<[^>]*>/g, '').trim()
        };
    }

    simulateQuerySelector(html, selector) {
        // Simplified CSS selector simulation
        const patterns = {
            '.council-member': /<div[^>]*class="[^"]*council-member[^"]*"[^>]*>(.*?)<\/div>/gi,
            '.meeting-item': /<div[^>]*class="[^"]*meeting-item[^"]*"[^>]*>(.*?)<\/div>/gi,
            'a[href*="pdf"]': /<a[^>]*href="[^"]*\.pdf[^"]*"[^>]*>(.*?)<\/a>/gi,
            'h1, h2, h3': /<h[123][^>]*>(.*?)<\/h[123]>/gi
        };

        const pattern = patterns[selector];
        if (pattern) {
            const match = pattern.exec(html);
            return match ? {
                textContent: match[1].replace(/<[^>]*>/g, '').trim(),
                innerHTML: match[1],
                getAttribute: (attr) => this.extractAttribute(match[0], attr)
            } : null;
        }

        return null;
    }

    simulateQuerySelectorAll(html, selector) {
        const results = [];
        const patterns = {
            '.council-member': /<div[^>]*class="[^"]*council-member[^"]*"[^>]*>(.*?)<\/div>/gi,
            '.meeting-item': /<div[^>]*class="[^"]*meeting-item[^"]*"[^>]*>(.*?)<\/div>/gi,
            'a[href*="pdf"]': /<a[^>]*href="[^"]*\.pdf[^"]*"[^>]*>(.*?)<\/a>/gi
        };

        const pattern = patterns[selector];
        if (pattern) {
            let match;
            while ((match = pattern.exec(html)) !== null) {
                results.push({
                    textContent: match[1].replace(/<[^>]*>/g, '').trim(),
                    innerHTML: match[1],
                    getAttribute: (attr) => this.extractAttribute(match[0], attr)
                });
            }
        }

        return results;
    }

    extractAttribute(elementHtml, attributeName) {
        const pattern = new RegExp(`${attributeName}="([^"]*)"`, 'i');
        const match = pattern.exec(elementHtml);
        return match ? match[1] : null;
    }

    async extractOfficials(dom, governmentType) {
        const officials = [];

        // Look for common official patterns
        const officialSelectors = [
            '.council-member',
            '.official',
            '.representative',
            '.commissioner',
            '.board-member'
        ];

        for (const selector of officialSelectors) {
            const elements = dom.querySelectorAll(selector);

            for (const element of elements) {
                const official = {
                    name: this.extractName(element),
                    title: this.extractTitle(element),
                    contact: this.extractContact(element),
                    term: this.extractTerm(element),
                    district: this.extractDistrict(element),
                    extractedAt: Date.now()
                };

                if (official.name) {
                    officials.push(official);
                }
            }
        }

        return officials;
    }

    async extractMeetings(dom, governmentType) {
        const meetings = [];

        const meetingSelectors = [
            '.meeting-item',
            '.agenda-item',
            '.meeting',
            '.upcoming-meeting'
        ];

        for (const selector of meetingSelectors) {
            const elements = dom.querySelectorAll(selector);

            for (const element of elements) {
                const meeting = {
                    title: this.extractMeetingTitle(element),
                    date: this.extractMeetingDate(element),
                    time: this.extractMeetingTime(element),
                    location: this.extractMeetingLocation(element),
                    agenda: this.extractMeetingAgenda(element),
                    documents: this.extractMeetingDocuments(element),
                    extractedAt: Date.now()
                };

                if (meeting.title && meeting.date) {
                    meetings.push(meeting);
                }
            }
        }

        return meetings;
    }

    async extractDocuments(dom, baseUrl) {
        const documents = [];

        // Look for PDF links and other document types
        const documentLinks = dom.querySelectorAll('a[href*="pdf"], a[href*="doc"], a[href*="docx"]');

        for (const link of documentLinks) {
            const href = link.getAttribute('href');
            if (!href) continue;

            const documentUrl = new URL(href, baseUrl).href;
            const document = {
                title: link.textContent.trim() || 'Untitled Document',
                url: documentUrl,
                type: this.getDocumentType(documentUrl),
                size: null, // Would be determined when downloading
                extractedAt: Date.now()
            };

            documents.push(document);
        }

        return documents;
    }

    // PDF Processing System
    async processPDFDocument(pdfUrl) {
        try {
            console.log(`Processing PDF: ${pdfUrl}`);

            // Download PDF
            const response = await this.makeRequest(pdfUrl);
            const pdfBuffer = await response.arrayBuffer();

            // Extract text from PDF (would use pdf-parse or similar library)
            const textContent = await this.extractTextFromPDF(pdfBuffer);

            // Parse structured data from text
            const parsedData = await this.parsePDFContent(textContent, pdfUrl);

            return {
                url: pdfUrl,
                textContent,
                parsedData,
                processedAt: Date.now(),
                size: pdfBuffer.byteLength
            };

        } catch (error) {
            console.error(`Failed to process PDF ${pdfUrl}:`, error.message);
            return {
                url: pdfUrl,
                error: error.message,
                processedAt: Date.now()
            };
        }
    }

    async extractTextFromPDF(pdfBuffer) {
        // This would use a library like pdf-parse
        // For simulation, we'll return sample text
        return `
CITY COUNCIL MEETING MINUTES
Date: March 15, 2024
Time: 7:00 PM
Location: City Hall

ATTENDEES:
- Mayor John Smith
- Councilwoman Jane Doe
- Councilman Bob Johnson

AGENDA ITEMS:
1. Budget Review
2. Zoning Changes
3. Public Comments

DECISIONS:
- Approved budget with amendments
- Tabled zoning discussion
- Scheduled public hearing
        `.trim();
    }

    async parsePDFContent(textContent, pdfUrl) {
        const parsedData = {
            documentType: 'unknown',
            metadata: {},
            structuredData: {}
        };

        // Detect document type
        if (textContent.toLowerCase().includes('meeting minutes')) {
            parsedData.documentType = 'meeting_minutes';
            parsedData.structuredData = this.parseMeetingMinutes(textContent);
        } else if (textContent.toLowerCase().includes('agenda')) {
            parsedData.documentType = 'agenda';
            parsedData.structuredData = this.parseAgenda(textContent);
        } else if (textContent.toLowerCase().includes('budget')) {
            parsedData.documentType = 'budget';
            parsedData.structuredData = this.parseBudget(textContent);
        } else if (textContent.toLowerCase().includes('ordinance')) {
            parsedData.documentType = 'ordinance';
            parsedData.structuredData = this.parseOrdinance(textContent);
        }

        return parsedData;
    }

    parseMeetingMinutes(textContent) {
        const lines = textContent.split('\n');
        const data = {
            date: null,
            time: null,
            location: null,
            attendees: [],
            agendaItems: [],
            decisions: []
        };

        let currentSection = null;

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;

            // Extract date
            const dateMatch = trimmed.match(/Date:\s*(.+)/i);
            if (dateMatch) {
                data.date = dateMatch[1].trim();
                continue;
            }

            // Extract time
            const timeMatch = trimmed.match(/Time:\s*(.+)/i);
            if (timeMatch) {
                data.time = timeMatch[1].trim();
                continue;
            }

            // Extract location
            const locationMatch = trimmed.match(/Location:\s*(.+)/i);
            if (locationMatch) {
                data.location = locationMatch[1].trim();
                continue;
            }

            // Section headers
            if (trimmed.toUpperCase().includes('ATTENDEES')) {
                currentSection = 'attendees';
                continue;
            } else if (trimmed.toUpperCase().includes('AGENDA')) {
                currentSection = 'agenda';
                continue;
            } else if (trimmed.toUpperCase().includes('DECISIONS')) {
                currentSection = 'decisions';
                continue;
            }

            // Extract section content
            if (currentSection === 'attendees' && trimmed.startsWith('-')) {
                data.attendees.push(trimmed.substring(1).trim());
            } else if (currentSection === 'agenda' && /^\d+\./.test(trimmed)) {
                data.agendaItems.push(trimmed);
            } else if (currentSection === 'decisions' && trimmed.startsWith('-')) {
                data.decisions.push(trimmed.substring(1).trim());
            }
        }

        return data;
    }

    // Website Structure Change Detection
    async detectStructureChanges(url, scraper) {
        const currentStructure = await this.analyzePageStructure(url);
        const previousStructure = this.siteStructures.get(url);

        if (!previousStructure) {
            // First time analyzing this site
            this.siteStructures.set(url, {
                structure: currentStructure,
                lastAnalyzed: Date.now(),
                changeHistory: []
            });
            return { changed: false, isNew: true };
        }

        const changes = this.compareStructures(previousStructure.structure, currentStructure);
        const hasSignificantChanges = changes.significanceScore > 0.3;

        if (hasSignificantChanges) {
            previousStructure.changeHistory.push({
                timestamp: Date.now(),
                changes,
                oldStructure: previousStructure.structure,
                newStructure: currentStructure
            });

            previousStructure.structure = currentStructure;
            previousStructure.lastAnalyzed = Date.now();

            await this.notifyStructureChange(url, changes);
        }

        return {
            changed: hasSignificantChanges,
            changes,
            significanceScore: changes.significanceScore
        };
    }

    async analyzePageStructure(url) {
        try {
            const response = await this.makeRequest(url);
            const html = await response.text();
            const dom = this.parseHTML(html);

            return {
                title: this.extractPageTitle(html),
                headings: this.extractHeadings(html),
                navigationStructure: this.extractNavigation(html),
                contentSections: this.extractContentSections(html),
                forms: this.extractForms(html),
                linkPatterns: this.extractLinkPatterns(html),
                cssClasses: this.extractCSSClasses(html),
                structuralHash: this.calculateStructuralHash(html)
            };

        } catch (error) {
            console.error(`Failed to analyze structure for ${url}:`, error.message);
            return null;
        }
    }

    compareStructures(oldStructure, newStructure) {
        const changes = {
            titleChanged: oldStructure.title !== newStructure.title,
            headingsChanged: this.arraysEqual(oldStructure.headings, newStructure.headings),
            navigationChanged: this.structuresEqual(oldStructure.navigationStructure, newStructure.navigationStructure),
            contentSectionsChanged: oldStructure.contentSections.length !== newStructure.contentSections.length,
            formsChanged: this.arraysEqual(oldStructure.forms, newStructure.forms),
            linkPatternsChanged: this.arraysEqual(oldStructure.linkPatterns, newStructure.linkPatterns),
            cssClassesChanged: this.arraysEqual(oldStructure.cssClasses, newStructure.cssClasses),
            structuralHashChanged: oldStructure.structuralHash !== newStructure.structuralHash
        };

        // Calculate significance score
        let significanceScore = 0;
        if (changes.titleChanged) significanceScore += 0.1;
        if (changes.headingsChanged) significanceScore += 0.2;
        if (changes.navigationChanged) significanceScore += 0.3;
        if (changes.contentSectionsChanged) significanceScore += 0.4;
        if (changes.formsChanged) significanceScore += 0.2;
        if (changes.structuralHashChanged) significanceScore += 0.5;

        changes.significanceScore = Math.min(significanceScore, 1.0);

        return changes;
    }

    // Utility Methods
    generateScraperId() {
        return `scraper_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    extractName(element) {
        // Try common name patterns
        const namePatterns = [
            /name:\s*(.+)/i,
            /^([A-Z][a-z]+ [A-Z][a-z]+)/,
            /<h[1-6][^>]*>([^<]+)</i
        ];

        const text = element.textContent;
        for (const pattern of namePatterns) {
            const match = pattern.exec(text);
            if (match) {
                return match[1].trim();
            }
        }

        return text.trim().split('\n')[0].trim();
    }

    extractTitle(element) {
        const titlePatterns = [
            /title:\s*(.+)/i,
            /position:\s*(.+)/i,
            /(mayor|councilman|councilwoman|commissioner|representative)/i
        ];

        const text = element.textContent;
        for (const pattern of titlePatterns) {
            const match = pattern.exec(text);
            if (match) {
                return match[1].trim();
            }
        }

        return null;
    }

    getDocumentType(url) {
        const extension = url.split('.').pop().toLowerCase();
        const typeMap = {
            'pdf': 'PDF Document',
            'doc': 'Word Document',
            'docx': 'Word Document',
            'xls': 'Excel Spreadsheet',
            'xlsx': 'Excel Spreadsheet',
            'txt': 'Text Document'
        };

        return typeMap[extension] || 'Unknown Document';
    }

    async logRequest(url, status, attempt) {
        // Log request for monitoring and analysis
        const logEntry = {
            timestamp: Date.now(),
            url,
            status,
            attempt,
            domain: new URL(url).hostname
        };

        // In a real implementation, this would log to a database or monitoring service
        console.log(`Request logged: ${url} - ${status} (attempt ${attempt + 1})`);
    }

    async startPeriodicTasks() {
        // Health monitoring
        setInterval(() => this.monitorScraperHealth(), 60000); // Every minute

        // Structure change detection
        setInterval(() => this.checkForStructureChanges(), 24 * 60 * 60 * 1000); // Daily

        // Cleanup old data
        setInterval(() => this.cleanupOldData(), 7 * 24 * 60 * 60 * 1000); // Weekly

        console.log('Scraping system periodic tasks started');
    }

    async exportScrapingData() {
        return {
            timestamp: Date.now(),
            totalScrapers: this.scrapers.size,
            activeScrapers: Array.from(this.scrapers.values()).filter(s => s.status === 'active').length,
            totalRequests: this.rateLimiters.get('main').global.requestCount,
            successRate: this.calculateOverallSuccessRate(),
            ethicsCompliance: await this.validateEthicsCompliance(),
            robotsCache: this.robotsCache.size,
            siteStructures: this.siteStructures.size
        };
    }
}

module.exports = EthicalWebScrapingSystem;