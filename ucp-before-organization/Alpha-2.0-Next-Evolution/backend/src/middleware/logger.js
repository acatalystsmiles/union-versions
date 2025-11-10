import fs from 'fs';
import path from 'path';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Log levels
const LOG_LEVELS = {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    DEBUG: 3
};

const currentLogLevel = LOG_LEVELS[process.env.LOG_LEVEL?.toUpperCase()] ?? LOG_LEVELS.INFO;

// Color codes for console output
const colors = {
    error: '\x1b[31m', // Red
    warn: '\x1b[33m',  // Yellow
    info: '\x1b[36m',  // Cyan
    debug: '\x1b[35m', // Magenta
    reset: '\x1b[0m'   // Reset
};

// Format timestamp
const formatTimestamp = () => {
    return new Date().toISOString();
};

// Write to log file
const writeToLogFile = (level, message, meta = {}) => {
    const logFilePath = process.env.LOG_FILE_PATH || path.join(logsDir, 'app.log');
    
    const logEntry = {
        timestamp: formatTimestamp(),
        level: level.toUpperCase(),
        message,
        ...meta
    };
    
    const logLine = JSON.stringify(logEntry) + '\n';
    
    fs.appendFile(logFilePath, logLine, (err) => {
        if (err) {
            console.error('Failed to write to log file:', err);
        }
    });
};

// Console logger with colors
const consoleLog = (level, message, meta = {}) => {
    if (LOG_LEVELS[level.toUpperCase()] > currentLogLevel) {
        return;
    }
    
    const color = colors[level] || colors.reset;
    const timestamp = formatTimestamp();
    const metaStr = Object.keys(meta).length > 0 ? JSON.stringify(meta) : '';
    
    console.log(`${color}[${timestamp}] ${level.toUpperCase()}: ${message}${colors.reset}${metaStr ? ' ' + metaStr : ''}`);
};

// Main logger function
export const logger = {
    error: (message, meta = {}) => {
        consoleLog('error', message, meta);
        writeToLogFile('error', message, meta);
    },
    
    warn: (message, meta = {}) => {
        consoleLog('warn', message, meta);
        writeToLogFile('warn', message, meta);
    },
    
    info: (message, meta = {}) => {
        consoleLog('info', message, meta);
        writeToLogFile('info', message, meta);
    },
    
    debug: (message, meta = {}) => {
        consoleLog('debug', message, meta);
        writeToLogFile('debug', message, meta);
    }
};

// Request logging middleware
export const requestLogger = (req, res, next) => {
    const start = Date.now();
    const originalSend = res.send;
    
    // Store request details
    const requestInfo = {
        method: req.method,
        url: req.originalUrl,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        contentType: req.get('Content-Type'),
        contentLength: req.get('Content-Length'),
        referer: req.get('Referer')
    };
    
    // Override res.send to capture response
    res.send = function(body) {
        const duration = Date.now() - start;
        const responseSize = Buffer.byteLength(body);
        
        // Log the request
        const logLevel = res.statusCode >= 400 ? 'warn' : 'info';
        const message = `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`;
        
        const meta = {
            ...requestInfo,
            statusCode: res.statusCode,
            responseTime: duration,
            responseSize,
            success: res.statusCode < 400
        };
        
        logger[logLevel](message, meta);
        
        // Call original send
        originalSend.call(this, body);
    };
    
    next();
};

// Performance monitoring middleware
export const performanceMonitor = (req, res, next) => {
    req.startTime = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - req.startTime;
        
        // Log slow requests (over 1 second)
        if (duration > 1000) {
            logger.warn('Slow request detected', {
                method: req.method,
                url: req.originalUrl,
                duration,
                statusCode: res.statusCode
            });
        }
        
        // Log very slow requests (over 5 seconds) as errors
        if (duration > 5000) {
            logger.error('Very slow request detected', {
                method: req.method,
                url: req.originalUrl,
                duration,
                statusCode: res.statusCode,
                userAgent: req.get('User-Agent'),
                ip: req.ip
            });
        }
    });
    
    next();
};

// Security event logger
export const securityLogger = {
    loginAttempt: (success, email, ip, userAgent) => {
        logger.info(`Login attempt ${success ? 'successful' : 'failed'}`, {
            event: 'login_attempt',
            success,
            email,
            ip,
            userAgent
        });
    },
    
    rateLimitExceeded: (ip, endpoint) => {
        logger.warn('Rate limit exceeded', {
            event: 'rate_limit_exceeded',
            ip,
            endpoint
        });
    },
    
    suspiciousActivity: (activity, details) => {
        logger.error('Suspicious activity detected', {
            event: 'suspicious_activity',
            activity,
            ...details
        });
    }
};

export default {
    logger,
    requestLogger,
    performanceMonitor,
    securityLogger
};