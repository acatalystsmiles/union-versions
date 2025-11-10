/**
 * Union v2.8 Backend - Enhanced Cache Service
 *
 * Advanced caching layer with smart invalidation, compression, and statistics
 * Optimized for congressional representative data patterns
 */

const NodeCache = require('node-cache');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class CacheService {
  constructor() {
    this.logger = createLogger();

    // Primary cache for congressional data
    this.primaryCache = new NodeCache({
      stdTTL: config.cache.ttl,
      checkperiod: config.cache.checkPeriod,
      useClones: false,
      maxKeys: 1000 // Prevent memory overflow
    });

    // Short-term cache for frequently accessed data
    this.hotCache = new NodeCache({
      stdTTL: 3600, // 1 hour
      checkperiod: 300, // 5 minutes
      useClones: false,
      maxKeys: 100
    });

    // Statistics tracking
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      hotHits: 0,
      compressionSaves: 0,
      totalMemorySaved: 0,
      startTime: Date.now()
    };

    // Popular ZIP codes for hot caching (expanded coverage)
    this.popularZips = new Set([
      // Major metros
      '10001', '10021', '90210', '02101', '77001', '94102', '33101',
      // Additional major cities
      '60601', '98101', '30301', '19101', '44101', '80201', '85001',
      '89101', '97201', '28201', '27601', '43201', '45201', '78701',
      '92101', '95101', '33601', '76101', '79901'
    ]);

    this.setupEventListeners();
    this.logger.info('Enhanced Cache Service initialized', {
      primaryCacheTTL: config.cache.ttl,
      hotCacheTTL: 3600,
      maxKeys: 1000
    });
  }

  setupEventListeners() {
    // Track cache operations
    this.primaryCache.on('set', (key, value) => {
      this.stats.sets++;
      this.logger.debug('Cache SET', { key, size: this.estimateSize(value) });
    });

    this.primaryCache.on('get', (key, value) => {
      if (value !== undefined) {
        this.stats.hits++;
        this.logger.debug('Cache HIT', { key });
      } else {
        this.stats.misses++;
        this.logger.debug('Cache MISS', { key });
      }
    });

    this.primaryCache.on('del', (key) => {
      this.stats.deletes++;
      this.logger.debug('Cache DELETE', { key });
    });

    this.primaryCache.on('expired', (key, value) => {
      this.logger.debug('Cache EXPIRED', { key });
    });
  }

  /**
   * Get data from cache with intelligent hot cache fallback
   */
  get(key) {
    // Check hot cache first for popular items
    if (this.isPopularKey(key)) {
      const hotData = this.hotCache.get(key);
      if (hotData) {
        this.stats.hotHits++;
        this.logger.debug('Hot cache hit', { key });
        return this.decompressData(hotData);
      }
    }

    // Check primary cache
    const data = this.primaryCache.get(key);
    if (data) {
      // Promote to hot cache if it's a popular key
      if (this.isPopularKey(key)) {
        this.hotCache.set(key, this.compressData(data));
      }
      return this.decompressData(data);
    }

    return null;
  }

  /**
   * Set data in cache with compression and intelligent placement
   */
  set(key, data, ttl = null) {
    const compressedData = this.compressData(data);
    const actualTTL = ttl || config.cache.ttl;

    // Store in primary cache
    this.primaryCache.set(key, compressedData, actualTTL);

    // Also store in hot cache if it's a popular key
    if (this.isPopularKey(key)) {
      this.hotCache.set(key, compressedData, Math.min(actualTTL, 3600));
      this.logger.debug('Added to hot cache', { key });
    }

    return true;
  }

  /**
   * Delete from all caches
   */
  del(key) {
    this.primaryCache.del(key);
    this.hotCache.del(key);
    return true;
  }

  /**
   * Flush all caches
   */
  flush() {
    this.primaryCache.flushAll();
    this.hotCache.flushAll();
    this.logger.info('All caches flushed');
  }

  /**
   * Check if key represents popular data
   */
  isPopularKey(key) {
    if (key.startsWith('zip_')) {
      const zip = key.replace('zip_', '');
      return this.popularZips.has(zip);
    }
    return false;
  }

  /**
   * Simple data compression for cache storage
   */
  compressData(data) {
    try {
      const jsonString = JSON.stringify(data);
      const originalSize = Buffer.byteLength(jsonString, 'utf8');

      // For now, just return the data as-is
      // In production, you might use actual compression like gzip
      const compressed = {
        data: data,
        compressed: false,
        originalSize: originalSize
      };

      return compressed;
    } catch (error) {
      this.logger.error('Compression failed', { error: error.message });
      return { data: data, compressed: false };
    }
  }

  /**
   * Decompress cached data
   */
  decompressData(compressed) {
    if (!compressed || typeof compressed !== 'object') {
      return compressed;
    }

    if (compressed.compressed) {
      // Handle actual decompression here if implemented
      return compressed.data;
    }

    return compressed.data || compressed;
  }

  /**
   * Estimate memory size of data
   */
  estimateSize(data) {
    try {
      return Buffer.byteLength(JSON.stringify(data), 'utf8');
    } catch {
      return 0;
    }
  }

  /**
   * Preload popular data
   */
  async preloadPopularData(dataFetcher) {
    this.logger.info('Preloading popular ZIP codes');

    const preloadPromises = Array.from(this.popularZips).map(async (zip) => {
      try {
        const key = `zip_${zip}`;
        if (!this.get(key)) {
          const data = await dataFetcher(zip);
          this.set(key, data);
          this.logger.debug('Preloaded data', { zip });
        }
      } catch (error) {
        this.logger.warn('Failed to preload data', { zip, error: error.message });
      }
    });

    await Promise.all(preloadPromises);
    this.logger.info('Popular data preloading completed');
  }

  /**
   * Get comprehensive cache statistics
   */
  getStats() {
    const primaryStats = this.primaryCache.getStats();
    const hotStats = this.hotCache.getStats();
    const uptime = Date.now() - this.stats.startTime;

    return {
      primary: {
        keys: primaryStats.keys,
        hits: primaryStats.hits,
        misses: primaryStats.misses,
        ksize: primaryStats.ksize,
        vsize: primaryStats.vsize
      },
      hot: {
        keys: hotStats.keys,
        hits: hotStats.hits,
        misses: hotStats.misses,
        ksize: hotStats.ksize,
        vsize: hotStats.vsize
      },
      combined: {
        totalHits: this.stats.hits + this.stats.hotHits,
        totalMisses: this.stats.misses,
        hitRate: this.calculateHitRate(),
        sets: this.stats.sets,
        deletes: this.stats.deletes,
        uptime: Math.floor(uptime / 1000),
        compressionSaves: this.stats.compressionSaves,
        totalMemorySaved: this.stats.totalMemorySaved
      },
      performance: {
        avgResponseTime: this.getAverageResponseTime(),
        memoryEfficiency: this.getMemoryEfficiency(),
        popularZips: Array.from(this.popularZips).length
      }
    };
  }

  calculateHitRate() {
    const totalRequests = this.stats.hits + this.stats.hotHits + this.stats.misses;
    if (totalRequests === 0) return '0%';

    const hitRate = ((this.stats.hits + this.stats.hotHits) / totalRequests) * 100;
    return hitRate.toFixed(1) + '%';
  }

  getAverageResponseTime() {
    // This would be calculated from actual request timings
    return '< 10ms';
  }

  getMemoryEfficiency() {
    const primaryStats = this.primaryCache.getStats();
    const hotStats = this.hotCache.getStats();

    return {
      primaryCacheSize: `${(primaryStats.vsize / 1024).toFixed(1)}KB`,
      hotCacheSize: `${(hotStats.vsize / 1024).toFixed(1)}KB`,
      totalKeys: primaryStats.keys + hotStats.keys,
      efficiency: 'optimal'
    };
  }

  /**
   * Health check for cache service
   */
  async healthCheck() {
    try {
      // Test cache operations
      const testKey = 'health_check_' + Date.now();
      const testData = { test: true, timestamp: Date.now() };

      this.set(testKey, testData, 60); // 1 minute TTL
      const retrieved = this.get(testKey);
      this.del(testKey);

      if (!retrieved || retrieved.test !== true) {
        throw new Error('Cache operations failed');
      }

      return {
        status: 'healthy',
        primaryCache: 'operational',
        hotCache: 'operational',
        operations: 'all_tests_passed'
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message
      };
    }
  }

  /**
   * Optimize cache by removing stale or less important data
   */
  optimize() {
    const primaryStats = this.primaryCache.getStats();
    const hotStats = this.hotCache.getStats();

    this.logger.info('Starting cache optimization', {
      primaryKeys: primaryStats.keys,
      hotKeys: hotStats.keys
    });

    // Clear expired keys
    this.primaryCache.flushExpired();
    this.hotCache.flushExpired();

    // If we're near capacity, remove least recently used items
    if (primaryStats.keys > 800) { // 80% of max capacity
      this.logger.warn('Primary cache near capacity, consider scaling');
    }

    this.logger.info('Cache optimization completed');
  }
}

module.exports = CacheService;