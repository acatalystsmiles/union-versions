import { EventEmitter } from 'events';
import { performance } from 'perf_hooks';
import os from 'os';

class PerformanceMonitoringService extends EventEmitter {
    constructor() {
        super();
        
        this.metrics = {
            // System metrics
            cpu: [],
            memory: [],
            disk: [],
            network: [],
            
            // Application metrics
            requests: {
                total: 0,
                success: 0,
                errors: 0,
                avgResponseTime: 0,
                p95ResponseTime: 0,
                responseTimes: []
            },
            
            // Database metrics
            database: {
                connections: 0,
                queries: {
                    total: 0,
                    slow: 0,
                    avgTime: 0,
                    times: []
                }
            },
            
            // Cache metrics
            cache: {
                hits: 0,
                misses: 0,
                hitRate: 0
            },
            
            // Real-time metrics
            realTime: {
                activeConnections: 0,
                requestsPerSecond: 0,
                errorsPerSecond: 0,
                cpuUsage: 0,
                memoryUsage: 0
            }
        };

        this.alerts = [];
        this.thresholds = {
            responseTime: 1000,    // 1 second
            errorRate: 0.05,       // 5%
            cpuUsage: 0.8,         // 80%
            memoryUsage: 0.9,      // 90%
            diskUsage: 0.85        // 85%
        };

        this.startTime = Date.now();
        this.collectors = new Map();
        
        this.initializeMonitoring();
    }

    initializeMonitoring() {
        console.log('📊 Initializing performance monitoring...');
        
        // System metrics collection
        this.startSystemMetricsCollection();
        
        // Performance timing collection
        this.startPerformanceCollection();
        
        // Real-time metrics update
        this.startRealTimeMetrics();
        
        // Alert monitoring
        this.startAlertMonitoring();
        
        console.log('✅ Performance monitoring active');
    }

    // ===== SYSTEM METRICS COLLECTION =====

    startSystemMetricsCollection() {
        setInterval(() => {
            this.collectSystemMetrics();
        }, 5000); // Every 5 seconds
    }

    async collectSystemMetrics() {
        const timestamp = Date.now();
        
        // CPU metrics
        const cpuUsage = await this.getCPUUsage();
        this.metrics.cpu.push({ timestamp, usage: cpuUsage });
        
        // Memory metrics
        const memoryUsage = this.getMemoryUsage();
        this.metrics.memory.push({ timestamp, ...memoryUsage });
        
        // Network metrics
        const networkStats = this.getNetworkStats();
        this.metrics.network.push({ timestamp, ...networkStats });
        
        // Update real-time metrics
        this.metrics.realTime.cpuUsage = cpuUsage;
        this.metrics.realTime.memoryUsage = memoryUsage.percentUsed;
        
        // Keep only last 1000 data points (about 83 minutes of data)
        this.trimMetricsArray(this.metrics.cpu);
        this.trimMetricsArray(this.metrics.memory);
        this.trimMetricsArray(this.metrics.network);
        
        // Check for alerts
        this.checkSystemAlerts(cpuUsage, memoryUsage.percentUsed);
    }

    async getCPUUsage() {
        return new Promise((resolve) => {
            const startUsage = process.cpuUsage();
            const startTime = process.hrtime.bigint();
            
            setTimeout(() => {
                const endUsage = process.cpuUsage(startUsage);
                const endTime = process.hrtime.bigint();
                const timeDiff = Number(endTime - startTime) / 1000000; // Convert to milliseconds
                
                const totalUsage = (endUsage.user + endUsage.system) / 1000; // Convert to milliseconds
                const cpuPercent = Math.min(100, (totalUsage / timeDiff) * 100);
                
                resolve(cpuPercent / 100); // Return as decimal
            }, 100);
        });
    }

    getMemoryUsage() {
        const totalMemory = os.totalmem();
        const freeMemory = os.freemem();
        const usedMemory = totalMemory - freeMemory;
        const processMemory = process.memoryUsage();
        
        return {
            total: totalMemory,
            used: usedMemory,
            free: freeMemory,
            percentUsed: usedMemory / totalMemory,
            process: {
                rss: processMemory.rss,
                heapTotal: processMemory.heapTotal,
                heapUsed: processMemory.heapUsed,
                external: processMemory.external
            }
        };
    }

    getNetworkStats() {
        const networkInterfaces = os.networkInterfaces();
        let totalBytes = { rx: 0, tx: 0 };
        
        // This is a simplified implementation
        // In production, you'd track actual network I/O
        for (const [name, interfaces] of Object.entries(networkInterfaces)) {
            if (name !== 'lo' && interfaces) {
                // Mock network stats - in production would use system calls
                totalBytes.rx += Math.random() * 1000000;
                totalBytes.tx += Math.random() * 500000;
            }
        }
        
        return totalBytes;
    }

    trimMetricsArray(array, maxSize = 1000) {
        while (array.length > maxSize) {
            array.shift();
        }
    }

    // ===== HTTP REQUEST MONITORING =====

    startRequestMonitoring() {
        // This would be integrated with Express middleware
        return (req, res, next) => {
            const startTime = performance.now();
            const originalSend = res.send;
            
            res.send = function(data) {
                const endTime = performance.now();
                const responseTime = endTime - startTime;
                
                // Record request metrics
                this.recordRequestMetrics(req, res, responseTime);
                
                return originalSend.call(res, data);
            }.bind(this);
            
            next();
        };
    }

    recordRequestMetrics(req, res, responseTime) {
        this.metrics.requests.total++;
        this.metrics.requests.responseTimes.push(responseTime);
        
        if (res.statusCode >= 200 && res.statusCode < 400) {
            this.metrics.requests.success++;
        } else {
            this.metrics.requests.errors++;
        }
        
        // Calculate average response time
        const times = this.metrics.requests.responseTimes;
        this.metrics.requests.avgResponseTime = times.reduce((a, b) => a + b, 0) / times.length;
        
        // Calculate P95 response time
        const sortedTimes = [...times].sort((a, b) => a - b);
        const p95Index = Math.ceil(sortedTimes.length * 0.95) - 1;
        this.metrics.requests.p95ResponseTime = sortedTimes[p95Index] || 0;
        
        // Keep only last 10000 response times
        if (times.length > 10000) {
            times.splice(0, times.length - 10000);
        }
        
        // Check for performance alerts
        this.checkRequestAlerts(responseTime, res.statusCode);
        
        // Emit event for real-time monitoring
        this.emit('request', {
            method: req.method,
            url: req.originalUrl,
            statusCode: res.statusCode,
            responseTime,
            timestamp: Date.now()
        });
    }

    // ===== REAL-TIME METRICS =====

    startRealTimeMetrics() {
        let requestCount = 0;
        let errorCount = 0;
        
        setInterval(() => {
            const currentRequests = this.metrics.requests.total;
            const currentErrors = this.metrics.requests.errors;
            
            this.metrics.realTime.requestsPerSecond = currentRequests - requestCount;
            this.metrics.realTime.errorsPerSecond = currentErrors - errorCount;
            
            requestCount = currentRequests;
            errorCount = currentErrors;
            
            // Emit real-time update
            this.emit('realTimeMetrics', this.metrics.realTime);
        }, 1000); // Every second
    }

    startPerformanceCollection() {
        // Web Vitals collection for frontend
        this.vitals = {
            FCP: [], // First Contentful Paint
            LCP: [], // Largest Contentful Paint
            FID: [], // First Input Delay
            CLS: [], // Cumulative Layout Shift
            TTFB: [] // Time to First Byte
        };
    }

    recordWebVital(metric, value, url) {
        if (this.vitals[metric]) {
            this.vitals[metric].push({
                value,
                url,
                timestamp: Date.now()
            });
            
            // Keep only last 1000 measurements
            this.trimMetricsArray(this.vitals[metric]);
        }
        
        // Emit for real-time monitoring
        this.emit('webVital', { metric, value, url, timestamp: Date.now() });
    }

    // ===== ALERT SYSTEM =====

    startAlertMonitoring() {
        setInterval(() => {
            this.checkAllAlerts();
        }, 30000); // Every 30 seconds
    }

    checkSystemAlerts(cpuUsage, memoryUsage) {
        const timestamp = Date.now();
        
        if (cpuUsage > this.thresholds.cpuUsage) {
            this.createAlert('high_cpu', `High CPU usage: ${(cpuUsage * 100).toFixed(1)}%`, timestamp);
        }
        
        if (memoryUsage > this.thresholds.memoryUsage) {
            this.createAlert('high_memory', `High memory usage: ${(memoryUsage * 100).toFixed(1)}%`, timestamp);
        }
    }

    checkRequestAlerts(responseTime, statusCode) {
        const timestamp = Date.now();
        
        if (responseTime > this.thresholds.responseTime) {
            this.createAlert('slow_response', `Slow response time: ${responseTime.toFixed(0)}ms`, timestamp);
        }
        
        if (statusCode >= 500) {
            this.createAlert('server_error', `Server error: ${statusCode}`, timestamp);
        }
    }

    checkAllAlerts() {
        // Check error rate
        const totalRequests = this.metrics.requests.total;
        const errors = this.metrics.requests.errors;
        
        if (totalRequests > 0) {
            const errorRate = errors / totalRequests;
            if (errorRate > this.thresholds.errorRate) {
                this.createAlert('high_error_rate', `High error rate: ${(errorRate * 100).toFixed(1)}%`, Date.now());
            }
        }
        
        // Check average response time
        if (this.metrics.requests.avgResponseTime > this.thresholds.responseTime) {
            this.createAlert('high_avg_response_time', 
                `High average response time: ${this.metrics.requests.avgResponseTime.toFixed(0)}ms`, 
                Date.now()
            );
        }
    }

    createAlert(type, message, timestamp) {
        // Avoid duplicate alerts within 5 minutes
        const recentAlert = this.alerts.find(alert => 
            alert.type === type && 
            timestamp - alert.timestamp < 300000 && 
            alert.status === 'active'
        );
        
        if (recentAlert) {
            return;
        }
        
        const alert = {
            id: this.generateAlertId(),
            type,
            message,
            timestamp,
            status: 'active',
            severity: this.getAlertSeverity(type)
        };
        
        this.alerts.push(alert);
        
        // Keep only last 1000 alerts
        if (this.alerts.length > 1000) {
            this.alerts.shift();
        }
        
        // Emit alert for real-time notifications
        this.emit('alert', alert);
        
        console.warn(`🚨 Alert: ${message}`);
    }

    getAlertSeverity(type) {
        const severityMap = {
            high_cpu: 'warning',
            high_memory: 'critical',
            slow_response: 'warning',
            server_error: 'error',
            high_error_rate: 'critical',
            high_avg_response_time: 'warning'
        };
        
        return severityMap[type] || 'info';
    }

    generateAlertId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2);
    }

    // ===== PERFORMANCE INSIGHTS =====

    getPerformanceInsights() {
        const insights = {
            uptime: Date.now() - this.startTime,
            performance: this.calculatePerformanceScore(),
            bottlenecks: this.identifyBottlenecks(),
            recommendations: this.generateRecommendations(),
            trends: this.analyzeTrends()
        };
        
        return insights;
    }

    calculatePerformanceScore() {
        let score = 100;
        
        // Deduct points for high response times
        if (this.metrics.requests.avgResponseTime > 500) {
            score -= 20;
        } else if (this.metrics.requests.avgResponseTime > 200) {
            score -= 10;
        }
        
        // Deduct points for high error rate
        const errorRate = this.metrics.requests.total > 0 ? 
            this.metrics.requests.errors / this.metrics.requests.total : 0;
        if (errorRate > 0.05) {
            score -= 30;
        } else if (errorRate > 0.01) {
            score -= 15;
        }
        
        // Deduct points for high resource usage
        if (this.metrics.realTime.cpuUsage > 0.8) {
            score -= 15;
        }
        if (this.metrics.realTime.memoryUsage > 0.9) {
            score -= 20;
        }
        
        return Math.max(0, score);
    }

    identifyBottlenecks() {
        const bottlenecks = [];
        
        if (this.metrics.requests.avgResponseTime > 1000) {
            bottlenecks.push({
                type: 'response_time',
                severity: 'high',
                description: 'High average response time indicates server performance issues'
            });
        }
        
        if (this.metrics.realTime.cpuUsage > 0.8) {
            bottlenecks.push({
                type: 'cpu',
                severity: 'medium',
                description: 'High CPU usage may cause request queuing'
            });
        }
        
        if (this.metrics.realTime.memoryUsage > 0.9) {
            bottlenecks.push({
                type: 'memory',
                severity: 'high',
                description: 'High memory usage may cause garbage collection pauses'
            });
        }
        
        return bottlenecks;
    }

    generateRecommendations() {
        const recommendations = [];
        
        if (this.metrics.requests.avgResponseTime > 500) {
            recommendations.push({
                category: 'performance',
                priority: 'high',
                recommendation: 'Consider implementing caching for frequently accessed data',
                impact: 'Could reduce response times by 50-70%'
            });
        }
        
        if (this.metrics.realTime.cpuUsage > 0.7) {
            recommendations.push({
                category: 'scaling',
                priority: 'medium',
                recommendation: 'Consider horizontal scaling or CPU optimization',
                impact: 'Better request handling capacity'
            });
        }
        
        return recommendations;
    }

    analyzeTrends() {
        const trends = {
            responseTime: this.calculateTrend(this.metrics.requests.responseTimes.slice(-100)),
            errorRate: this.calculateErrorRateTrend(),
            throughput: this.calculateThroughputTrend()
        };
        
        return trends;
    }

    calculateTrend(values) {
        if (values.length < 2) return 'stable';
        
        const first = values.slice(0, values.length / 2);
        const second = values.slice(values.length / 2);
        
        const firstAvg = first.reduce((a, b) => a + b, 0) / first.length;
        const secondAvg = second.reduce((a, b) => a + b, 0) / second.length;
        
        const change = (secondAvg - firstAvg) / firstAvg;
        
        if (change > 0.1) return 'increasing';
        if (change < -0.1) return 'decreasing';
        return 'stable';
    }

    calculateErrorRateTrend() {
        // Simplified trend calculation for error rate
        return 'stable';
    }

    calculateThroughputTrend() {
        // Simplified trend calculation for throughput
        return 'stable';
    }

    // ===== METRICS EXPORT =====

    getMetrics() {
        return {
            timestamp: Date.now(),
            uptime: Date.now() - this.startTime,
            system: {
                cpu: this.metrics.cpu.slice(-10),
                memory: this.metrics.memory.slice(-10),
                network: this.metrics.network.slice(-10)
            },
            application: {
                requests: this.metrics.requests,
                database: this.metrics.database,
                cache: this.metrics.cache
            },
            realTime: this.metrics.realTime,
            vitals: this.getVitalsSummary(),
            alerts: this.alerts.filter(alert => alert.status === 'active'),
            performance: this.getPerformanceInsights()
        };
    }

    getVitalsSummary() {
        const summary = {};
        
        for (const [metric, values] of Object.entries(this.vitals)) {
            if (values.length > 0) {
                const recent = values.slice(-100);
                summary[metric] = {
                    avg: recent.reduce((a, b) => a + b.value, 0) / recent.length,
                    p95: this.calculatePercentile(recent.map(v => v.value), 0.95),
                    count: recent.length
                };
            }
        }
        
        return summary;
    }

    calculatePercentile(values, percentile) {
        const sorted = values.sort((a, b) => a - b);
        const index = Math.ceil(sorted.length * percentile) - 1;
        return sorted[index] || 0;
    }

    reset() {
        this.metrics = {
            cpu: [],
            memory: [],
            network: [],
            requests: {
                total: 0,
                success: 0,
                errors: 0,
                avgResponseTime: 0,
                p95ResponseTime: 0,
                responseTimes: []
            },
            database: {
                connections: 0,
                queries: { total: 0, slow: 0, avgTime: 0, times: [] }
            },
            cache: { hits: 0, misses: 0, hitRate: 0 },
            realTime: {
                activeConnections: 0,
                requestsPerSecond: 0,
                errorsPerSecond: 0,
                cpuUsage: 0,
                memoryUsage: 0
            }
        };
        
        this.alerts = [];
        this.startTime = Date.now();
        
        console.log('📊 Performance metrics reset');
    }
}

export default new PerformanceMonitoringService();