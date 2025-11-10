/**
 * Union v2.8 Backend - Logging Middleware
 *
 * Winston-based logging configuration with file and console output
 * Provides structured logging for development and production environments
 */

const winston = require('winston');
const path = require('path');
const fs = require('fs');
const config = require('../config/environment');

// Ensure logs directory exists
const logsDir = path.dirname(config.logging.file);
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss'
  }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let metaStr = '';
    if (Object.keys(meta).length > 0) {
      metaStr = ` ${JSON.stringify(meta, null, 0)}`;
    }
    return `${timestamp} [${level}] ${message}${metaStr}`;
  })
);

// Create logger instance
function createLogger() {
  const logger = winston.createLogger({
    level: config.logging.level,
    format: logFormat,
    defaultMeta: {
      service: 'union-v2.8-backend',
      version: '2.8.0',
      environment: config.server.env
    },
    transports: [
      // File transport for all environments
      new winston.transports.File({
        filename: config.logging.file,
        maxsize: config.logging.maxSize,
        maxFiles: config.logging.maxFiles,
        tailable: true
      }),

      // Error-only file
      new winston.transports.File({
        filename: path.join(logsDir, 'error.log'),
        level: 'error',
        maxsize: config.logging.maxSize,
        maxFiles: config.logging.maxFiles
      })
    ],

    // Handle uncaught exceptions and rejections
    exceptionHandlers: [
      new winston.transports.File({
        filename: path.join(logsDir, 'exceptions.log')
      })
    ],

    rejectionHandlers: [
      new winston.transports.File({
        filename: path.join(logsDir, 'rejections.log')
      })
    ]
  });

  // Add console transport in development and test
  if (config.isDevelopment() || config.isTest()) {
    logger.add(new winston.transports.Console({
      format: consoleFormat,
      level: config.isDevelopment() ? 'debug' : 'error'
    }));
  }

  // Add request logging helper methods
  logger.logRequest = (req, res, next) => {
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const logLevel = res.statusCode >= 400 ? 'warn' : 'info';

      logger.log(logLevel, 'HTTP Request', {
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        referer: req.get('Referer') || 'none'
      });
    });

    next();
  };

  // API-specific logging methods
  logger.logApiCall = (apiName, method, url, statusCode, duration, metadata = {}) => {
    logger.info('External API Call', {
      api: apiName,
      method,
      url: url.replace(/api_key=[^&]+/, 'api_key=***'), // Hide API keys in logs
      status: statusCode,
      duration: `${duration}ms`,
      ...metadata
    });
  };

  logger.logCacheOperation = (operation, key, hit = null, ttl = null) => {
    logger.debug('Cache Operation', {
      operation,
      key: key.substring(0, 50), // Truncate long cache keys
      hit: hit !== null ? (hit ? 'HIT' : 'MISS') : undefined,
      ttl: ttl ? `${ttl}s` : undefined
    });
  };

  logger.logSecurityEvent = (event, details = {}) => {
    logger.warn('Security Event', {
      event,
      timestamp: new Date().toISOString(),
      ...details
    });
  };

  return logger;
}

// Error logging middleware
function errorLogger(err, req, res, next) {
  const logger = createLogger();

  logger.error('Application Error', {
    error: {
      message: err.message,
      stack: err.stack,
      name: err.name
    },
    request: {
      method: req.method,
      url: req.originalUrl,
      headers: req.headers,
      body: req.body,
      ip: req.ip
    },
    timestamp: new Date().toISOString()
  });

  next(err);
}

module.exports = {
  createLogger,
  errorLogger
};