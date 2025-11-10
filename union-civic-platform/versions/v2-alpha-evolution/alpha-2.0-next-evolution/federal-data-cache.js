/**
 * Union Civic Platform - Enhanced Caching System
 * Redis-backed caching with memory fallback for federal data integration
 * Intelligent cache management with TTL and data compression
 */

class FederalDataCache {
    constructor(options = {}) {
        this.useRedis = options.useRedis && typeof Redis !== 'undefined';
        this.memoryCache = new Map();
        this.compressionEnabled = options.compression !== false;
        this.maxMemorySize = options.maxMemorySize || 50 * 1024 * 1024; // 50MB default
        this.currentMemorySize = 0;
        this.defaultTTL = options.defaultTTL || 3600000; // 1 hour
        this.stats = {
            hits: 0,
            misses: 0,
            evictions: 0,
            compressionSavings: 0
        };

        // Priority levels for different data types
        this.cachePriorities = {
            'congress-members': 5,      // High priority - static data
            'recent-votes': 4,          // High priority - frequently accessed
            'bill-details': 4,          // High priority - detailed info
            'committee-data': 3,        // Medium priority
            'hearing-schedules': 2,     // Lower priority - time sensitive
            'rss-feeds': 1,             // Lowest priority - constantly changing
            'xml-data': 2               // Lower priority - bulk data
        };

        this.initializeRedis();
        this.startCleanupTimer();
    }

    async initializeRedis() {
        if (!this.useRedis) return;

        try {
            // Check if Redis is available (from package.json dependency)
            if (typeof Redis !== 'undefined') {
                this.redis = new Redis({
                    host: process.env.REDIS_HOST || 'localhost',
                    port: process.env.REDIS_PORT || 6379,
                    password: process.env.REDIS_PASSWORD,
                    db: process.env.REDIS_DB || 0,
                    retryDelayOnFailover: 100,
                    maxRetriesPerRequest: 3,
                    lazyConnect: true,
                    connectTimeout: 5000,
                    keyPrefix: 'union:federal:'
                });

                await this.redis.connect();
                console.log('Redis cache initialized successfully');
            }
        } catch (error) {
            console.warn('Redis unavailable, falling back to memory cache:', error.message);
            this.useRedis = false;
        }
    }

    // Intelligent cache key generation with namespacing
    generateCacheKey(api, endpoint, params = {}) {
        const sanitizedParams = this.sanitizeParams(params);
        const paramsString = JSON.stringify(sanitizedParams, Object.keys(sanitizedParams).sort());
        const hash = this.hashString(`${api}:${endpoint}:${paramsString}`);
        return `federal:${api}:${hash}`;
    }

    // Data type classification for cache priority
    classifyDataType(api, endpoint) {
        if (endpoint.includes('members') || endpoint.includes('person')) {
            return 'congress-members';
        } else if (endpoint.includes('votes') && endpoint.includes('recent')) {
            return 'recent-votes';
        } else if (endpoint.includes('bill') && endpoint.match(/\/\d+$/)) {
            return 'bill-details';
        } else if (endpoint.includes('committee')) {
            return 'committee-data';
        } else if (endpoint.includes('hearing')) {
            return 'hearing-schedules';
        } else if (endpoint.includes('rss') || endpoint.includes('feed')) {
            return 'rss-feeds';
        } else if (endpoint.includes('xml')) {
            return 'xml-data';
        }
        return 'default';
    }

    // Get TTL based on data type and freshness requirements
    getTTLForDataType(dataType) {
        const ttlMap = {
            'congress-members': 7 * 24 * 60 * 60 * 1000,    // 7 days - static data
            'recent-votes': 15 * 60 * 1000,                 // 15 minutes - semi-live data
            'bill-details': 4 * 60 * 60 * 1000,             // 4 hours - detailed info
            'committee-data': 24 * 60 * 60 * 1000,          // 24 hours - stable data
            'hearing-schedules': 2 * 60 * 60 * 1000,        // 2 hours - schedule data
            'rss-feeds': 5 * 60 * 1000,                     // 5 minutes - news feeds
            'xml-data': 30 * 60 * 1000,                     // 30 minutes - bulk data
            'default': this.defaultTTL
        };
        return ttlMap[dataType] || this.defaultTTL;
    }

    // Data compression for large objects
    compressData(data) {
        if (!this.compressionEnabled) return data;

        try {
            const jsonString = JSON.stringify(data);
            if (jsonString.length < 1024) return data; // Don't compress small objects

            // Simple compression using built-in methods
            const compressed = this.simpleCompress(jsonString);
            const savings = jsonString.length - compressed.length;
            this.stats.compressionSavings += savings;

            return {
                __compressed: true,
                data: compressed,
                originalSize: jsonString.length
            };
        } catch (error) {
            console.warn('Compression failed:', error.message);
            return data;
        }
    }

    decompressData(data) {
        if (!data || !data.__compressed) return data;

        try {
            const decompressed = this.simpleDecompress(data.data);
            return JSON.parse(decompressed);
        } catch (error) {
            console.warn('Decompression failed:', error.message);
            return null;
        }
    }

    // Simple compression using base64 and string manipulation
    simpleCompress(str) {
        // Remove common JSON patterns to reduce size
        return str
            .replace(/{"([^"]+)":/g, '{$1:')      // Remove quotes from keys
            .replace(/,"/g, ',"')                 // Simplify comma patterns
            .replace(/\s+/g, ' ')                 // Normalize whitespace
            .trim();
    }

    simpleDecompress(str) {
        // Reverse the compression
        return str.replace(/{([^{:]+):/g, '{"$1":');
    }

    // Get data from cache with fallback chain
    async get(key, api = null, endpoint = null) {
        try {
            let cached = null;

            // Try Redis first if available
            if (this.useRedis && this.redis) {
                try {
                    const redisData = await this.redis.get(key);
                    if (redisData) {
                        cached = JSON.parse(redisData);
                    }
                } catch (error) {
                    console.warn('Redis get error:', error.message);
                }
            }

            // Fallback to memory cache
            if (!cached) {
                cached = this.memoryCache.get(key);
            }

            if (!cached) {
                this.stats.misses++;
                return null;
            }

            // Check TTL
            if (cached.expiresAt && Date.now() > cached.expiresAt) {
                await this.delete(key);
                this.stats.misses++;
                return null;
            }

            this.stats.hits++;

            // Update access time for LRU
            cached.lastAccessed = Date.now();
            if (!this.useRedis) {
                this.memoryCache.set(key, cached);
            }

            // Decompress if needed
            const data = this.decompressData(cached.data);
            return data;

        } catch (error) {
            console.warn('Cache get error:', error.message);
            this.stats.misses++;
            return null;
        }
    }

    // Set data in cache with intelligent TTL and priority
    async set(key, data, options = {}) {
        try {
            const api = options.api;
            const endpoint = options.endpoint;
            const dataType = this.classifyDataType(api || '', endpoint || '');
            const ttl = options.ttl || this.getTTLForDataType(dataType);
            const priority = this.cachePriorities[dataType] || 1;

            const compressed = this.compressData(data);
            const cacheEntry = {
                data: compressed,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                expiresAt: Date.now() + ttl,
                priority: priority,
                dataType: dataType,
                size: this.estimateSize(compressed)
            };

            // Store in Redis if available
            if (this.useRedis && this.redis) {
                try {
                    await this.redis.setex(key, Math.floor(ttl / 1000), JSON.stringify(cacheEntry));
                } catch (error) {
                    console.warn('Redis set error:', error.message);
                }
            }

            // Store in memory cache with size management
            await this.setInMemory(key, cacheEntry);

        } catch (error) {
            console.warn('Cache set error:', error.message);
        }
    }

    async setInMemory(key, cacheEntry) {
        // Check if we need to evict items
        if (this.currentMemorySize + cacheEntry.size > this.maxMemorySize) {
            await this.evictLeastImportant();
        }

        // Remove old entry if exists
        if (this.memoryCache.has(key)) {
            const oldEntry = this.memoryCache.get(key);
            this.currentMemorySize -= oldEntry.size;
        }

        this.memoryCache.set(key, cacheEntry);
        this.currentMemorySize += cacheEntry.size;
    }

    // Intelligent eviction based on priority, access time, and size
    async evictLeastImportant() {
        const entries = Array.from(this.memoryCache.entries());
        if (entries.length === 0) return;

        // Score entries for eviction (lower score = evict first)
        const scoredEntries = entries.map(([key, entry]) => {
            const age = Date.now() - entry.lastAccessed;
            const sizePenalty = entry.size / 1024; // KB
            const priorityBonus = entry.priority * 1000;
            const score = priorityBonus - (age / 1000) - sizePenalty;

            return { key, entry, score };
        });

        // Sort by score and evict lowest scoring entries
        scoredEntries.sort((a, b) => a.score - b.score);
        const toEvict = Math.ceil(entries.length * 0.2); // Evict 20% of entries

        for (let i = 0; i < toEvict && this.currentMemorySize > this.maxMemorySize * 0.8; i++) {
            const { key, entry } = scoredEntries[i];
            this.memoryCache.delete(key);
            this.currentMemorySize -= entry.size;
            this.stats.evictions++;
        }
    }

    // Delete from both caches
    async delete(key) {
        try {
            if (this.useRedis && this.redis) {
                await this.redis.del(key);
            }

            if (this.memoryCache.has(key)) {
                const entry = this.memoryCache.get(key);
                this.currentMemorySize -= entry.size;
                this.memoryCache.delete(key);
            }
        } catch (error) {
            console.warn('Cache delete error:', error.message);
        }
    }

    // Clear all caches
    async clear() {
        try {
            if (this.useRedis && this.redis) {
                await this.redis.flushdb();
            }

            this.memoryCache.clear();
            this.currentMemorySize = 0;
            this.stats = { hits: 0, misses: 0, evictions: 0, compressionSavings: 0 };
        } catch (error) {
            console.warn('Cache clear error:', error.message);
        }
    }

    // Preload common data
    async preloadCommonData(federalDataInstance) {
        console.log('Preloading common federal data...');

        const preloadTasks = [
            // Current Congress members
            { method: 'getCongressMembers', args: [118, 'house'], dataType: 'congress-members' },
            { method: 'getCongressMembers', args: [118, 'senate'], dataType: 'congress-members' },

            // Recent votes
            { method: 'getRecentVotes', args: ['house'], dataType: 'recent-votes' },
            { method: 'getRecentVotes', args: ['senate'], dataType: 'recent-votes' },

            // Committee data
            { method: 'getCommittees', args: [118], dataType: 'committee-data' }
        ];

        const results = await Promise.allSettled(
            preloadTasks.map(async task => {
                try {
                    const result = await federalDataInstance[task.method](...task.args);
                    return { task, result };
                } catch (error) {
                    console.warn(`Preload failed for ${task.method}:`, error.message);
                    return null;
                }
            })
        );

        const successful = results.filter(r => r.status === 'fulfilled' && r.value).length;
        console.log(`Preloaded ${successful}/${preloadTasks.length} datasets`);
    }

    // Cache statistics and health
    getStats() {
        const hitRate = this.stats.hits / (this.stats.hits + this.stats.misses) || 0;

        return {
            performance: {
                hitRate: Math.round(hitRate * 100),
                hits: this.stats.hits,
                misses: this.stats.misses,
                evictions: this.stats.evictions
            },
            memory: {
                used: Math.round(this.currentMemorySize / 1024 / 1024 * 100) / 100, // MB
                max: Math.round(this.maxMemorySize / 1024 / 1024 * 100) / 100, // MB
                entries: this.memoryCache.size,
                utilization: Math.round(this.currentMemorySize / this.maxMemorySize * 100)
            },
            compression: {
                enabled: this.compressionEnabled,
                totalSavings: Math.round(this.stats.compressionSavings / 1024), // KB
            },
            redis: {
                enabled: this.useRedis,
                connected: !!(this.redis && this.redis.status === 'ready')
            }
        };
    }

    // Utility methods
    sanitizeParams(params) {
        const sanitized = {};
        for (const [key, value] of Object.entries(params)) {
            if (typeof value === 'string') {
                sanitized[key] = value.substring(0, 100).replace(/[<>]/g, '');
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
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(36);
    }

    estimateSize(obj) {
        return JSON.stringify(obj).length * 2; // Rough estimate in bytes
    }

    // Cleanup timer for expired entries
    startCleanupTimer() {
        setInterval(() => {
            this.cleanupExpiredEntries();
        }, 5 * 60 * 1000); // Run every 5 minutes
    }

    cleanupExpiredEntries() {
        const now = Date.now();
        let cleaned = 0;

        for (const [key, entry] of this.memoryCache.entries()) {
            if (entry.expiresAt && now > entry.expiresAt) {
                this.memoryCache.delete(key);
                this.currentMemorySize -= entry.size;
                cleaned++;
            }
        }

        if (cleaned > 0) {
            console.log(`Cleaned up ${cleaned} expired cache entries`);
        }
    }

    // Health check
    async healthCheck() {
        const stats = this.getStats();
        const health = {
            status: 'healthy',
            issues: [],
            recommendations: []
        };

        // Check hit rate
        if (stats.performance.hitRate < 30) {
            health.issues.push('Low cache hit rate');
            health.recommendations.push('Consider adjusting TTL values or preloading more data');
        }

        // Check memory usage
        if (stats.memory.utilization > 90) {
            health.issues.push('High memory usage');
            health.recommendations.push('Consider increasing max memory size or enabling compression');
        }

        // Check Redis connection
        if (this.useRedis && !stats.redis.connected) {
            health.issues.push('Redis connection lost');
            health.recommendations.push('Check Redis server status and network connectivity');
        }

        if (health.issues.length > 0) {
            health.status = 'degraded';
        }

        return health;
    }
}

// Export for use in Union Civic Platform
window.FederalDataCache = FederalDataCache;

console.log('Federal Data Cache System loaded successfully');
console.log('Features: Redis backend, Memory fallback, Intelligent eviction, Data compression');