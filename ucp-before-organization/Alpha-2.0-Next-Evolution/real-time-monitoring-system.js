/**
 * Union Civic Platform - Comprehensive Real-Time Monitoring System
 * FREE social media, news, and government activity monitoring
 * Uses Twitter scraping, Reddit API, YouTube API, RSS feeds, and OSINT
 */

class RealTimeMonitoringSystem {
    constructor() {
        this.monitoringStreams = new Map();
        this.alertSubscribers = new Set();
        this.dataBuffer = new Map();
        this.websocketServer = null;
        this.isActive = false;
        this.config = this.initializeConfig();
        this.rateLimits = this.initializeRateLimits();
        this.keywords = this.initializeKeywords();
        this.sources = this.initializeSources();
        this.osintCollectors = new Map();
        this.notificationQueue = [];
        this.processingQueue = [];
        this.maxConcurrentRequests = 5;
        this.activeRequests = 0;
    }

    initializeConfig() {
        return {
            reddit: {
                clientId: null, // FREE Reddit API OAuth
                clientSecret: null,
                userAgent: 'UnionCivicPlatform/1.0',
                baseUrl: 'https://oauth.reddit.com',
                rateLimit: 60, // 60 requests per minute
                ratePeriod: 60000
            },
            youtube: {
                apiKey: null, // FREE YouTube Data API - 10,000 requests/day
                baseUrl: 'https://www.googleapis.com/youtube/v3',
                rateLimit: 10000,
                ratePeriod: 86400000 // 24 hours
            },
            twitter: {
                // No API key required - public timeline scraping
                baseUrl: 'https://twitter.com',
                rateLimit: 300, // Conservative scraping limit
                ratePeriod: 3600000, // 1 hour
                respectfulDelay: 3000 // 3 seconds between requests
            },
            monitoring: {
                updateInterval: 30000, // 30 seconds
                alertThreshold: 5, // Minimum significance score for alerts
                maxDataRetention: 7 * 24 * 60 * 60 * 1000, // 7 days
                batchSize: 10
            }
        };
    }

    initializeRateLimits() {
        return {
            reddit: { count: 0, resetTime: Date.now() + 60000 },
            youtube: { count: 0, resetTime: Date.now() + 86400000 },
            twitter: { count: 0, resetTime: Date.now() + 3600000, lastRequest: 0 },
            rss: { lastRequest: 0 },
            osint: { lastRequest: 0 }
        };
    }

    initializeKeywords() {
        return {
            federal: [
                'congress', 'senate', 'house', 'congressional', 'federal',
                'biden', 'president', 'white house', 'legislation',
                'supreme court', 'department of', 'federal agency'
            ],
            state: [
                'governor', 'state legislature', 'state senate', 'state house',
                'state assembly', 'state capitol', 'state government'
            ],
            local: [
                'mayor', 'city council', 'county commissioner', 'school board',
                'city hall', 'municipal', 'local government', 'town hall'
            ],
            political: [
                'vote', 'voting', 'election', 'campaign', 'political',
                'democracy', 'civic', 'policy', 'bill', 'law'
            ]
        };
    }

    initializeSources() {
        return {
            rssFeeds: new Map(),
            twitterAccounts: new Map(),
            redditSubreddits: new Map(),
            youtubeChannels: new Map(),
            governmentWebsites: new Map(),
            newsOutlets: new Map(),
            osintSources: new Map()
        };
    }

    // Initialize monitoring system
    async startMonitoring() {
        try {
            console.log('Starting Real-Time Monitoring System...');

            // Initialize data sources
            await this.initializeDataSources();

            // Setup WebSocket server for real-time updates
            this.setupWebSocketServer();

            // Start monitoring streams
            await this.startMonitoringStreams();

            // Initialize OSINT collectors
            this.initializeOSINTCollectors();

            this.isActive = true;
            this.notifySubscribers('system-started', { status: 'active', timestamp: new Date().toISOString() });

            console.log('Real-Time Monitoring System started successfully');
        } catch (error) {
            console.error('Failed to start monitoring system:', error);
            throw error;
        }
    }

    // Initialize all data sources
    async initializeDataSources() {
        // RSS Feed Sources
        this.addRSSFeedSources();

        // Social Media Sources
        this.addSocialMediaSources();

        // Government Website Sources
        this.addGovernmentWebsiteSources();

        // News Outlet Sources
        this.addNewsOutletSources();

        // OSINT Sources
        this.addOSINTSources();
    }

    addRSSFeedSources() {
        const rssFeeds = [
            // Federal Government
            { url: 'https://www.whitehouse.gov/feed/', category: 'federal', source: 'White House' },
            { url: 'https://www.senate.gov/rss/feeds/homepage.xml', category: 'federal', source: 'US Senate' },
            { url: 'https://www.house.gov/rss/feeds/house_news.xml', category: 'federal', source: 'US House' },
            { url: 'https://www.supremecourt.gov/rss/news.xml', category: 'federal', source: 'Supreme Court' },

            // Major News Outlets
            { url: 'https://feeds.npr.org/1001/rss.xml', category: 'news', source: 'NPR Politics' },
            { url: 'https://rss.cnn.com/rss/edition.rss', category: 'news', source: 'CNN Politics' },
            { url: 'https://www.politico.com/rss/politics08.xml', category: 'news', source: 'Politico' },
            { url: 'https://www.reuters.com/rssFeed/politicsNews', category: 'news', source: 'Reuters Politics' },

            // State Governments (sample)
            { url: 'https://www.gov.ca.gov/feed/', category: 'state', source: 'California Governor' },
            { url: 'https://gov.texas.gov/news/rss', category: 'state', source: 'Texas Governor' },
            { url: 'https://www.governor.ny.gov/news.rss', category: 'state', source: 'New York Governor' }
        ];

        rssFeeds.forEach(feed => {
            this.sources.rssFeeds.set(feed.url, feed);
        });
    }

    addSocialMediaSources() {
        // Twitter Accounts (for public timeline scraping)
        const twitterAccounts = [
            // Federal Officials
            { handle: 'POTUS', category: 'federal', source: 'President' },
            { handle: 'VP', category: 'federal', source: 'Vice President' },
            { handle: 'SpeakerPelosi', category: 'federal', source: 'Speaker of House' },
            { handle: 'SenSchumer', category: 'federal', source: 'Senate Majority Leader' },
            { handle: 'LeaderMcConnell', category: 'federal', source: 'Senate Minority Leader' },

            // Government Agencies
            { handle: 'WhiteHouse', category: 'federal', source: 'White House' },
            { handle: 'uscongress', category: 'federal', source: 'US Congress' },
            { handle: 'HouseDemocrats', category: 'federal', source: 'House Democrats' },
            { handle: 'HouseGOP', category: 'federal', source: 'House Republicans' }
        ];

        twitterAccounts.forEach(account => {
            this.sources.twitterAccounts.set(account.handle, account);
        });

        // Reddit Subreddits
        const redditSubreddits = [
            { name: 'politics', category: 'political', source: 'r/politics' },
            { name: 'PoliticalDiscussion', category: 'political', source: 'r/PoliticalDiscussion' },
            { name: 'NeutralPolitics', category: 'political', source: 'r/NeutralPolitics' },
            { name: 'Ask_Politics', category: 'political', source: 'r/Ask_Politics' },
            { name: 'uspolitics', category: 'political', source: 'r/uspolitics' }
        ];

        redditSubreddits.forEach(subreddit => {
            this.sources.redditSubreddits.set(subreddit.name, subreddit);
        });

        // YouTube Channels
        const youtubeChannels = [
            { id: 'UCGaVdbSav8xWuFWTadK6loA', name: 'C-SPAN', category: 'federal', source: 'C-SPAN' },
            { id: 'UCd2-yiOEQBwC6R_fTQPQaVw', name: 'White House', category: 'federal', source: 'White House' },
            { id: 'UCSMVQeBbyAOC1ULKLJp5_2w', name: 'US Senate', category: 'federal', source: 'US Senate' },
            { id: 'UCHFRd1Bvz6S-VhB3l5NTmLw', name: 'US House', category: 'federal', source: 'US House' }
        ];

        youtubeChannels.forEach(channel => {
            this.sources.youtubeChannels.set(channel.id, channel);
        });
    }

    addGovernmentWebsiteSources() {
        const governmentWebsites = [
            { url: 'https://www.whitehouse.gov/briefing-room/', category: 'federal', source: 'White House Briefings' },
            { url: 'https://www.congress.gov/recent-legislation', category: 'federal', source: 'Recent Legislation' },
            { url: 'https://www.senate.gov/legislative/active.htm', category: 'federal', source: 'Senate Active' },
            { url: 'https://www.house.gov/legislative-activity', category: 'federal', source: 'House Activity' }
        ];

        governmentWebsites.forEach(website => {
            this.sources.governmentWebsites.set(website.url, website);
        });
    }

    addNewsOutletSources() {
        const newsOutlets = [
            { url: 'https://www.politico.com/politics', category: 'news', source: 'Politico Politics' },
            { url: 'https://www.npr.org/sections/politics/', category: 'news', source: 'NPR Politics' },
            { url: 'https://www.reuters.com/world/us/', category: 'news', source: 'Reuters US' },
            { url: 'https://apnews.com/hub/politics', category: 'news', source: 'AP Politics' }
        ];

        newsOutlets.forEach(outlet => {
            this.sources.newsOutlets.set(outlet.url, outlet);
        });
    }

    addOSINTSources() {
        const osintSources = [
            { url: 'https://www.fdsys.gov/browse/collection.action?collectionCode=BILLS', category: 'osint', source: 'Federal Bills' },
            { url: 'https://clerk.house.gov/legislative-activities', category: 'osint', source: 'House Clerk' },
            { url: 'https://www.senate.gov/legislative/calendars.htm', category: 'osint', source: 'Senate Calendar' },
            { url: 'https://www.supremecourt.gov/orders/orderslists/', category: 'osint', source: 'SCOTUS Orders' }
        ];

        osintSources.forEach(source => {
            this.sources.osintSources.set(source.url, source);
        });
    }

    // Start all monitoring streams
    async startMonitoringStreams() {
        const monitoringTasks = [
            this.startRSSMonitoring(),
            this.startTwitterMonitoring(),
            this.startRedditMonitoring(),
            this.startYouTubeMonitoring(),
            this.startWebsiteMonitoring(),
            this.startOSINTMonitoring()
        ];

        const results = await Promise.allSettled(monitoringTasks);
        const successful = results.filter(r => r.status === 'fulfilled').length;

        console.log(`Started ${successful}/${monitoringTasks.length} monitoring streams`);
    }

    // RSS Feed Monitoring
    async startRSSMonitoring() {
        setInterval(async () => {
            if (!this.isActive) return;

            for (const [url, feed] of this.sources.rssFeeds) {
                try {
                    await this.monitorRSSFeed(url, feed);
                } catch (error) {
                    console.warn(`RSS monitoring failed for ${url}:`, error.message);
                }
            }
        }, this.config.monitoring.updateInterval);
    }

    async monitorRSSFeed(url, feedInfo) {
        try {
            const response = await this.makeRequestWithRateLimit('rss', url);
            const feedData = await this.parseRSSFeed(response, feedInfo);

            if (feedData && feedData.items) {
                const newItems = this.filterNewItems(feedData.items, `rss:${url}`);

                for (const item of newItems) {
                    const enrichedItem = this.enrichFeedItem(item, feedInfo);
                    await this.processMonitoringData(enrichedItem);
                }
            }
        } catch (error) {
            console.warn(`Failed to monitor RSS feed ${url}:`, error.message);
        }
    }

    // Twitter Timeline Monitoring (Public Scraping)
    async startTwitterMonitoring() {
        setInterval(async () => {
            if (!this.isActive) return;

            for (const [handle, account] of this.sources.twitterAccounts) {
                try {
                    await this.monitorTwitterAccount(handle, account);
                } catch (error) {
                    console.warn(`Twitter monitoring failed for @${handle}:`, error.message);
                }
            }
        }, this.config.monitoring.updateInterval * 2); // Slower for Twitter
    }

    async monitorTwitterAccount(handle, accountInfo) {
        try {
            // Respect rate limits and delays for Twitter scraping
            const now = Date.now();
            const timeSinceLastRequest = now - this.rateLimits.twitter.lastRequest;

            if (timeSinceLastRequest < this.config.twitter.respectfulDelay) {
                await new Promise(resolve =>
                    setTimeout(resolve, this.config.twitter.respectfulDelay - timeSinceLastRequest)
                );
            }

            this.rateLimits.twitter.lastRequest = Date.now();

            // Scrape public timeline (simplified implementation)
            const tweets = await this.scrapeTwitterTimeline(handle);

            if (tweets && tweets.length > 0) {
                const newTweets = this.filterNewItems(tweets, `twitter:${handle}`);

                for (const tweet of newTweets) {
                    const enrichedTweet = this.enrichTweet(tweet, accountInfo);
                    await this.processMonitoringData(enrichedTweet);
                }
            }
        } catch (error) {
            console.warn(`Failed to monitor Twitter @${handle}:`, error.message);
        }
    }

    async scrapeTwitterTimeline(handle) {
        // Simplified Twitter scraping implementation
        // In production, this would use a more sophisticated scraping approach
        try {
            const url = `https://nitter.net/${handle}`;
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });

            if (!response.ok) return [];

            const html = await response.text();
            return this.parseTwitterHTML(html, handle);
        } catch (error) {
            console.warn(`Twitter scraping failed for @${handle}:`, error.message);
            return [];
        }
    }

    parseTwitterHTML(html, handle) {
        // Basic HTML parsing for tweets
        // This would be more sophisticated in production
        const tweets = [];
        const tweetPattern = /<div class="tweet-content">(.*?)<\/div>/gs;
        let match;

        while ((match = tweetPattern.exec(html)) !== null) {
            tweets.push({
                id: Date.now() + Math.random(),
                handle: handle,
                content: this.cleanHTMLContent(match[1]),
                timestamp: new Date().toISOString(),
                platform: 'twitter'
            });
        }

        return tweets.slice(0, 10); // Limit to recent tweets
    }

    // Reddit API Monitoring
    async startRedditMonitoring() {
        if (!this.config.reddit.clientId) {
            console.warn('Reddit API not configured - skipping Reddit monitoring');
            return;
        }

        setInterval(async () => {
            if (!this.isActive) return;

            for (const [subreddit, subredditInfo] of this.sources.redditSubreddits) {
                try {
                    await this.monitorRedditSubreddit(subreddit, subredditInfo);
                } catch (error) {
                    console.warn(`Reddit monitoring failed for r/${subreddit}:`, error.message);
                }
            }
        }, this.config.monitoring.updateInterval * 3); // Slower for Reddit
    }

    async monitorRedditSubreddit(subreddit, subredditInfo) {
        try {
            const canProceed = await this.checkRateLimit('reddit');
            if (!canProceed) return;

            const accessToken = await this.getRedditAccessToken();
            if (!accessToken) return;

            const url = `${this.config.reddit.baseUrl}/r/${subreddit}/hot.json?limit=25`;
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'User-Agent': this.config.reddit.userAgent
                }
            });

            if (!response.ok) return;

            const data = await response.json();
            const posts = data.data?.children || [];

            const newPosts = this.filterNewItems(posts, `reddit:${subreddit}`);

            for (const post of newPosts) {
                const enrichedPost = this.enrichRedditPost(post.data, subredditInfo);
                if (this.isRelevantContent(enrichedPost.title + ' ' + enrichedPost.content)) {
                    await this.processMonitoringData(enrichedPost);
                }
            }

            this.rateLimits.reddit.count++;
        } catch (error) {
            console.warn(`Failed to monitor Reddit r/${subreddit}:`, error.message);
        }
    }

    async getRedditAccessToken() {
        try {
            const auth = btoa(`${this.config.reddit.clientId}:${this.config.reddit.clientSecret}`);
            const response = await fetch('https://www.reddit.com/api/v1/access_token', {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': this.config.reddit.userAgent
                },
                body: 'grant_type=client_credentials'
            });

            if (!response.ok) return null;

            const data = await response.json();
            return data.access_token;
        } catch (error) {
            console.warn('Failed to get Reddit access token:', error.message);
            return null;
        }
    }

    // YouTube API Monitoring
    async startYouTubeMonitoring() {
        if (!this.config.youtube.apiKey) {
            console.warn('YouTube API not configured - skipping YouTube monitoring');
            return;
        }

        setInterval(async () => {
            if (!this.isActive) return;

            for (const [channelId, channel] of this.sources.youtubeChannels) {
                try {
                    await this.monitorYouTubeChannel(channelId, channel);
                } catch (error) {
                    console.warn(`YouTube monitoring failed for ${channel.name}:`, error.message);
                }
            }
        }, this.config.monitoring.updateInterval * 4); // Slower for YouTube
    }

    async monitorYouTubeChannel(channelId, channelInfo) {
        try {
            const canProceed = await this.checkRateLimit('youtube');
            if (!canProceed) return;

            const url = `${this.config.youtube.baseUrl}/search?part=snippet&channelId=${channelId}&type=video&order=date&maxResults=10&key=${this.config.youtube.apiKey}`;

            const response = await fetch(url);
            if (!response.ok) return;

            const data = await response.json();
            const videos = data.items || [];

            const newVideos = this.filterNewItems(videos, `youtube:${channelId}`);

            for (const video of newVideos) {
                const enrichedVideo = this.enrichYouTubeVideo(video, channelInfo);
                await this.processMonitoringData(enrichedVideo);
            }

            this.rateLimits.youtube.count++;
        } catch (error) {
            console.warn(`Failed to monitor YouTube channel ${channelInfo.name}:`, error.message);
        }
    }

    // Website Monitoring
    async startWebsiteMonitoring() {
        setInterval(async () => {
            if (!this.isActive) return;

            for (const [url, website] of this.sources.governmentWebsites) {
                try {
                    await this.monitorGovernmentWebsite(url, website);
                } catch (error) {
                    console.warn(`Website monitoring failed for ${url}:`, error.message);
                }
            }
        }, this.config.monitoring.updateInterval * 5); // Slowest for websites
    }

    async monitorGovernmentWebsite(url, websiteInfo) {
        try {
            const response = await this.makeRequestWithRateLimit('website', url);
            const changes = await this.detectWebsiteChanges(response, websiteInfo, url);

            if (changes && changes.length > 0) {
                for (const change of changes) {
                    const enrichedChange = this.enrichWebsiteChange(change, websiteInfo);
                    await this.processMonitoringData(enrichedChange);
                }
            }
        } catch (error) {
            console.warn(`Failed to monitor website ${url}:`, error.message);
        }
    }

    // OSINT Monitoring
    async startOSINTMonitoring() {
        this.initializeOSINTCollectors();

        setInterval(async () => {
            if (!this.isActive) return;

            for (const [collectorName, collector] of this.osintCollectors) {
                try {
                    await collector.collect();
                } catch (error) {
                    console.warn(`OSINT collection failed for ${collectorName}:`, error.message);
                }
            }
        }, this.config.monitoring.updateInterval * 6); // Slowest for OSINT
    }

    initializeOSINTCollectors() {
        // Public Calendar Collector
        this.osintCollectors.set('calendar', {
            collect: async () => {
                const calendars = await this.collectPublicCalendars();
                for (const event of calendars) {
                    await this.processMonitoringData(event);
                }
            }
        });

        // Document Repository Collector
        this.osintCollectors.set('documents', {
            collect: async () => {
                const documents = await this.collectGovernmentDocuments();
                for (const doc of documents) {
                    await this.processMonitoringData(doc);
                }
            }
        });

        // Meeting Minutes Collector
        this.osintCollectors.set('meetings', {
            collect: async () => {
                const meetings = await this.collectMeetingMinutes();
                for (const meeting of meetings) {
                    await this.processMonitoringData(meeting);
                }
            }
        });

        // Financial Disclosure Collector
        this.osintCollectors.set('financials', {
            collect: async () => {
                const disclosures = await this.collectFinancialDisclosures();
                for (const disclosure of disclosures) {
                    await this.processMonitoringData(disclosure);
                }
            }
        });
    }

    // Data Processing and Analysis
    async processMonitoringData(data) {
        try {
            // Enrich data with metadata
            const enrichedData = await this.enrichData(data);

            // Calculate significance score
            const significanceScore = this.calculateSignificance(enrichedData);

            // Store in buffer
            this.storeDataInBuffer(enrichedData);

            // Check for alerts
            if (significanceScore >= this.config.monitoring.alertThreshold) {
                await this.triggerAlert(enrichedData, significanceScore);
            }

            // Notify subscribers
            this.notifySubscribers('data-update', enrichedData);

        } catch (error) {
            console.warn('Failed to process monitoring data:', error.message);
        }
    }

    async enrichData(data) {
        return {
            ...data,
            id: this.generateDataId(data),
            timestamp: data.timestamp || new Date().toISOString(),
            significance: this.calculateSignificance(data),
            keywords: this.extractKeywords(data),
            sentiment: await this.analyzeSentiment(data),
            entities: await this.extractEntities(data),
            metadata: {
                source: data.source,
                category: data.category,
                platform: data.platform,
                processed: new Date().toISOString()
            }
        };
    }

    calculateSignificance(data) {
        let score = 0;

        // Keyword relevance
        const text = (data.title || '') + ' ' + (data.content || '');
        const relevantKeywords = this.countRelevantKeywords(text);
        score += relevantKeywords * 0.2;

        // Source authority
        if (data.source?.includes('White House')) score += 2;
        if (data.source?.includes('Congress')) score += 1.5;
        if (data.source?.includes('Supreme Court')) score += 1.5;
        if (data.source?.includes('Governor')) score += 1;

        // Content type significance
        if (data.platform === 'twitter' && data.handle?.includes('POTUS')) score += 2;
        if (data.type === 'bill' || data.type === 'vote') score += 1.5;
        if (data.type === 'hearing' || data.type === 'meeting') score += 1;

        // Engagement metrics
        if (data.engagement) {
            score += Math.log10(data.engagement.likes || 1) * 0.1;
            score += Math.log10(data.engagement.shares || 1) * 0.15;
        }

        return Math.min(score, 10); // Cap at 10
    }

    countRelevantKeywords(text) {
        const lowerText = text.toLowerCase();
        let count = 0;

        Object.values(this.keywords).flat().forEach(keyword => {
            if (lowerText.includes(keyword.toLowerCase())) {
                count++;
            }
        });

        return count;
    }

    extractKeywords(data) {
        const text = (data.title || '') + ' ' + (data.content || '');
        const extractedKeywords = [];

        Object.entries(this.keywords).forEach(([category, keywordList]) => {
            keywordList.forEach(keyword => {
                if (text.toLowerCase().includes(keyword.toLowerCase())) {
                    extractedKeywords.push({ keyword, category });
                }
            });
        });

        return extractedKeywords;
    }

    async analyzeSentiment(data) {
        // Simple sentiment analysis based on keyword patterns
        const text = (data.title || '') + ' ' + (data.content || '');
        const positiveWords = ['success', 'approve', 'support', 'progress', 'improve', 'achieve'];
        const negativeWords = ['fail', 'reject', 'oppose', 'crisis', 'problem', 'decline'];

        let positiveCount = 0;
        let negativeCount = 0;

        positiveWords.forEach(word => {
            if (text.toLowerCase().includes(word)) positiveCount++;
        });

        negativeWords.forEach(word => {
            if (text.toLowerCase().includes(word)) negativeCount++;
        });

        if (positiveCount > negativeCount) return 'positive';
        if (negativeCount > positiveCount) return 'negative';
        return 'neutral';
    }

    async extractEntities(data) {
        const text = (data.title || '') + ' ' + (data.content || '');
        const entities = [];

        // Simple entity extraction for common political entities
        const patterns = {
            person: /(?:President|Senator|Representative|Governor|Mayor)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/g,
            organization: /(?:Department of|Committee on)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/g,
            bill: /([HS]\.?R?\.?\s*\d+)/g,
            location: /(?:in|from|of)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*,?\s*[A-Z]{2})/g
        };

        Object.entries(patterns).forEach(([type, pattern]) => {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                entities.push({
                    type: type,
                    text: match[1],
                    context: match[0]
                });
            }
        });

        return entities;
    }

    // Alert System
    async triggerAlert(data, significanceScore) {
        const alert = {
            id: this.generateAlertId(),
            timestamp: new Date().toISOString(),
            significance: significanceScore,
            data: data,
            type: this.determineAlertType(data),
            priority: this.determineAlertPriority(significanceScore),
            recipients: await this.determineAlertRecipients(data)
        };

        this.notificationQueue.push(alert);
        await this.processNotificationQueue();

        // Real-time WebSocket notification
        this.broadcastAlert(alert);
    }

    determineAlertType(data) {
        if (data.platform === 'twitter' && data.source?.includes('POTUS')) return 'presidential';
        if (data.type === 'vote') return 'legislative';
        if (data.type === 'hearing') return 'judicial';
        if (data.category === 'federal') return 'federal';
        if (data.category === 'state') return 'state';
        if (data.category === 'local') return 'local';
        return 'general';
    }

    determineAlertPriority(significanceScore) {
        if (significanceScore >= 8) return 'critical';
        if (significanceScore >= 6) return 'high';
        if (significanceScore >= 4) return 'medium';
        return 'low';
    }

    async determineAlertRecipients(data) {
        // Determine who should receive this alert based on data content
        const recipients = [];

        if (data.category === 'federal') recipients.push('federal-subscribers');
        if (data.category === 'state') recipients.push('state-subscribers');
        if (data.category === 'local') recipients.push('local-subscribers');

        if (data.entities) {
            data.entities.forEach(entity => {
                if (entity.type === 'location') {
                    recipients.push(`location-${entity.text.replace(/\s+/g, '-').toLowerCase()}`);
                }
            });
        }

        return recipients;
    }

    // WebSocket Implementation
    setupWebSocketServer() {
        // Simplified WebSocket setup for real-time updates
        // In production, this would use a proper WebSocket library
        this.websocketSubscribers = new Set();
    }

    broadcastAlert(alert) {
        const message = {
            type: 'alert',
            alert: alert,
            timestamp: new Date().toISOString()
        };

        this.websocketSubscribers.forEach(subscriber => {
            try {
                subscriber.send(JSON.stringify(message));
            } catch (error) {
                console.warn('Failed to send WebSocket message:', error.message);
            }
        });
    }

    // Utility Methods
    async makeRequestWithRateLimit(service, url) {
        const canProceed = await this.checkRateLimit(service);
        if (!canProceed) {
            throw new Error(`Rate limit exceeded for ${service}`);
        }

        try {
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'UnionCivicPlatform/1.0 (+https://union-civic.org)',
                    'Accept': 'application/json, text/html, application/xml'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return await response.text();
        } catch (error) {
            throw new Error(`Request failed: ${error.message}`);
        }
    }

    async checkRateLimit(service) {
        const now = Date.now();
        const limit = this.rateLimits[service];

        if (!limit) return true;

        if (now >= limit.resetTime) {
            limit.count = 0;
            limit.resetTime = now + this.config[service]?.ratePeriod || 3600000;
        }

        const maxRequests = this.config[service]?.rateLimit || 100;
        return limit.count < maxRequests;
    }

    filterNewItems(items, streamKey) {
        const lastCheck = this.getLastCheckTime(streamKey);
        const newItems = [];

        items.forEach(item => {
            const itemTime = new Date(item.timestamp || item.created_utc * 1000 || Date.now());
            if (itemTime > lastCheck) {
                newItems.push(item);
            }
        });

        this.updateLastCheckTime(streamKey);
        return newItems;
    }

    getLastCheckTime(streamKey) {
        const stored = localStorage.getItem(`monitoring_last_check_${streamKey}`);
        return stored ? new Date(stored) : new Date(Date.now() - 3600000); // 1 hour ago
    }

    updateLastCheckTime(streamKey) {
        localStorage.setItem(`monitoring_last_check_${streamKey}`, new Date().toISOString());
    }

    storeDataInBuffer(data) {
        const bufferKey = `${data.category}-${data.platform}`;

        if (!this.dataBuffer.has(bufferKey)) {
            this.dataBuffer.set(bufferKey, []);
        }

        const buffer = this.dataBuffer.get(bufferKey);
        buffer.unshift(data);

        // Keep only recent data
        if (buffer.length > 1000) {
            this.dataBuffer.set(bufferKey, buffer.slice(0, 1000));
        }
    }

    // Data enrichment helpers
    enrichFeedItem(item, feedInfo) {
        return {
            ...item,
            platform: 'rss',
            category: feedInfo.category,
            source: feedInfo.source,
            type: 'feed-item'
        };
    }

    enrichTweet(tweet, accountInfo) {
        return {
            ...tweet,
            platform: 'twitter',
            category: accountInfo.category,
            source: accountInfo.source,
            type: 'tweet'
        };
    }

    enrichRedditPost(post, subredditInfo) {
        return {
            id: post.id,
            title: post.title,
            content: post.selftext || '',
            url: post.url,
            author: post.author,
            score: post.score,
            comments: post.num_comments,
            timestamp: new Date(post.created_utc * 1000).toISOString(),
            platform: 'reddit',
            category: subredditInfo.category,
            source: subredditInfo.source,
            type: 'reddit-post',
            engagement: {
                likes: post.score,
                comments: post.num_comments
            }
        };
    }

    enrichYouTubeVideo(video, channelInfo) {
        return {
            id: video.id.videoId,
            title: video.snippet.title,
            content: video.snippet.description,
            thumbnail: video.snippet.thumbnails?.medium?.url,
            channelTitle: video.snippet.channelTitle,
            publishedAt: video.snippet.publishedAt,
            timestamp: video.snippet.publishedAt,
            platform: 'youtube',
            category: channelInfo.category,
            source: channelInfo.source,
            type: 'video'
        };
    }

    // Parsing helpers
    async parseRSSFeed(xmlText, feedInfo) {
        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
            const items = xmlDoc.querySelectorAll('item');

            const feedItems = [];
            items.forEach(item => {
                const title = item.querySelector('title')?.textContent;
                const description = item.querySelector('description')?.textContent;
                const link = item.querySelector('link')?.textContent;
                const pubDate = item.querySelector('pubDate')?.textContent;

                if (title && link) {
                    feedItems.push({
                        title: title,
                        content: description || '',
                        url: link,
                        timestamp: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString()
                    });
                }
            });

            return { items: feedItems };
        } catch (error) {
            console.warn('Failed to parse RSS feed:', error.message);
            return null;
        }
    }

    cleanHTMLContent(html) {
        return html.replace(/<[^>]*>/g, '').trim();
    }

    isRelevantContent(text) {
        const relevantKeywords = this.countRelevantKeywords(text);
        return relevantKeywords > 0;
    }

    generateDataId(data) {
        const content = (data.title || '') + (data.content || '') + (data.url || '');
        return this.hashString(content);
    }

    generateAlertId() {
        return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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

    // Public API
    subscribe(callback) {
        this.alertSubscribers.add(callback);
    }

    unsubscribe(callback) {
        this.alertSubscribers.delete(callback);
    }

    notifySubscribers(event, data) {
        this.alertSubscribers.forEach(callback => {
            try {
                callback(event, data);
            } catch (error) {
                console.warn('Subscriber callback error:', error.message);
            }
        });
    }

    getMonitoringStatus() {
        return {
            isActive: this.isActive,
            sources: {
                rss: this.sources.rssFeeds.size,
                twitter: this.sources.twitterAccounts.size,
                reddit: this.sources.redditSubreddits.size,
                youtube: this.sources.youtubeChannels.size,
                websites: this.sources.governmentWebsites.size,
                osint: this.sources.osintSources.size
            },
            rateLimits: this.rateLimits,
            dataBuffer: Array.from(this.dataBuffer.entries()).map(([key, value]) => ({
                source: key,
                count: value.length
            })),
            alerts: this.notificationQueue.length,
            lastUpdate: new Date().toISOString()
        };
    }

    async stopMonitoring() {
        this.isActive = false;
        this.notifySubscribers('system-stopped', { timestamp: new Date().toISOString() });
        console.log('Real-Time Monitoring System stopped');
    }

    // Configuration methods
    setAPIKey(service, key) {
        if (this.config[service]) {
            this.config[service].apiKey = key;
            console.log(`API key configured for ${service}`);
        } else {
            throw new Error(`Unknown service: ${service}`);
        }
    }

    setRedditCredentials(clientId, clientSecret) {
        this.config.reddit.clientId = clientId;
        this.config.reddit.clientSecret = clientSecret;
        console.log('Reddit credentials configured');
    }

    addCustomKeywords(category, keywords) {
        if (!this.keywords[category]) {
            this.keywords[category] = [];
        }
        this.keywords[category].push(...keywords);
    }

    // OSINT Collection Methods (placeholder implementations)
    async collectPublicCalendars() {
        // Implementation would collect from government calendar sources
        return [];
    }

    async collectGovernmentDocuments() {
        // Implementation would scan document repositories
        return [];
    }

    async collectMeetingMinutes() {
        // Implementation would parse meeting minutes archives
        return [];
    }

    async collectFinancialDisclosures() {
        // Implementation would monitor financial disclosure systems
        return [];
    }

    async detectWebsiteChanges(content, websiteInfo, url) {
        // Implementation would detect changes in website content
        return [];
    }

    async processNotificationQueue() {
        // Process queued notifications
        while (this.notificationQueue.length > 0) {
            const alert = this.notificationQueue.shift();
            // Send notifications based on alert recipients
            console.log(`Alert: ${alert.type} - ${alert.data.title}`);
        }
    }
}

// Export for use in Union Civic Platform
window.RealTimeMonitoringSystem = RealTimeMonitoringSystem;
window.realTimeMonitoring = new RealTimeMonitoringSystem();

console.log('Real-Time Monitoring System loaded successfully');
console.log('FREE monitoring sources: Twitter, Reddit, YouTube, RSS, OSINT');
console.log('Use realTimeMonitoring.startMonitoring() to begin monitoring');