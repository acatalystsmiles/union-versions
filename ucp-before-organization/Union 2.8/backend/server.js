/**
 * Union v2.8 Backend Server
 *
 * Express server providing congressional representative data
 * Integrates with ProPublica Congress API and serves Union frontend
 */

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const winston = require('winston');

// Internal modules
const config = require('./config/environment');
const { router: apiRoutes, setPerformanceMonitor } = require('./routes/api');
const { createLogger } = require('./middleware/logger');
const { errorHandler, notFoundHandler } = require('./middleware/error-handler');
const PerformanceMonitor = require('./middleware/performance-monitor');
const { webSocketService } = require('./services/websocket-service');
const { performanceAnalytics } = require('./services/analytics-service');

// Validate configuration
try {
  config.validate();
} catch (error) {
  console.error('❌ Configuration validation failed:', error.message);
  process.exit(1);
}

// Initialize Express app
const app = express();

// Create logger
const logger = createLogger();

// Initialize performance monitor
const performanceMonitor = new PerformanceMonitor();
setPerformanceMonitor(performanceMonitor);

// Trust proxy for accurate IP addresses (important for rate limiting)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet(config.security.helmet));

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, postman, etc.)
    if (!origin) return callback(null, true);

    if (config.isDevelopment()) {
      return callback(null, true);
    }

    const allowedOrigins = Array.isArray(config.security.corsOrigin)
      ? config.security.corsOrigin
      : [config.security.corsOrigin];

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// Compression middleware
app.use(compression());

// Performance monitoring middleware
app.use(performanceMonitor.middleware());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimiting.windowMs,
  max: config.rateLimiting.max,
  standardHeaders: config.rateLimiting.standardHeaders,
  legacyHeaders: config.rateLimiting.legacyHeaders,
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil(config.rateLimiting.windowMs / 1000)
  },
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path
    });

    res.status(429).json({
      error: 'Too many requests from this IP, please try again later.',
      retryAfter: Math.ceil(config.rateLimiting.windowMs / 1000)
    });
  }
});

app.use('/api/', limiter);

// Request logging middleware with analytics integration
app.use((req, res, next) => {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;

    // Log request
    logger.info('Request completed', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Record analytics for API requests
    if (req.path.startsWith('/api/')) {
      performanceAnalytics.recordRequest(
        req.path,
        req.method,
        res.statusCode,
        duration,
        {
          ip: req.ip,
          userAgent: req.get('User-Agent')
        }
      );
    }
  });

  next();
});

// Health check endpoint (before rate limiting)
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '2.8.0',
    environment: config.server.env,
    uptime: Math.floor(process.uptime())
  });
});

// API routes
app.use('/api', apiRoutes);

// Serve static frontend files in production
if (config.isProduction()) {
  const frontendPath = path.join(__dirname, config.frontend.buildPath);
  app.use(express.static(frontendPath));

  // Serve Union v2.8 frontend for all non-API routes
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
} else {
  // Development: Serve static files from public folder
  app.use(express.static(path.join(__dirname, 'public')));

  // Development: Serve Union v2.8 HTML directly for root
  app.get('/', (req, res) => {
    const indexPath = path.join(__dirname, 'public', 'index.html');
    res.sendFile(indexPath);
  });
}

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

// Create HTTP server for WebSocket support
const server = http.createServer(app);

// Initialize WebSocket service
const io = webSocketService.initialize(server);

// Server startup
server.listen(config.server.port, config.server.host, () => {
  logger.info(`🚀 Union v2.8 Backend Server started`, {
    port: config.server.port,
    host: config.server.host,
    environment: config.server.env,
    apiBaseUrl: config.getApiBaseUrl(),
    mockDataEnabled: config.development.enableMockData,
    webSocketEnabled: true
  });

  if (config.isDevelopment()) {
    console.log(`\n🌟 Union v2.8 Development Server Running!`);
    console.log(`📍 Frontend: http://${config.server.host}:${config.server.port}`);
    console.log(`🔌 API: ${config.getApiBaseUrl()}`);
    console.log(`❤️  Health Check: http://${config.server.host}:${config.server.port}/health`);
    console.log(`📊 Mock Data: ${config.development.enableMockData ? 'Enabled' : 'Disabled'}`);
    console.log(`🔄 WebSocket: Real-time monitoring enabled`);
    console.log('');
  }
});

// Graceful shutdown handling
const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}, starting graceful shutdown`);

  // Stop WebSocket service first
  webSocketService.stop();

  server.close((err) => {
    if (err) {
      logger.error('Error during server shutdown:', err);
      process.exit(1);
    }

    logger.info('Server shut down successfully');
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown due to timeout');
    process.exit(1);
  }, 10000);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at Promise:', { reason, promise });
  process.exit(1);
});

module.exports = app;