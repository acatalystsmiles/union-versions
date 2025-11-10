/**
 * Union v2.8 Backend - Environment Configuration
 *
 * Centralized configuration management for all environments
 * Supports development, testing, and production configurations
 */

require('dotenv').config();

const config = {
  // Server Configuration
  server: {
    port: parseInt(process.env.PORT, 10) || 3000,
    host: process.env.HOST || 'localhost',
    env: process.env.NODE_ENV || 'development'
  },

  // Frontend Configuration
  frontend: {
    url: process.env.FRONTEND_URL || 'http://localhost:3000',
    buildPath: process.env.FRONTEND_BUILD_PATH || '../frontend'
  },

  // Congressional API Configuration
  congressional: {
    // Congress.gov API (Library of Congress)
    congressGovApiKey: process.env.CONGRESS_GOV_API_KEY,
    congressGovBaseUrl: process.env.CONGRESS_GOV_BASE_URL || 'https://api.congress.gov/v3',

    // Google Civic Information API (deprecated)
    googleCivicApiKey: process.env.GOOGLE_CIVIC_API_KEY,
    googleCivicBaseUrl: process.env.GOOGLE_CIVIC_BASE_URL || 'https://www.googleapis.com/civicinfo/v2',

    // Geocodio API (primary ZIP code to district mapping)
    geocodioApiKey: process.env.GEOCODIO_API_KEY,
    geocodioBaseUrl: process.env.GEOCODIO_BASE_URL || 'https://api.geocod.io/v1.7',

    // ProPublica APIs
    propublicaApiKey: process.env.PROPUBLICA_API_KEY, // Congress API discontinued
    propublicaCampaignFinanceApiKey: process.env.PROPUBLICA_CAMPAIGN_FINANCE_API_KEY,
    propublicaBaseUrl: process.env.PROPUBLICA_BASE_URL || 'https://api.propublica.org/congress/v1',
    propublicaCampaignFinanceBaseUrl: process.env.PROPUBLICA_CAMPAIGN_FINANCE_BASE_URL || 'https://api.propublica.org/campaign-finance/v1',

    rateLimit: parseInt(process.env.API_RATE_LIMIT, 10) || 100,
    rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW, 10) || 3600000, // 1 hour
    timeout: parseInt(process.env.API_TIMEOUT, 10) || 5000 // 5 seconds
  },

  // Cache Configuration
  cache: {
    ttl: parseInt(process.env.CACHE_TTL, 10) || 86400, // 24 hours
    checkPeriod: parseInt(process.env.CACHE_CHECK_PERIOD, 10) || 600, // 10 minutes
    redisUrl: process.env.REDIS_URL,
    useRedis: process.env.USE_REDIS === 'true'
  },

  // Security Configuration
  security: {
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    sessionSecret: process.env.SESSION_SECRET || 'union-v2.8-dev-secret',
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "https:", "blob:"],
          scriptSrc: ["'self'", "'unsafe-inline'"]
        }
      }
    }
  },

  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/union-v2.8.log',
    maxFiles: parseInt(process.env.LOG_MAX_FILES, 10) || 5,
    maxSize: process.env.LOG_MAX_SIZE || '10m'
  },

  // Development Options
  development: {
    enableMockData: process.env.ENABLE_MOCK_DATA === 'true',
    debugMode: process.env.DEBUG_MODE === 'true',
    verboseLogging: process.env.VERBOSE_LOGGING === 'true'
  },

  // Rate Limiting Configuration
  rateLimiting: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW, 10) || 900000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false
  }
};

// Environment-specific overrides
switch (config.server.env) {
  case 'development':
    config.logging.level = 'debug';
    // Only enable mock data if explicitly set in .env, otherwise use real APIs
    config.development.enableMockData = process.env.ENABLE_MOCK_DATA === 'true';
    config.development.debugMode = true;
    break;

  case 'test':
    config.server.port = 0; // Use random port for tests
    config.logging.level = 'error';
    config.development.enableMockData = true;
    config.cache.ttl = 60; // Short cache for tests
    break;

  case 'production':
    config.development.enableMockData = false;
    config.development.debugMode = false;
    config.logging.level = 'warn';
    config.security.corsOrigin = process.env.CORS_ORIGIN || 'https://union.gov';
    break;
}

// Validation
function validateConfig() {
  const required = [];

  if (config.server.env === 'production' && !config.congressional.propublicaApiKey) {
    required.push('PROPUBLICA_API_KEY');
  }

  if (required.length > 0) {
    throw new Error(`Missing required environment variables: ${required.join(', ')}`);
  }

  // Validate port range
  if (config.server.port < 1 || config.server.port > 65535) {
    throw new Error(`Invalid port: ${config.server.port}`);
  }
}

// Export configuration with validation
module.exports = {
  ...config,
  validate: validateConfig,

  // Helper methods
  isDevelopment: () => config.server.env === 'development',
  isProduction: () => config.server.env === 'production',
  isTest: () => config.server.env === 'test',

  // Get environment-appropriate API base URL
  getApiBaseUrl: () => {
    const protocol = config.server.env === 'production' ? 'https' : 'http';
    return `${protocol}://${config.server.host}:${config.server.port}/api`;
  }
};