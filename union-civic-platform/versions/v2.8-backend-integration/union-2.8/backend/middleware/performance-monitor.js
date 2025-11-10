/**
 * Union v2.8 Backend - Performance Monitoring Middleware
 *
 * Tracks response times, memory usage, and performance metrics
 * Provides insights for optimization and scaling decisions
 */

const { createLogger } = require('./logger');

class PerformanceMonitor {
  constructor() {
    this.logger = createLogger();
    this.metrics = {
      requests: {
        total: 0,
        successful: 0,
        failed: 0,
        avgResponseTime: 0,
        slowRequests: 0, // > 1000ms
        fastRequests: 0  // < 100ms
      },
      endpoints: new Map(),
      startTime: Date.now(),
      responseTimes: [],
      memorySnapshots: [],
      slowRequestThreshold: 1000, // ms
      fastRequestThreshold: 100   // ms
    };

    // Take initial memory snapshot
    this.takeMemorySnapshot();

    // Periodic cleanup and reporting
    this.startPeriodicReporting();
  }

  /**
   * Express middleware for performance tracking
   */
  middleware() {
    return (req, res, next) => {
      const startTime = process.hrtime.bigint();
      const startMemory = process.memoryUsage();

      // Store original res.end
      const originalEnd = res.end;

      res.end = (...args) => {
        // Calculate response time
        const endTime = process.hrtime.bigint();
        const responseTime = Number(endTime - startTime) / 1000000; // Convert to milliseconds

        // Calculate memory delta
        const endMemory = process.memoryUsage();
        const memoryDelta = {
          heapUsed: endMemory.heapUsed - startMemory.heapUsed,
          heapTotal: endMemory.heapTotal - startMemory.heapTotal,
          external: endMemory.external - startMemory.external
        };

        // Track metrics
        this.recordRequest({
          method: req.method,
          path: req.route?.path || req.path,
          statusCode: res.statusCode,
          responseTime: responseTime,
          memoryDelta: memoryDelta,
          userAgent: req.get('User-Agent'),
          ip: req.ip
        });

        // Log slow requests
        if (responseTime > this.metrics.slowRequestThreshold) {
          this.logger.warn('Slow request detected', {
            method: req.method,
            path: req.path,
            responseTime: `${responseTime.toFixed(2)}ms`,
            statusCode: res.statusCode,
            memoryDelta: memoryDelta
          });
        }

        // Call original end
        originalEnd.apply(res, args);
      };

      next();
    };
  }

  /**
   * Record request metrics
   */
  recordRequest(requestData) {
    const { method, path, statusCode, responseTime, memoryDelta } = requestData;

    // Update overall metrics
    this.metrics.requests.total++;

    if (statusCode >= 200 && statusCode < 400) {
      this.metrics.requests.successful++;
    } else {
      this.metrics.requests.failed++;
    }

    // Track response time categories
    if (responseTime > this.metrics.slowRequestThreshold) {
      this.metrics.requests.slowRequests++;
    } else if (responseTime < this.metrics.fastRequestThreshold) {
      this.metrics.requests.fastRequests++;
    }

    // Update average response time
    this.metrics.responseTimes.push(responseTime);
    if (this.metrics.responseTimes.length > 1000) {
      this.metrics.responseTimes.shift(); // Keep only last 1000 requests
    }

    this.metrics.requests.avgResponseTime = this.calculateAverageResponseTime();

    // Track per-endpoint metrics
    const endpointKey = `${method} ${path}`;
    if (!this.metrics.endpoints.has(endpointKey)) {
      this.metrics.endpoints.set(endpointKey, {
        requests: 0,
        avgResponseTime: 0,
        responseTimes: [],
        errors: 0,
        slowRequests: 0
      });
    }

    const endpoint = this.metrics.endpoints.get(endpointKey);
    endpoint.requests++;
    endpoint.responseTimes.push(responseTime);

    if (endpoint.responseTimes.length > 100) {
      endpoint.responseTimes.shift(); // Keep only last 100 requests per endpoint
    }

    endpoint.avgResponseTime = endpoint.responseTimes.reduce((a, b) => a + b, 0) / endpoint.responseTimes.length;

    if (statusCode >= 400) {
      endpoint.errors++;
    }

    if (responseTime > this.metrics.slowRequestThreshold) {
      endpoint.slowRequests++;
    }

    // Log debug info for API endpoints
    if (path.startsWith('/api/') && responseTime > 500) {
      this.logger.debug('API performance alert', {
        endpoint: endpointKey,
        responseTime: `${responseTime.toFixed(2)}ms`,
        memoryDelta: `${(memoryDelta.heapUsed / 1024 / 1024).toFixed(2)}MB`
      });
    }
  }

  /**
   * Calculate average response time
   */
  calculateAverageResponseTime() {
    if (this.metrics.responseTimes.length === 0) return 0;

    const sum = this.metrics.responseTimes.reduce((a, b) => a + b, 0);
    return sum / this.metrics.responseTimes.length;
  }

  /**
   * Take memory snapshot
   */
  takeMemorySnapshot() {
    const memory = process.memoryUsage();
    const timestamp = Date.now();

    this.metrics.memorySnapshots.push({
      timestamp,
      heapUsed: memory.heapUsed,
      heapTotal: memory.heapTotal,
      external: memory.external,
      rss: memory.rss
    });

    // Keep only last 100 snapshots
    if (this.metrics.memorySnapshots.length > 100) {
      this.metrics.memorySnapshots.shift();
    }
  }

  /**
   * Get comprehensive performance metrics
   */
  getMetrics() {
    const uptime = Date.now() - this.metrics.startTime;
    const currentMemory = process.memoryUsage();

    // Get top 5 slowest endpoints
    const endpointStats = Array.from(this.metrics.endpoints.entries())
      .map(([endpoint, stats]) => ({
        endpoint,
        ...stats,
        errorRate: stats.requests > 0 ? ((stats.errors / stats.requests) * 100).toFixed(1) + '%' : '0%',
        slowRequestRate: stats.requests > 0 ? ((stats.slowRequests / stats.requests) * 100).toFixed(1) + '%' : '0%'
      }))
      .sort((a, b) => b.avgResponseTime - a.avgResponseTime)
      .slice(0, 5);

    return {
      uptime: {
        seconds: Math.floor(uptime / 1000),
        formatted: this.formatUptime(uptime)
      },
      requests: {
        ...this.metrics.requests,
        requestsPerSecond: (this.metrics.requests.total / (uptime / 1000)).toFixed(2),
        successRate: this.metrics.requests.total > 0 ?
          ((this.metrics.requests.successful / this.metrics.requests.total) * 100).toFixed(1) + '%' :
          '0%',
        avgResponseTime: `${this.metrics.requests.avgResponseTime.toFixed(2)}ms`
      },
      memory: {
        current: {
          heapUsed: `${(currentMemory.heapUsed / 1024 / 1024).toFixed(2)}MB`,
          heapTotal: `${(currentMemory.heapTotal / 1024 / 1024).toFixed(2)}MB`,
          external: `${(currentMemory.external / 1024 / 1024).toFixed(2)}MB`,
          rss: `${(currentMemory.rss / 1024 / 1024).toFixed(2)}MB`
        },
        trend: this.getMemoryTrend(),
        efficiency: this.getMemoryEfficiency()
      },
      endpoints: endpointStats,
      performance: {
        status: this.getPerformanceStatus(),
        recommendations: this.getPerformanceRecommendations()
      }
    };
  }

  /**
   * Get memory usage trend
   */
  getMemoryTrend() {
    if (this.metrics.memorySnapshots.length < 2) {
      return 'insufficient_data';
    }

    const recent = this.metrics.memorySnapshots.slice(-10);
    const oldest = recent[0];
    const newest = recent[recent.length - 1];

    const heapGrowth = newest.heapUsed - oldest.heapUsed;
    const timeDiff = newest.timestamp - oldest.timestamp;

    if (heapGrowth > 10 * 1024 * 1024 && timeDiff > 60000) { // 10MB growth in 1 minute
      return 'increasing_rapidly';
    } else if (heapGrowth > 0) {
      return 'increasing_slowly';
    } else if (heapGrowth < -5 * 1024 * 1024) {
      return 'decreasing';
    } else {
      return 'stable';
    }
  }

  /**
   * Get memory efficiency rating
   */
  getMemoryEfficiency() {
    const currentMemory = process.memoryUsage();
    const heapUsageRatio = currentMemory.heapUsed / currentMemory.heapTotal;

    if (heapUsageRatio < 0.5) return 'excellent';
    if (heapUsageRatio < 0.7) return 'good';
    if (heapUsageRatio < 0.85) return 'fair';
    return 'poor';
  }

  /**
   * Get overall performance status
   */
  getPerformanceStatus() {
    const avgResponseTime = this.metrics.requests.avgResponseTime;
    const successRate = this.metrics.requests.total > 0 ?
      (this.metrics.requests.successful / this.metrics.requests.total) * 100 : 100;
    const memoryTrend = this.getMemoryTrend();

    if (avgResponseTime < 200 && successRate > 99 && memoryTrend !== 'increasing_rapidly') {
      return 'excellent';
    } else if (avgResponseTime < 500 && successRate > 95 && memoryTrend !== 'increasing_rapidly') {
      return 'good';
    } else if (avgResponseTime < 1000 && successRate > 90) {
      return 'fair';
    } else {
      return 'needs_attention';
    }
  }

  /**
   * Get performance recommendations
   */
  getPerformanceRecommendations() {
    const recommendations = [];
    const avgResponseTime = this.metrics.requests.avgResponseTime;
    const memoryTrend = this.getMemoryTrend();
    const slowRequestRate = this.metrics.requests.total > 0 ?
      (this.metrics.requests.slowRequests / this.metrics.requests.total) * 100 : 0;

    if (avgResponseTime > 500) {
      recommendations.push('Consider optimizing slow endpoints');
    }

    if (slowRequestRate > 5) {
      recommendations.push('High percentage of slow requests detected');
    }

    if (memoryTrend === 'increasing_rapidly') {
      recommendations.push('Memory usage growing rapidly - check for memory leaks');
    }

    if (this.metrics.requests.failed / this.metrics.requests.total > 0.05) {
      recommendations.push('Error rate above 5% - investigate failing requests');
    }

    if (recommendations.length === 0) {
      recommendations.push('Performance is optimal');
    }

    return recommendations;
  }

  /**
   * Format uptime in human-readable format
   */
  formatUptime(uptime) {
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ${hours % 24}h ${minutes % 60}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Start periodic reporting
   */
  startPeriodicReporting() {
    // Take memory snapshots every minute
    setInterval(() => {
      this.takeMemorySnapshot();
    }, 60000);

    // Log performance summary every 10 minutes
    setInterval(() => {
      const metrics = this.getMetrics();
      this.logger.info('Performance Summary', {
        uptime: metrics.uptime.formatted,
        totalRequests: metrics.requests.total,
        avgResponseTime: metrics.requests.avgResponseTime,
        successRate: metrics.requests.successRate,
        memoryUsed: metrics.memory.current.heapUsed,
        status: metrics.performance.status
      });
    }, 600000);
  }

  /**
   * Reset all metrics (useful for testing)
   */
  reset() {
    this.metrics = {
      requests: {
        total: 0,
        successful: 0,
        failed: 0,
        avgResponseTime: 0,
        slowRequests: 0,
        fastRequests: 0
      },
      endpoints: new Map(),
      startTime: Date.now(),
      responseTimes: [],
      memorySnapshots: [],
      slowRequestThreshold: 1000,
      fastRequestThreshold: 100
    };

    this.takeMemorySnapshot();
    this.logger.info('Performance metrics reset');
  }
}

module.exports = PerformanceMonitor;