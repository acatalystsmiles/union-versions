import { createClient } from 'redis';

class RedisClient {
    constructor() {
        this.client = null;
        this.isConnected = false;
    }

    async connect() {
        try {
            this.client = createClient({
                host: process.env.REDIS_HOST || 'localhost',
                port: process.env.REDIS_PORT || 6379,
                password: process.env.REDIS_PASSWORD || null,
                db: process.env.REDIS_DB || 0,
                retryDelayOnFailover: 100,
                enableOfflineQueue: false,
                maxRetriesPerRequest: 3,
                lazyConnect: true
            });

            this.client.on('error', (err) => {
                console.error('Redis Client Error:', err);
                this.isConnected = false;
            });

            this.client.on('connect', () => {
                console.log('✅ Redis connected successfully');
                this.isConnected = true;
            });

            this.client.on('ready', () => {
                console.log('🚀 Redis client ready');
            });

            this.client.on('end', () => {
                console.log('❌ Redis connection ended');
                this.isConnected = false;
            });

            await this.client.connect();
            return this.client;
        } catch (error) {
            console.error('Failed to connect to Redis:', error);
            this.isConnected = false;
            throw error;
        }
    }

    async disconnect() {
        if (this.client && this.isConnected) {
            await this.client.quit();
            console.log('🔌 Redis disconnected');
        }
    }

    getClient() {
        return this.client;
    }

    isReady() {
        return this.isConnected && this.client;
    }

    // Cache operations with fallback
    async get(key) {
        if (!this.isReady()) {
            console.warn('Redis not available, skipping cache get:', key);
            return null;
        }
        
        try {
            const result = await this.client.get(key);
            return result ? JSON.parse(result) : null;
        } catch (error) {
            console.error('Redis GET error:', error);
            return null;
        }
    }

    async set(key, value, ttlSeconds = 3600) {
        if (!this.isReady()) {
            console.warn('Redis not available, skipping cache set:', key);
            return false;
        }

        try {
            await this.client.setEx(key, ttlSeconds, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Redis SET error:', error);
            return false;
        }
    }

    async del(key) {
        if (!this.isReady()) {
            console.warn('Redis not available, skipping cache delete:', key);
            return false;
        }

        try {
            await this.client.del(key);
            return true;
        } catch (error) {
            console.error('Redis DEL error:', error);
            return false;
        }
    }

    async exists(key) {
        if (!this.isReady()) {
            return false;
        }

        try {
            const result = await this.client.exists(key);
            return result === 1;
        } catch (error) {
            console.error('Redis EXISTS error:', error);
            return false;
        }
    }

    // Pattern-based cache invalidation
    async invalidatePattern(pattern) {
        if (!this.isReady()) {
            console.warn('Redis not available, skipping pattern invalidation:', pattern);
            return false;
        }

        try {
            const keys = await this.client.keys(pattern);
            if (keys.length > 0) {
                await this.client.del(keys);
                console.log(`🗑️ Invalidated ${keys.length} cache keys matching: ${pattern}`);
            }
            return true;
        } catch (error) {
            console.error('Redis pattern invalidation error:', error);
            return false;
        }
    }

    // Cache warming for frequently accessed data
    async warmCache(key, dataFunction, ttlSeconds = 3600) {
        if (!this.isReady()) {
            console.warn('Redis not available, skipping cache warming:', key);
            return null;
        }

        try {
            const cachedData = await this.get(key);
            if (cachedData) {
                return cachedData;
            }

            console.log('🔥 Warming cache for:', key);
            const freshData = await dataFunction();
            await this.set(key, freshData, ttlSeconds);
            return freshData;
        } catch (error) {
            console.error('Cache warming error:', error);
            return null;
        }
    }
}

// Singleton instance
const redisClient = new RedisClient();

export default redisClient;