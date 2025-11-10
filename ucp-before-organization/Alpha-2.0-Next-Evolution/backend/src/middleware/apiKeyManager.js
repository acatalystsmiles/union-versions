import { createHash, randomBytes } from 'crypto';
import { query, transaction } from '../config/database.js';
import redisClient from '../config/redis.js';
import environmentManager from '../config/environment.js';

/**
 * API Key Management System
 * Secure external service access with comprehensive key lifecycle management
 */

class APIKeyManager {
    constructor() {
        this.config = environmentManager.get('security');
        this.keyPrefix = 'uk_'; // Union Civic platform prefix
        this.encryptionKey = process.env.API_KEY_ENCRYPTION_KEY || this.generateEncryptionKey();
        
        this.initializeDatabase();
        console.log('🔐 API Key Manager initialized');
    }

    generateEncryptionKey() {
        // In production, this should come from secure environment variables
        return createHash('sha256').update(this.config?.jwt?.secret || 'fallback-key').digest();
    }

    async initializeDatabase() {
        // Create API keys table if it doesn't exist
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS api_keys (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                key_id VARCHAR(32) UNIQUE NOT NULL,
                key_hash VARCHAR(128) NOT NULL,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                user_id UUID,
                organization VARCHAR(255),
                scopes JSONB NOT NULL DEFAULT '[]',
                rate_limit_tier VARCHAR(50) DEFAULT 'standard',
                is_active BOOLEAN DEFAULT true,
                expires_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_used_at TIMESTAMP,
                usage_count BIGINT DEFAULT 0,
                metadata JSONB DEFAULT '{}',
                
                CONSTRAINT fk_api_keys_user FOREIGN KEY (user_id) 
                    REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_api_keys_key_id ON api_keys(key_id);
            CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys(user_id);
            CREATE INDEX IF NOT EXISTS idx_api_keys_active ON api_keys(is_active);
            CREATE INDEX IF NOT EXISTS idx_api_keys_expires_at ON api_keys(expires_at);

            -- API key usage logs table
            CREATE TABLE IF NOT EXISTS api_key_usage_logs (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                api_key_id UUID NOT NULL,
                endpoint VARCHAR(255) NOT NULL,
                method VARCHAR(10) NOT NULL,
                ip_address INET,
                user_agent TEXT,
                request_size BIGINT,
                response_status INTEGER,
                response_time INTEGER,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                metadata JSONB DEFAULT '{}',
                
                CONSTRAINT fk_api_usage_logs_api_key FOREIGN KEY (api_key_id) 
                    REFERENCES api_keys(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_api_usage_logs_api_key_id ON api_key_usage_logs(api_key_id);
            CREATE INDEX IF NOT EXISTS idx_api_usage_logs_timestamp ON api_key_usage_logs(timestamp);
            CREATE INDEX IF NOT EXISTS idx_api_usage_logs_endpoint ON api_key_usage_logs(endpoint);
        `;

        try {
            await query(createTableSQL);
            console.log('✅ API Key database tables initialized');
        } catch (error) {
            console.error('❌ Failed to initialize API key tables:', error);
        }
    }

    // Generate secure API key
    generateAPIKey() {
        const timestamp = Date.now().toString(36);
        const randomPart = randomBytes(24).toString('base64url');
        const keyId = randomBytes(16).toString('hex');
        
        const rawKey = `${this.keyPrefix}${timestamp}_${randomPart}`;
        const keyHash = this.hashKey(rawKey);
        
        return {
            keyId,
            rawKey,    // Only returned once during creation
            keyHash    // Stored in database
        };
    }

    // Hash API key for secure storage
    hashKey(key) {
        return createHash('sha256').update(key + this.config?.jwt?.secret).digest('hex');
    }

    // Create new API key
    async createAPIKey(params) {
        const {
            name,
            description = '',
            userId = null,
            organization = '',
            scopes = [],
            rateLimitTier = 'standard',
            expiresInDays = null,
            metadata = {}
        } = params;

        const { keyId, rawKey, keyHash } = this.generateAPIKey();
        const expiresAt = expiresInDays ? 
            new Date(Date.now() + (expiresInDays * 24 * 60 * 60 * 1000)) : 
            null;

        const insertSQL = `
            INSERT INTO api_keys (
                key_id, key_hash, name, description, user_id, organization,
                scopes, rate_limit_tier, expires_at, metadata
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING id, key_id, name, created_at, expires_at, scopes, rate_limit_tier
        `;

        try {
            const result = await query(insertSQL, [
                keyId, keyHash, name, description, userId, organization,
                JSON.stringify(scopes), rateLimitTier, expiresAt, JSON.stringify(metadata)
            ]);

            const apiKeyRecord = result.rows[0];

            // Cache key data in Redis for fast lookups
            if (redisClient.isReady()) {
                await redisClient.set(
                    `apikey:${keyId}`,
                    JSON.stringify({
                        id: apiKeyRecord.id,
                        keyHash,
                        scopes: scopes,
                        rateLimitTier,
                        isActive: true,
                        expiresAt: expiresAt?.toISOString()
                    }),
                    expiresInDays ? (expiresInDays * 24 * 60 * 60) : (365 * 24 * 60 * 60) // 1 year default
                );
            }

            console.log(`🔐 Created API key: ${name} for ${organization || 'user'}`);

            return {
                success: true,
                apiKey: rawKey, // Only returned once!
                keyId: keyId,
                details: apiKeyRecord
            };

        } catch (error) {
            console.error('❌ Failed to create API key:', error);
            return { success: false, error: error.message };
        }
    }

    // Validate API key
    async validateAPIKey(providedKey) {
        try {
            // Extract key ID from the key format
            const keyParts = providedKey.split('_');
            if (keyParts.length < 2 || !providedKey.startsWith(this.keyPrefix)) {
                return { valid: false, reason: 'invalid_format' };
            }

            // Generate hash of provided key
            const providedHash = this.hashKey(providedKey);

            // Try Redis cache first
            let keyData = null;
            const keyId = providedKey.substring(this.keyPrefix.length, this.keyPrefix.length + 32);
            
            if (redisClient.isReady()) {
                const cached = await redisClient.get(`apikey:${keyId}`);
                if (cached) {
                    keyData = JSON.parse(cached);
                }
            }

            // Fallback to database lookup
            if (!keyData) {
                const result = await query(
                    `SELECT id, key_hash, scopes, rate_limit_tier, is_active, expires_at, name, user_id
                     FROM api_keys WHERE key_id = $1`,
                    [keyId]
                );

                if (result.rows.length === 0) {
                    return { valid: false, reason: 'key_not_found' };
                }

                keyData = result.rows[0];
            }

            // Verify hash
            if (keyData.key_hash !== providedHash && keyData.keyHash !== providedHash) {
                return { valid: false, reason: 'invalid_key' };
            }

            // Check if key is active
            if (!keyData.is_active && keyData.isActive !== true) {
                return { valid: false, reason: 'key_disabled' };
            }

            // Check expiration
            const expiresAt = keyData.expires_at || keyData.expiresAt;
            if (expiresAt && new Date(expiresAt) < new Date()) {
                return { valid: false, reason: 'key_expired' };
            }

            // Update last used timestamp and usage count
            this.updateKeyUsage(keyData.id, keyId);

            return {
                valid: true,
                keyData: {
                    id: keyData.id,
                    keyId: keyId,
                    scopes: typeof keyData.scopes === 'string' ? JSON.parse(keyData.scopes) : keyData.scopes,
                    rateLimitTier: keyData.rate_limit_tier || keyData.rateLimitTier,
                    name: keyData.name,
                    userId: keyData.user_id || keyData.userId
                }
            };

        } catch (error) {
            console.error('❌ API key validation error:', error);
            return { valid: false, reason: 'validation_error' };
        }
    }

    // Update key usage statistics
    async updateKeyUsage(keyId, keyIdString) {
        try {
            // Async update (don't block request)
            setImmediate(async () => {
                await query(
                    'UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP, usage_count = usage_count + 1 WHERE id = $1',
                    [keyId]
                );

                // Update Redis cache
                if (redisClient.isReady()) {
                    const cacheKey = `apikey:${keyIdString}`;
                    const cached = await redisClient.get(cacheKey);
                    if (cached) {
                        const data = JSON.parse(cached);
                        data.lastUsed = new Date().toISOString();
                        await redisClient.set(cacheKey, JSON.stringify(data));
                    }
                }
            });
        } catch (error) {
            console.error('❌ Failed to update key usage:', error);
        }
    }

    // Log API key usage
    async logKeyUsage(keyId, endpoint, method, ipAddress, userAgent, requestSize, responseStatus, responseTime, metadata = {}) {
        try {
            const logSQL = `
                INSERT INTO api_key_usage_logs (
                    api_key_id, endpoint, method, ip_address, user_agent,
                    request_size, response_status, response_time, metadata
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            `;

            await query(logSQL, [
                keyId, endpoint, method, ipAddress, userAgent,
                requestSize, responseStatus, responseTime, JSON.stringify(metadata)
            ]);

        } catch (error) {
            console.error('❌ Failed to log API key usage:', error);
        }
    }

    // Check API key permissions for specific scope
    hasScope(keyData, requiredScope) {
        if (!keyData.scopes || keyData.scopes.length === 0) {
            return false; // No scopes = no access
        }

        // Check for wildcard access
        if (keyData.scopes.includes('*') || keyData.scopes.includes('admin')) {
            return true;
        }

        // Check for specific scope
        if (keyData.scopes.includes(requiredScope)) {
            return true;
        }

        // Check for parent scope (e.g., 'congress:read' includes 'congress')
        const scopeParts = requiredScope.split(':');
        if (scopeParts.length > 1) {
            const parentScope = scopeParts[0];
            if (keyData.scopes.includes(parentScope)) {
                return true;
            }
        }

        return false;
    }

    // Middleware for API key authentication
    authenticate(requiredScope = null) {
        return async (req, res, next) => {
            try {
                // Extract API key from header or query parameter
                let apiKey = req.get('X-API-Key') || req.get('Authorization');
                
                if (!apiKey && req.query.api_key) {
                    apiKey = req.query.api_key;
                }

                if (apiKey && apiKey.startsWith('Bearer ')) {
                    apiKey = apiKey.substring(7);
                }

                if (!apiKey) {
                    return res.status(401).json({
                        error: 'API key required',
                        message: 'Please provide a valid API key in X-API-Key header or api_key query parameter'
                    });
                }

                // Validate API key
                const validation = await this.validateAPIKey(apiKey);
                
                if (!validation.valid) {
                    const errorMessages = {
                        invalid_format: 'Invalid API key format',
                        key_not_found: 'API key not found',
                        invalid_key: 'Invalid API key',
                        key_disabled: 'API key has been disabled',
                        key_expired: 'API key has expired',
                        validation_error: 'API key validation error'
                    };

                    return res.status(401).json({
                        error: 'Invalid API key',
                        message: errorMessages[validation.reason] || 'API key validation failed',
                        reason: validation.reason
                    });
                }

                // Check scope permissions
                if (requiredScope && !this.hasScope(validation.keyData, requiredScope)) {
                    return res.status(403).json({
                        error: 'Insufficient permissions',
                        message: `API key does not have required scope: ${requiredScope}`,
                        requiredScope,
                        availableScopes: validation.keyData.scopes
                    });
                }

                // Add key data to request object
                req.apiKey = validation.keyData;
                req.isAPIKeyRequest = true;

                // Log API usage (async)
                setImmediate(() => {
                    this.logKeyUsage(
                        validation.keyData.id,
                        req.originalUrl,
                        req.method,
                        req.ip,
                        req.get('User-Agent'),
                        req.get('content-length') || 0,
                        null, // Will be updated after response
                        null,  // Will be updated after response
                        {
                            scope: requiredScope,
                            keyName: validation.keyData.name
                        }
                    );
                });

                next();

            } catch (error) {
                console.error('❌ API key authentication error:', error);
                return res.status(500).json({
                    error: 'Authentication error',
                    message: 'Internal server error during API key validation'
                });
            }
        };
    }

    // Revoke API key
    async revokeAPIKey(keyId, reason = 'manual_revocation') {
        try {
            const result = await query(
                'UPDATE api_keys SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE key_id = $1 RETURNING name',
                [keyId]
            );

            if (result.rows.length === 0) {
                return { success: false, error: 'API key not found' };
            }

            // Remove from Redis cache
            if (redisClient.isReady()) {
                await redisClient.del(`apikey:${keyId}`);
            }

            console.log(`🔐 Revoked API key: ${result.rows[0].name} (${keyId}) - Reason: ${reason}`);

            return { success: true, message: 'API key revoked successfully' };

        } catch (error) {
            console.error('❌ Failed to revoke API key:', error);
            return { success: false, error: error.message };
        }
    }

    // List API keys for a user/organization
    async listAPIKeys(filters = {}) {
        const { userId, organization, isActive = true, limit = 50, offset = 0 } = filters;
        
        let whereClause = 'WHERE 1=1';
        const params = [];
        let paramIndex = 1;

        if (userId) {
            whereClause += ` AND user_id = $${paramIndex++}`;
            params.push(userId);
        }

        if (organization) {
            whereClause += ` AND organization = $${paramIndex++}`;
            params.push(organization);
        }

        if (isActive !== null) {
            whereClause += ` AND is_active = $${paramIndex++}`;
            params.push(isActive);
        }

        const sql = `
            SELECT id, key_id, name, description, organization, scopes, rate_limit_tier,
                   is_active, expires_at, created_at, last_used_at, usage_count
            FROM api_keys 
            ${whereClause}
            ORDER BY created_at DESC
            LIMIT $${paramIndex++} OFFSET $${paramIndex}
        `;

        params.push(limit, offset);

        try {
            const result = await query(sql, params);
            return {
                success: true,
                keys: result.rows.map(row => ({
                    ...row,
                    scopes: typeof row.scopes === 'string' ? JSON.parse(row.scopes) : row.scopes
                }))
            };
        } catch (error) {
            console.error('❌ Failed to list API keys:', error);
            return { success: false, error: error.message };
        }
    }

    // Get API key statistics
    async getAPIKeyStats(keyId) {
        try {
            const statsSQL = `
                SELECT 
                    COUNT(*) as total_requests,
                    COUNT(CASE WHEN response_status >= 200 AND response_status < 300 THEN 1 END) as successful_requests,
                    COUNT(CASE WHEN response_status >= 400 THEN 1 END) as failed_requests,
                    AVG(response_time) as avg_response_time,
                    MAX(timestamp) as last_request
                FROM api_key_usage_logs akul
                JOIN api_keys ak ON ak.id = akul.api_key_id
                WHERE ak.key_id = $1
                  AND akul.timestamp > CURRENT_TIMESTAMP - INTERVAL '30 days'
            `;

            const result = await query(statsSQL, [keyId]);
            
            if (result.rows.length === 0) {
                return { success: false, error: 'API key not found or no usage data' };
            }

            return {
                success: true,
                stats: {
                    ...result.rows[0],
                    success_rate: result.rows[0].total_requests > 0 
                        ? (result.rows[0].successful_requests / result.rows[0].total_requests * 100).toFixed(2) + '%'
                        : '0%'
                }
            };

        } catch (error) {
            console.error('❌ Failed to get API key stats:', error);
            return { success: false, error: error.message };
        }
    }

    // Rate limit configurations by tier
    getRateLimitConfig(tier) {
        const configs = {
            free: { windowMs: 60 * 1000, max: 100 },       // 100/minute
            standard: { windowMs: 60 * 1000, max: 1000 },   // 1000/minute
            premium: { windowMs: 60 * 1000, max: 5000 },    // 5000/minute
            enterprise: { windowMs: 60 * 1000, max: 10000 } // 10000/minute
        };

        return configs[tier] || configs.standard;
    }
}

// Available scopes for API keys
export const API_SCOPES = {
    // Read scopes
    'congress:read': 'Read congress member data',
    'analytics:read': 'Read analytics and statistics',
    'search:read': 'Search functionality',
    'public:read': 'Public data access',
    
    // Write scopes
    'civic:write': 'Create and modify civic campaigns',
    'user:write': 'Modify user data',
    
    // Admin scopes
    'admin': 'Full administrative access',
    '*': 'All permissions'
};

// Create singleton instance
const apiKeyManager = new APIKeyManager();

// Export main functions
export const createAPIKey = (params) => apiKeyManager.createAPIKey(params);
export const validateAPIKey = (key) => apiKeyManager.validateAPIKey(key);
export const revokeAPIKey = (keyId, reason) => apiKeyManager.revokeAPIKey(keyId, reason);
export const listAPIKeys = (filters) => apiKeyManager.listAPIKeys(filters);
export const getAPIKeyStats = (keyId) => apiKeyManager.getAPIKeyStats(keyId);
export const authenticateAPIKey = (scope) => apiKeyManager.authenticate(scope);

export default apiKeyManager;