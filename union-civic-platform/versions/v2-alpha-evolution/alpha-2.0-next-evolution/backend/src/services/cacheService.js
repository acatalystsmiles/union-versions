import Redis from 'ioredis';
import { pool } from '../config/database.js';

class CacheService {
    constructor() {
        // Redis configuration for production performance
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: process.env.REDIS_PORT || 6379,
            password: process.env.REDIS_PASSWORD,
            db: process.env.REDIS_DB || 0,
            retryDelayOnFailover: 100,
            maxRetriesPerRequest: 3,
            lazyConnect: true,
            keepAlive: 30000,
            family: 4,
            // Performance optimizations
            keyPrefix: 'ucp:',
            commandTimeout: 5000,
            connectTimeout: 10000,
            // Connection pooling
            maxMemoryPolicy: 'allkeys-lru',
            // Compression for large payloads
            compression: 'gzip',
            // Pipeline settings for bulk operations
            enableAutoPipelining: true,
            maxRetriesPerRequest: 3
        });

        // Cache TTL configurations (in seconds)
        this.ttl = {
            short: 300,        // 5 minutes - real-time data
            medium: 3600,      // 1 hour - frequently changing data
            long: 86400,       // 24 hours - stable data
            extended: 604800   // 7 days - rarely changing data
        };

        // Initialize cache statistics
        this.stats = {
            hits: 0,
            misses: 0,
            sets: 0,
            deletes: 0,
            errors: 0
        };

        this.setupErrorHandling();
        this.setupPerformanceMonitoring();
    }

    setupErrorHandling() {
        this.redis.on('error', (error) => {
            console.error('Redis Cache Error:', error);
            this.stats.errors++;
        });

        this.redis.on('connect', () => {
            console.log('✅ Redis Cache Connected');
        });

        this.redis.on('ready', () => {
            console.log('🚀 Redis Cache Ready for Operations');
        });
    }

    setupPerformanceMonitoring() {
        // Monitor cache performance every 5 minutes
        setInterval(() => {
            this.logCacheStats();
            this.optimizeCache();
        }, 300000);
    }

    // ===== CORE CACHE OPERATIONS =====

    async get(key, options = {}) {
        try {
            const { deserialize = true, compression = false } = options;
            
            const cacheKey = this.buildKey(key);
            let value = await this.redis.get(cacheKey);
            
            if (value === null) {
                this.stats.misses++;
                return null;
            }

            this.stats.hits++;
            
            if (compression) {
                value = await this.decompress(value);
            }
            
            return deserialize ? JSON.parse(value) : value;
        } catch (error) {
            console.error('Cache GET error:', error);
            this.stats.errors++;
            return null;
        }
    }

    async set(key, value, ttl = this.ttl.medium, options = {}) {
        try {
            const { serialize = true, compression = false } = options;
            
            const cacheKey = this.buildKey(key);
            let serializedValue = serialize ? JSON.stringify(value) : value;
            
            if (compression) {
                serializedValue = await this.compress(serializedValue);
            }
            
            await this.redis.setex(cacheKey, ttl, serializedValue);
            this.stats.sets++;
            
            return true;
        } catch (error) {
            console.error('Cache SET error:', error);
            this.stats.errors++;
            return false;
        }
    }

    async getOrSet(key, fetchFunction, ttl = this.ttl.medium, options = {}) {
        let cachedValue = await this.get(key, options);
        
        if (cachedValue !== null) {
            return cachedValue;
        }
        
        try {
            const freshValue = await fetchFunction();
            await this.set(key, freshValue, ttl, options);
            return freshValue;
        } catch (error) {
            console.error('Cache getOrSet error:', error);
            throw error;
        }
    }

    async delete(key) {
        try {
            const cacheKey = this.buildKey(key);
            const result = await this.redis.del(cacheKey);
            if (result) this.stats.deletes++;
            return result > 0;
        } catch (error) {
            console.error('Cache DELETE error:', error);
            this.stats.errors++;
            return false;
        }
    }

    async deletePattern(pattern) {
        try {
            const keys = await this.redis.keys(this.buildKey(pattern));
            if (keys.length > 0) {
                const deleted = await this.redis.del(...keys);
                this.stats.deletes += deleted;
                return deleted;
            }
            return 0;
        } catch (error) {
            console.error('Cache DELETE PATTERN error:', error);
            this.stats.errors++;
            return 0;
        }
    }

    // ===== DATABASE QUERY CACHING =====

    async cachedQuery(sqlQuery, params = [], cacheKey, ttl = this.ttl.medium) {
        return await this.getOrSet(
            cacheKey || this.generateQueryKey(sqlQuery, params),
            async () => {
                const result = await pool.query(sqlQuery, params);
                return result.rows;
            },
            ttl,
            { compression: true }
        );
    }

    async cachedCount(table, conditions = '', params = [], ttl = this.ttl.short) {
        const cacheKey = `count:${table}:${this.hashConditions(conditions, params)}`;
        return await this.getOrSet(
            cacheKey,
            async () => {
                const query = conditions ? 
                    `SELECT COUNT(*) FROM ${table} WHERE ${conditions}` :
                    `SELECT COUNT(*) FROM ${table}`;
                const result = await pool.query(query, params);
                return parseInt(result.rows[0].count);
            },
            ttl
        );
    }

    async cachedAggregate(table, aggregateType, column, conditions = '', params = [], ttl = this.ttl.medium) {
        const cacheKey = `${aggregateType}:${table}:${column}:${this.hashConditions(conditions, params)}`;
        return await this.getOrSet(
            cacheKey,
            async () => {
                const query = conditions ? 
                    `SELECT ${aggregateType}(${column}) FROM ${table} WHERE ${conditions}` :
                    `SELECT ${aggregateType}(${column}) FROM ${table}`;
                const result = await pool.query(query, params);
                return result.rows[0][aggregateType.toLowerCase()];
            },
            ttl
        );
    }

    // ===== SPECIALIZED CACHING METHODS =====

    async cacheCongressMembers(refresh = false) {
        const cacheKey = 'congress:members:all';
        
        if (refresh) {
            await this.delete(cacheKey);
        }
        
        return await this.getOrSet(
            cacheKey,
            async () => {
                const result = await pool.query(`
                    SELECT id, name, first_name, last_name, party, chamber, 
                           state, district, twitter_account, facebook_account,
                           youtube_account, website, phone, email, office
                    FROM congress_members 
                    WHERE active = true 
                    ORDER BY state, last_name
                `);
                return result.rows;
            },
            this.ttl.long
        );
    }

    async cacheCampaignFinanceData(candidateId, cycle, refresh = false) {
        const cacheKey = `finance:candidate:${candidateId}:${cycle}`;
        
        if (refresh) {
            await this.delete(cacheKey);
        }
        
        return await this.getOrSet(
            cacheKey,
            async () => {
                const result = await pool.query(`
                    SELECT * FROM campaign_finance_summary 
                    WHERE candidate_id = $1 AND cycle = $2
                `, [candidateId, cycle]);
                return result.rows[0] || null;
            },
            this.ttl.long,
            { compression: true }
        );
    }

    async cacheSocialSentiment(representativeId, timeRange = '24h', refresh = false) {
        const cacheKey = `sentiment:${representativeId}:${timeRange}`;
        
        if (refresh) {
            await this.delete(cacheKey);
        }
        
        return await this.getOrSet(
            cacheKey,
            async () => {
                const result = await pool.query(`
                    SELECT 
                        AVG(sentiment_score) as avg_sentiment,
                        COUNT(*) as total_mentions,
                        COUNT(CASE WHEN sentiment_score > 0.3 THEN 1 END) as positive_mentions,
                        COUNT(CASE WHEN sentiment_score < -0.3 THEN 1 END) as negative_mentions,
                        ARRAY_AGG(DISTINCT platform_name) as platforms
                    FROM social_media_posts smp
                    JOIN representative_mentions rm ON smp.id = rm.post_id
                    JOIN platforms p ON smp.platform_id = p.id
                    WHERE rm.representative_id = $1 
                    AND smp.created_at >= NOW() - INTERVAL $2
                `, [representativeId, timeRange]);
                return result.rows[0];
            },
            this.ttl.short,
            { compression: true }
        );
    }

    async cacheAnalyticsDashboard(refresh = false) {
        const cacheKey = 'analytics:dashboard:summary';
        
        if (refresh) {
            await this.delete(cacheKey);
        }
        
        return await this.getOrSet(
            cacheKey,
            async () => {
                // Parallel queries for dashboard data
                const queries = await Promise.all([
                    pool.query('SELECT COUNT(*) as total_members FROM congress_members WHERE active = true'),
                    pool.query('SELECT COUNT(*) as total_bills FROM bills WHERE session_year = EXTRACT(YEAR FROM NOW())'),
                    pool.query('SELECT COUNT(*) as total_votes FROM votes WHERE vote_date >= NOW() - INTERVAL \'30 days\''),
                    pool.query('SELECT COUNT(*) as total_donations FROM campaign_donations WHERE donation_date >= NOW() - INTERVAL \'30 days\''),
                    pool.query('SELECT COUNT(*) as total_posts FROM social_media_posts WHERE created_at >= NOW() - INTERVAL \'24 hours\'')
                ]);

                return {
                    totalMembers: parseInt(queries[0].rows[0].total_members),
                    totalBills: parseInt(queries[1].rows[0].total_bills),
                    recentVotes: parseInt(queries[2].rows[0].total_votes),
                    recentDonations: parseInt(queries[3].rows[0].total_donations),
                    recentPosts: parseInt(queries[4].rows[0].total_posts),
                    lastUpdated: new Date().toISOString()
                };
            },
            this.ttl.medium
        );
    }

    // ===== CACHE WARMING AND OPTIMIZATION =====

    async warmCache() {
        console.log('🔥 Warming cache with frequently accessed data...');
        
        const warmingTasks = [
            this.cacheCongressMembers(true),
            this.cacheAnalyticsDashboard(true),
            this.warmPopularQueries(),
            this.warmSocialSentimentData(),
            this.warmCampaignFinanceData()
        ];

        try {
            await Promise.all(warmingTasks);
            console.log('✅ Cache warming completed successfully');
        } catch (error) {
            console.error('Cache warming error:', error);
        }
    }

    async warmPopularQueries() {
        // Warm cache for most commonly accessed representative data
        const popularReps = await pool.query(`
            SELECT DISTINCT representative_id 
            FROM (
                SELECT representative_id FROM representative_mentions 
                WHERE created_at >= NOW() - INTERVAL '7 days'
                GROUP BY representative_id 
                ORDER BY COUNT(*) DESC 
                LIMIT 50
            ) t
        `);

        for (const rep of popularReps.rows) {
            await this.cacheSocialSentiment(rep.representative_id, '24h', true);
        }
    }

    async warmSocialSentimentData() {
        // Pre-cache trending topics
        const trendingTopics = ['healthcare', 'economy', 'climate', 'infrastructure', 'education'];
        
        for (const topic of trendingTopics) {
            const cacheKey = `trending:${topic}:24h`;
            await this.getOrSet(
                cacheKey,
                async () => {
                    const result = await pool.query(`
                        SELECT 
                            AVG(sentiment_score) as avg_sentiment,
                            COUNT(*) as mention_count,
                            ARRAY_AGG(DISTINCT hashtags) as related_hashtags
                        FROM social_media_posts 
                        WHERE topics @> $1::jsonb
                        AND created_at >= NOW() - INTERVAL '24 hours'
                    `, [JSON.stringify([topic])]);
                    return result.rows[0];
                },
                this.ttl.short
            );
        }
    }

    async warmCampaignFinanceData() {
        // Pre-cache current election cycle data
        const currentCycle = new Date().getFullYear() % 2 === 0 ? new Date().getFullYear() : new Date().getFullYear() + 1;
        
        const topCandidates = await pool.query(`
            SELECT DISTINCT candidate_id 
            FROM campaign_donations 
            WHERE cycle = $1 
            GROUP BY candidate_id 
            ORDER BY SUM(amount) DESC 
            LIMIT 100
        `, [currentCycle]);

        for (const candidate of topCandidates.rows) {
            await this.cacheCampaignFinanceData(candidate.candidate_id, currentCycle, true);
        }
    }

    // ===== CACHE OPTIMIZATION =====

    async optimizeCache() {
        try {
            // Get cache memory usage
            const info = await this.redis.info('memory');
            const usedMemory = this.parseRedisInfo(info, 'used_memory_human');
            const maxMemory = this.parseRedisInfo(info, 'maxmemory_human');
            
            console.log(`📊 Cache Memory Usage: ${usedMemory} / ${maxMemory}`);

            // Clean expired keys
            await this.cleanExpiredKeys();
            
            // Optimize memory usage
            await this.redis.config('SET', 'save', '900 1 300 10 60 10000');
            
            // Log optimization results
            console.log('🎯 Cache optimization completed');
            
        } catch (error) {
            console.error('Cache optimization error:', error);
        }
    }

    async cleanExpiredKeys() {
        try {
            // Get all keys with TTL information
            const allKeys = await this.redis.keys('ucp:*');
            let cleanedCount = 0;
            
            for (let i = 0; i < allKeys.length; i += 100) {
                const keyBatch = allKeys.slice(i, i + 100);
                const pipeline = this.redis.pipeline();
                
                keyBatch.forEach(key => {
                    pipeline.ttl(key);
                });
                
                const ttls = await pipeline.exec();
                
                // Remove keys with no TTL that should have one
                for (let j = 0; j < ttls.length; j++) {
                    const [err, ttl] = ttls[j];
                    if (!err && ttl === -1 && !this.isPermanentKey(keyBatch[j])) {
                        await this.redis.expire(keyBatch[j], this.ttl.medium);
                        cleanedCount++;
                    }
                }
            }
            
            console.log(`🧹 Cleaned ${cleanedCount} keys without proper TTL`);
            
        } catch (error) {
            console.error('Cache cleanup error:', error);
        }
    }

    // ===== UTILITY METHODS =====

    buildKey(key) {
        return key.startsWith('ucp:') ? key : `ucp:${key}`;
    }

    generateQueryKey(sql, params) {
        const hash = require('crypto')
            .createHash('md5')
            .update(sql + JSON.stringify(params))
            .digest('hex');
        return `query:${hash}`;
    }

    hashConditions(conditions, params) {
        return require('crypto')
            .createHash('md5')
            .update(conditions + JSON.stringify(params))
            .digest('hex');
    }

    isPermanentKey(key) {
        const permanentPatterns = ['config:', 'session:', 'user:'];
        return permanentPatterns.some(pattern => key.includes(pattern));
    }

    parseRedisInfo(info, key) {
        const lines = info.split('\r\n');
        const line = lines.find(line => line.startsWith(key + ':'));
        return line ? line.split(':')[1] : 'unknown';
    }

    async compress(data) {
        const zlib = require('zlib');
        return zlib.gzipSync(data).toString('base64');
    }

    async decompress(data) {
        const zlib = require('zlib');
        return zlib.gunzipSync(Buffer.from(data, 'base64')).toString();
    }

    logCacheStats() {
        const hitRate = (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(2);
        
        console.log('📈 Cache Performance Stats:');
        console.log(`   Hit Rate: ${hitRate}%`);
        console.log(`   Hits: ${this.stats.hits.toLocaleString()}`);
        console.log(`   Misses: ${this.stats.misses.toLocaleString()}`);
        console.log(`   Sets: ${this.stats.sets.toLocaleString()}`);
        console.log(`   Deletes: ${this.stats.deletes.toLocaleString()}`);
        console.log(`   Errors: ${this.stats.errors}`);
    }

    getStats() {
        const hitRate = this.stats.hits + this.stats.misses > 0 
            ? (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(2)
            : 0;
            
        return {
            ...this.stats,
            hitRate: parseFloat(hitRate),
            totalRequests: this.stats.hits + this.stats.misses
        };
    }

    async flush() {
        try {
            await this.redis.flushdb();
            console.log('🗑️ Cache flushed successfully');
            
            // Reset stats
            this.stats = {
                hits: 0,
                misses: 0,
                sets: 0,
                deletes: 0,
                errors: 0
            };
        } catch (error) {
            console.error('Cache flush error:', error);
        }
    }

    async disconnect() {
        await this.redis.disconnect();
    }
}

export default new CacheService();