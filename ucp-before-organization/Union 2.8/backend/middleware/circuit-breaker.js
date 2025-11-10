/**
 * Union v2.8 Backend - Circuit Breaker Middleware
 *
 * Implements the Circuit Breaker pattern for external API calls
 * Prevents cascading failures and provides graceful degradation
 */

const { createLogger } = require('./logger');

class CircuitBreaker {
  constructor(options = {}) {
    this.logger = createLogger();

    // Configuration
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 60000; // 1 minute
    this.monitoringPeriod = options.monitoringPeriod || 10000; // 10 seconds
    this.serviceName = options.serviceName || 'Unknown Service';

    // State tracking
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.nextAttemptTime = null;
    this.successCount = 0;

    // Statistics
    this.stats = {
      totalRequests: 0,
      totalFailures: 0,
      totalSuccesses: 0,
      circuitOpenedCount: 0,
      lastStateChange: Date.now()
    };

    this.logger.info('Circuit breaker initialized', {
      serviceName: this.serviceName,
      failureThreshold: this.failureThreshold,
      resetTimeout: this.resetTimeout
    });
  }

  /**
   * Execute a function with circuit breaker protection
   * @param {Function} fn - Async function to execute
   * @returns {Promise} Result or throws CircuitBreakerOpenError
   */
  async execute(fn) {
    this.stats.totalRequests++;

    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttemptTime) {
        throw new CircuitBreakerOpenError(`Circuit breaker is OPEN for ${this.serviceName}`);
      }
      // Time to try half-open
      this.state = 'HALF_OPEN';
      this.logger.info('Circuit breaker transitioning to HALF_OPEN', {
        serviceName: this.serviceName
      });
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  /**
   * Handle successful execution
   */
  onSuccess() {
    this.stats.totalSuccesses++;

    if (this.state === 'HALF_OPEN') {
      this.successCount++;
      if (this.successCount >= 2) {
        // Enough successes to close the circuit
        this.reset();
        this.logger.info('Circuit breaker closed after successful recovery', {
          serviceName: this.serviceName
        });
      }
    } else if (this.state === 'CLOSED') {
      // Reset failure count on success
      this.failureCount = 0;
    }
  }

  /**
   * Handle failed execution
   */
  onFailure() {
    this.stats.totalFailures++;
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === 'HALF_OPEN' || this.failureCount >= this.failureThreshold) {
      this.openCircuit();
    }
  }

  /**
   * Open the circuit breaker
   */
  openCircuit() {
    this.state = 'OPEN';
    this.nextAttemptTime = Date.now() + this.resetTimeout;
    this.stats.circuitOpenedCount++;
    this.stats.lastStateChange = Date.now();

    this.logger.warn('Circuit breaker opened', {
      serviceName: this.serviceName,
      failureCount: this.failureCount,
      nextAttemptTime: new Date(this.nextAttemptTime).toISOString()
    });
  }

  /**
   * Reset circuit breaker to closed state
   */
  reset() {
    this.state = 'CLOSED';
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;
    this.nextAttemptTime = null;
    this.stats.lastStateChange = Date.now();
  }

  /**
   * Get current circuit breaker status
   * @returns {Object} Status information
   */
  getStatus() {
    return {
      serviceName: this.serviceName,
      state: this.state,
      failureCount: this.failureCount,
      failureThreshold: this.failureThreshold,
      lastFailureTime: this.lastFailureTime,
      nextAttemptTime: this.nextAttemptTime,
      stats: this.stats,
      isHealthy: this.state === 'CLOSED',
      timeUntilRetry: this.nextAttemptTime ? Math.max(0, this.nextAttemptTime - Date.now()) : 0
    };
  }

  /**
   * Manually open the circuit (for testing or maintenance)
   */
  forceOpen() {
    this.openCircuit();
    this.logger.warn('Circuit breaker manually opened', {
      serviceName: this.serviceName
    });
  }

  /**
   * Manually close the circuit (for testing or maintenance)
   */
  forceClose() {
    this.reset();
    this.logger.info('Circuit breaker manually closed', {
      serviceName: this.serviceName
    });
  }
}

/**
 * Circuit Breaker Open Error
 */
class CircuitBreakerOpenError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CircuitBreakerOpenError';
    this.isOperational = true;
  }
}

/**
 * Circuit Breaker Manager - manages multiple circuit breakers
 */
class CircuitBreakerManager {
  constructor() {
    this.breakers = new Map();
    this.logger = createLogger();
  }

  /**
   * Get or create a circuit breaker for a service
   * @param {string} serviceName - Name of the service
   * @param {Object} options - Circuit breaker options
   * @returns {CircuitBreaker} Circuit breaker instance
   */
  getBreaker(serviceName, options = {}) {
    if (!this.breakers.has(serviceName)) {
      this.breakers.set(serviceName, new CircuitBreaker({
        serviceName,
        ...options
      }));
    }
    return this.breakers.get(serviceName);
  }

  /**
   * Get status of all circuit breakers
   * @returns {Object} Status of all breakers
   */
  getAllStatus() {
    const status = {};
    for (const [name, breaker] of this.breakers) {
      status[name] = breaker.getStatus();
    }
    return status;
  }

  /**
   * Get health check for all circuit breakers
   * @returns {Object} Health check results
   */
  getHealthCheck() {
    const unhealthyServices = [];
    const healthyServices = [];

    for (const [name, breaker] of this.breakers) {
      const status = breaker.getStatus();
      if (status.isHealthy) {
        healthyServices.push(name);
      } else {
        unhealthyServices.push({
          name,
          state: status.state,
          timeUntilRetry: status.timeUntilRetry
        });
      }
    }

    return {
      overall: unhealthyServices.length === 0 ? 'healthy' : 'degraded',
      totalServices: this.breakers.size,
      healthyServices: healthyServices.length,
      unhealthyServices: unhealthyServices.length,
      details: {
        healthy: healthyServices,
        unhealthy: unhealthyServices
      }
    };
  }
}

// Global circuit breaker manager instance
const circuitBreakerManager = new CircuitBreakerManager();

module.exports = {
  CircuitBreaker,
  CircuitBreakerOpenError,
  CircuitBreakerManager,
  circuitBreakerManager
};