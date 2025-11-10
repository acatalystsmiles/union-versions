import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class EnvironmentManager {
    constructor() {
        this.environment = process.env.NODE_ENV || 'development';
        this.config = {};
        this.secrets = new Map();
        this.loadConfiguration();
    }

    loadConfiguration() {
        // Load environment-specific configuration
        this.loadEnvironmentFiles();
        
        // Load secrets from files or environment
        this.loadSecrets();
        
        // Validate required configuration
        this.validateConfiguration();
        
        console.log(`🔧 Environment: ${this.environment}`);
        console.log(`📁 Configuration loaded for: ${this.environment}`);
    }

    loadEnvironmentFiles() {
        const rootDir = join(__dirname, '../../../');
        const envFiles = [
            '.env',
            `.env.${this.environment}`,
            '.env.local'
        ];

        envFiles.forEach(file => {
            const filePath = join(rootDir, file);
            try {
                dotenv.config({ path: filePath });
                console.log(`✅ Loaded environment file: ${file}`);
            } catch (error) {
                // File doesn't exist or can't be read - that's okay
                console.log(`ℹ️ Environment file not found: ${file}`);
            }
        });

        // Build configuration object from environment variables
        this.config = {
            // Application
            app: {
                name: process.env.APP_NAME || 'Union Civic Platform',
                version: process.env.APP_VERSION || '1.0.0',
                environment: this.environment,
                port: parseInt(process.env.PORT) || 3001,
                baseUrl: process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3001}`,
                cors: {
                    origins: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
                    credentials: true
                }
            },

            // Database
            database: {
                host: process.env.DB_HOST || 'localhost',
                port: parseInt(process.env.DB_PORT) || 5432,
                name: process.env.DB_NAME || 'union_civic_platform',
                user: process.env.DB_USER || 'postgres',
                password: process.env.DB_PASSWORD,
                url: process.env.DATABASE_URL,
                pool: {
                    min: parseInt(process.env.DB_POOL_MIN) || 2,
                    max: parseInt(process.env.DB_POOL_MAX) || 20,
                    idleTimeout: parseInt(process.env.DB_IDLE_TIMEOUT) || 30000,
                    connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT) || 2000,
                    queryTimeout: parseInt(process.env.DB_QUERY_TIMEOUT) || 30000,
                    acquireTimeout: parseInt(process.env.DB_ACQUIRE_TIMEOUT) || 60000
                },
                ssl: this.environment === 'production' ? { rejectUnauthorized: false } : false
            },

            // Redis
            redis: {
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT) || 6379,
                password: process.env.REDIS_PASSWORD || null,
                db: parseInt(process.env.REDIS_DB) || 0,
                url: process.env.REDIS_URL,
                maxMemory: process.env.CACHE_MAX_MEMORY || '256mb'
            },

            // Security
            security: {
                jwt: {
                    secret: process.env.JWT_SECRET,
                    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
                    refreshSecret: process.env.JWT_REFRESH_SECRET
                },
                bcrypt: {
                    saltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12
                },
                session: {
                    secret: process.env.SESSION_SECRET
                },
                rateLimit: {
                    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
                    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
                    skipSuccessful: process.env.RATE_LIMIT_SKIP_SUCCESSFUL_REQUESTS === 'true'
                },
                // Phase 5 Security Enhancements
                headers: {
                    enabled: process.env.SECURITY_HEADERS_ENABLED !== 'false',
                    allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',') || ['https://unioncivicplatform.org'],
                    csp: {
                        reportOnly: process.env.CSP_REPORT_ONLY === 'true',
                        reportUri: process.env.CSP_REPORT_URI || '/api/security/csp-report'
                    }
                },
                apiKeys: {
                    enabled: process.env.API_KEY_MANAGEMENT_ENABLED !== 'false',
                    keyPrefix: process.env.API_KEY_PREFIX || 'ucp_',
                    defaultScope: process.env.API_KEY_DEFAULT_SCOPE || 'read',
                    rateLimitTier: process.env.API_KEY_DEFAULT_RATE_TIER || 'standard'
                },
                privacy: {
                    enabled: process.env.PRIVACY_MANAGEMENT_ENABLED !== 'false',
                    gdprCompliance: process.env.GDPR_COMPLIANCE_ENABLED !== 'false',
                    ccpaCompliance: process.env.CCPA_COMPLIANCE_ENABLED !== 'false',
                    dataRetentionDays: parseInt(process.env.DATA_RETENTION_DAYS) || 2555, // 7 years
                    anonymizationEnabled: process.env.DATA_ANONYMIZATION_ENABLED !== 'false'
                },
                audit: {
                    enabled: process.env.AUDIT_LOGGING_ENABLED !== 'false',
                    logDirectory: process.env.AUDIT_LOG_DIRECTORY || './logs/audit',
                    maxFileSize: parseInt(process.env.AUDIT_MAX_FILE_SIZE) || 10485760, // 10MB
                    retentionDays: parseInt(process.env.AUDIT_RETENTION_DAYS) || 2555, // 7 years
                    encryptLogs: process.env.AUDIT_ENCRYPT_LOGS !== 'false',
                    realTimeAlerts: process.env.AUDIT_REAL_TIME_ALERTS === 'true',
                    complianceLevel: process.env.AUDIT_COMPLIANCE_LEVEL || 'standard'
                }
            },

            // Logging
            logging: {
                level: process.env.LOG_LEVEL || 'info',
                format: process.env.LOG_FORMAT || 'combined',
                file: {
                    enabled: process.env.LOG_FILE_ENABLED !== 'false',
                    path: process.env.LOG_FILE_PATH || './logs/app.log',
                    errorPath: process.env.LOG_ERROR_FILE_PATH || './logs/error.log',
                    maxSize: process.env.LOG_MAX_SIZE || '20m',
                    maxFiles: parseInt(process.env.LOG_MAX_FILES) || 5,
                    compress: process.env.LOG_COMPRESS === 'true'
                },
                console: {
                    colorize: process.env.LOG_COLORIZE !== 'false',
                    timestamp: process.env.LOG_TIMESTAMP !== 'false'
                }
            },

            // External APIs
            apis: {
                congress: {
                    apiKey: process.env.CONGRESS_API_KEY,
                    baseUrl: 'https://api.congress.gov/v3'
                },
                propublica: {
                    // Discontinued July 2024 - use Congress.gov API instead
                    apiKey: null,
                    baseUrl: null,
                    status: 'discontinued'
                },
                changeOrg: {
                    apiKey: process.env.CHANGEORG_API_KEY,
                    baseUrl: 'https://api.change.org/v1'
                },
                twitter: {
                    apiKey: process.env.TWITTER_API_KEY,
                    apiSecret: process.env.TWITTER_API_SECRET,
                    bearerToken: process.env.TWITTER_BEARER_TOKEN
                },
                reddit: {
                    clientId: process.env.REDDIT_CLIENT_ID,
                    clientSecret: process.env.REDDIT_CLIENT_SECRET
                }
            },

            // Monitoring
            monitoring: {
                apm: {
                    enabled: process.env.APM_ENABLED === 'true',
                    serviceName: process.env.APM_SERVICE_NAME || 'union-civic-backend',
                    environment: this.environment
                },
                metrics: {
                    enabled: process.env.METRICS_ENABLED === 'true',
                    port: parseInt(process.env.METRICS_PORT) || 9464,
                    endpoint: process.env.PROMETHEUS_ENDPOINT || '/metrics'
                },
                healthCheck: {
                    enabled: process.env.HEALTH_CHECK_ENABLED !== 'false',
                    interval: parseInt(process.env.HEALTH_CHECK_INTERVAL) || 30000
                }
            },

            // Performance
            performance: {
                compression: {
                    enabled: process.env.COMPRESSION_ENABLED !== 'false',
                    threshold: parseInt(process.env.COMPRESSION_THRESHOLD) || 1024
                },
                cache: {
                    enabled: process.env.ENABLE_CACHING !== 'false',
                    defaultTtl: parseInt(process.env.CACHE_DEFAULT_TTL) || 300
                },
                request: {
                    maxSize: process.env.MAX_REQUEST_SIZE || '10mb',
                    timeout: parseInt(process.env.REQUEST_TIMEOUT) || 30000
                }
            },

            // Feature flags
            features: {
                socialSentiment: process.env.FEATURE_SOCIAL_SENTIMENT !== 'false',
                campaignFinance: process.env.FEATURE_CAMPAIGN_FINANCE !== 'false',
                civicEngagement: process.env.FEATURE_CIVIC_ENGAGEMENT !== 'false',
                visualization3D: process.env.FEATURE_3D_VISUALIZATION !== 'false',
                realTimeUpdates: process.env.FEATURE_REAL_TIME_UPDATES !== 'false',
                advancedAnalytics: process.env.FEATURE_ADVANCED_ANALYTICS !== 'false',
                mlPredictions: process.env.FEATURE_ML_PREDICTIONS !== 'false',
                
                // Debug features (development/staging only)
                debugPanel: process.env.FEATURE_DEBUG_PANEL === 'true' && this.environment !== 'production',
                testData: process.env.FEATURE_TEST_DATA === 'true' && this.environment !== 'production'
            },

            // Cloud storage
            storage: {
                aws: {
                    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                    region: process.env.AWS_REGION || 'us-east-1',
                    s3Bucket: process.env.AWS_S3_BUCKET
                }
            },

            // Backup
            backup: {
                enabled: process.env.BACKUP_ENABLED === 'true',
                schedule: process.env.BACKUP_SCHEDULE || '0 2 * * *',
                retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS) || 30,
                s3Bucket: process.env.BACKUP_S3_BUCKET,
                encryptionKey: process.env.BACKUP_ENCRYPTION_KEY
            }
        };
    }

    loadSecrets() {
        // Load secrets from Docker secrets, Kubernetes secrets, or AWS Parameter Store
        const secretPaths = [
            '/run/secrets/jwt_secret',
            '/run/secrets/db_password',
            '/run/secrets/redis_password'
        ];

        secretPaths.forEach(secretPath => {
            try {
                const secretValue = readFileSync(secretPath, 'utf8').trim();
                const secretName = secretPath.split('/').pop();
                this.secrets.set(secretName, secretValue);
                console.log(`🔐 Loaded secret: ${secretName}`);
            } catch (error) {
                // Secret file doesn't exist - that's okay
            }
        });

        // Override config with secrets if available
        if (this.secrets.has('jwt_secret')) {
            this.config.security.jwt.secret = this.secrets.get('jwt_secret');
        }
        if (this.secrets.has('db_password')) {
            this.config.database.password = this.secrets.get('db_password');
        }
        if (this.secrets.has('redis_password')) {
            this.config.redis.password = this.secrets.get('redis_password');
        }
    }

    validateConfiguration() {
        const requiredConfig = {
            'Database password': this.config.database.password,
            'JWT secret': this.config.security.jwt.secret
        };

        const missingConfig = [];
        Object.entries(requiredConfig).forEach(([name, value]) => {
            if (!value) {
                missingConfig.push(name);
            }
        });

        if (missingConfig.length > 0) {
            console.error('❌ Missing required configuration:');
            missingConfig.forEach(config => console.error(`   - ${config}`));
            
            if (this.environment === 'production') {
                throw new Error('Missing required production configuration');
            } else {
                console.warn('⚠️ Continuing with missing configuration (development mode)');
            }
        }

        // Validate API keys for production
        if (this.environment === 'production') {
            const requiredApiKeys = ['PROPUBLICA_API_KEY'];
            const missingApiKeys = requiredApiKeys.filter(key => !process.env[key]);
            
            if (missingApiKeys.length > 0) {
                console.warn('⚠️ Missing API keys in production:', missingApiKeys.join(', '));
            }
        }

        console.log('✅ Configuration validation complete');
    }

    get(path) {
        return path.split('.').reduce((obj, key) => obj?.[key], this.config);
    }

    getSecret(name) {
        return this.secrets.get(name);
    }

    is(environment) {
        return this.environment === environment;
    }

    isProduction() {
        return this.environment === 'production';
    }

    isDevelopment() {
        return this.environment === 'development';
    }

    isStaging() {
        return this.environment === 'staging';
    }

    getConfig() {
        return { ...this.config };
    }

    // Dynamic configuration updates (for feature flags, etc.)
    updateFeatureFlag(flag, value) {
        if (this.config.features.hasOwnProperty(flag)) {
            this.config.features[flag] = value;
            console.log(`🚩 Feature flag updated: ${flag} = ${value}`);
            return true;
        }
        return false;
    }
}

// Singleton instance
const environmentManager = new EnvironmentManager();

export default environmentManager;
export { EnvironmentManager };