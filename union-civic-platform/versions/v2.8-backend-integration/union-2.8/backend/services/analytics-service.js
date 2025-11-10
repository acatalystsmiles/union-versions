/**
 * Union v2.8 Backend - Real-time Analytics Service
 *
 * Collects and streams performance metrics and system analytics
 * Provides historical data tracking and real-time monitoring capabilities
 */

const { createLogger } = require('../middleware/logger');

class PerformanceAnalytics {
    constructor() {
        this.logger = createLogger();
        this.metrics = {
            requests: [],
            errors: [],
            circuitBreakerEvents: [],
            rateLimitEvents: [],
            responseTime: [],
            systemHealth: []
        };

        // Keep last 100 entries for each metric type
        this.maxHistorySize = 100;
        this.startTime = Date.now();

        this.logger.info('Performance Analytics Service initialized', {
            service: 'union-v2.8-backend',
            version: '2.8.0',
            environment: process.env.NODE_ENV || 'development'
        });
    }

    /**
     * Record an API request
     */
    recordRequest(endpoint, method, statusCode, responseTime, metadata = {}) {
        const entry = {
            timestamp: Date.now(),
            endpoint,
            method,
            statusCode,
            responseTime,
            isSuccess: statusCode >= 200 && statusCode < 400,
            isError: statusCode >= 400,
            ...metadata
        };

        this.addToHistory('requests', entry);

        if (entry.isError) {
            this.recordError(endpoint, statusCode, responseTime, metadata);
        }

        this.logger.debug('Request recorded', entry);
    }

    /**
     * Record an error
     */
    recordError(endpoint, statusCode, responseTime, details = {}) {
        const entry = {
            timestamp: Date.now(),
            endpoint,
            statusCode,
            responseTime,
            errorType: this.categorizeError(statusCode),
            ...details
        };

        this.addToHistory('errors', entry);
        this.logger.warn('Error recorded', entry);
    }

    /**
     * Record circuit breaker events
     */
    recordCircuitBreakerEvent(serviceName, fromState, toState, reason = null) {
        const entry = {
            timestamp: Date.now(),
            serviceName,
            fromState,
            toState,
            reason,
            eventType: this.getCircuitBreakerEventType(fromState, toState)
        };

        this.addToHistory('circuitBreakerEvents', entry);
        this.logger.info('Circuit breaker event recorded', entry);
    }

    /**
     * Record rate limiting events
     */
    recordRateLimitEvent(serviceName, action, currentLimit, utilization) {
        const entry = {
            timestamp: Date.now(),
            serviceName,
            action, // 'throttled', 'limit_increased', 'limit_decreased'
            currentLimit,
            utilization,
            severity: utilization > 0.8 ? 'high' : (utilization > 0.6 ? 'medium' : 'low')
        };

        this.addToHistory('rateLimitEvents', entry);
        this.logger.debug('Rate limit event recorded', entry);
    }

    /**
     * Record system health snapshot
     */
    recordSystemHealth(healthData) {
        const entry = {
            timestamp: Date.now(),
            status: healthData.status,
            servicesTotal: healthData.services?.circuitBreakers?.totalServices || 0,
            servicesHealthy: healthData.services?.circuitBreakers?.healthyServices || 0,
            cacheHitRate: parseFloat(healthData.services?.cache?.hitRate) || 0,
            totalRequests: healthData.services?.api?.totalCalls || 0,
            errorRate: parseFloat(healthData.services?.api?.errorRate) || 0,
            degradations: healthData.degradations?.length || 0,
            recommendations: healthData.recommendations?.length || 0
        };

        this.addToHistory('systemHealth', entry);
    }

    /**
     * Get real-time analytics dashboard data
     */
    getAnalyticsDashboard() {
        const now = Date.now();
        const last5Minutes = now - (5 * 60 * 1000);
        const lastHour = now - (60 * 60 * 1000);

        return {
            overview: {
                totalRequests: this.metrics.requests.length,
                totalErrors: this.metrics.errors.length,
                uptime: Math.floor((now - this.startTime) / 1000),
                averageResponseTime: this.calculateAverageResponseTime(),
                errorRate: this.calculateErrorRate(),
                successRate: this.calculateSuccessRate()
            },
            recent: {
                requestsLast5Min: this.getMetricsSince('requests', last5Minutes).length,
                errorsLast5Min: this.getMetricsSince('errors', last5Minutes).length,
                requestsLastHour: this.getMetricsSince('requests', lastHour).length,
                errorsLastHour: this.getMetricsSince('errors', lastHour).length
            },
            circuitBreakers: {
                events: this.metrics.circuitBreakerEvents.slice(-10), // Last 10 events
                currentStates: this.getCurrentCircuitBreakerStates(),
                eventCounts: this.getCircuitBreakerEventCounts()
            },
            rateLimiting: {
                events: this.metrics.rateLimitEvents.slice(-10),
                utilizationTrend: this.getRateLimitUtilizationTrend()
            },
            performance: {
                responseTimeHistory: this.getResponseTimeHistory(),
                errorRateHistory: this.getErrorRateHistory(),
                healthHistory: this.metrics.systemHealth.slice(-20)
            },
            endpoints: this.getEndpointAnalytics(),
            timestamp: now
        };
    }

    /**
     * Get historical data for charts
     */
    getHistoricalData(metric, timeRange = 'hour') {
        const now = Date.now();
        let since;

        switch (timeRange) {
            case 'minute':
                since = now - (60 * 1000);
                break;
            case 'hour':
                since = now - (60 * 60 * 1000);
                break;
            case 'day':
                since = now - (24 * 60 * 60 * 1000);
                break;
            default:
                since = now - (60 * 60 * 1000);
        }

        return this.getMetricsSince(metric, since);
    }

    /**
     * Get performance trends
     */
    getPerformanceTrends() {
        const requests = this.metrics.requests;
        if (requests.length < 2) return null;

        const recent = requests.slice(-10);
        const previous = requests.slice(-20, -10);

        return {
            responseTime: {
                recent: this.calculateAverageResponseTime(recent),
                previous: this.calculateAverageResponseTime(previous),
                trend: this.calculateTrend(recent, previous, 'responseTime')
            },
            errorRate: {
                recent: this.calculateErrorRate(recent),
                previous: this.calculateErrorRate(previous),
                trend: this.calculateTrend(recent, previous, 'errorRate')
            }
        };
    }

    // Helper methods
    addToHistory(metric, entry) {
        if (!this.metrics[metric]) {
            this.metrics[metric] = [];
        }

        this.metrics[metric].push(entry);

        // Keep only the last N entries
        if (this.metrics[metric].length > this.maxHistorySize) {
            this.metrics[metric] = this.metrics[metric].slice(-this.maxHistorySize);
        }
    }

    getMetricsSince(metric, timestamp) {
        return this.metrics[metric].filter(entry => entry.timestamp >= timestamp);
    }

    calculateAverageResponseTime(data = null) {
        const requests = data || this.metrics.requests;
        if (requests.length === 0) return 0;

        const sum = requests.reduce((acc, req) => acc + (req.responseTime || 0), 0);
        return Math.round(sum / requests.length);
    }

    calculateErrorRate(data = null) {
        const requests = data || this.metrics.requests;
        if (requests.length === 0) return 0;

        const errors = requests.filter(req => req.isError).length;
        return Math.round((errors / requests.length) * 100 * 100) / 100; // 2 decimal places
    }

    calculateSuccessRate(data = null) {
        const requests = data || this.metrics.requests;
        if (requests.length === 0) return 100;

        const successful = requests.filter(req => req.isSuccess).length;
        return Math.round((successful / requests.length) * 100 * 100) / 100;
    }

    categorizeError(statusCode) {
        if (statusCode >= 400 && statusCode < 500) return 'client';
        if (statusCode >= 500) return 'server';
        return 'unknown';
    }

    getCircuitBreakerEventType(fromState, toState) {
        if (fromState === 'CLOSED' && toState === 'OPEN') return 'opened';
        if (fromState === 'OPEN' && toState === 'HALF_OPEN') return 'trying';
        if (fromState === 'HALF_OPEN' && toState === 'CLOSED') return 'recovered';
        if (fromState === 'HALF_OPEN' && toState === 'OPEN') return 'failed_recovery';
        return 'state_change';
    }

    getCurrentCircuitBreakerStates() {
        const states = {};
        const recent = this.metrics.circuitBreakerEvents.slice(-10);

        recent.forEach(event => {
            states[event.serviceName] = event.toState;
        });

        return states;
    }

    getCircuitBreakerEventCounts() {
        const counts = { opened: 0, recovered: 0, failed_recovery: 0 };

        this.metrics.circuitBreakerEvents.forEach(event => {
            if (counts[event.eventType] !== undefined) {
                counts[event.eventType]++;
            }
        });

        return counts;
    }

    getRateLimitUtilizationTrend() {
        return this.metrics.rateLimitEvents.slice(-10).map(event => ({
            timestamp: event.timestamp,
            serviceName: event.serviceName,
            utilization: event.utilization,
            currentLimit: event.currentLimit
        }));
    }

    getResponseTimeHistory() {
        return this.metrics.requests.slice(-20).map(req => ({
            timestamp: req.timestamp,
            responseTime: req.responseTime,
            endpoint: req.endpoint
        }));
    }

    getErrorRateHistory() {
        const bucketSize = 5; // 5 requests per bucket
        const buckets = [];
        const requests = this.metrics.requests.slice(-50);

        for (let i = 0; i < requests.length; i += bucketSize) {
            const bucket = requests.slice(i, i + bucketSize);
            const errorRate = this.calculateErrorRate(bucket);
            const avgTime = bucket.length > 0 ? bucket[Math.floor(bucket.length / 2)].timestamp : Date.now();

            buckets.push({
                timestamp: avgTime,
                errorRate,
                requestCount: bucket.length
            });
        }

        return buckets;
    }

    getEndpointAnalytics() {
        const endpoints = {};

        this.metrics.requests.forEach(req => {
            const key = `${req.method} ${req.endpoint}`;
            if (!endpoints[key]) {
                endpoints[key] = {
                    method: req.method,
                    endpoint: req.endpoint,
                    totalRequests: 0,
                    totalErrors: 0,
                    totalResponseTime: 0,
                    avgResponseTime: 0,
                    errorRate: 0,
                    lastAccessed: req.timestamp
                };
            }

            const ep = endpoints[key];
            ep.totalRequests++;
            ep.totalResponseTime += req.responseTime || 0;
            ep.avgResponseTime = Math.round(ep.totalResponseTime / ep.totalRequests);

            if (req.isError) {
                ep.totalErrors++;
            }

            ep.errorRate = Math.round((ep.totalErrors / ep.totalRequests) * 100 * 100) / 100;
            ep.lastAccessed = Math.max(ep.lastAccessed, req.timestamp);
        });

        // Convert to array and sort by request count
        return Object.values(endpoints)
            .sort((a, b) => b.totalRequests - a.totalRequests)
            .slice(0, 10); // Top 10 endpoints
    }

    calculateTrend(recent, previous, metric) {
        if (!recent.length || !previous.length) return 'stable';

        let recentValue, previousValue;

        if (metric === 'responseTime') {
            recentValue = this.calculateAverageResponseTime(recent);
            previousValue = this.calculateAverageResponseTime(previous);
        } else if (metric === 'errorRate') {
            recentValue = this.calculateErrorRate(recent);
            previousValue = this.calculateErrorRate(previous);
        }

        const change = ((recentValue - previousValue) / previousValue) * 100;

        if (Math.abs(change) < 5) return 'stable';
        return change > 0 ? 'increasing' : 'decreasing';
    }

    /**
     * Clear old data to prevent memory issues
     */
    cleanup() {
        const cutoff = Date.now() - (24 * 60 * 60 * 1000); // 24 hours ago

        Object.keys(this.metrics).forEach(metric => {
            this.metrics[metric] = this.metrics[metric].filter(entry =>
                entry.timestamp > cutoff
            );
        });

        this.logger.debug('Analytics data cleanup completed');
    }
}

// Global analytics instance
const performanceAnalytics = new PerformanceAnalytics();

// Cleanup interval - run every hour
setInterval(() => {
    performanceAnalytics.cleanup();
}, 60 * 60 * 1000);

module.exports = {
    PerformanceAnalytics,
    performanceAnalytics
};