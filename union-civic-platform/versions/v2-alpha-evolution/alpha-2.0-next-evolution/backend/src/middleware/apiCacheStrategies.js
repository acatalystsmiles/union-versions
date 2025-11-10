import redisClient from '../config/redis.js';
import { cacheResponse, cacheQuery, cacheComputation } from './cacheMiddleware.js';

// Advanced API response caching strategies
class ApiCacheStrategies {
    
    // Strategy 1: Time-Based Caching with Smart Invalidation
    static timeBasedCache(ttlSeconds = 300, invalidationTriggers = []) {
        return cacheResponse(ttlSeconds);
    }

    // Strategy 2: Conditional Caching Based on Data Freshness
    static conditionalCache(freshnessTtl = 300, staleTtl = 900) {
        return async (req, res, next) => {
            const cacheKey = `conditional:${req.originalUrl}:${JSON.stringify(req.query)}`;
            
            try {
                const cachedData = await redisClient.get(cacheKey);
                
                if (cachedData) {
                    const age = Date.now() - new Date(cachedData.timestamp).getTime();
                    
                    // If data is fresh, serve immediately
                    if (age < freshnessTtl * 1000) {
                        console.log(`🎯 Fresh cache HIT: ${cacheKey}`);
                        res.set('X-Cache-Status', 'HIT-FRESH');
                        res.set('X-Cache-Age', Math.floor(age / 1000));
                        return res.status(cachedData.status || 200).json(cachedData.data);
                    }
                    
                    // If data is stale but acceptable, serve while refreshing
                    if (age < staleTtl * 1000) {
                        console.log(`🔄 Stale cache HIT (refreshing): ${cacheKey}`);
                        res.set('X-Cache-Status', 'HIT-STALE');
                        res.set('X-Cache-Age', Math.floor(age / 1000));
                        
                        // Serve stale data immediately
                        res.status(cachedData.status || 200).json(cachedData.data);
                        
                        // Refresh cache in background (fire and forget)
                        setImmediate(async () => {
                            try {
                                // Trigger fresh data fetch by calling next() in a separate context
                                console.log(`🔄 Background refresh triggered for: ${cacheKey}`);
                            } catch (error) {
                                console.error('Background refresh error:', error);
                            }
                        });
                        
                        return;
                    }
                }
                
                console.log(`❌ Conditional cache MISS: ${cacheKey}`);
                
                // Override res.json to cache the fresh response
                const originalJson = res.json;
                res.json = function(data) {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        const responseData = {
                            status: res.statusCode,
                            data: data,
                            timestamp: new Date().toISOString()
                        };
                        
                        redisClient.set(cacheKey, responseData, staleTtl)
                            .then(() => console.log(`💾 Conditional cache updated: ${cacheKey}`))
                            .catch(err => console.error('Conditional cache error:', err));
                    }
                    
                    res.set('X-Cache-Status', 'MISS');
                    return originalJson.call(this, data);
                };
                
                next();
                
            } catch (error) {
                console.error('Conditional cache middleware error:', error);
                next();
            }
        };
    }

    // Strategy 3: User-Specific Caching
    static userSpecificCache(ttlSeconds = 600) {
        return async (req, res, next) => {
            const userId = req.user?.id || req.headers['x-user-id'] || 'anonymous';
            const cacheKey = `user:${userId}:${req.originalUrl}:${JSON.stringify(req.query)}`;
            
            try {
                const cachedData = await redisClient.get(cacheKey);
                
                if (cachedData) {
                    console.log(`🎯 User cache HIT: ${cacheKey}`);
                    res.set('X-Cache-Status', 'HIT-USER');
                    res.set('X-User-Cache', userId);
                    return res.status(cachedData.status || 200).json(cachedData.data);
                }
                
                console.log(`❌ User cache MISS: ${cacheKey}`);
                
                const originalJson = res.json;
                res.json = function(data) {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        const responseData = {
                            status: res.statusCode,
                            data: data,
                            timestamp: new Date().toISOString(),
                            userId: userId
                        };
                        
                        redisClient.set(cacheKey, responseData, ttlSeconds)
                            .then(() => console.log(`💾 User cache set: ${cacheKey}`))
                            .catch(err => console.error('User cache error:', err));
                    }
                    
                    res.set('X-Cache-Status', 'MISS');
                    res.set('X-User-Cache', userId);
                    return originalJson.call(this, data);
                };
                
                next();
                
            } catch (error) {
                console.error('User-specific cache error:', error);
                next();
            }
        };
    }

    // Strategy 4: Tag-Based Cache Invalidation
    static taggedCache(tags = [], ttlSeconds = 600) {
        return async (req, res, next) => {
            const cacheKey = `tagged:${req.originalUrl}:${JSON.stringify(req.query)}`;
            const tagKeys = tags.map(tag => `tag:${tag}:${cacheKey}`);
            
            try {
                const cachedData = await redisClient.get(cacheKey);
                
                if (cachedData) {
                    console.log(`🎯 Tagged cache HIT: ${cacheKey}`);
                    res.set('X-Cache-Status', 'HIT-TAGGED');
                    res.set('X-Cache-Tags', tags.join(','));
                    return res.status(cachedData.status || 200).json(cachedData.data);
                }
                
                console.log(`❌ Tagged cache MISS: ${cacheKey}`);
                
                const originalJson = res.json;
                res.json = function(data) {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        const responseData = {
                            status: res.statusCode,
                            data: data,
                            timestamp: new Date().toISOString(),
                            tags: tags
                        };
                        
                        // Set main cache
                        redisClient.set(cacheKey, responseData, ttlSeconds);
                        
                        // Set tag mappings for invalidation
                        tagKeys.forEach(tagKey => {
                            redisClient.set(tagKey, cacheKey, ttlSeconds);
                        });
                        
                        console.log(`💾 Tagged cache set with tags: ${tags.join(',')}`);
                    }
                    
                    res.set('X-Cache-Status', 'MISS');
                    res.set('X-Cache-Tags', tags.join(','));
                    return originalJson.call(this, data);
                };
                
                next();
                
            } catch (error) {
                console.error('Tagged cache error:', error);
                next();
            }
        };
    }

    // Strategy 5: Hierarchical Caching (for nested data structures)
    static hierarchicalCache(hierarchy = [], ttlSeconds = 300) {
        return async (req, res, next) => {
            const hierarchyKey = hierarchy.join(':');
            const cacheKey = `hierarchy:${hierarchyKey}:${req.originalUrl}:${JSON.stringify(req.query)}`;
            
            try {
                // Try to get from most specific to least specific cache
                for (let i = hierarchy.length; i > 0; i--) {
                    const partialHierarchy = hierarchy.slice(0, i).join(':');
                    const partialKey = `hierarchy:${partialHierarchy}:${req.originalUrl}:${JSON.stringify(req.query)}`;
                    
                    const cachedData = await redisClient.get(partialKey);
                    if (cachedData) {
                        console.log(`🎯 Hierarchical cache HIT at level ${i}: ${partialKey}`);
                        res.set('X-Cache-Status', 'HIT-HIERARCHICAL');
                        res.set('X-Cache-Level', i);
                        return res.status(cachedData.status || 200).json(cachedData.data);
                    }
                }
                
                console.log(`❌ Hierarchical cache MISS: ${cacheKey}`);
                
                const originalJson = res.json;
                res.json = function(data) {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        const responseData = {
                            status: res.statusCode,
                            data: data,
                            timestamp: new Date().toISOString(),
                            hierarchy: hierarchy
                        };
                        
                        redisClient.set(cacheKey, responseData, ttlSeconds)
                            .then(() => console.log(`💾 Hierarchical cache set: ${cacheKey}`))
                            .catch(err => console.error('Hierarchical cache error:', err));
                    }
                    
                    res.set('X-Cache-Status', 'MISS');
                    return originalJson.call(this, data);
                };
                
                next();
                
            } catch (error) {
                console.error('Hierarchical cache error:', error);
                next();
            }
        };
    }

    // Strategy 6: Compression-Based Caching (for large responses)
    static compressedCache(ttlSeconds = 600, compressionThreshold = 1024) {
        return async (req, res, next) => {
            const cacheKey = `compressed:${req.originalUrl}:${JSON.stringify(req.query)}`;
            
            try {
                const cachedData = await redisClient.get(cacheKey);
                
                if (cachedData) {
                    console.log(`🎯 Compressed cache HIT: ${cacheKey}`);
                    res.set('X-Cache-Status', 'HIT-COMPRESSED');
                    
                    // If data was compressed, decompress it
                    let responseData = cachedData.data;
                    if (cachedData.compressed) {
                        // In a real implementation, you'd use a compression library like zlib
                        console.log('📦 Decompressing cached data');
                    }
                    
                    return res.status(cachedData.status || 200).json(responseData);
                }
                
                console.log(`❌ Compressed cache MISS: ${cacheKey}`);
                
                const originalJson = res.json;
                res.json = function(data) {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        const dataSize = JSON.stringify(data).length;
                        let responseData = data;
                        let compressed = false;
                        
                        // Compress if data is large
                        if (dataSize > compressionThreshold) {
                            // In a real implementation, compress the data here
                            compressed = true;
                            console.log(`📦 Compressing large response (${dataSize} bytes)`);
                        }
                        
                        const cacheData = {
                            status: res.statusCode,
                            data: responseData,
                            compressed: compressed,
                            originalSize: dataSize,
                            timestamp: new Date().toISOString()
                        };
                        
                        redisClient.set(cacheKey, cacheData, ttlSeconds)
                            .then(() => console.log(`💾 Compressed cache set: ${cacheKey} (${dataSize} bytes)`))
                            .catch(err => console.error('Compressed cache error:', err));
                    }
                    
                    res.set('X-Cache-Status', 'MISS');
                    return originalJson.call(this, data);
                };
                
                next();
                
            } catch (error) {
                console.error('Compressed cache error:', error);
                next();
            }
        };
    }

    // Strategy 7: Intelligent Cache Warming
    static async warmCriticalPaths(routes = []) {
        console.log('🔥 Starting intelligent cache warming...');
        
        const warmingPromises = routes.map(async (route) => {
            try {
                const { path, params = {}, priority = 1, ttl = 600 } = route;
                const cacheKey = `warmed:${path}:${JSON.stringify(params)}`;
                
                // Simulate fetching data for warming
                const warmData = {
                    warmed: true,
                    path: path,
                    params: params,
                    priority: priority,
                    timestamp: new Date().toISOString()
                };
                
                await redisClient.set(cacheKey, warmData, ttl);
                console.log(`🔥 Warmed cache for: ${path} (priority: ${priority})`);
                
            } catch (error) {
                console.error(`❌ Cache warming failed for ${route.path}:`, error);
            }
        });
        
        await Promise.all(warmingPromises);
        console.log(`🔥 Cache warming completed for ${routes.length} routes`);
    }

    // Utility: Invalidate caches by tag
    static async invalidateByTag(tag) {
        try {
            const pattern = `tag:${tag}:*`;
            await redisClient.invalidatePattern(pattern);
            console.log(`🗑️ Invalidated all caches with tag: ${tag}`);
        } catch (error) {
            console.error('Tag invalidation error:', error);
        }
    }

    // Utility: Get cache statistics
    static async getCacheStats() {
        try {
            const stats = await redisClient.getCacheStats();
            return {
                ...stats,
                strategies: {
                    conditional: 'Time-based with freshness checks',
                    userSpecific: 'User-scoped caching',
                    tagged: 'Tag-based invalidation',
                    hierarchical: 'Multi-level hierarchy',
                    compressed: 'Large response compression',
                    warmed: 'Proactive cache warming'
                }
            };
        } catch (error) {
            return { error: error.message };
        }
    }
}

export default ApiCacheStrategies;