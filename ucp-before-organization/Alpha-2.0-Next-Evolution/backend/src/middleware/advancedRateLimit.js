import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import RedisStore from 'rate-limit-redis';
import redisClient from '../config/redis.js';
import { createHash } from 'crypto';
import environmentManager from '../config/environment.js';

/**
 * Advanced Rate Limiting and DDoS Protection
 * Multi-layer protection with adaptive limits and IP reputation tracking
 */

class AdvancedRateLimit {
    constructor() {
        this.config = environmentManager.get('security.rateLimit');
        this.suspiciousIPs = new Map(); // IP reputation tracking
        this.attackPatterns = new Map(); // Attack pattern detection
        this.geoBlockList = new Set(); // Country-based blocking
        
        this.setupRedisStore();
        console.log('🛡️ Advanced rate limiting initialized');
    }

    setupRedisStore() {
        if (redisClient.isReady()) {
            this.redisStore = new RedisStore({
                sendCommand: (...args) => redisClient.getClient().sendCommand(args),
                prefix: 'ratelimit:'
            });
        }
    }

    // Generate fingerprint for advanced tracking
    generateFingerprint(req) {
        const components = [
            req.ip,
            req.get('User-Agent') || '',
            req.get('Accept-Language') || '',
            req.get('Accept-Encoding') || ''
        ];
        return createHash('sha256').update(components.join('|')).digest('hex');
    }

    // IP reputation scoring system
    updateIPReputation(ip, action, severity = 1) {
        const current = this.suspiciousIPs.get(ip) || { score: 0, firstSeen: Date.now(), violations: 0 };
        current.score += severity;
        current.violations += 1;
        current.lastViolation = Date.now();
        
        this.suspiciousIPs.set(ip, current);
        
        // Auto-cleanup old entries
        if (this.suspiciousIPs.size > 10000) {
            this.cleanupOldEntries();
        }
        
        console.log(`🚨 IP reputation updated: ${ip} (score: ${current.score}, action: ${action})`);
    }

    cleanupOldEntries() {
        const cutoff = Date.now() - (24 * 60 * 60 * 1000); // 24 hours
        for (const [ip, data] of this.suspiciousIPs) {
            if (data.lastViolation < cutoff) {
                this.suspiciousIPs.delete(ip);
            }
        }
    }

    // Check if IP is suspicious
    isSuspiciousIP(ip) {
        const reputation = this.suspiciousIPs.get(ip);
        return reputation && reputation.score > 50; // Threshold for suspicious activity
    }

    // Detect attack patterns
    detectAttackPattern(req) {
        const patterns = {
            // SQL injection attempts
            sqlInjection: /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER)\b|['"`;])/i,
            
            // XSS attempts
            xssAttempt: /<script|javascript:|data:text\/html|<iframe|<embed|<object/i,
            
            // Path traversal
            pathTraversal: /\.\.[\/\\]|%2e%2e[%2f%5c]|\.\.%2f|\.\.%5c/i,
            
            // Command injection
            commandInjection: /[;&|`$\(\){}]/,
            
            // LDAP injection
            ldapInjection: /[*)(=\x00]/,
            
            // XXE attempts
            xxeAttempt: /<!ENTITY|<!DOCTYPE.*\[.*ENTITY/i
        };

        const input = JSON.stringify(req.body) + req.originalUrl + (req.get('User-Agent') || '');
        
        for (const [patternName, regex] of Object.entries(patterns)) {
            if (regex.test(input)) {
                this.updateIPReputation(req.ip, `attack_pattern_${patternName}`, 25);
                return patternName;
            }
        }
        return null;
    }

    // Progressive rate limiting based on behavior
    createProgressiveLimiter(baseLimitConfig) {
        return async (req, res, next) => {
            const ip = req.ip;
            const fingerprint = this.generateFingerprint(req);
            const reputation = this.suspiciousIPs.get(ip) || { score: 0 };
            
            // Adjust limits based on reputation
            let multiplier = 1;
            if (reputation.score > 100) multiplier = 0.1;      // Very suspicious: 90% reduction
            else if (reputation.score > 50) multiplier = 0.25; // Suspicious: 75% reduction
            else if (reputation.score > 20) multiplier = 0.5;  // Somewhat suspicious: 50% reduction
            
            const adjustedLimit = Math.max(1, Math.floor(baseLimitConfig.max * multiplier));
            
            // Create dynamic rate limiter
            const limiter = rateLimit({
                windowMs: baseLimitConfig.windowMs,
                max: adjustedLimit,
                store: this.redisStore,
                keyGenerator: (req) => `${req.ip}:${fingerprint}`,
                message: {
                    error: 'Rate limit exceeded',
                    retryAfter: Math.ceil(baseLimitConfig.windowMs / 1000),
                    reputation: reputation.score > 0 ? 'degraded' : 'normal'
                },
                standardHeaders: true,
                legacyHeaders: false,
                onLimitReached: (req) => {
                    this.updateIPReputation(req.ip, 'rate_limit_exceeded', 5);
                    console.log(`⚠️ Rate limit exceeded for ${req.ip} (adjusted limit: ${adjustedLimit})`);
                }
            });

            return limiter(req, res, next);
        };
    }

    // DDoS protection middleware
    ddosProtection() {
        return async (req, res, next) => {
            const ip = req.ip;
            const fingerprint = this.generateFingerprint(req);
            
            // Check for blocked IPs
            if (this.isSuspiciousIP(ip)) {
                const reputation = this.suspiciousIPs.get(ip);
                
                // Temporary block for highly suspicious IPs
                if (reputation.score > 100) {
                    console.log(`🚫 Blocking highly suspicious IP: ${ip} (score: ${reputation.score})`);
                    return res.status(429).json({
                        error: 'Access temporarily restricted',
                        reason: 'suspicious_activity',
                        retryAfter: 3600 // 1 hour
                    });
                }
            }

            // Detect attack patterns
            const attackPattern = this.detectAttackPattern(req);
            if (attackPattern) {
                console.log(`🚨 Attack pattern detected: ${attackPattern} from ${ip}`);
                return res.status(400).json({
                    error: 'Invalid request',
                    code: 'MALFORMED_REQUEST'
                });
            }

            // Check request size (potential payload attack)
            const contentLength = req.get('content-length');
            if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) { // 10MB limit
                this.updateIPReputation(ip, 'large_payload', 10);
                return res.status(413).json({
                    error: 'Payload too large',
                    maxSize: '10MB'
                });
            }

            // Check for rapid-fire requests (potential DoS)
            const now = Date.now();
            const windowKey = `rapidfire:${ip}:${Math.floor(now / 1000)}`; // 1-second window
            
            if (redisClient.isReady()) {
                const client = redisClient.getClient();
                const currentCount = await client.incr(windowKey);
                await client.expire(windowKey, 2); // Expire after 2 seconds
                
                if (currentCount > 20) { // More than 20 requests per second
                    this.updateIPReputation(ip, 'rapid_fire', 15);
                    return res.status(429).json({
                        error: 'Request rate too high',
                        message: 'Please slow down your requests'
                    });
                }
            }

            next();
        };
    }

    // Slow down middleware for suspicious behavior
    createSlowDown(config) {
        return slowDown({
            windowMs: config.windowMs || 15 * 60 * 1000,
            delayAfter: config.delayAfter || 50,
            delayMs: config.delayMs || 500,
            maxDelayMs: config.maxDelayMs || 20000,
            store: this.redisStore,
            keyGenerator: (req) => this.generateFingerprint(req),
            onLimitReached: (req) => {
                this.updateIPReputation(req.ip, 'slow_down_triggered', 3);
            }
        });
    }

    // API-specific rate limiters
    getAPILimiters() {
        return {
            // Global API limiter
            global: this.createProgressiveLimiter({
                windowMs: 15 * 60 * 1000, // 15 minutes
                max: 1000 // Base limit
            }),

            // Authentication endpoints (stricter)
            auth: this.createProgressiveLimiter({
                windowMs: 15 * 60 * 1000,
                max: 10 // Very strict for auth
            }),

            // Search endpoints (moderate)
            search: this.createProgressiveLimiter({
                windowMs: 1 * 60 * 1000, // 1 minute
                max: 50
            }),

            // Data modification endpoints
            modification: this.createProgressiveLimiter({
                windowMs: 15 * 60 * 1000,
                max: 20
            }),

            // Public endpoints (lenient)
            public: this.createProgressiveLimiter({
                windowMs: 1 * 60 * 1000,
                max: 200
            }),

            // File upload endpoints
            upload: this.createProgressiveLimiter({
                windowMs: 15 * 60 * 1000,
                max: 5
            })
        };
    }

    // Geo-blocking middleware
    geoBlocking() {
        return (req, res, next) => {
            // This would integrate with a geolocation service
            // For now, we'll implement basic country blocking
            const countryCode = req.get('cf-ipcountry'); // Cloudflare header
            
            if (countryCode && this.geoBlockList.has(countryCode)) {
                console.log(`🌍 Geo-blocked request from ${countryCode}: ${req.ip}`);
                return res.status(403).json({
                    error: 'Access restricted',
                    reason: 'geographical_restriction'
                });
            }
            
            next();
        };
    }

    // Honeypot endpoints to catch bots
    createHoneypots() {
        return {
            // Common bot targets
            '/wp-admin': (req, res) => {
                this.updateIPReputation(req.ip, 'honeypot_wp_admin', 50);
                res.status(404).end();
            },
            '/admin': (req, res) => {
                this.updateIPReputation(req.ip, 'honeypot_admin', 30);
                res.status(404).end();
            },
            '/phpmyadmin': (req, res) => {
                this.updateIPReputation(req.ip, 'honeypot_phpmyadmin', 50);
                res.status(404).end();
            },
            '/.env': (req, res) => {
                this.updateIPReputation(req.ip, 'honeypot_env', 40);
                res.status(404).end();
            }
        };
    }

    // Get security metrics for monitoring
    getSecurityMetrics() {
        const now = Date.now();
        const hourAgo = now - (60 * 60 * 1000);
        
        let recentThreats = 0;
        let blockedIPs = 0;
        let totalViolations = 0;

        for (const [ip, data] of this.suspiciousIPs) {
            totalViolations += data.violations;
            
            if (data.lastViolation > hourAgo) {
                recentThreats++;
            }
            
            if (data.score > 100) {
                blockedIPs++;
            }
        }

        return {
            totalTrackedIPs: this.suspiciousIPs.size,
            recentThreats,
            blockedIPs,
            totalViolations,
            attackPatterns: this.attackPatterns.size,
            timestamp: new Date().toISOString()
        };
    }

    // Clean slate for IP (admin function)
    clearIPReputation(ip) {
        this.suspiciousIPs.delete(ip);
        console.log(`🧹 Cleared reputation for IP: ${ip}`);
    }

    // Add IP to geo-block list
    addGeoBlock(countryCode) {
        this.geoBlockList.add(countryCode);
        console.log(`🌍 Added geo-block for country: ${countryCode}`);
    }

    // Remove IP from geo-block list
    removeGeoBlock(countryCode) {
        this.geoBlockList.delete(countryCode);
        console.log(`🌍 Removed geo-block for country: ${countryCode}`);
    }
}

// Create singleton instance
const advancedRateLimit = new AdvancedRateLimit();

// Export middleware functions
export const ddosProtection = advancedRateLimit.ddosProtection();
export const geoBlocking = advancedRateLimit.geoBlocking();
export const apiLimiters = advancedRateLimit.getAPILimiters();
export const slowDownMiddleware = advancedRateLimit.createSlowDown({
    windowMs: 15 * 60 * 1000,
    delayAfter: 100,
    delayMs: 500,
    maxDelayMs: 10000
});
export const honeypots = advancedRateLimit.createHoneypots();
export const securityMetrics = () => advancedRateLimit.getSecurityMetrics();
export const clearIPReputation = (ip) => advancedRateLimit.clearIPReputation(ip);
export const addGeoBlock = (country) => advancedRateLimit.addGeoBlock(country);
export const removeGeoBlock = (country) => advancedRateLimit.removeGeoBlock(country);

export default advancedRateLimit;