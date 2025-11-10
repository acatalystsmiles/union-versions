/**
 * Union v2.9 Backend - Redis Cache Service
 *
 * Production-grade Redis caching for high-performance, scalable caching
 * Falls back to in-memory cache if Redis is unavailable
 */

const redis = require('redis');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class RedisCacheService {
  constructor() {
    this.logger = createLogger();
    this.redisClient = null;
    this.isRedisAvailable = false;
    this.inMemoryCache = new Map(); // Fallback cache
    this.inMemoryCacheTTLs = new Map(); // Track TTLs for in-memory cache

    // Statistics tracking
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      errors: 0,
      redisHits: 0,
      memoryHits: 0,
      startTime: Date.now()
    };

    this.initializeRedis();
  }

  async initializeRedis() {
    try {
      // Try to connect to Redis
      this.redisClient = redis.createClient({
        socket: {
          host: process.env.REDIS_HOST || 'localhost',
          port: process.env.REDIS_PORT || 6379,
          connectTimeout: 5000
        },
        password: process.env.REDIS_PASSWORD || undefined,
        database: parseInt(process.env.REDIS_DB || '0')
      });

      // Setup event listeners
      this.redisClient.on('error', (err) => {
        this.logger.error('Redis connection error', { error: err.message });
        this.isRedisAvailable = false;
        this.stats.errors++;
      });

      this.redisClient.on('connect', () => {
        this.logger.info('Redis connected successfully');
        this.isRedisAvailable = true;
      });

      this.redisClient.on('ready', () => {
        this.logger.info('Redis ready for operations');
        this.isRedisAvailable = true;
      });

      this.redisClient.on('reconnecting', () => {
        this.logger.warn('Redis reconnecting...');
      });

      // Attempt connection
      await this.redisClient.connect();

      this.logger.info('Redis Cache Service initialized', {
        mode: 'redis',
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379
      });

    } catch (error) {
      this.logger.warn('Redis not available, falling back to in-memory cache', {
        error: error.message
      });
      this.isRedisAvailable = false;
      this.redisClient = null;

      // Setup in-memory cache cleanup interval
      setInterval(() => this.cleanupInMemoryCache(), 60000); // Every minute
    }
  }

  /**
   * Get data from cache (Redis or in-memory fallback)
   */
  async get(key) {
    try {
      if (this.isRedisAvailable && this.redisClient) {
        const data = await this.redisClient.get(key);
        if (data) {
          this.stats.hits++;
          this.stats.redisHits++;
          this.logger.debug('Redis cache HIT', { key });
          return JSON.parse(data);
        }
      } else {
        // Use in-memory cache
        const cached = this.inMemoryCache.get(key);
        if (cached) {
          // Check if TTL expired
          const ttlData = this.inMemoryCacheTTLs.get(key);
          if (ttlData && Date.now() < ttlData.expiry) {
            this.stats.hits++;
            this.stats.memoryHits++;
            this.logger.debug('Memory cache HIT', { key });
            return cached;
          } else {
            // Expired
            this.inMemoryCache.delete(key);
            this.inMemoryCacheTTLs.delete(key);
          }
        }
      }

      this.stats.misses++;
      this.logger.debug('Cache MISS', { key });
      return null;

    } catch (error) {
      this.logger.error('Cache GET error', { key, error: error.message });
      this.stats.errors++;
      return null;
    }
  }

  /**
   * Set data in cache with TTL
   */
  async set(key, data, ttl = 3600) {
    try {
      if (this.isRedisAvailable && this.redisClient) {
        // Store in Redis with TTL
        await this.redisClient.setEx(key, ttl, JSON.stringify(data));
        this.stats.sets++;
        this.logger.debug('Redis cache SET', { key, ttl });
      } else {
        // Store in in-memory cache
        this.inMemoryCache.set(key, data);
        this.inMemoryCacheTTLs.set(key, {
          expiry: Date.now() + (ttl * 1000),
          ttl
        });
        this.stats.sets++;
        this.logger.debug('Memory cache SET', { key, ttl });
      }
      return true;
    } catch (error) {
      this.logger.error('Cache SET error', { key, error: error.message });
      this.stats.errors++;
      return false;
    }
  }

  /**
   * Delete from cache
   */
  async del(key) {
    try {
      if (this.isRedisAvailable && this.redisClient) {
        await this.redisClient.del(key);
        this.stats.deletes++;
        this.logger.debug('Redis cache DELETE', { key });
      } else {
        this.inMemoryCache.delete(key);
        this.inMemoryCacheTTLs.delete(key);
        this.stats.deletes++;
        this.logger.debug('Memory cache DELETE', { key });
      }
      return true;
    } catch (error) {
      this.logger.error('Cache DELETE error', { key, error: error.message });
      this.stats.errors++;
      return false;
    }
  }

  /**
   * Flush all caches
   */
  async flush() {
    try {
      if (this.isRedisAvailable && this.redisClient) {
        await this.redisClient.flushDb();
        this.logger.info('Redis cache flushed');
      } else {
        this.inMemoryCache.clear();
        this.inMemoryCacheTTLs.clear();
        this.logger.info('Memory cache flushed');
      }
      return true;
    } catch (error) {
      this.logger.error('Cache FLUSH error', { error: error.message });
      this.stats.errors++;
      return false;
    }
  }

  /**
   * Cleanup expired keys from in-memory cache
   */
  cleanupInMemoryCache() {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, ttlData] of this.inMemoryCacheTTLs.entries()) {
      if (now >= ttlData.expiry) {
        this.inMemoryCache.delete(key);
        this.inMemoryCacheTTLs.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.logger.debug('Cleaned expired memory cache entries', { count: cleaned });
    }
  }

  /**
   * Get cache statistics
   */
  async getStats() {
    const uptime = Date.now() - this.stats.startTime;
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0
      ? ((this.stats.hits / totalRequests) * 100).toFixed(1) + '%'
      : '0%';

    const stats = {
      mode: this.isRedisAvailable ? 'redis' : 'memory',
      stats: {
        hits: this.stats.hits,
        misses: this.stats.misses,
        sets: this.stats.sets,
        deletes: this.stats.deletes,
        errors: this.stats.errors,
        hitRate: hitRate,
        uptime: Math.floor(uptime / 1000) + 's'
      },
      distribution: {
        redisHits: this.stats.redisHits,
        memoryHits: this.stats.memoryHits
      }
    };

    if (this.isRedisAvailable && this.redisClient) {
      try {
        const info = await this.redisClient.info('memory');
        stats.redis = {
          status: 'connected',
          memory: this.parseRedisMemory(info)
        };
      } catch (error) {
        stats.redis = {
          status: 'error',
          error: error.message
        };
      }
    } else {
      stats.memory = {
        keys: this.inMemoryCache.size,
        size: this.estimateMemorySize()
      };
    }

    return stats;
  }

  parseRedisMemory(info) {
    const match = info.match(/used_memory_human:([^\r\n]+)/);
    return match ? match[1] : 'unknown';
  }

  estimateMemorySize() {
    let totalSize = 0;
    for (const value of this.inMemoryCache.values()) {
      try {
        totalSize += Buffer.byteLength(JSON.stringify(value), 'utf8');
      } catch {}
    }
    return `${(totalSize / 1024).toFixed(1)}KB`;
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      const testKey = 'health_check_' + Date.now();
      const testData = { test: true, timestamp: Date.now() };

      await this.set(testKey, testData, 60);
      const retrieved = await this.get(testKey);
      await this.del(testKey);

      if (!retrieved || retrieved.test !== true) {
        throw new Error('Cache operations failed');
      }

      return {
        status: 'healthy',
        mode: this.isRedisAvailable ? 'redis' : 'memory',
        operations: 'all_tests_passed'
      };
    } catch (error) {
      return {
        status: 'error',
        mode: this.isRedisAvailable ? 'redis' : 'memory',
        error: error.message
      };
    }
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    try {
      if (this.redisClient) {
        await this.redisClient.quit();
        this.logger.info('Redis connection closed');
      }
    } catch (error) {
      this.logger.error('Error during Redis shutdown', { error: error.message });
    }
  }
}

module.exports = RedisCacheService;
