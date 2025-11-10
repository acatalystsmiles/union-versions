/**
 * Union v2.8 Backend - Advanced Rate Limiter
 *
 * Implements sophisticated rate limiting with multiple strategies:
 * - Token bucket algorithm
 * - Sliding window rate limiting
 * - Adaptive rate limiting based on service health
 */

const { createLogger } = require('./logger');

class TokenBucket {
  constructor(capacity, refillRate, refillPeriod = 1000) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillRate = refillRate;
    this.refillPeriod = refillPeriod;
    this.lastRefillTime = Date.now();
  }

  /**
   * Try to consume tokens from the bucket
   * @param {number} tokens - Number of tokens to consume
   * @returns {boolean} True if tokens were consumed, false otherwise
   */
  consume(tokens = 1) {
    this.refill();

    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return true;
    }
    return false;
  }

  /**
   * Refill the bucket with tokens based on time passed
   */
  refill() {
    const now = Date.now();
    const timePassed = now - this.lastRefillTime;
    const tokensToAdd = Math.floor((timePassed / this.refillPeriod) * this.refillRate);

    if (tokensToAdd > 0) {
      this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
      this.lastRefillTime = now;
    }
  }

  /**
   * Get current bucket status
   */
  getStatus() {
    this.refill();
    return {
      tokens: this.tokens,
      capacity: this.capacity,
      refillRate: this.refillRate,
      utilizationPercent: Math.round(((this.capacity - this.tokens) / this.capacity) * 100)
    };
  }
}

class SlidingWindowRateLimit {
  constructor(windowSizeMs, maxRequests) {
    this.windowSizeMs = windowSizeMs;
    this.maxRequests = maxRequests;
    this.requests = new Map(); // key -> array of timestamps
  }

  /**
   * Check if request is allowed for a given key
   * @param {string} key - Identifier (IP, user ID, etc.)
   * @returns {Object} {allowed: boolean, remaining: number, resetTime: number}
   */
  isAllowed(key) {
    const now = Date.now();
    const windowStart = now - this.windowSizeMs;

    // Get or create request history for this key
    if (!this.requests.has(key)) {
      this.requests.set(key, []);
    }

    const requestHistory = this.requests.get(key);

    // Remove old requests outside the window
    while (requestHistory.length > 0 && requestHistory[0] < windowStart) {
      requestHistory.shift();
    }

    // Check if we can allow this request
    if (requestHistory.length < this.maxRequests) {
      requestHistory.push(now);
      return {
        allowed: true,
        remaining: this.maxRequests - requestHistory.length,
        resetTime: requestHistory[0] + this.windowSizeMs
      };
    }

    return {
      allowed: false,
      remaining: 0,
      resetTime: requestHistory[0] + this.windowSizeMs
    };
  }

  /**
   * Clean up old entries to prevent memory leaks
   */
  cleanup() {
    const now = Date.now();
    const cutoff = now - this.windowSizeMs * 2; // Keep some buffer

    for (const [key, requests] of this.requests) {
      // Remove old requests
      while (requests.length > 0 && requests[0] < cutoff) {
        requests.shift();
      }

      // Remove empty entries
      if (requests.length === 0) {
        this.requests.delete(key);
      }
    }
  }

  getStats() {
    return {
      activeKeys: this.requests.size,
      windowSizeMs: this.windowSizeMs,
      maxRequests: this.maxRequests
    };
  }
}

class AdaptiveRateLimit {
  constructor(baseLimit, options = {}) {
    this.baseLimit = baseLimit;
    this.currentLimit = baseLimit;
    this.options = {
      minLimit: options.minLimit || Math.floor(baseLimit * 0.1),
      maxLimit: options.maxLimit || baseLimit * 2,
      adjustmentFactor: options.adjustmentFactor || 0.1,
      healthCheckInterval: options.healthCheckInterval || 30000,
      ...options
    };

    this.metrics = {
      successRate: 1.0,
      averageResponseTime: 100,
      errorRate: 0.0,
      lastHealthCheck: Date.now()
    };

    this.logger = createLogger();
  }

  /**
   * Update metrics that influence rate limiting
   */
  updateMetrics(responseTime, wasError = false) {
    const alpha = 0.1; // Smoothing factor for exponential moving average

    // Update average response time
    this.metrics.averageResponseTime =
      (1 - alpha) * this.metrics.averageResponseTime + alpha * responseTime;

    // Update success/error rates
    if (wasError) {
      this.metrics.errorRate = (1 - alpha) * this.metrics.errorRate + alpha;
      this.metrics.successRate = 1 - this.metrics.errorRate;
    } else {
      this.metrics.errorRate = (1 - alpha) * this.metrics.errorRate;
      this.metrics.successRate = 1 - this.metrics.errorRate;
    }
  }

  /**
   * Adjust rate limit based on system health
   */
  adjustRateLimit() {
    const now = Date.now();
    if (now - this.metrics.lastHealthCheck < this.options.healthCheckInterval) {
      return; // Too soon to adjust
    }

    this.metrics.lastHealthCheck = now;

    // Calculate health score (0-1, where 1 is perfect health)
    const responseTimeScore = Math.max(0, 1 - (this.metrics.averageResponseTime - 100) / 1000);
    const successRateScore = this.metrics.successRate;
    const healthScore = (responseTimeScore * 0.4 + successRateScore * 0.6);

    // Adjust rate limit based on health
    let adjustment = 0;
    if (healthScore > 0.9) {
      // System is healthy, can increase limit
      adjustment = this.options.adjustmentFactor;
    } else if (healthScore < 0.7) {
      // System is struggling, decrease limit
      adjustment = -this.options.adjustmentFactor;
    }

    if (adjustment !== 0) {
      const newLimit = Math.round(this.currentLimit * (1 + adjustment));
      this.currentLimit = Math.max(
        this.options.minLimit,
        Math.min(this.options.maxLimit, newLimit)
      );

      this.logger.info('Adaptive rate limit adjusted', {
        healthScore: healthScore.toFixed(3),
        oldLimit: this.currentLimit / (1 + adjustment),
        newLimit: this.currentLimit,
        responseTime: Math.round(this.metrics.averageResponseTime),
        successRate: (this.metrics.successRate * 100).toFixed(1) + '%'
      });
    }
  }

  getCurrentLimit() {
    this.adjustRateLimit();
    return this.currentLimit;
  }

  getMetrics() {
    return {
      ...this.metrics,
      baseLimit: this.baseLimit,
      currentLimit: this.currentLimit,
      adjustmentRange: `${this.options.minLimit}-${this.options.maxLimit}`
    };
  }
}

class RateLimitManager {
  constructor() {
    this.limiters = new Map();
    this.logger = createLogger();

    // Start cleanup interval
    setInterval(() => this.cleanup(), 60000); // Cleanup every minute
  }

  /**
   * Create or get rate limiter for a service
   */
  createLimiter(name, config) {
    const limiter = {
      name,
      tokenBucket: new TokenBucket(
        config.capacity || 100,
        config.refillRate || 10,
        config.refillPeriod || 1000
      ),
      slidingWindow: new SlidingWindowRateLimit(
        config.windowMs || 60000,
        config.maxRequests || 100
      ),
      adaptive: config.adaptive ? new AdaptiveRateLimit(
        config.baseLimit || 100,
        config.adaptiveOptions || {}
      ) : null
    };

    this.limiters.set(name, limiter);
    return limiter;
  }

  /**
   * Check if request is allowed
   */
  checkLimit(serviceName, key, strategy = 'tokenBucket') {
    const limiter = this.limiters.get(serviceName);
    if (!limiter) {
      return { allowed: true, reason: 'No limiter configured' };
    }

    switch (strategy) {
      case 'tokenBucket':
        return {
          allowed: limiter.tokenBucket.consume(1),
          strategy: 'tokenBucket',
          status: limiter.tokenBucket.getStatus()
        };

      case 'slidingWindow':
        const result = limiter.slidingWindow.isAllowed(key);
        return {
          allowed: result.allowed,
          remaining: result.remaining,
          resetTime: result.resetTime,
          strategy: 'slidingWindow'
        };

      case 'adaptive':
        if (limiter.adaptive) {
          const currentLimit = limiter.adaptive.getCurrentLimit();
          const windowResult = limiter.slidingWindow.isAllowed(key);
          return {
            allowed: windowResult.allowed && windowResult.remaining > 0,
            currentLimit,
            strategy: 'adaptive',
            metrics: limiter.adaptive.getMetrics()
          };
        }
        return this.checkLimit(serviceName, key, 'tokenBucket');

      default:
        return { allowed: true, reason: 'Unknown strategy' };
    }
  }

  /**
   * Update metrics for adaptive rate limiting
   */
  updateMetrics(serviceName, responseTime, wasError = false) {
    const limiter = this.limiters.get(serviceName);
    if (limiter && limiter.adaptive) {
      limiter.adaptive.updateMetrics(responseTime, wasError);
    }
  }

  /**
   * Get status of all rate limiters
   */
  getStatus() {
    const status = {};
    for (const [name, limiter] of this.limiters) {
      status[name] = {
        name,
        tokenBucket: limiter.tokenBucket.getStatus(),
        slidingWindow: limiter.slidingWindow.getStats(),
        adaptive: limiter.adaptive ? limiter.adaptive.getMetrics() : null
      };
    }
    return status;
  }

  /**
   * Cleanup old data
   */
  cleanup() {
    for (const limiter of this.limiters.values()) {
      limiter.slidingWindow.cleanup();
    }
  }
}

// Global rate limit manager
const rateLimitManager = new RateLimitManager();

module.exports = {
  TokenBucket,
  SlidingWindowRateLimit,
  AdaptiveRateLimit,
  RateLimitManager,
  rateLimitManager
};