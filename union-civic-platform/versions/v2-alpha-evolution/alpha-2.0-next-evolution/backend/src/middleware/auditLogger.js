import { promises as fs } from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import environmentManager from '../config/environment.js';
import db from '../config/database.js';

/**
 * Comprehensive Audit Logging System
 * Tracks all sensitive operations and user activities for compliance and security
 */

class AuditLogger {
    constructor() {
        this.config = environmentManager.get('security.audit') || {};
        this.logDir = this.config.logDirectory || path.join(process.cwd(), 'logs', 'audit');
        this.maxFileSize = this.config.maxFileSize || 10 * 1024 * 1024; // 10MB
        this.retentionDays = this.config.retentionDays || 2555; // 7 years for compliance
        this.encryptLogs = this.config.encryptLogs || true;
        
        this.initializeDatabase();
        this.ensureLogDirectory();
        
        console.log('📊 Audit logging system initialized');
    }

    // Initialize database tables
    async initializeDatabase() {
        try {
            // Audit logs table
            await db.query(`
                CREATE TABLE IF NOT EXISTS audit_logs (
                    id BIGSERIAL PRIMARY KEY,
                    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    event_type VARCHAR(100) NOT NULL,
                    event_category VARCHAR(50) NOT NULL,
                    severity VARCHAR(20) NOT NULL DEFAULT 'INFO',
                    user_id INTEGER,
                    session_id VARCHAR(255),
                    ip_address INET,
                    user_agent TEXT,
                    action VARCHAR(255) NOT NULL,
                    resource_type VARCHAR(100),
                    resource_id VARCHAR(255),
                    old_values JSONB,
                    new_values JSONB,
                    metadata JSONB,
                    request_method VARCHAR(10),
                    request_path TEXT,
                    request_body TEXT,
                    response_status INTEGER,
                    response_time INTEGER,
                    success BOOLEAN DEFAULT TRUE,
                    error_message TEXT,
                    risk_score INTEGER DEFAULT 0,
                    compliance_tags TEXT[],
                    retention_date DATE,
                    checksum VARCHAR(64),
                    created_at TIMESTAMPTZ DEFAULT NOW(),
                    updated_at TIMESTAMPTZ DEFAULT NOW()
                );
            `);

            // Create indexes for efficient querying
            await db.query(`
                CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs (timestamp);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs (user_id);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_event_type ON audit_logs (event_type);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_event_category ON audit_logs (event_category);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON audit_logs (severity);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_ip_address ON audit_logs (ip_address);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_type ON audit_logs (resource_type);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_compliance_tags ON audit_logs USING GIN (compliance_tags);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_retention_date ON audit_logs (retention_date);
            `);

            // Audit log sessions table (for session tracking)
            await db.query(`
                CREATE TABLE IF NOT EXISTS audit_sessions (
                    id BIGSERIAL PRIMARY KEY,
                    session_id VARCHAR(255) UNIQUE NOT NULL,
                    user_id INTEGER,
                    ip_address INET,
                    user_agent TEXT,
                    login_time TIMESTAMPTZ NOT NULL,
                    logout_time TIMESTAMPTZ,
                    session_duration INTEGER,
                    actions_count INTEGER DEFAULT 0,
                    last_activity TIMESTAMPTZ,
                    risk_events INTEGER DEFAULT 0,
                    compliance_events INTEGER DEFAULT 0,
                    created_at TIMESTAMPTZ DEFAULT NOW(),
                    updated_at TIMESTAMPTZ DEFAULT NOW()
                );
            `);

            // Create index for session tracking
            await db.query(`
                CREATE INDEX IF NOT EXISTS idx_audit_sessions_session_id ON audit_sessions (session_id);
                CREATE INDEX IF NOT EXISTS idx_audit_sessions_user_id ON audit_sessions (user_id);
                CREATE INDEX IF NOT EXISTS idx_audit_sessions_login_time ON audit_sessions (login_time);
            `);

            console.log('✅ Audit logging database tables initialized');
        } catch (error) {
            console.error('❌ Failed to initialize audit logging database:', error);
        }
    }

    // Ensure log directory exists
    async ensureLogDirectory() {
        try {
            await fs.mkdir(this.logDir, { recursive: true });
        } catch (error) {
            console.error('Failed to create audit log directory:', error);
        }
    }

    // Generate checksum for log integrity
    generateChecksum(logEntry) {
        const data = JSON.stringify(logEntry, Object.keys(logEntry).sort());
        return createHash('sha256').update(data).digest('hex');
    }

    // Log audit event
    async logEvent(params) {
        const {
            eventType,
            eventCategory = 'GENERAL',
            severity = 'INFO',
            userId = null,
            sessionId = null,
            ipAddress = null,
            userAgent = null,
            action,
            resourceType = null,
            resourceId = null,
            oldValues = null,
            newValues = null,
            metadata = {},
            requestMethod = null,
            requestPath = null,
            requestBody = null,
            responseStatus = null,
            responseTime = null,
            success = true,
            errorMessage = null,
            riskScore = 0,
            complianceTags = []
        } = params;

        const timestamp = new Date();
        const retentionDate = new Date(timestamp.getTime() + (this.retentionDays * 24 * 60 * 60 * 1000));

        const logEntry = {
            timestamp,
            event_type: eventType,
            event_category: eventCategory,
            severity,
            user_id: userId,
            session_id: sessionId,
            ip_address: ipAddress,
            user_agent: userAgent,
            action,
            resource_type: resourceType,
            resource_id: resourceId,
            old_values: oldValues,
            new_values: newValues,
            metadata,
            request_method: requestMethod,
            request_path: requestPath,
            request_body: requestBody,
            response_status: responseStatus,
            response_time: responseTime,
            success,
            error_message: errorMessage,
            risk_score: riskScore,
            compliance_tags: complianceTags,
            retention_date: retentionDate
        };

        // Generate integrity checksum
        logEntry.checksum = this.generateChecksum(logEntry);

        try {
            // Store in database
            await db.query(`
                INSERT INTO audit_logs (
                    timestamp, event_type, event_category, severity, user_id, session_id,
                    ip_address, user_agent, action, resource_type, resource_id,
                    old_values, new_values, metadata, request_method, request_path,
                    request_body, response_status, response_time, success, error_message,
                    risk_score, compliance_tags, retention_date, checksum
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)
            `, [
                logEntry.timestamp, logEntry.event_type, logEntry.event_category,
                logEntry.severity, logEntry.user_id, logEntry.session_id,
                logEntry.ip_address, logEntry.user_agent, logEntry.action,
                logEntry.resource_type, logEntry.resource_id, logEntry.old_values,
                logEntry.new_values, logEntry.metadata, logEntry.request_method,
                logEntry.request_path, logEntry.request_body, logEntry.response_status,
                logEntry.response_time, logEntry.success, logEntry.error_message,
                logEntry.risk_score, logEntry.compliance_tags, logEntry.retention_date,
                logEntry.checksum
            ]);

            // Also write to file for backup
            await this.writeToFile(logEntry);

            // Update session tracking
            if (sessionId) {
                await this.updateSessionTracking(sessionId, userId, ipAddress, userAgent, riskScore > 50);
            }

            console.log(`📝 Audit log recorded: ${eventType} - ${action}`);
            
        } catch (error) {
            console.error('Failed to record audit log:', error);
            // Fallback to file logging only
            await this.writeToFile(logEntry);
        }
    }

    // Write log entry to file
    async writeToFile(logEntry) {
        const fileName = `audit-${new Date().toISOString().split('T')[0]}.log`;
        const filePath = path.join(this.logDir, fileName);
        
        try {
            const logLine = JSON.stringify(logEntry) + '\n';
            await fs.appendFile(filePath, logLine, 'utf8');
        } catch (error) {
            console.error('Failed to write audit log to file:', error);
        }
    }

    // Update session tracking
    async updateSessionTracking(sessionId, userId, ipAddress, userAgent, isRiskEvent = false) {
        try {
            const result = await db.query(`
                INSERT INTO audit_sessions (session_id, user_id, ip_address, user_agent, login_time, last_activity, actions_count, risk_events)
                VALUES ($1, $2, $3, $4, NOW(), NOW(), 1, $5)
                ON CONFLICT (session_id) 
                DO UPDATE SET
                    last_activity = NOW(),
                    actions_count = audit_sessions.actions_count + 1,
                    risk_events = audit_sessions.risk_events + $5,
                    updated_at = NOW()
                RETURNING *
            `, [sessionId, userId, ipAddress, userAgent, isRiskEvent ? 1 : 0]);

        } catch (error) {
            console.error('Failed to update session tracking:', error);
        }
    }

    // Middleware for automatic request logging
    requestLogger() {
        return (req, res, next) => {
            const startTime = Date.now();
            const originalSend = res.send;

            // Capture response
            res.send = function(body) {
                const responseTime = Date.now() - startTime;
                
                // Determine if this is a sensitive operation
                const isSensitive = this.isSensitiveOperation(req);
                const eventCategory = this.getEventCategory(req);
                const riskScore = this.calculateRiskScore(req, res);

                // Log the request if it's sensitive or high risk
                if (isSensitive || riskScore > 20 || res.statusCode >= 400) {
                    this.logEvent({
                        eventType: 'HTTP_REQUEST',
                        eventCategory,
                        severity: res.statusCode >= 500 ? 'ERROR' : 
                                 res.statusCode >= 400 ? 'WARN' : 'INFO',
                        userId: req.user?.id,
                        sessionId: req.sessionID,
                        ipAddress: req.ip,
                        userAgent: req.get('User-Agent'),
                        action: `${req.method} ${req.path}`,
                        requestMethod: req.method,
                        requestPath: req.originalUrl,
                        requestBody: isSensitive ? this.sanitizeRequestBody(req.body) : null,
                        responseStatus: res.statusCode,
                        responseTime,
                        success: res.statusCode < 400,
                        riskScore,
                        complianceTags: this.getComplianceTags(req),
                        metadata: {
                            referer: req.get('Referer'),
                            contentType: req.get('Content-Type'),
                            contentLength: req.get('Content-Length'),
                            queryParams: Object.keys(req.query).length > 0 ? req.query : null
                        }
                    }).catch(error => {
                        console.error('Failed to log HTTP request:', error);
                    });
                }

                return originalSend.call(this, body);
            }.bind(this);

            next();
        };
    }

    // Determine if operation is sensitive
    isSensitiveOperation(req) {
        const sensitivePaths = [
            '/api/auth/',
            '/api/user/',
            '/api/admin/',
            '/api/settings/',
            '/api/privacy/',
            '/api/security/',
            '/api/audit/'
        ];

        const sensitiveActions = ['POST', 'PUT', 'PATCH', 'DELETE'];
        
        return sensitivePaths.some(path => req.path.includes(path)) ||
               sensitiveActions.includes(req.method) ||
               req.path.includes('password') ||
               req.path.includes('token') ||
               req.path.includes('key');
    }

    // Get event category based on request
    getEventCategory(req) {
        if (req.path.includes('/auth')) return 'AUTHENTICATION';
        if (req.path.includes('/user')) return 'USER_MANAGEMENT';
        if (req.path.includes('/admin')) return 'ADMINISTRATION';
        if (req.path.includes('/privacy')) return 'PRIVACY';
        if (req.path.includes('/congress')) return 'CIVIC_DATA';
        if (req.path.includes('/vote')) return 'VOTING';
        if (req.path.includes('/campaign')) return 'CAMPAIGN_FINANCE';
        return 'GENERAL';
    }

    // Calculate risk score for request
    calculateRiskScore(req, res) {
        let score = 0;

        // Method-based scoring
        if (req.method === 'DELETE') score += 30;
        else if (req.method === 'POST' || req.method === 'PUT') score += 10;

        // Status-based scoring
        if (res.statusCode >= 500) score += 50;
        else if (res.statusCode >= 400) score += 20;

        // Path-based scoring
        if (req.path.includes('/admin')) score += 40;
        if (req.path.includes('/auth')) score += 20;
        if (req.path.includes('/user')) score += 15;
        if (req.path.includes('/delete')) score += 25;

        // Header-based scoring
        if (!req.get('User-Agent')) score += 30; // Suspicious
        if (req.get('X-Forwarded-For')) score += 10; // Proxy usage

        return Math.min(score, 100); // Cap at 100
    }

    // Get compliance tags for request
    getComplianceTags(req) {
        const tags = [];

        if (req.path.includes('/privacy') || req.path.includes('/consent')) {
            tags.push('GDPR', 'CCPA');
        }
        if (req.path.includes('/user') || req.path.includes('/profile')) {
            tags.push('PII');
        }
        if (req.path.includes('/auth') || req.path.includes('/login')) {
            tags.push('AUTHENTICATION');
        }
        if (req.path.includes('/admin')) {
            tags.push('PRIVILEGED_ACCESS');
        }
        if (req.path.includes('/campaign') || req.path.includes('/finance')) {
            tags.push('FINANCIAL_DATA');
        }

        return tags;
    }

    // Sanitize request body for logging
    sanitizeRequestBody(body) {
        if (!body || typeof body !== 'object') return body;

        const sanitized = { ...body };
        const sensitiveFields = ['password', 'token', 'secret', 'key', 'ssn', 'creditCard'];

        sensitiveFields.forEach(field => {
            if (sanitized[field]) {
                sanitized[field] = '[REDACTED]';
            }
        });

        return sanitized;
    }

    // Specific logging methods for different operations
    async logAuthentication(params) {
        await this.logEvent({
            eventType: 'USER_AUTHENTICATION',
            eventCategory: 'AUTHENTICATION',
            severity: params.success ? 'INFO' : 'WARN',
            ...params,
            complianceTags: ['AUTHENTICATION', 'SECURITY'],
            riskScore: params.success ? 0 : 40
        });
    }

    async logDataAccess(params) {
        await this.logEvent({
            eventType: 'DATA_ACCESS',
            eventCategory: 'DATA_ACCESS',
            ...params,
            complianceTags: ['DATA_ACCESS', 'PRIVACY'],
            riskScore: 10
        });
    }

    async logDataModification(params) {
        await this.logEvent({
            eventType: 'DATA_MODIFICATION',
            eventCategory: 'DATA_MODIFICATION',
            severity: 'INFO',
            ...params,
            complianceTags: ['DATA_MODIFICATION', 'AUDIT_TRAIL'],
            riskScore: 20
        });
    }

    async logPrivacyRequest(params) {
        await this.logEvent({
            eventType: 'PRIVACY_REQUEST',
            eventCategory: 'PRIVACY',
            severity: 'INFO',
            ...params,
            complianceTags: ['GDPR', 'CCPA', 'PRIVACY_REQUEST'],
            riskScore: 5
        });
    }

    async logSecurityEvent(params) {
        await this.logEvent({
            eventType: 'SECURITY_EVENT',
            eventCategory: 'SECURITY',
            severity: 'WARN',
            ...params,
            complianceTags: ['SECURITY', 'THREAT_DETECTION'],
            riskScore: params.riskScore || 60
        });
    }

    async logAdminAction(params) {
        await this.logEvent({
            eventType: 'ADMIN_ACTION',
            eventCategory: 'ADMINISTRATION',
            severity: 'INFO',
            ...params,
            complianceTags: ['PRIVILEGED_ACCESS', 'ADMIN_ACTION'],
            riskScore: 30
        });
    }

    // Query audit logs with filtering
    async queryLogs(filters = {}) {
        const {
            startDate,
            endDate,
            eventType,
            eventCategory,
            userId,
            severity,
            resourceType,
            complianceTags,
            riskScoreMin,
            limit = 100,
            offset = 0
        } = filters;

        let query = 'SELECT * FROM audit_logs WHERE 1=1';
        const params = [];
        let paramIndex = 1;

        // Build WHERE clause
        if (startDate) {
            query += ` AND timestamp >= $${paramIndex}`;
            params.push(startDate);
            paramIndex++;
        }
        if (endDate) {
            query += ` AND timestamp <= $${paramIndex}`;
            params.push(endDate);
            paramIndex++;
        }
        if (eventType) {
            query += ` AND event_type = $${paramIndex}`;
            params.push(eventType);
            paramIndex++;
        }
        if (eventCategory) {
            query += ` AND event_category = $${paramIndex}`;
            params.push(eventCategory);
            paramIndex++;
        }
        if (userId) {
            query += ` AND user_id = $${paramIndex}`;
            params.push(userId);
            paramIndex++;
        }
        if (severity) {
            query += ` AND severity = $${paramIndex}`;
            params.push(severity);
            paramIndex++;
        }
        if (resourceType) {
            query += ` AND resource_type = $${paramIndex}`;
            params.push(resourceType);
            paramIndex++;
        }
        if (complianceTags && complianceTags.length > 0) {
            query += ` AND compliance_tags && $${paramIndex}`;
            params.push(complianceTags);
            paramIndex++;
        }
        if (riskScoreMin) {
            query += ` AND risk_score >= $${paramIndex}`;
            params.push(riskScoreMin);
            paramIndex++;
        }

        query += ` ORDER BY timestamp DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
        params.push(limit, offset);

        try {
            const result = await db.query(query, params);
            return result.rows;
        } catch (error) {
            console.error('Failed to query audit logs:', error);
            throw error;
        }
    }

    // Generate audit reports
    async generateAuditReport(type, filters = {}) {
        const reports = {
            security: () => this.generateSecurityReport(filters),
            compliance: () => this.generateComplianceReport(filters),
            user_activity: () => this.generateUserActivityReport(filters),
            system: () => this.generateSystemReport(filters)
        };

        if (!reports[type]) {
            throw new Error(`Unknown report type: ${type}`);
        }

        return await reports[type]();
    }

    // Security audit report
    async generateSecurityReport(filters) {
        const logs = await this.queryLogs({
            ...filters,
            eventCategory: 'SECURITY',
            riskScoreMin: 30
        });

        return {
            title: 'Security Audit Report',
            generated: new Date().toISOString(),
            summary: {
                totalEvents: logs.length,
                highRiskEvents: logs.filter(log => log.risk_score >= 70).length,
                failedAuthentications: logs.filter(log => 
                    log.event_type === 'USER_AUTHENTICATION' && !log.success
                ).length
            },
            events: logs
        };
    }

    // Compliance audit report
    async generateComplianceReport(filters) {
        const logs = await this.queryLogs({
            ...filters,
            complianceTags: ['GDPR', 'CCPA', 'PII']
        });

        return {
            title: 'Compliance Audit Report',
            generated: new Date().toISOString(),
            summary: {
                totalEvents: logs.length,
                privacyRequests: logs.filter(log => 
                    log.event_type === 'PRIVACY_REQUEST'
                ).length,
                dataAccess: logs.filter(log => 
                    log.event_type === 'DATA_ACCESS'
                ).length
            },
            events: logs
        };
    }

    // User activity report
    async generateUserActivityReport(filters) {
        if (!filters.userId) {
            throw new Error('User ID required for user activity report');
        }

        const logs = await this.queryLogs(filters);
        
        return {
            title: 'User Activity Report',
            userId: filters.userId,
            generated: new Date().toISOString(),
            summary: {
                totalActions: logs.length,
                loginEvents: logs.filter(log => 
                    log.action?.includes('login')
                ).length,
                dataModifications: logs.filter(log => 
                    log.event_type === 'DATA_MODIFICATION'
                ).length
            },
            events: logs
        };
    }

    // System audit report
    async generateSystemReport(filters) {
        const logs = await this.queryLogs({
            ...filters,
            eventCategory: 'GENERAL'
        });

        return {
            title: 'System Audit Report',
            generated: new Date().toISOString(),
            summary: {
                totalRequests: logs.length,
                errors: logs.filter(log => log.severity === 'ERROR').length,
                warnings: logs.filter(log => log.severity === 'WARN').length
            },
            events: logs
        };
    }

    // Cleanup old logs based on retention policy
    async cleanupOldLogs() {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);

            const result = await db.query(`
                DELETE FROM audit_logs 
                WHERE timestamp < $1 OR retention_date < NOW()
                RETURNING COUNT(*)
            `, [cutoffDate]);

            console.log(`🧹 Cleaned up ${result.rowCount} old audit logs`);
            return result.rowCount;
        } catch (error) {
            console.error('Failed to cleanup old audit logs:', error);
            throw error;
        }
    }
}

// Create singleton instance
const auditLogger = new AuditLogger();

// Export logging functions
export const logEvent = (params) => auditLogger.logEvent(params);
export const logAuthentication = (params) => auditLogger.logAuthentication(params);
export const logDataAccess = (params) => auditLogger.logDataAccess(params);
export const logDataModification = (params) => auditLogger.logDataModification(params);
export const logPrivacyRequest = (params) => auditLogger.logPrivacyRequest(params);
export const logSecurityEvent = (params) => auditLogger.logSecurityEvent(params);
export const logAdminAction = (params) => auditLogger.logAdminAction(params);
export const requestLogger = auditLogger.requestLogger();
export const queryLogs = (filters) => auditLogger.queryLogs(filters);
export const generateAuditReport = (type, filters) => auditLogger.generateAuditReport(type, filters);
export const cleanupOldLogs = () => auditLogger.cleanupOldLogs();

export default auditLogger;