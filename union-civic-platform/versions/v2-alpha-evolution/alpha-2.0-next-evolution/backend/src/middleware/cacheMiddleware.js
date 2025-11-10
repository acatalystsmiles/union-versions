import redisClient from '../config/redis.js';

// Generate cache keys based on request parameters
function generateCacheKey(req, prefix = 'api') {
    const { method, originalUrl, query, params } = req;
    const queryString = Object.keys(query).length ? JSON.stringify(query) : '';
    const paramsString = Object.keys(params).length ? JSON.stringify(params) : '';
    
    return `${prefix}:${method}:${originalUrl}:${queryString}:${paramsString}`;
}

// Cache middleware for API responses
export function cacheResponse(ttlSeconds = 300) {
    return async (req, res, next) => {
        // Only cache GET requests
        if (req.method !== 'GET') {
            return next();
        }

        const cacheKey = generateCacheKey(req);
        
        try {
            // Check if cached response exists
            const cachedResponse = await redisClient.get(cacheKey);
            
            if (cachedResponse) {
                console.log(`🎯 Cache HIT: ${cacheKey}`);
                
                // Set cache headers
                res.set('X-Cache-Status', 'HIT');
                res.set('X-Cache-Key', cacheKey);
                
                // Return cached response
                return res.status(cachedResponse.status || 200).json(cachedResponse.data);
            }

            console.log(`❌ Cache MISS: ${cacheKey}`);

            // Override res.json to cache the response
            const originalJson = res.json;
            res.json = function(data) {
                // Cache successful responses
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    const responseData = {
                        status: res.statusCode,
                        data: data,
                        timestamp: new Date().toISOString()
                    };
                    
                    // Cache response asynchronously
                    redisClient.set(cacheKey, responseData, ttlSeconds)
                        .then(() => console.log(`💾 Cached response: ${cacheKey}`))
                        .catch(err => console.error('Cache set error:', err));
                }

                // Set cache headers
                res.set('X-Cache-Status', 'MISS');
                res.set('X-Cache-Key', cacheKey);

                // Call original json method
                return originalJson.call(this, data);
            };

            next();
        } catch (error) {
            console.error('Cache middleware error:', error);
            // Continue without caching on error
            next();
        }
    };
}

// Cache middleware for database query results
export function cacheQuery(ttlSeconds = 600) {
    return async (req, res, next) => {
        const cacheKey = generateCacheKey(req, 'query');
        
        try {
            const cachedData = await redisClient.get(cacheKey);
            
            if (cachedData) {
                console.log(`🎯 Query Cache HIT: ${cacheKey}`);
                req.cachedData = cachedData;
                res.set('X-Query-Cache', 'HIT');
                return next();
            }

            console.log(`❌ Query Cache MISS: ${cacheKey}`);
            
            // Store cache key for use in route handler
            req.cacheKey = cacheKey;
            req.cacheTTL = ttlSeconds;
            res.set('X-Query-Cache', 'MISS');
            
            next();
        } catch (error) {
            console.error('Query cache middleware error:', error);
            next();
        }
    };
}

// Middleware to cache expensive computations
export function cacheComputation(computationName, ttlSeconds = 1800) {
    return async (req, res, next) => {
        const baseKey = generateCacheKey(req, 'computation');
        const cacheKey = `${baseKey}:${computationName}`;
        
        try {
            const cachedResult = await redisClient.get(cacheKey);
            
            if (cachedResult) {
                console.log(`🎯 Computation Cache HIT: ${cacheKey}`);
                req.computationCache = cachedResult;
                res.set('X-Computation-Cache', 'HIT');
                return next();
            }

            console.log(`❌ Computation Cache MISS: ${cacheKey}`);
            
            // Store computation cache info for route handler
            req.computationCacheKey = cacheKey;
            req.computationCacheTTL = ttlSeconds;
            res.set('X-Computation-Cache', 'MISS');
            
            next();
        } catch (error) {
            console.error('Computation cache middleware error:', error);
            next();
        }
    };
}

// Cache invalidation middleware
export function invalidateCache(patterns = []) {
    return async (req, res, next) => {
        const originalJson = res.json;
        
        res.json = function(data) {
            // Invalidate cache patterns after successful response
            if (res.statusCode >= 200 && res.statusCode < 300) {
                patterns.forEach(pattern => {
                    redisClient.invalidatePattern(pattern)
                        .then(() => console.log(`🗑️ Invalidated cache pattern: ${pattern}`))
                        .catch(err => console.error('Cache invalidation error:', err));
                });
            }
            
            return originalJson.call(this, data);
        };
        
        next();
    };
}

// Helper function to set cache data in route handlers
export async function setCacheData(key, data, ttlSeconds = 600) {
    try {
        await redisClient.set(key, data, ttlSeconds);
        console.log(`💾 Manual cache set: ${key}`);
        return true;
    } catch (error) {
        console.error('Manual cache set error:', error);
        return false;
    }
}

// Helper function to get cache data in route handlers
export async function getCacheData(key) {
    try {
        const data = await redisClient.get(key);
        if (data) {
            console.log(`🎯 Manual cache get HIT: ${key}`);
        } else {
            console.log(`❌ Manual cache get MISS: ${key}`);
        }
        return data;
    } catch (error) {
        console.error('Manual cache get error:', error);
        return null;
    }
}

export default {
    cacheResponse,
    cacheQuery,
    cacheComputation,
    invalidateCache,
    setCacheData,
    getCacheData,
    generateCacheKey
};