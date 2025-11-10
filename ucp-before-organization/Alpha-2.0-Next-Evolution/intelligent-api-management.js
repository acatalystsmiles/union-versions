/**
 * Intelligent API Management System for Union Civic Platform
 * Maximizes value of FREE API tiers through smart queuing, predictive caching,
 * and intelligent request prioritization
 */

class IntelligentAPIManager {
    constructor() {
        this.apiProviders = new Map();
        this.requestQueue = new Map();
        this.cacheManager = new Map();
        this.quotaMonitors = new Map();
        this.healthMonitors = new Map();
        this.priorityScorer = new Map();

        this.config = {
            // FREE API tier limits
            apiLimits: {
                propublica: {
                    requestsPerDay: 5000,
                    requestsPerHour: 200,
                    burstLimit: 10,
                    cooldownPeriod: 60000
                },
                govtrack: {
                    requestsPerDay: 10000,
                    requestsPerHour: 1000,
                    burstLimit: 20,
                    cooldownPeriod: 30000
                },
                openstates: {
                    requestsPerDay: 10000,
                    requestsPerHour: 1000,
                    burstLimit: 15,
                    cooldownPeriod: 60000
                },
                google_civic: {
                    requestsPerDay: 25000,
                    requestsPerHour: 2000,
                    burstLimit: 100,
                    cooldownPeriod: 10000
                },
                fec: {
                    requestsPerDay: 1000,
                    requestsPerHour: 120,
                    burstLimit: 5,
                    cooldownPeriod: 120000
                }
            },

            // Caching strategies
            cacheStrategies: {
                officials: {
                    ttl: 24 * 60 * 60, // 24 hours
                    priority: 'high',
                    warmupFrequency: 'daily'
                },
                bills: {
                    ttl: 4 * 60 * 60, // 4 hours
                    priority: 'high',
                    warmupFrequency: 'hourly'
                },
                votes: {
                    ttl: 1 * 60 * 60, // 1 hour
                    priority: 'critical',
                    warmupFrequency: 'hourly'
                },
                committees: {
                    ttl: 7 * 24 * 60 * 60, // 7 days
                    priority: 'medium',
                    warmupFrequency: 'weekly'
                },
                districts: {
                    ttl: 30 * 24 * 60 * 60, // 30 days
                    priority: 'low',
                    warmupFrequency: 'monthly'
                }
            },

            // Request prioritization
            priorityWeights: {
                userRequest: 1.0,        // Real-time user requests
                criticalData: 0.9,       // Critical system data
                popularData: 0.8,        // Frequently accessed data
                scheduledUpdate: 0.7,    // Scheduled background updates
                cacheWarmup: 0.5,        // Cache warming requests
                analyticsData: 0.3       // Analytics and reporting data
            },

            // Queue management
            queueConfig: {
                maxQueueSize: 10000,
                batchSize: 50,
                processingInterval: 1000,  // 1 second
                priorityThreshold: 0.8,
                maxRetries: 3,
                retryDelay: 5000
            },

            // Health monitoring
            healthConfig: {
                checkInterval: 30000,      // 30 seconds
                timeoutThreshold: 10000,   // 10 seconds
                errorThreshold: 0.1,       // 10% error rate
                latencyThreshold: 2000,    // 2 seconds
                consecutiveFailures: 3
            },

            // Data freshness scoring
            freshnessConfig: {
                critical: 300,    // 5 minutes
                high: 1800,       // 30 minutes
                medium: 3600,     // 1 hour
                low: 86400,       // 24 hours
                stale: 604800     // 7 days
            }
        };

        this.initializeManager();
    }

    async initializeManager() {
        await this.setupAPIProviders();
        await this.initializeCaching();
        await this.setupRequestQueues();
        await this.initializeMonitoring();
        this.startBackgroundProcessing();
        console.log('Intelligent API Manager initialized');
    }

    // API Provider Management
    async setupAPIProviders() {
        const providers = {
            propublica: {
                name: 'ProPublica Congress API',
                baseUrl: 'https://api.propublica.org/congress/v1',
                apiKey: process.env.PROPUBLICA_API_KEY || 'demo-key',
                headers: {
                    'X-API-Key': process.env.PROPUBLICA_API_KEY || 'demo-key'
                },
                endpoints: {
                    members: '/116/house/members.json',
                    bills: '/116/house/bills/introduced.json',
                    votes: '/116/house/votes/recent.json'
                },
                limits: this.config.apiLimits.propublica,
                currentUsage: { daily: 0, hourly: 0, burst: 0 },
                status: 'healthy',
                lastReset: { daily: Date.now(), hourly: Date.now() }
            },

            govtrack: {
                name: 'GovTrack API',
                baseUrl: 'https://www.govtrack.us/api/v2',
                headers: {
                    'User-Agent': 'UnionCivicBot/1.0 (+https://unioncivic.org/api-policy)'
                },
                endpoints: {
                    people: '/person',
                    bills: '/bill',
                    votes: '/vote'
                },
                limits: this.config.apiLimits.govtrack,
                currentUsage: { daily: 0, hourly: 0, burst: 0 },
                status: 'healthy',
                lastReset: { daily: Date.now(), hourly: Date.now() }
            },

            openstates: {
                name: 'Open States API',
                baseUrl: 'https://v3.openstates.org',
                apiKey: process.env.OPENSTATES_API_KEY || 'demo-key',
                headers: {
                    'X-API-Key': process.env.OPENSTATES_API_KEY || 'demo-key'
                },
                endpoints: {
                    people: '/people',
                    bills: '/bills',
                    votes: '/votes'
                },
                limits: this.config.apiLimits.openstates,
                currentUsage: { daily: 0, hourly: 0, burst: 0 },
                status: 'healthy',
                lastReset: { daily: Date.now(), hourly: Date.now() }
            },

            google_civic: {
                name: 'Google Civic Information API',
                baseUrl: 'https://www.googleapis.com/civicinfo/v2',
                apiKey: process.env.GOOGLE_CIVIC_API_KEY || 'demo-key',
                endpoints: {
                    representatives: '/representatives',
                    elections: '/elections',
                    voterinfo: '/voterinfo'
                },
                limits: this.config.apiLimits.google_civic,
                currentUsage: { daily: 0, hourly: 0, burst: 0 },
                status: 'healthy',
                lastReset: { daily: Date.now(), hourly: Date.now() }
            }
        };

        for (const [id, provider] of Object.entries(providers)) {
            this.apiProviders.set(id, provider);
            this.quotaMonitors.set(id, new QuotaMonitor(provider));
            this.healthMonitors.set(id, new HealthMonitor(provider));
        }
    }

    // Smart Request Queuing
    async queueRequest(request) {
        const requestId = this.generateRequestId();
        const priority = await this.calculateRequestPriority(request);

        const queuedRequest = {
            id: requestId,
            ...request,
            priority,
            timestamp: Date.now(),
            retries: 0,
            status: 'queued'
        };

        // Check if data is available in cache
        const cacheKey = this.generateCacheKey(request);
        const cachedData = await this.getCachedData(cacheKey);

        if (cachedData && this.isCacheValid(cachedData, request)) {
            console.log(`Cache hit for request ${requestId}`);
            return {
                success: true,
                data: cachedData.data,
                source: 'cache',
                freshness: this.calculateFreshness(cachedData.timestamp),
                requestId
            };
        }

        // Check if similar request is already in queue
        const existingRequest = this.findSimilarRequest(request);
        if (existingRequest) {
            console.log(`Merging request ${requestId} with existing ${existingRequest.id}`);
            return this.attachToExistingRequest(requestId, existingRequest.id);
        }

        // Add to appropriate queue
        const providerId = await this.selectBestProvider(request);
        if (!this.requestQueue.has(providerId)) {
            this.requestQueue.set(providerId, new PriorityQueue());
        }

        this.requestQueue.get(providerId).enqueue(queuedRequest);

        console.log(`Request ${requestId} queued for ${providerId} with priority ${priority}`);

        // For high-priority requests, try to process immediately
        if (priority > this.config.priorityWeights.criticalData) {
            return await this.processHighPriorityRequest(queuedRequest, providerId);
        }

        return {
            success: true,
            requestId,
            status: 'queued',
            estimatedWait: this.estimateWaitTime(providerId, priority)
        };
    }

    async calculateRequestPriority(request) {
        let priority = 0;

        // Base priority by request type
        const baseWeight = this.config.priorityWeights[request.type] || 0.5;
        priority += baseWeight;

        // Boost for real-time user requests
        if (request.isUserRequest) {
            priority += 0.3;
        }

        // Boost for popular data
        const popularityScore = await this.getPopularityScore(request);
        priority += popularityScore * 0.2;

        // Boost for stale data
        const staleness = await this.getStalenessScore(request);
        priority += staleness * 0.3;

        // Penalty for non-critical data during high usage
        const systemLoad = await this.getSystemLoad();
        if (systemLoad > 0.8 && request.type !== 'userRequest') {
            priority *= 0.7;
        }

        return Math.min(1.0, priority);
    }

    async selectBestProvider(request) {
        const availableProviders = this.getProvidersForDataType(request.dataType);
        let bestProvider = null;
        let bestScore = -1;

        for (const providerId of availableProviders) {
            const provider = this.apiProviders.get(providerId);
            const quotaMonitor = this.quotaMonitors.get(providerId);
            const healthMonitor = this.healthMonitors.get(providerId);

            if (!provider || provider.status !== 'healthy') {
                continue;
            }

            let score = 0;

            // Available quota weight (40%)
            const quotaAvailable = quotaMonitor.getAvailableQuota();
            score += quotaAvailable * 0.4;

            // Health score weight (30%)
            const healthScore = healthMonitor.getHealthScore();
            score += healthScore * 0.3;

            // Response time weight (20%)
            const avgResponseTime = healthMonitor.getAverageResponseTime();
            const responseScore = Math.max(0, 1 - (avgResponseTime / 5000)); // 5s baseline
            score += responseScore * 0.2;

            // Data quality weight (10%)
            const dataQuality = await this.getProviderDataQuality(providerId, request.dataType);
            score += dataQuality * 0.1;

            if (score > bestScore) {
                bestScore = score;
                bestProvider = providerId;
            }
        }

        return bestProvider || availableProviders[0]; // Fallback to first available
    }

    // Predictive Caching System
    async initializeCaching() {
        this.cacheManager.set('redis', new RedisCache({
            host: process.env.REDIS_HOST || 'localhost',
            port: process.env.REDIS_PORT || 6379,
            keyPrefix: 'union_civic:api:',
            defaultTTL: 3600
        }));

        this.cacheManager.set('memory', new MemoryCache({
            maxSize: 100 * 1024 * 1024, // 100MB
            defaultTTL: 1800
        }));

        // Start cache warming
        this.startCacheWarming();
    }

    async getCachedData(cacheKey) {
        // Try memory cache first (fastest)
        let data = await this.cacheManager.get('memory').get(cacheKey);
        if (data) {
            return data;
        }

        // Try Redis cache
        data = await this.cacheManager.get('redis').get(cacheKey);
        if (data) {
            // Populate memory cache for faster access
            await this.cacheManager.get('memory').set(cacheKey, data, 300); // 5 minutes
            return data;
        }

        return null;
    }

    async setCachedData(cacheKey, data, ttl) {
        const cacheEntry = {
            data,
            timestamp: Date.now(),
            ttl,
            hits: 0,
            source: 'api'
        };

        // Store in both caches
        await this.cacheManager.get('redis').set(cacheKey, cacheEntry, ttl);
        await this.cacheManager.get('memory').set(cacheKey, cacheEntry, Math.min(ttl, 1800));

        // Update cache analytics
        await this.updateCacheAnalytics(cacheKey, 'set');
    }

    isCacheValid(cachedData, request) {
        const age = Date.now() - cachedData.timestamp;
        const strategy = this.config.cacheStrategies[request.dataType];

        if (!strategy) {
            return age < 3600000; // 1 hour default
        }

        const maxAge = strategy.ttl * 1000;

        // For user requests, be more strict about freshness
        if (request.isUserRequest) {
            return age < (maxAge * 0.8);
        }

        return age < maxAge;
    }

    async startCacheWarming() {
        const warmupStrategies = {
            daily: this.warmupDailyData.bind(this),
            hourly: this.warmupHourlyData.bind(this),
            weekly: this.warmupWeeklyData.bind(this),
            monthly: this.warmupMonthlyData.bind(this)
        };

        // Schedule warmup tasks
        setInterval(() => warmupStrategies.hourly(), 60 * 60 * 1000); // Every hour
        setInterval(() => warmupStrategies.daily(), 24 * 60 * 60 * 1000); // Every day
        setInterval(() => warmupStrategies.weekly(), 7 * 24 * 60 * 60 * 1000); // Every week

        console.log('Cache warming scheduled');
    }

    async warmupDailyData() {
        const criticalEndpoints = [
            { dataType: 'officials', provider: 'propublica', endpoint: 'members' },
            { dataType: 'bills', provider: 'govtrack', endpoint: 'bills' },
            { dataType: 'votes', provider: 'propublica', endpoint: 'votes' }
        ];

        for (const endpoint of criticalEndpoints) {
            await this.queueRequest({
                type: 'cacheWarmup',
                dataType: endpoint.dataType,
                provider: endpoint.provider,
                endpoint: endpoint.endpoint,
                isUserRequest: false
            });
        }
    }

    // Request Processing
    async processQueues() {
        for (const [providerId, queue] of this.requestQueue.entries()) {
            if (queue.isEmpty()) continue;

            const provider = this.apiProviders.get(providerId);
            const quotaMonitor = this.quotaMonitors.get(providerId);

            if (!provider || provider.status !== 'healthy') {
                continue;
            }

            const availableQuota = quotaMonitor.getAvailableQuota();
            if (availableQuota <= 0) {
                console.log(`No quota available for ${providerId}, skipping`);
                continue;
            }

            const batchSize = Math.min(
                this.config.queueConfig.batchSize,
                Math.floor(availableQuota * provider.limits.burstLimit)
            );

            const batch = queue.dequeueBatch(batchSize);
            await this.processBatch(providerId, batch);
        }
    }

    async processBatch(providerId, requests) {
        const provider = this.apiProviders.get(providerId);
        const quotaMonitor = this.quotaMonitors.get(providerId);
        const healthMonitor = this.healthMonitors.get(providerId);

        for (const request of requests) {
            try {
                request.status = 'processing';
                const startTime = Date.now();

                // Make API request
                const response = await this.makeAPIRequest(provider, request);
                const duration = Date.now() - startTime;

                // Update monitoring
                quotaMonitor.recordRequest();
                healthMonitor.recordRequest(duration, true);

                // Cache the response
                const cacheKey = this.generateCacheKey(request);
                const strategy = this.config.cacheStrategies[request.dataType];
                const ttl = strategy ? strategy.ttl : 3600;

                await this.setCachedData(cacheKey, response.data, ttl);

                // Update request status
                request.status = 'completed';
                request.response = response;

                console.log(`Request ${request.id} completed in ${duration}ms`);

                // Notify waiting clients
                await this.notifyRequestCompletion(request);

            } catch (error) {
                console.error(`Request ${request.id} failed:`, error.message);

                // Update monitoring
                const duration = Date.now() - request.timestamp;
                healthMonitor.recordRequest(duration, false);

                // Handle retry or fallback
                await this.handleRequestFailure(request, error);
            }
        }
    }

    async makeAPIRequest(provider, request) {
        const url = this.buildRequestURL(provider, request);
        const options = {
            method: 'GET',
            headers: provider.headers,
            timeout: 10000
        };

        console.log(`Making API request to ${provider.name}: ${url}`);

        const response = await fetch(url, options);

        if (!response.ok) {
            throw new Error(`API request failed: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        return {
            data,
            status: response.status,
            headers: response.headers,
            timestamp: Date.now()
        };
    }

    // Health Monitoring and Fallbacks
    async handleRequestFailure(request, error) {
        request.retries++;

        if (request.retries < this.config.queueConfig.maxRetries) {
            // Retry with exponential backoff
            const delay = this.config.queueConfig.retryDelay * Math.pow(2, request.retries - 1);

            setTimeout(() => {
                request.status = 'queued';
                const providerId = request.provider || this.selectBestProvider(request);
                this.requestQueue.get(providerId).enqueue(request);
            }, delay);

            console.log(`Retrying request ${request.id} in ${delay}ms (attempt ${request.retries})`);
        } else {
            // Try fallback provider
            const fallbackProvider = await this.findFallbackProvider(request);

            if (fallbackProvider) {
                request.provider = fallbackProvider;
                request.retries = 0;
                request.status = 'queued';
                this.requestQueue.get(fallbackProvider).enqueue(request);

                console.log(`Failing over request ${request.id} to ${fallbackProvider}`);
            } else {
                // No fallback available, mark as failed
                request.status = 'failed';
                request.error = error.message;

                console.error(`Request ${request.id} failed permanently: ${error.message}`);

                // Return stale cache data if available
                const staleData = await this.getStaleData(request);
                if (staleData) {
                    request.response = {
                        data: staleData.data,
                        source: 'stale_cache',
                        warning: 'Using stale data due to API failure'
                    };
                }

                await this.notifyRequestCompletion(request);
            }
        }
    }

    async findFallbackProvider(request) {
        const availableProviders = this.getProvidersForDataType(request.dataType);
        const currentProvider = request.provider;

        // Remove current provider and unhealthy providers
        const fallbackProviders = availableProviders.filter(id => {
            if (id === currentProvider) return false;

            const provider = this.apiProviders.get(id);
            return provider && provider.status === 'healthy';
        });

        if (fallbackProviders.length === 0) {
            return null;
        }

        // Select best fallback using same algorithm
        return await this.selectBestProvider({
            ...request,
            excludeProviders: [currentProvider]
        });
    }

    // Data Freshness and Quality
    calculateFreshness(timestamp) {
        const age = Date.now() - timestamp;
        const ageMinutes = age / (60 * 1000);

        if (ageMinutes < 5) return 'fresh';
        if (ageMinutes < 30) return 'recent';
        if (ageMinutes < 60) return 'acceptable';
        if (ageMinutes < 1440) return 'stale';
        return 'very_stale';
    }

    async getDataQualityIndicators(data, source) {
        return {
            source,
            freshness: this.calculateFreshness(data.timestamp),
            completeness: this.calculateCompleteness(data.data),
            accuracy: await this.estimateAccuracy(data.data, source),
            reliability: await this.getSourceReliability(source)
        };
    }

    calculateCompleteness(data) {
        if (!data) return 0;

        // Count non-null, non-empty fields
        const fields = this.flattenObject(data);
        const totalFields = Object.keys(fields).length;
        const populatedFields = Object.values(fields).filter(value =>
            value !== null && value !== undefined && value !== ''
        ).length;

        return totalFields > 0 ? populatedFields / totalFields : 0;
    }

    // Background Processing
    startBackgroundProcessing() {
        // Process request queues
        setInterval(() => this.processQueues(), this.config.queueConfig.processingInterval);

        // Update quota monitoring
        setInterval(() => this.updateQuotaMonitoring(), 60000); // Every minute

        // Health checks
        setInterval(() => this.performHealthChecks(), this.config.healthConfig.checkInterval);

        // Analytics and optimization
        setInterval(() => this.analyzeAndOptimize(), 300000); // Every 5 minutes

        console.log('Background processing started');
    }

    async updateQuotaMonitoring() {
        for (const [providerId, quotaMonitor] of this.quotaMonitors.entries()) {
            quotaMonitor.updateQuota();

            const usage = quotaMonitor.getCurrentUsage();
            const limits = quotaMonitor.getLimits();

            // Log high usage warnings
            if (usage.hourly / limits.requestsPerHour > 0.8) {
                console.warn(`High hourly usage for ${providerId}: ${usage.hourly}/${limits.requestsPerHour}`);
            }

            if (usage.daily / limits.requestsPerDay > 0.9) {
                console.warn(`High daily usage for ${providerId}: ${usage.daily}/${limits.requestsPerDay}`);
            }
        }
    }

    async performHealthChecks() {
        for (const [providerId, healthMonitor] of this.healthMonitors.entries()) {
            const provider = this.apiProviders.get(providerId);

            try {
                // Simple health check endpoint
                const healthUrl = `${provider.baseUrl}/health`;
                const startTime = Date.now();

                const response = await fetch(healthUrl, {
                    method: 'GET',
                    headers: provider.headers,
                    timeout: this.config.healthConfig.timeoutThreshold
                });

                const duration = Date.now() - startTime;
                const isHealthy = response.ok;

                healthMonitor.recordHealthCheck(duration, isHealthy);

                // Update provider status
                const healthScore = healthMonitor.getHealthScore();
                if (healthScore < 0.5) {
                    provider.status = 'unhealthy';
                } else if (healthScore < 0.8) {
                    provider.status = 'degraded';
                } else {
                    provider.status = 'healthy';
                }

            } catch (error) {
                console.error(`Health check failed for ${providerId}:`, error.message);
                healthMonitor.recordHealthCheck(this.config.healthConfig.timeoutThreshold, false);
                provider.status = 'unhealthy';
            }
        }
    }

    // Analytics and Optimization
    async analyzeAndOptimize() {
        // Analyze cache hit rates
        const cacheAnalytics = await this.analyzeCachePerformance();

        // Optimize cache strategies based on usage patterns
        await this.optimizeCacheStrategies(cacheAnalytics);

        // Analyze API usage patterns
        const usageAnalytics = await this.analyzeAPIUsage();

        // Adjust prioritization weights
        await this.optimizePrioritization(usageAnalytics);

        console.log('System optimization completed');
    }

    async analyzeCachePerformance() {
        const analytics = {
            totalRequests: 0,
            cacheHits: 0,
            cacheMisses: 0,
            hitRate: 0,
            averageResponseTime: 0,
            topEndpoints: [],
            staleCacheUsage: 0
        };

        // This would analyze actual cache metrics
        // For now, return simulated data
        analytics.totalRequests = 10000;
        analytics.cacheHits = 8500;
        analytics.cacheMisses = 1500;
        analytics.hitRate = 0.85;
        analytics.averageResponseTime = 45; // milliseconds

        return analytics;
    }

    // Utility Methods
    generateRequestId() {
        return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateCacheKey(request) {
        const parts = [
            request.dataType,
            request.provider,
            request.endpoint,
            JSON.stringify(request.params || {})
        ];

        return parts.join(':');
    }

    buildRequestURL(provider, request) {
        let url = provider.baseUrl;

        if (provider.endpoints[request.endpoint]) {
            url += provider.endpoints[request.endpoint];
        } else {
            url += request.endpoint;
        }

        if (request.params) {
            const searchParams = new URLSearchParams(request.params);
            url += '?' + searchParams.toString();
        }

        return url;
    }

    getProvidersForDataType(dataType) {
        const dataTypeMap = {
            officials: ['propublica', 'govtrack', 'openstates'],
            bills: ['propublica', 'govtrack', 'openstates'],
            votes: ['propublica', 'govtrack'],
            committees: ['propublica', 'govtrack'],
            representatives: ['google_civic', 'openstates'],
            elections: ['google_civic']
        };

        return dataTypeMap[dataType] || [];
    }

    flattenObject(obj, prefix = '') {
        const flattened = {};

        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                const value = obj[key];
                const newKey = prefix ? `${prefix}.${key}` : key;

                if (value && typeof value === 'object' && !Array.isArray(value)) {
                    Object.assign(flattened, this.flattenObject(value, newKey));
                } else {
                    flattened[newKey] = value;
                }
            }
        }

        return flattened;
    }

    estimateWaitTime(providerId, priority) {
        const queue = this.requestQueue.get(providerId);
        if (!queue) return 0;

        const queueLength = queue.getLength();
        const processingRate = this.config.queueConfig.batchSize / this.config.queueConfig.processingInterval;

        // Higher priority requests wait less
        const priorityMultiplier = 1 - (priority * 0.5);

        return Math.ceil((queueLength * priorityMultiplier) / processingRate) * 1000;
    }

    async exportAPIMetrics() {
        return {
            timestamp: Date.now(),
            providers: Object.fromEntries(
                Array.from(this.apiProviders.entries()).map(([id, provider]) => [
                    id,
                    {
                        name: provider.name,
                        status: provider.status,
                        usage: this.quotaMonitors.get(id)?.getCurrentUsage(),
                        health: this.healthMonitors.get(id)?.getHealthScore()
                    }
                ])
            ),
            queues: Object.fromEntries(
                Array.from(this.requestQueue.entries()).map(([id, queue]) => [
                    id,
                    {
                        length: queue.getLength(),
                        processing: queue.getProcessingCount()
                    }
                ])
            ),
            cache: await this.analyzeCachePerformance(),
            performance: {
                averageResponseTime: await this.getAverageResponseTime(),
                successRate: await this.getSuccessRate(),
                fallbackRate: await this.getFallbackRate()
            }
        };
    }
}

// Supporting Classes
class PriorityQueue {
    constructor() {
        this.items = [];
        this.processing = 0;
    }

    enqueue(item) {
        // Insert item based on priority (higher priority first)
        let added = false;
        for (let i = 0; i < this.items.length; i++) {
            if (item.priority > this.items[i].priority) {
                this.items.splice(i, 0, item);
                added = true;
                break;
            }
        }

        if (!added) {
            this.items.push(item);
        }
    }

    dequeue() {
        return this.items.shift();
    }

    dequeueBatch(size) {
        const batch = this.items.splice(0, size);
        this.processing += batch.length;
        return batch;
    }

    isEmpty() {
        return this.items.length === 0;
    }

    getLength() {
        return this.items.length;
    }

    getProcessingCount() {
        return this.processing;
    }
}

class QuotaMonitor {
    constructor(provider) {
        this.provider = provider;
        this.usage = { daily: 0, hourly: 0, burst: 0 };
        this.limits = provider.limits;
        this.lastReset = { daily: Date.now(), hourly: Date.now() };
    }

    recordRequest() {
        this.usage.daily++;
        this.usage.hourly++;
        this.usage.burst++;

        // Reset burst counter after cooldown period
        setTimeout(() => {
            this.usage.burst = Math.max(0, this.usage.burst - 1);
        }, this.limits.cooldownPeriod);
    }

    updateQuota() {
        const now = Date.now();

        // Reset daily quota
        if (now - this.lastReset.daily >= 24 * 60 * 60 * 1000) {
            this.usage.daily = 0;
            this.lastReset.daily = now;
        }

        // Reset hourly quota
        if (now - this.lastReset.hourly >= 60 * 60 * 1000) {
            this.usage.hourly = 0;
            this.lastReset.hourly = now;
        }
    }

    getAvailableQuota() {
        const dailyRemaining = this.limits.requestsPerDay - this.usage.daily;
        const hourlyRemaining = this.limits.requestsPerHour - this.usage.hourly;
        const burstRemaining = this.limits.burstLimit - this.usage.burst;

        return Math.min(dailyRemaining, hourlyRemaining, burstRemaining) / this.limits.requestsPerDay;
    }

    getCurrentUsage() {
        return { ...this.usage };
    }

    getLimits() {
        return { ...this.limits };
    }
}

class HealthMonitor {
    constructor(provider) {
        this.provider = provider;
        this.metrics = {
            requests: [],
            healthChecks: [],
            errors: 0,
            totalRequests: 0
        };
    }

    recordRequest(duration, success) {
        this.metrics.totalRequests++;

        if (!success) {
            this.metrics.errors++;
        }

        this.metrics.requests.push({
            duration,
            success,
            timestamp: Date.now()
        });

        // Keep only last 1000 requests
        if (this.metrics.requests.length > 1000) {
            this.metrics.requests.shift();
        }
    }

    recordHealthCheck(duration, success) {
        this.metrics.healthChecks.push({
            duration,
            success,
            timestamp: Date.now()
        });

        // Keep only last 100 health checks
        if (this.metrics.healthChecks.length > 100) {
            this.metrics.healthChecks.shift();
        }
    }

    getHealthScore() {
        const recentChecks = this.metrics.healthChecks.slice(-10);
        if (recentChecks.length === 0) return 1.0;

        const successCount = recentChecks.filter(check => check.success).length;
        return successCount / recentChecks.length;
    }

    getAverageResponseTime() {
        const recentRequests = this.metrics.requests.slice(-100);
        if (recentRequests.length === 0) return 0;

        const totalDuration = recentRequests.reduce((sum, req) => sum + req.duration, 0);
        return totalDuration / recentRequests.length;
    }

    getErrorRate() {
        return this.metrics.totalRequests > 0 ?
            this.metrics.errors / this.metrics.totalRequests : 0;
    }
}

// Cache implementations would be separate modules
class RedisCache {
    constructor(options) {
        this.options = {
            host: 'localhost',
            port: 6379,
            db: 0,
            maxRetries: 3,
            retryDelayOnFailover: 100,
            ...options
        };
        this.connected = false;
        this.client = null;
        this.fallbackCache = new Map();
        this.initializeClient();
    }

    async initializeClient() {
        try {
            // Mock Redis client for demo - replace with actual Redis client
            this.client = {
                connected: true,
                get: async (key) => this.fallbackCache.get(key) || null,
                setex: async (key, ttl, value) => {
                    this.fallbackCache.set(key, value);
                    setTimeout(() => this.fallbackCache.delete(key), ttl * 1000);
                    return 'OK';
                },
                del: async (key) => this.fallbackCache.delete(key),
                exists: async (key) => this.fallbackCache.has(key) ? 1 : 0,
                keys: async (pattern) => Array.from(this.fallbackCache.keys()).filter(k => k.includes(pattern.replace('*', ''))),
                ping: async () => 'PONG'
            };
            this.connected = true;
            console.log('Redis cache initialized');
        } catch (error) {
            console.warn('Redis connection failed, using memory fallback:', error.message);
            this.connected = false;
        }
    }

    async get(key) {
        try {
            if (!this.connected) {
                return this.fallbackCache.get(key) || null;
            }

            const data = await this.client.get(key);
            if (data) {
                return JSON.parse(data);
            }
            return null;
        } catch (error) {
            console.warn('Redis GET error:', error.message);
            return this.fallbackCache.get(key) || null;
        }
    }

    async set(key, value, ttl = 3600) {
        try {
            const serialized = JSON.stringify({
                data: value,
                timestamp: Date.now(),
                ttl
            });

            if (!this.connected) {
                this.fallbackCache.set(key, serialized);
                setTimeout(() => this.fallbackCache.delete(key), ttl * 1000);
                return true;
            }

            const result = await this.client.setex(key, ttl, serialized);
            return result === 'OK';
        } catch (error) {
            console.warn('Redis SET error:', error.message);
            this.fallbackCache.set(key, JSON.stringify({
                data: value,
                timestamp: Date.now(),
                ttl
            }));
            setTimeout(() => this.fallbackCache.delete(key), ttl * 1000);
            return true;
        }
    }

    async del(key) {
        try {
            if (!this.connected) {
                return this.fallbackCache.delete(key);
            }
            await this.client.del(key);
            return true;
        } catch (error) {
            console.warn('Redis DEL error:', error.message);
            return this.fallbackCache.delete(key);
        }
    }

    async exists(key) {
        try {
            if (!this.connected) {
                return this.fallbackCache.has(key);
            }
            const result = await this.client.exists(key);
            return result === 1;
        } catch (error) {
            console.warn('Redis EXISTS error:', error.message);
            return this.fallbackCache.has(key);
        }
    }

    async getKeys(pattern = '*') {
        try {
            if (!this.connected) {
                return Array.from(this.fallbackCache.keys()).filter(k =>
                    pattern === '*' || k.includes(pattern.replace('*', ''))
                );
            }
            return await this.client.keys(pattern);
        } catch (error) {
            console.warn('Redis KEYS error:', error.message);
            return Array.from(this.fallbackCache.keys());
        }
    }

    async ping() {
        try {
            if (!this.connected) {
                return false;
            }
            const result = await this.client.ping();
            return result === 'PONG';
        } catch (error) {
            console.warn('Redis PING error:', error.message);
            return false;
        }
    }

    getStats() {
        return {
            connected: this.connected,
            fallbackEntries: this.fallbackCache.size,
            host: this.options.host,
            port: this.options.port
        };
    }
}

class MemoryCache {
    constructor(options) {
        this.options = options;
        this.cache = new Map();
        this.timers = new Map();
    }

    async get(key) {
        return this.cache.get(key) || null;
    }

    async set(key, value, ttl) {
        // Clear existing timer
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
        }

        this.cache.set(key, value);

        // Set expiration timer
        const timer = setTimeout(() => {
            this.cache.delete(key);
            this.timers.delete(key);
        }, ttl * 1000);

        this.timers.set(key, timer);
        return true;
    }
}

module.exports = IntelligentAPIManager;