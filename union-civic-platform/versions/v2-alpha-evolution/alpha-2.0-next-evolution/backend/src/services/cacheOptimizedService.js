import redisClient from '../config/redis.js';
import { setCacheData, getCacheData } from '../middleware/cacheMiddleware.js';

class CacheOptimizedService {
    
    // Common cache key patterns
    static CACHE_KEYS = {
        CONGRESS_MEMBER: 'member',
        CONGRESS_STATS: 'congress:stats',
        VOTING_PATTERNS: 'voting',
        NETWORK_ANALYSIS: 'network',
        SEARCH_RESULTS: 'search',
        ANALYTICS: 'analytics',
        CAMPAIGN_FINANCE: 'finance',
        SOCIAL_SENTIMENT: 'sentiment',
        CIVIC_ENGAGEMENT: 'civic'
    };

    // Cache TTL configurations (in seconds)
    static TTL = {
        SHORT: 300,      // 5 minutes
        MEDIUM: 900,     // 15 minutes
        LONG: 3600,      // 1 hour
        EXTENDED: 86400  // 24 hours
    };

    // Frequently accessed congress member data with aggressive caching
    static async getCachedCongressMember(memberId) {
        const cacheKey = `${this.CACHE_KEYS.CONGRESS_MEMBER}:${memberId}`;
        
        let memberData = await getCacheData(cacheKey);
        if (memberData) {
            return memberData;
        }

        // If not cached, this would normally fetch from database
        // For now, return structure for service integration
        return null;
    }

    // Cache congressional statistics with long TTL
    static async getCachedCongressStats() {
        const cacheKey = this.CACHE_KEYS.CONGRESS_STATS;
        
        let stats = await getCacheData(cacheKey);
        if (stats) {
            return stats;
        }

        // Would fetch fresh stats and cache them
        return null;
    }

    // Cache voting pattern analysis with medium TTL
    static async getCachedVotingPatterns(memberId, timeframe = '1year') {
        const cacheKey = `${this.CACHE_KEYS.VOTING_PATTERNS}:${memberId}:${timeframe}`;
        
        let patterns = await getCacheData(cacheKey);
        if (patterns) {
            return patterns;
        }

        // Would perform voting pattern analysis and cache
        return null;
    }

    // Cache network analysis with extended TTL (computationally expensive)
    static async getCachedNetworkAnalysis(type, params = {}) {
        const paramString = JSON.stringify(params);
        const cacheKey = `${this.CACHE_KEYS.NETWORK_ANALYSIS}:${type}:${paramString}`;
        
        let analysis = await getCacheData(cacheKey);
        if (analysis) {
            return analysis;
        }

        // Would perform expensive network analysis and cache
        return null;
    }

    // Cache search results with short TTL
    static async getCachedSearchResults(query, filters = {}) {
        const filterString = JSON.stringify(filters);
        const cacheKey = `${this.CACHE_KEYS.SEARCH_RESULTS}:${query}:${filterString}`;
        
        let results = await getCacheData(cacheKey);
        if (results) {
            return results;
        }

        // Would perform search and cache results
        return null;
    }

    // Cache campaign finance data with long TTL (data doesn't change frequently)
    static async getCachedFinanceData(memberId, type = 'all') {
        const cacheKey = `${this.CACHE_KEYS.CAMPAIGN_FINANCE}:${memberId}:${type}`;
        
        let financeData = await getCacheData(cacheKey);
        if (financeData) {
            return financeData;
        }

        // Would fetch and process finance data
        return null;
    }

    // Cache social sentiment with very short TTL (real-time data)
    static async getCachedSentimentData(entityType, entityId, timeframe = '24h') {
        const cacheKey = `${this.CACHE_KEYS.SOCIAL_SENTIMENT}:${entityType}:${entityId}:${timeframe}`;
        
        let sentiment = await getCacheData(cacheKey);
        if (sentiment) {
            return sentiment;
        }

        // Would fetch and analyze sentiment data
        return null;
    }

    // Generic cache set method with TTL
    static async setCachedData(key, data, ttl = this.TTL.MEDIUM) {
        return await setCacheData(key, data, ttl);
    }

    // Cache warming for frequently accessed data
    static async warmFrequentlyAccessedData() {
        console.log('🔥 Starting cache warming process...');
        
        try {
            // Warm congress stats cache
            const statsWarmed = await redisClient.warmCache(
                this.CACHE_KEYS.CONGRESS_STATS,
                async () => {
                    // This would fetch fresh congress stats
                    return {
                        totalMembers: 535,
                        senate: 100,
                        house: 435,
                        lastUpdated: new Date().toISOString()
                    };
                },
                this.TTL.EXTENDED
            );

            console.log('✅ Congress stats cache warmed');

            // Warm top member profiles (most viewed)
            const topMemberIds = ['1', '2', '3', '4', '5']; // Would get from analytics
            for (const memberId of topMemberIds) {
                await redisClient.warmCache(
                    `${this.CACHE_KEYS.CONGRESS_MEMBER}:${memberId}`,
                    async () => {
                        // Would fetch member data
                        return {
                            id: memberId,
                            name: `Member ${memberId}`,
                            cached: true,
                            warmingTime: new Date().toISOString()
                        };
                    },
                    this.TTL.LONG
                );
            }

            console.log(`✅ Top ${topMemberIds.length} member profiles cache warmed`);
            console.log('🔥 Cache warming completed successfully');

        } catch (error) {
            console.error('❌ Cache warming failed:', error);
        }
    }

    // Cache invalidation patterns
    static async invalidatePatterns(patterns) {
        console.log(`🗑️ Invalidating cache patterns: ${patterns.join(', ')}`);
        
        for (const pattern of patterns) {
            await redisClient.invalidatePattern(pattern);
        }
    }

    // Smart cache invalidation based on data updates
    static async invalidateRelatedCaches(updateType, entityId = null) {
        const patterns = [];

        switch (updateType) {
            case 'member_update':
                if (entityId) {
                    patterns.push(`${this.CACHE_KEYS.CONGRESS_MEMBER}:${entityId}*`);
                    patterns.push(`${this.CACHE_KEYS.VOTING_PATTERNS}:${entityId}*`);
                    patterns.push(`${this.CACHE_KEYS.NETWORK_ANALYSIS}:*${entityId}*`);
                }
                patterns.push(this.CACHE_KEYS.CONGRESS_STATS);
                break;
                
            case 'vote_cast':
                patterns.push(`${this.CACHE_KEYS.VOTING_PATTERNS}:*`);
                patterns.push(`${this.CACHE_KEYS.NETWORK_ANALYSIS}:*`);
                patterns.push(`${this.CACHE_KEYS.ANALYTICS}:*`);
                break;
                
            case 'finance_update':
                if (entityId) {
                    patterns.push(`${this.CACHE_KEYS.CAMPAIGN_FINANCE}:${entityId}*`);
                }
                break;
                
            case 'social_update':
                patterns.push(`${this.CACHE_KEYS.SOCIAL_SENTIMENT}:*`);
                break;
                
            case 'civic_update':
                patterns.push(`${this.CACHE_KEYS.CIVIC_ENGAGEMENT}:*`);
                break;
                
            default:
                console.warn('Unknown update type for cache invalidation:', updateType);
        }

        if (patterns.length > 0) {
            await this.invalidatePatterns(patterns);
        }
    }

    // Cache statistics and monitoring
    static async getCacheStats() {
        if (!redisClient.isReady()) {
            return { status: 'disabled', message: 'Redis not available' };
        }

        try {
            const client = redisClient.getClient();
            const info = await client.info('memory');
            const keyCount = await client.dbSize();

            return {
                status: 'active',
                keyCount,
                memoryInfo: info,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                status: 'error',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

export default CacheOptimizedService;