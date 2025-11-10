import environmentManager from '../config/environment.js';

// Import all Phase 5 security middleware
import advancedRateLimit, { 
    ddosProtection, 
    geoBlocking, 
    apiLimiters, 
    slowDownMiddleware, 
    honeypots,
    securityMetrics,
    clearIPReputation,
    addGeoBlock,
    removeGeoBlock
} from './advancedRateLimit.js';

import apiKeyManager, {
    validateAPIKey,
    getAPIKeyStats,
    createAPIKey,
    revokeAPIKey,
    listAPIKeys
} from './apiKeyManager.js';

import privacyManager, {
    recordConsent,
    checkConsent,
    generateComplianceReport
} from './privacyManager.js';

import securityHeadersManager, {
    securityHeaders,
    apiSecurityHeaders,
    securityHealthCheck
} from './securityHeaders.js';

import auditLogger, {
    logEvent,
    logAuthentication,
    logDataAccess,
    logDataModification,
    logPrivacyRequest,
    logSecurityEvent,
    logAdminAction,
    requestLogger,
    queryLogs,
    generateAuditReport,
    cleanupOldLogs
} from './auditLogger.js';

/**
 * Comprehensive Security Integration Manager
 * Coordinates all Phase 5 security middleware and provides unified API
 */

class SecurityIntegrationManager {
    constructor() {
        this.config = environmentManager.get('security') || {};
        this.isEnabled = this.config.enabled !== false;
        this.components = {};
        this.healthStatus = {};
        
        this.initializeComponents();
        console.log('🛡️ Security Integration Manager initialized');
    }

    async initializeComponents() {
        try {
            // Initialize all security components
            this.components = {
                rateLimit: advancedRateLimit,
                apiKeys: apiKeyManager,
                privacy: privacyManager,
                headers: securityHeadersManager,
                audit: auditLogger
            };

            // Run health checks
            await this.runHealthChecks();
            
            console.log('✅ All security components initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize security components:', error);
            throw error;
        }
    }

    async runHealthChecks() {
        const checks = {
            rateLimit: () => this.components.rateLimit ? true : false,
            apiKeys: () => this.components.apiKeys ? true : false,
            privacy: () => this.components.privacy ? true : false,
            headers: () => this.components.headers ? true : false,
            audit: () => this.components.audit ? true : false,
            database: async () => {
                try {
                    // Test database connectivity for security tables
                    const db = await import('../config/database.js');
                    await db.default.query('SELECT 1');
                    return true;
                } catch (error) {
                    console.error('Database health check failed:', error);
                    return false;
                }
            }
        };

        for (const [component, check] of Object.entries(checks)) {
            try {
                this.healthStatus[component] = await check();
            } catch (error) {
                this.healthStatus[component] = false;
                console.error(`Health check failed for ${component}:`, error);
            }
        }
    }

    // Get security middleware stack for Express app
    getSecurityMiddleware() {
        const middlewareStack = [];

        // Early security checks (before parsing)
        if (this.config.headers?.enabled !== false) {
            middlewareStack.push(...securityHeaders);
        }

        // DDoS and rate limiting protection
        middlewareStack.push(ddosProtection);
        
        // Geo-blocking if configured
        if (this.config.geoBlocking?.enabled) {
            middlewareStack.push(geoBlocking);
        }

        // Audit logging for requests
        if (this.config.audit?.enabled !== false) {
            middlewareStack.push(requestLogger);
        }

        // Slow down suspicious requests
        middlewareStack.push(slowDownMiddleware);

        return middlewareStack;
    }

    // Get API-specific middleware
    getAPIMiddleware() {
        const middlewareStack = [];

        // API key validation (optional)
        if (this.config.apiKeys?.enabled !== false) {
            middlewareStack.push(this.createAPIKeyMiddleware());
        }

        // API-specific security headers
        middlewareStack.push(apiSecurityHeaders);

        // API rate limiting
        middlewareStack.push(apiLimiters.global);

        return middlewareStack;
    }

    // Get route-specific middleware
    getRouteMiddleware(routeType = 'public') {
        const routeMiddleware = {
            // Authentication routes - strictest security
            auth: [
                apiLimiters.auth,
                this.createPrivacyConsentMiddleware(['authentication']),
                this.createAuditMiddleware('AUTHENTICATION')
            ],

            // User management routes
            user: [
                apiLimiters.modification,
                this.createPrivacyConsentMiddleware(['user_data']),
                this.createAuditMiddleware('USER_MANAGEMENT')
            ],

            // Admin routes - highest security
            admin: [
                apiLimiters.modification,
                this.createAdminSecurityMiddleware(),
                this.createAuditMiddleware('ADMINISTRATION')
            ],

            // Public data routes - lenient
            public: [
                apiLimiters.public,
                this.createAuditMiddleware('PUBLIC_ACCESS')
            ],

            // Search routes - moderate
            search: [
                apiLimiters.search,
                this.createAuditMiddleware('SEARCH')
            ],

            // Data modification routes
            modification: [
                apiLimiters.modification,
                this.createPrivacyConsentMiddleware(['data_processing']),
                this.createAuditMiddleware('DATA_MODIFICATION')
            ],

            // File upload routes - restricted
            upload: [
                apiLimiters.upload,
                this.createFileSecurityMiddleware(),
                this.createAuditMiddleware('FILE_UPLOAD')
            ]
        };

        return routeMiddleware[routeType] || routeMiddleware.public;
    }

    // Create API key middleware
    createAPIKeyMiddleware() {
        return async (req, res, next) => {
            const apiKey = req.get('X-API-Key') || req.query.api_key;
            
            if (!apiKey) {
                // API key is optional for most endpoints
                return next();
            }

            try {
                const isValid = await validateAPIKey(apiKey);
                if (isValid) {
                    req.apiKey = isValid;
                    
                    // Log API key usage
                    await logEvent({
                        eventType: 'API_KEY_USAGE',
                        eventCategory: 'AUTHENTICATION',
                        action: `API key access: ${req.method} ${req.path}`,
                        resourceType: 'api_key',
                        resourceId: isValid.id,
                        ipAddress: req.ip,
                        userAgent: req.get('User-Agent'),
                        metadata: {
                            scope: isValid.scopes,
                            rateLimitTier: isValid.rateLimitTier
                        }
                    });
                } else {
                    return res.status(401).json({ error: 'Invalid API key' });
                }
            } catch (error) {
                console.error('API key validation error:', error);
                return res.status(500).json({ error: 'API key validation failed' });
            }

            next();
        };
    }

    // Create privacy consent middleware
    createPrivacyConsentMiddleware(requiredPurposes = []) {
        return async (req, res, next) => {
            if (!this.config.privacy?.enabled || !req.user?.id) {
                return next();
            }

            try {
                for (const purpose of requiredPurposes) {
                    const hasConsent = await checkConsent(req.user.id, purpose);
                    if (!hasConsent) {
                        await logPrivacyRequest({
                            userId: req.user.id,
                            action: 'consent_required',
                            purpose,
                            ipAddress: req.ip,
                            userAgent: req.get('User-Agent'),
                            success: false
                        });

                        return res.status(403).json({
                            error: 'Consent required',
                            purpose,
                            consentUrl: '/api/privacy/consent'
                        });
                    }
                }

                // Log consent verification
                await logPrivacyRequest({
                    userId: req.user.id,
                    action: 'consent_verified',
                    purpose: requiredPurposes.join(','),
                    ipAddress: req.ip,
                    userAgent: req.get('User-Agent'),
                    success: true
                });

            } catch (error) {
                console.error('Privacy consent check failed:', error);
                return res.status(500).json({ error: 'Privacy consent verification failed' });
            }

            next();
        };
    }

    // Create audit logging middleware for specific categories
    createAuditMiddleware(category = 'GENERAL') {
        return async (req, res, next) => {
            if (!this.config.audit?.enabled) {
                return next();
            }

            const startTime = Date.now();
            const originalSend = res.send;

            res.send = function(body) {
                const responseTime = Date.now() - startTime;
                
                // Determine risk score based on various factors
                const riskScore = this.calculateRequestRiskScore(req, res, category);
                
                logEvent({
                    eventType: 'API_REQUEST',
                    eventCategory: category,
                    severity: res.statusCode >= 500 ? 'ERROR' : 
                             res.statusCode >= 400 ? 'WARN' : 'INFO',
                    userId: req.user?.id,
                    sessionId: req.sessionID,
                    ipAddress: req.ip,
                    userAgent: req.get('User-Agent'),
                    action: `${req.method} ${req.path}`,
                    resourceType: this.getResourceTypeFromPath(req.path),
                    requestMethod: req.method,
                    requestPath: req.originalUrl,
                    responseStatus: res.statusCode,
                    responseTime,
                    success: res.statusCode < 400,
                    riskScore,
                    complianceTags: this.getComplianceTagsFromCategory(category),
                    metadata: {
                        category,
                        referer: req.get('Referer'),
                        contentType: req.get('Content-Type'),
                        queryParams: req.query
                    }
                }).catch(error => {
                    console.error('Audit logging failed:', error);
                });

                return originalSend.call(this, body);
            }.bind(this);

            next();
        };
    }

    // Create admin security middleware
    createAdminSecurityMiddleware() {
        return async (req, res, next) => {
            if (!req.user || !req.user.isAdmin) {
                await logSecurityEvent({
                    action: 'unauthorized_admin_access_attempt',
                    ipAddress: req.ip,
                    userAgent: req.get('User-Agent'),
                    resourceType: 'admin',
                    resourceId: req.path,
                    riskScore: 80,
                    metadata: {
                        userId: req.user?.id,
                        path: req.path,
                        method: req.method
                    }
                });

                return res.status(403).json({ error: 'Admin access required' });
            }

            // Log admin action
            await logAdminAction({
                userId: req.user.id,
                action: `Admin access: ${req.method} ${req.path}`,
                resourceType: 'admin',
                resourceId: req.path,
                ipAddress: req.ip,
                userAgent: req.get('User-Agent'),
                success: true
            });

            next();
        };
    }

    // Create file security middleware
    createFileSecurityMiddleware() {
        return (req, res, next) => {
            // File upload security checks
            const contentType = req.get('Content-Type');
            const contentLength = req.get('Content-Length');

            // Check file size
            if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) {
                return res.status(413).json({ error: 'File too large' });
            }

            // Check content type
            const allowedTypes = [
                'image/jpeg',
                'image/png',
                'image/gif',
                'application/pdf',
                'text/csv',
                'application/json'
            ];

            if (contentType && !allowedTypes.some(type => contentType.includes(type))) {
                return res.status(415).json({ error: 'Unsupported file type' });
            }

            next();
        };
    }

    // Helper methods
    calculateRequestRiskScore(req, res, category) {
        let score = 0;

        // Method-based scoring
        if (req.method === 'DELETE') score += 30;
        else if (['POST', 'PUT', 'PATCH'].includes(req.method)) score += 15;

        // Status-based scoring
        if (res.statusCode >= 500) score += 50;
        else if (res.statusCode >= 400) score += 25;

        // Category-based scoring
        const categoryScores = {
            'ADMINISTRATION': 40,
            'AUTHENTICATION': 25,
            'USER_MANAGEMENT': 20,
            'DATA_MODIFICATION': 15,
            'PRIVACY': 15,
            'SECURITY': 30
        };
        score += categoryScores[category] || 0;

        // Path-based scoring
        if (req.path.includes('admin')) score += 25;
        if (req.path.includes('delete')) score += 20;
        if (req.path.includes('password')) score += 20;

        return Math.min(score, 100);
    }

    getResourceTypeFromPath(path) {
        if (path.includes('/congress/')) return 'congress_member';
        if (path.includes('/user/')) return 'user';
        if (path.includes('/campaign/')) return 'campaign';
        if (path.includes('/organization/')) return 'organization';
        if (path.includes('/auth/')) return 'authentication';
        return 'general';
    }

    getComplianceTagsFromCategory(category) {
        const tags = [];
        
        if (['AUTHENTICATION', 'USER_MANAGEMENT'].includes(category)) {
            tags.push('PII', 'AUTHENTICATION');
        }
        if (category === 'ADMINISTRATION') {
            tags.push('PRIVILEGED_ACCESS');
        }
        if (category === 'PRIVACY') {
            tags.push('GDPR', 'CCPA');
        }
        if (category === 'DATA_MODIFICATION') {
            tags.push('DATA_MODIFICATION', 'AUDIT_TRAIL');
        }

        return tags;
    }

    // Setup honeypot routes
    setupHoneypots(app) {
        const honeypotRoutes = honeypots;
        
        Object.entries(honeypotRoutes).forEach(([path, handler]) => {
            app.get(path, handler);
            app.post(path, handler);
        });

        console.log('🍯 Honeypot routes configured');
    }

    // Get security dashboard data
    async getSecurityDashboard() {
        return {
            timestamp: new Date().toISOString(),
            components: this.healthStatus,
            metrics: {
                rateLimit: securityMetrics(),
                apiKeys: await getAPIKeyStats(),
                audit: {
                    recentEvents: await queryLogs({ limit: 100 }),
                    highRiskEvents: await queryLogs({ 
                        riskScoreMin: 50, 
                        limit: 50 
                    })
                }
            },
            status: Object.values(this.healthStatus).every(status => status) ? 'healthy' : 'degraded'
        };
    }

    // Administrative functions
    async clearIPReputation(ip) {
        return clearIPReputation(ip);
    }

    async addGeoBlock(countryCode) {
        return addGeoBlock(countryCode);
    }

    async removeGeoBlock(countryCode) {
        return removeGeoBlock(countryCode);
    }

    async generateSecurityReport(type, filters = {}) {
        return generateAuditReport(type, filters);
    }

    // Cleanup and maintenance
    async performMaintenance() {
        try {
            await cleanupOldLogs();
            console.log('🧹 Security maintenance completed');
        } catch (error) {
            console.error('Security maintenance failed:', error);
        }
    }
}

// Create singleton instance
const securityIntegration = new SecurityIntegrationManager();

// Export main functions
export const getSecurityMiddleware = () => securityIntegration.getSecurityMiddleware();
export const getAPIMiddleware = () => securityIntegration.getAPIMiddleware();
export const getRouteMiddleware = (routeType) => securityIntegration.getRouteMiddleware(routeType);
export const setupHoneypots = (app) => securityIntegration.setupHoneypots(app);
export const getSecurityDashboard = () => securityIntegration.getSecurityDashboard();
export const performSecurityMaintenance = () => securityIntegration.performMaintenance();

// Export security functions for direct use
export {
    // Rate limiting
    clearIPReputation,
    addGeoBlock,
    removeGeoBlock,
    securityMetrics,

    // API keys
    validateAPIKey,
    createAPIKey,
    revokeAPIKey,
    listAPIKeys,
    getAPIKeyStats,

    // Privacy
    recordConsent,
    checkConsent,
    generateComplianceReport,

    // Audit
    logEvent,
    logAuthentication,
    logDataAccess,
    logDataModification,
    logPrivacyRequest,
    logSecurityEvent,
    logAdminAction,
    queryLogs,
    generateAuditReport,

    // Health check
    securityHealthCheck
};

export default securityIntegration;