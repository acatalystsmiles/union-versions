import { query, transaction } from '../config/database.js';
import { createHash, randomBytes } from 'crypto';
import environmentManager from '../config/environment.js';

/**
 * Data Privacy and User Consent Management System
 * GDPR, CCPA, and civic data protection compliance
 */

class PrivacyManager {
    constructor() {
        this.config = environmentManager.get('privacy') || {};
        this.initializeDatabase();
        console.log('🛡️ Privacy Manager initialized');
    }

    async initializeDatabase() {
        const createTablesSQL = `
            -- User consent records
            CREATE TABLE IF NOT EXISTS user_consent (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id UUID NOT NULL,
                consent_type VARCHAR(100) NOT NULL,
                purpose VARCHAR(255) NOT NULL,
                granted BOOLEAN NOT NULL,
                consent_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expiry_date TIMESTAMP,
                consent_method VARCHAR(100),
                ip_address INET,
                user_agent TEXT,
                withdrawal_date TIMESTAMP,
                legal_basis VARCHAR(100),
                processing_details JSONB DEFAULT '{}',
                metadata JSONB DEFAULT '{}',
                
                CONSTRAINT fk_user_consent_user FOREIGN KEY (user_id) 
                    REFERENCES users(id) ON DELETE CASCADE
            );

            -- Data processing records
            CREATE TABLE IF NOT EXISTS data_processing_records (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id UUID NOT NULL,
                data_type VARCHAR(100) NOT NULL,
                processing_purpose VARCHAR(255) NOT NULL,
                legal_basis VARCHAR(100) NOT NULL,
                data_categories JSONB NOT NULL,
                recipients JSONB DEFAULT '[]',
                retention_period VARCHAR(100),
                cross_border_transfers JSONB DEFAULT '[]',
                automated_decision_making BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                
                CONSTRAINT fk_data_processing_user FOREIGN KEY (user_id) 
                    REFERENCES users(id) ON DELETE CASCADE
            );

            -- Privacy requests (GDPR Article 15-22 requests)
            CREATE TABLE IF NOT EXISTS privacy_requests (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id UUID,
                email VARCHAR(255),
                request_type VARCHAR(50) NOT NULL, -- access, rectification, erasure, portability, etc.
                status VARCHAR(50) DEFAULT 'pending',
                description TEXT,
                verification_token VARCHAR(128),
                verified_at TIMESTAMP,
                processed_at TIMESTAMP,
                fulfillment_date TIMESTAMP,
                processor_id UUID,
                processing_notes TEXT,
                attachments JSONB DEFAULT '[]',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                
                CONSTRAINT fk_privacy_requests_user FOREIGN KEY (user_id) 
                    REFERENCES users(id) ON DELETE SET NULL,
                CONSTRAINT fk_privacy_requests_processor FOREIGN KEY (processor_id) 
                    REFERENCES users(id) ON DELETE SET NULL
            );

            -- Data anonymization log
            CREATE TABLE IF NOT EXISTS data_anonymization_log (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                original_user_id UUID NOT NULL,
                anonymized_id VARCHAR(64) NOT NULL,
                anonymization_method VARCHAR(100) NOT NULL,
                anonymized_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                retained_fields JSONB DEFAULT '[]',
                anonymization_level VARCHAR(50), -- partial, full, pseudonymization
                reversible BOOLEAN DEFAULT false
            );

            -- Cookie and tracking consent
            CREATE TABLE IF NOT EXISTS tracking_consent (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                session_id VARCHAR(128),
                user_id UUID,
                ip_address INET NOT NULL,
                essential_cookies BOOLEAN DEFAULT true,
                functional_cookies BOOLEAN DEFAULT false,
                analytics_cookies BOOLEAN DEFAULT false,
                marketing_cookies BOOLEAN DEFAULT false,
                consent_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expiry_date TIMESTAMP,
                consent_string TEXT, -- IAB TCF v2.0 consent string
                
                CONSTRAINT fk_tracking_consent_user FOREIGN KEY (user_id) 
                    REFERENCES users(id) ON DELETE CASCADE
            );

            -- Create indexes
            CREATE INDEX IF NOT EXISTS idx_user_consent_user_id ON user_consent(user_id);
            CREATE INDEX IF NOT EXISTS idx_user_consent_type ON user_consent(consent_type);
            CREATE INDEX IF NOT EXISTS idx_user_consent_granted ON user_consent(granted);
            CREATE INDEX IF NOT EXISTS idx_data_processing_user_id ON data_processing_records(user_id);
            CREATE INDEX IF NOT EXISTS idx_privacy_requests_user_id ON privacy_requests(user_id);
            CREATE INDEX IF NOT EXISTS idx_privacy_requests_status ON privacy_requests(status);
            CREATE INDEX IF NOT EXISTS idx_privacy_requests_type ON privacy_requests(request_type);
            CREATE INDEX IF NOT EXISTS idx_tracking_consent_user_id ON tracking_consent(user_id);
            CREATE INDEX IF NOT EXISTS idx_tracking_consent_session ON tracking_consent(session_id);
        `;

        try {
            await query(createTablesSQL);
            console.log('✅ Privacy management database tables initialized');
        } catch (error) {
            console.error('❌ Failed to initialize privacy tables:', error);
        }
    }

    // Record user consent
    async recordConsent(params) {
        const {
            userId,
            consentType,
            purpose,
            granted,
            expiryDate = null,
            consentMethod = 'web_form',
            ipAddress = null,
            userAgent = null,
            legalBasis = 'consent',
            processingDetails = {},
            metadata = {}
        } = params;

        const insertSQL = `
            INSERT INTO user_consent (
                user_id, consent_type, purpose, granted, expiry_date,
                consent_method, ip_address, user_agent, legal_basis,
                processing_details, metadata
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING id, consent_date
        `;

        try {
            const result = await query(insertSQL, [
                userId, consentType, purpose, granted, expiryDate,
                consentMethod, ipAddress, userAgent, legalBasis,
                JSON.stringify(processingDetails), JSON.stringify(metadata)
            ]);

            console.log(`📝 Recorded consent: ${consentType} for user ${userId} - ${granted ? 'GRANTED' : 'DENIED'}`);

            return {
                success: true,
                consentId: result.rows[0].id,
                consentDate: result.rows[0].consent_date
            };

        } catch (error) {
            console.error('❌ Failed to record consent:', error);
            return { success: false, error: error.message };
        }
    }

    // Withdraw consent
    async withdrawConsent(userId, consentType, reason = 'user_request') {
        try {
            const result = await query(`
                UPDATE user_consent 
                SET granted = false, withdrawal_date = CURRENT_TIMESTAMP,
                    metadata = metadata || $3::jsonb
                WHERE user_id = $1 AND consent_type = $2 AND granted = true
                RETURNING id
            `, [userId, consentType, JSON.stringify({ withdrawal_reason: reason })]);

            if (result.rows.length === 0) {
                return { success: false, error: 'No active consent found to withdraw' };
            }

            console.log(`🚫 Consent withdrawn: ${consentType} for user ${userId}`);

            return { success: true, message: 'Consent withdrawn successfully' };

        } catch (error) {
            console.error('❌ Failed to withdraw consent:', error);
            return { success: false, error: error.message };
        }
    }

    // Check if user has given consent
    async checkConsent(userId, consentType, purpose = null) {
        let sql = `
            SELECT granted, consent_date, expiry_date, legal_basis
            FROM user_consent 
            WHERE user_id = $1 AND consent_type = $2 
              AND withdrawal_date IS NULL
        `;
        const params = [userId, consentType];

        if (purpose) {
            sql += ' AND purpose = $3';
            params.push(purpose);
        }

        sql += ' ORDER BY consent_date DESC LIMIT 1';

        try {
            const result = await query(sql, params);

            if (result.rows.length === 0) {
                return { hasConsent: false, reason: 'no_consent_record' };
            }

            const consent = result.rows[0];

            // Check if consent has expired
            if (consent.expiry_date && new Date(consent.expiry_date) < new Date()) {
                return { hasConsent: false, reason: 'consent_expired', expiredAt: consent.expiry_date };
            }

            return {
                hasConsent: consent.granted,
                consentDate: consent.consent_date,
                legalBasis: consent.legal_basis,
                expiryDate: consent.expiry_date
            };

        } catch (error) {
            console.error('❌ Failed to check consent:', error);
            return { hasConsent: false, reason: 'check_failed' };
        }
    }

    // Record data processing activity
    async recordDataProcessing(params) {
        const {
            userId,
            dataType,
            processingPurpose,
            legalBasis,
            dataCategories = [],
            recipients = [],
            retentionPeriod = 'indefinite',
            crossBorderTransfers = [],
            automatedDecisionMaking = false
        } = params;

        const insertSQL = `
            INSERT INTO data_processing_records (
                user_id, data_type, processing_purpose, legal_basis,
                data_categories, recipients, retention_period,
                cross_border_transfers, automated_decision_making
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING id
        `;

        try {
            const result = await query(insertSQL, [
                userId, dataType, processingPurpose, legalBasis,
                JSON.stringify(dataCategories), JSON.stringify(recipients),
                retentionPeriod, JSON.stringify(crossBorderTransfers),
                automatedDecisionMaking
            ]);

            return { success: true, recordId: result.rows[0].id };

        } catch (error) {
            console.error('❌ Failed to record data processing:', error);
            return { success: false, error: error.message };
        }
    }

    // Handle GDPR/CCPA data subject requests
    async submitPrivacyRequest(params) {
        const {
            userId = null,
            email,
            requestType, // access, rectification, erasure, portability, restriction, objection
            description = '',
            verificationRequired = true
        } = params;

        const verificationToken = verificationRequired ? 
            randomBytes(32).toString('hex') : null;

        const insertSQL = `
            INSERT INTO privacy_requests (
                user_id, email, request_type, description, verification_token
            ) VALUES ($1, $2, $3, $4, $5)
            RETURNING id, verification_token
        `;

        try {
            const result = await query(insertSQL, [
                userId, email, requestType, description, verificationToken
            ]);

            console.log(`📧 Privacy request submitted: ${requestType} for ${email}`);

            return {
                success: true,
                requestId: result.rows[0].id,
                verificationToken: result.rows[0].verification_token,
                requiresVerification: verificationRequired
            };

        } catch (error) {
            console.error('❌ Failed to submit privacy request:', error);
            return { success: false, error: error.message };
        }
    }

    // Verify privacy request
    async verifyPrivacyRequest(requestId, verificationToken) {
        try {
            const result = await query(`
                UPDATE privacy_requests 
                SET verified_at = CURRENT_TIMESTAMP, status = 'verified'
                WHERE id = $1 AND verification_token = $2 AND verified_at IS NULL
                RETURNING id, request_type, email
            `, [requestId, verificationToken]);

            if (result.rows.length === 0) {
                return { success: false, error: 'Invalid verification token or request already verified' };
            }

            const request = result.rows[0];
            console.log(`✅ Privacy request verified: ${request.request_type} for ${request.email}`);

            return { success: true, request };

        } catch (error) {
            console.error('❌ Failed to verify privacy request:', error);
            return { success: false, error: error.message };
        }
    }

    // Process data access request (GDPR Article 15)
    async processDataAccessRequest(userId) {
        try {
            // Gather all user data
            const userData = await this.gatherUserData(userId);
            
            // Update request status
            await query(`
                UPDATE privacy_requests 
                SET status = 'completed', processed_at = CURRENT_TIMESTAMP,
                    fulfillment_date = CURRENT_TIMESTAMP
                WHERE user_id = $1 AND request_type = 'access' AND status = 'verified'
            `, [userId]);

            return { success: true, data: userData };

        } catch (error) {
            console.error('❌ Failed to process data access request:', error);
            return { success: false, error: error.message };
        }
    }

    // Gather all data for a user (for data export/access requests)
    async gatherUserData(userId) {
        const queries = {
            profile: 'SELECT * FROM users WHERE id = $1',
            consent: 'SELECT * FROM user_consent WHERE user_id = $1',
            processing: 'SELECT * FROM data_processing_records WHERE user_id = $1',
            tracking: 'SELECT * FROM tracking_consent WHERE user_id = $1',
            // Add more tables as needed
        };

        const userData = {};

        for (const [category, sql] of Object.entries(queries)) {
            try {
                const result = await query(sql, [userId]);
                userData[category] = result.rows;
            } catch (error) {
                console.error(`Failed to gather ${category} data:`, error);
                userData[category] = [];
            }
        }

        return userData;
    }

    // Anonymize user data (GDPR Article 17 - Right to erasure)
    async anonymizeUserData(userId, anonymizationLevel = 'full') {
        try {
            const anonymizedId = createHash('sha256')
                .update(`${userId}_${Date.now()}_${randomBytes(16).toString('hex')}`)
                .digest('hex')
                .substring(0, 16);

            return await transaction(async (client) => {
                // Log the anonymization
                await client.query(`
                    INSERT INTO data_anonymization_log 
                    (original_user_id, anonymized_id, anonymization_method, anonymization_level)
                    VALUES ($1, $2, $3, $4)
                `, [userId, anonymizedId, 'hash_replacement', anonymizationLevel]);

                if (anonymizationLevel === 'full') {
                    // Full anonymization - remove all PII
                    await client.query(`
                        UPDATE users 
                        SET email = $2, first_name = 'Anonymous', last_name = 'User',
                            phone = NULL, date_of_birth = NULL, updated_at = CURRENT_TIMESTAMP
                        WHERE id = $1
                    `, [userId, `anonymous_${anonymizedId}@example.com`]);

                } else if (anonymizationLevel === 'partial') {
                    // Partial anonymization - keep some statistical data
                    await client.query(`
                        UPDATE users 
                        SET email = $2, first_name = 'Anonymous', last_name = 'User',
                            phone = NULL, updated_at = CURRENT_TIMESTAMP
                        WHERE id = $1
                    `, [userId, `anonymous_${anonymizedId}@example.com`]);
                }

                // Anonymize related data
                await client.query('DELETE FROM user_consent WHERE user_id = $1', [userId]);
                await client.query('DELETE FROM data_processing_records WHERE user_id = $1', [userId]);

                console.log(`🔒 User data anonymized: ${userId} -> ${anonymizedId} (${anonymizationLevel})`);

                return { success: true, anonymizedId, level: anonymizationLevel };
            });

        } catch (error) {
            console.error('❌ Failed to anonymize user data:', error);
            return { success: false, error: error.message };
        }
    }

    // Record tracking consent (for cookies, analytics, etc.)
    async recordTrackingConsent(params) {
        const {
            sessionId,
            userId = null,
            ipAddress,
            essentialCookies = true,
            functionalCookies = false,
            analyticsCookies = false,
            marketingCookies = false,
            expiryDate = null,
            consentString = null
        } = params;

        const insertSQL = `
            INSERT INTO tracking_consent (
                session_id, user_id, ip_address, essential_cookies,
                functional_cookies, analytics_cookies, marketing_cookies,
                expiry_date, consent_string
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING id
        `;

        try {
            const result = await query(insertSQL, [
                sessionId, userId, ipAddress, essentialCookies,
                functionalCookies, analyticsCookies, marketingCookies,
                expiryDate, consentString
            ]);

            return { success: true, consentId: result.rows[0].id };

        } catch (error) {
            console.error('❌ Failed to record tracking consent:', error);
            return { success: false, error: error.message };
        }
    }

    // Get tracking consent status
    async getTrackingConsent(sessionId, userId = null) {
        let sql = `
            SELECT essential_cookies, functional_cookies, analytics_cookies, 
                   marketing_cookies, consent_date, expiry_date
            FROM tracking_consent 
            WHERE session_id = $1
        `;
        const params = [sessionId];

        if (userId) {
            sql += ' OR user_id = $2';
            params.push(userId);
        }

        sql += ' ORDER BY consent_date DESC LIMIT 1';

        try {
            const result = await query(sql, params);

            if (result.rows.length === 0) {
                return { hasConsent: false, consent: null };
            }

            const consent = result.rows[0];

            // Check if consent has expired
            if (consent.expiry_date && new Date(consent.expiry_date) < new Date()) {
                return { hasConsent: false, consent: null, expired: true };
            }

            return { hasConsent: true, consent };

        } catch (error) {
            console.error('❌ Failed to get tracking consent:', error);
            return { hasConsent: false, consent: null, error: error.message };
        }
    }

    // Middleware to check consent before processing
    requireConsent(consentType, purpose = null) {
        return async (req, res, next) => {
            // Skip consent check for anonymous/non-logged-in users for public data
            if (!req.user && consentType !== 'tracking') {
                return next();
            }

            const userId = req.user?.id;
            
            // For tracking consent, use session ID
            if (consentType === 'tracking') {
                const sessionId = req.sessionID || req.session?.id;
                const trackingConsent = await this.getTrackingConsent(sessionId, userId);
                
                if (!trackingConsent.hasConsent) {
                    return res.status(451).json({ // 451 Unavailable For Legal Reasons
                        error: 'Consent required',
                        message: 'This action requires tracking consent',
                        consentType: 'tracking',
                        redirectTo: '/consent/tracking'
                    });
                }
                
                req.trackingConsent = trackingConsent.consent;
                return next();
            }

            // For other consent types, require user ID
            if (!userId) {
                return res.status(401).json({
                    error: 'Authentication required',
                    message: 'User must be logged in for consent verification'
                });
            }

            const consentCheck = await this.checkConsent(userId, consentType, purpose);
            
            if (!consentCheck.hasConsent) {
                return res.status(451).json({
                    error: 'Consent required',
                    message: `This action requires ${consentType} consent`,
                    reason: consentCheck.reason,
                    consentType,
                    purpose,
                    redirectTo: `/consent/${consentType}`
                });
            }

            req.userConsent = consentCheck;
            next();
        };
    }

    // Generate privacy policy compliance report
    async generateComplianceReport() {
        try {
            const [consentStats, requestStats, processingStats] = await Promise.all([
                // Consent statistics
                query(`
                    SELECT consent_type, 
                           COUNT(*) as total,
                           COUNT(CASE WHEN granted THEN 1 END) as granted,
                           COUNT(CASE WHEN withdrawal_date IS NOT NULL THEN 1 END) as withdrawn
                    FROM user_consent 
                    WHERE consent_date > CURRENT_TIMESTAMP - INTERVAL '30 days'
                    GROUP BY consent_type
                `),
                
                // Privacy request statistics
                query(`
                    SELECT request_type, status,
                           COUNT(*) as count,
                           AVG(EXTRACT(EPOCH FROM (processed_at - created_at))/86400) as avg_processing_days
                    FROM privacy_requests 
                    WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '30 days'
                    GROUP BY request_type, status
                `),
                
                // Data processing statistics
                query(`
                    SELECT legal_basis, processing_purpose,
                           COUNT(*) as count
                    FROM data_processing_records 
                    WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '30 days'
                    GROUP BY legal_basis, processing_purpose
                `)
            ]);

            return {
                success: true,
                report: {
                    consent: consentStats.rows,
                    requests: requestStats.rows,
                    processing: processingStats.rows,
                    generatedAt: new Date().toISOString()
                }
            };

        } catch (error) {
            console.error('❌ Failed to generate compliance report:', error);
            return { success: false, error: error.message };
        }
    }
}

// Privacy-related constants
export const CONSENT_TYPES = {
    DATA_PROCESSING: 'data_processing',
    MARKETING: 'marketing',
    ANALYTICS: 'analytics',
    SOCIAL_MEDIA: 'social_media',
    THIRD_PARTY_SHARING: 'third_party_sharing',
    AUTOMATED_DECISION: 'automated_decision',
    SENSITIVE_DATA: 'sensitive_data'
};

export const LEGAL_BASIS = {
    CONSENT: 'consent',
    CONTRACT: 'contract',
    LEGAL_OBLIGATION: 'legal_obligation',
    VITAL_INTERESTS: 'vital_interests',
    PUBLIC_TASK: 'public_task',
    LEGITIMATE_INTERESTS: 'legitimate_interests'
};

export const PRIVACY_REQUEST_TYPES = {
    ACCESS: 'access',           // GDPR Article 15
    RECTIFICATION: 'rectification', // GDPR Article 16
    ERASURE: 'erasure',         // GDPR Article 17
    RESTRICTION: 'restriction',  // GDPR Article 18
    PORTABILITY: 'portability', // GDPR Article 20
    OBJECTION: 'objection'      // GDPR Article 21
};

// Create singleton instance
const privacyManager = new PrivacyManager();

// Export main functions
export const recordConsent = (params) => privacyManager.recordConsent(params);
export const withdrawConsent = (userId, type, reason) => privacyManager.withdrawConsent(userId, type, reason);
export const checkConsent = (userId, type, purpose) => privacyManager.checkConsent(userId, type, purpose);
export const submitPrivacyRequest = (params) => privacyManager.submitPrivacyRequest(params);
export const requireConsent = (type, purpose) => privacyManager.requireConsent(type, purpose);
export const recordTrackingConsent = (params) => privacyManager.recordTrackingConsent(params);
export const getTrackingConsent = (sessionId, userId) => privacyManager.getTrackingConsent(sessionId, userId);
export const generateComplianceReport = () => privacyManager.generateComplianceReport();

export default privacyManager;