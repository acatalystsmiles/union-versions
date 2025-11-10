import express from 'express';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Import custom modules
import { connectDatabase, closeDatabaseConnection } from './config/database.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/logger.js';
import redisClient from './config/redis.js';
import cacheMiddleware from './middleware/cacheMiddleware.js';
import ApiCacheStrategies from './middleware/apiCacheStrategies.js';
import environmentManager from './config/environment.js';

// Import Phase 5 Security Integration
import {
    getSecurityMiddleware,
    getAPIMiddleware,
    getRouteMiddleware,
    setupHoneypots,
    getSecurityDashboard,
    performSecurityMaintenance,
    securityHealthCheck
} from './middleware/securityIntegration.js';

// Import routes
import authRoutes from './routes/auth.js';
import congressRoutes from './routes/congress.js';
import userRoutes from './routes/user.js';
import searchRoutes from './routes/search.js';
import organizationRoutes from './routes/organizations.js';
import campaignRoutes from './routes/campaigns.js';
import analyticsRoutes from './routes/analytics.js';
import legislativeRoutes from './routes/legislative.js';
import relationshipRoutes from './routes/relationships.js';
import predictiveRoutes from './routes/predictive.js';
import predictionRoutes from './routes/predictions.js';
import networkRoutes from './routes/networks.js';
import advanced3DRoutes from './routes/advanced3D.js';
import campaignFinanceRoutes from './routes/campaignFinance.js';
import streamingRoutes from './routes/streaming.js';
import syncRoutes from './routes/sync.js';
import mlPredictionRoutes from './routes/mlPredictions.js';
import politicalNetworkRoutes from './routes/politicalNetworks.js';
import civicEngagementRoutes from './routes/civicEngagement.js';
import socialSentimentRoutes from './routes/socialSentiment.js';
import phase4IntegrationRoutes from './routes/phase4Integration.js';
import realTimeStreamingService from './services/realTimeStreamingService.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Phase 5 Enhanced Security Middleware Stack
console.log('🛡️ Initializing Phase 5 Security Systems...');
const securityMiddleware = getSecurityMiddleware();
securityMiddleware.forEach(middleware => app.use(middleware));

// CORS configuration
const corsOptions = {
    origin: function (origin, callback) {
        const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:8000', 'http://127.0.0.1:8000'];
        
        // Allow requests with no origin (mobile apps, Postman, etc.)
        if (!origin) return callback(null, true);
        
        // Allow file:// protocol for local HTML files
        if (origin && origin.startsWith('file://')) {
            return callback(null, true);
        }
        
        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Phase 5 API Security Middleware
const apiMiddleware = getAPIMiddleware();
apiMiddleware.forEach(middleware => app.use('/api/', middleware));

// Compression middleware
app.use(compression());

// Request logging
app.use(morgan('combined'));
app.use(requestLogger);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
        version: process.env.npm_package_version || '1.0.0'
    });
});

// Phase 5 Security endpoints
app.use('/api/security/health', securityHealthCheck);

// Security dashboard endpoint (admin only)
app.get('/api/security/dashboard', ...getRouteMiddleware('admin'), async (req, res) => {
    try {
        const dashboard = await getSecurityDashboard();
        res.json(dashboard);
    } catch (error) {
        console.error('Security dashboard error:', error);
        res.status(500).json({ error: 'Failed to load security dashboard' });
    }
});

// Setup honeypots for bot detection
setupHoneypots(app);

// Apply advanced caching strategies to routes with Phase 5 Security
const { cacheResponse } = cacheMiddleware;

// Phase 5 Security-Enhanced API Routes
app.use('/api/auth', ...getRouteMiddleware('auth'), authRoutes);
app.use('/api/congress', ...getRouteMiddleware('public'), ApiCacheStrategies.conditionalCache(300, 900), congressRoutes);
app.use('/api/user', ...getRouteMiddleware('user'), ApiCacheStrategies.userSpecificCache(600), userRoutes);
app.use('/api/search', ...getRouteMiddleware('search'), ApiCacheStrategies.compressedCache(180), searchRoutes);
app.use('/api/organizations', ...getRouteMiddleware('public'), cacheResponse(600), organizationRoutes);
app.use('/api/campaigns', ...getRouteMiddleware('modification'), ApiCacheStrategies.taggedCache(['campaigns'], 180), campaignRoutes);
app.use('/api/analytics', ...getRouteMiddleware('public'), ApiCacheStrategies.hierarchicalCache(['analytics'], 300), analyticsRoutes);
app.use('/api/legislative', ...getRouteMiddleware('public'), cacheResponse(300), legislativeRoutes);
app.use('/api/relationships', ...getRouteMiddleware('public'), cacheResponse(600), relationshipRoutes);
app.use('/api/predictive', ...getRouteMiddleware('public'), predictiveRoutes);
app.use('/api/predictions', ...getRouteMiddleware('public'), predictionRoutes);
app.use('/api/networks', ...getRouteMiddleware('public'), cacheResponse(900), networkRoutes);
app.use('/api/visualization', ...getRouteMiddleware('public'), cacheResponse(300), advanced3DRoutes);
app.use('/api/campaign-finance', ...getRouteMiddleware('public'), cacheResponse(1800), campaignFinanceRoutes);
app.use('/api/streaming', ...getRouteMiddleware('public'), streamingRoutes);
app.use('/api/sync', ...getRouteMiddleware('admin'), syncRoutes);
app.use('/api/ml-predictions', ...getRouteMiddleware('public'), mlPredictionRoutes);
app.use('/api/political-networks', ...getRouteMiddleware('public'), cacheResponse(1800), politicalNetworkRoutes);
app.use('/api/civic', ...getRouteMiddleware('modification'), cacheResponse(120), civicEngagementRoutes);
app.use('/api/social-sentiment', ...getRouteMiddleware('public'), cacheResponse(60), socialSentimentRoutes);
app.use('/api/phase4-integration', ...getRouteMiddleware('public'), cacheResponse(300), phase4IntegrationRoutes);

// API documentation endpoint
app.get('/api', (req, res) => {
    res.json({
        message: 'Union Civic Platform API',
        version: '1.0.0',
        endpoints: {
            auth: {
                'POST /api/auth/register': 'Register a new user',
                'POST /api/auth/login': 'Login user',
                'GET /api/auth/user': 'Get current user (requires auth)',
                'POST /api/auth/refresh': 'Refresh JWT token',
                'POST /api/auth/logout': 'Logout user (requires auth)'
            },
            congress: {
                'GET /api/congress/members': 'Get all congress members',
                'GET /api/congress/members/:id': 'Get specific congress member',
                'GET /api/congress/members/:id/votes': 'Get member voting records',
                'GET /api/congress/stats': 'Get congressional statistics'
            },
            user: {
                'GET /api/user/preferences': 'Get user preferences (requires auth)',
                'PUT /api/user/preferences': 'Update user preferences (requires auth)',
                'GET /api/user/favorites': 'Get user favorites (requires auth)',
                'POST /api/user/favorites': 'Add entity to favorites (requires auth)',
                'DELETE /api/user/favorites/:id': 'Remove from favorites (requires auth)',
                'GET /api/user/alignment': 'Get political alignment (requires auth)',
                'PUT /api/user/alignment': 'Update political alignment (requires auth)'
            },
            search: {
                'GET /api/search?q=query': 'Search entities across all types',
                'GET /api/search/congress?q=query': 'Search congress members',
                'GET /api/search/organizations?q=query': 'Search organizations',
                'GET /api/search/suggestions?q=query': 'Get search suggestions',
                'GET /api/search/history': 'Get user search history (requires auth)'
            },
            organizations: {
                'GET /api/organizations': 'Get all organizations',
                'GET /api/organizations/:id': 'Get specific organization',
                'GET /api/organizations/stats': 'Get organization statistics',
                'POST /api/organizations/:id/join': 'Join organization (requires auth)',
                'POST /api/organizations/:id/leave': 'Leave organization (requires auth)'
            },
            campaigns: {
                'GET /api/campaigns': 'Get all campaigns',
                'GET /api/campaigns/:id': 'Get specific campaign',
                'GET /api/campaigns/trending': 'Get trending campaigns',
                'GET /api/campaigns/stats': 'Get campaign statistics',
                'POST /api/campaigns': 'Create campaign (requires auth)',
                'PUT /api/campaigns/:id': 'Update campaign (requires auth)',
                'DELETE /api/campaigns/:id': 'Delete campaign (requires auth)',
                'POST /api/campaigns/:id/sign': 'Sign campaign (requires auth)',
                'DELETE /api/campaigns/:id/sign': 'Remove signature (requires auth)',
                'GET /api/campaigns/:id/signatures': 'Get campaign signatures'
            },
            analytics: {
                'GET /api/analytics/dashboard': 'Get analytics dashboard overview',
                'GET /api/analytics/member/:id': 'Get voting analysis for member',
                'GET /api/analytics/compare?members=id1,id2': 'Compare voting patterns',
                'GET /api/analytics/trends?timeframe=1year': 'Get voting trends over time',
                'POST /api/analytics/predict/:id': 'Predict voting behavior',
                'GET /api/analytics/batch?members=id1,id2': 'Batch analytics for multiple members',
                'GET /api/analytics/correlation': 'Get voting correlation matrix'
            },
            legislative: {
                'GET /api/legislative/dashboard': 'Get legislative tracking dashboard',
                'GET /api/legislative/bills/search': 'Search and filter tracked bills',
                'POST /api/legislative/bills/:id/track': 'Start tracking a specific bill',
                'DELETE /api/legislative/bills/:id/track': 'Stop tracking bill (requires auth)',
                'GET /api/legislative/bills/:id': 'Get detailed bill information',
                'GET /api/legislative/bills/:id/timeline': 'Get bill status timeline',
                'GET /api/legislative/networks/sponsors': 'Analyze sponsor collaboration networks',
                'GET /api/legislative/stats': 'Get legislative statistics and trends',
                'GET /api/legislative/user/tracked': 'Get user tracked bills (requires auth)'
            },
            relationships: {
                'GET /api/relationships/dashboard': 'Get comprehensive relationship mapping dashboard',
                'GET /api/relationships/voting': 'Analyze voting relationships and patterns',
                'GET /api/relationships/committees': 'Analyze committee co-membership networks',
                'GET /api/relationships/sponsorship': 'Analyze sponsorship collaboration patterns',
                'GET /api/relationships/member/:id': 'Get network analysis for specific member',
                'GET /api/relationships/coalitions': 'Analyze political coalitions and groupings',
                'GET /api/relationships/influence': 'Get influence network and centrality analysis'
            },
            predictive: {
                'GET /api/predictive/dashboard': 'Get predictive analytics dashboard overview',
                'POST /api/predictive/vote/:id': 'Predict member voting behavior on specific bill',
                'GET /api/predictive/bill/:id/success': 'Predict bill success probability and outcomes',
                'GET /api/predictive/trends': 'Analyze and predict political trends',
                'POST /api/predictive/scenario': 'Run scenario analysis for what-if predictions',
                'POST /api/predictive/batch': 'Get batch predictions for multiple targets',
                'GET /api/predictive/models/performance': 'Get ML model performance metrics'
            },
            networks: {
                'GET /api/networks/coalitions': 'Find voting coalitions and political blocs',
                'GET /api/networks/committees': 'Analyze committee collaboration networks',
                'GET /api/networks/sponsorship': 'Build sponsorship relationship mapping',
                'GET /api/networks/influence': 'Calculate influence scores and centrality analysis',
                'GET /api/networks/member/:id': 'Get detailed network analysis for specific member',
                'GET /api/networks/alliances/hidden': 'Discover hidden political alliances',
                'GET /api/networks/visualization/3d': 'Generate 3D visualization data for networks',
                'GET /api/networks/dashboard': 'Get comprehensive network analysis dashboard'
            },
            visualization: {
                'GET /api/visualization/interactive-network': 'Generate interactive 3D network graphs',
                'GET /api/visualization/time-based-animation': 'Generate time-based voting pattern animations',
                'GET /api/visualization/geographic-overlay': 'Generate geographic voting pattern overlays',
                'GET /api/visualization/bill-journey': 'Generate interactive bill journey visualization',
                'POST /api/visualization/performance-optimize': 'Optimize visualization for large datasets',
                'GET /api/visualization/comprehensive-3d': 'Generate comprehensive 3D visualization',
                'GET /api/visualization/real-time-updates': 'Get real-time visualization updates',
                'GET /api/visualization/export-config': 'Get export configuration for 3D visualizations'
            },
            campaignFinance: {
                'POST /api/campaign-finance/sync/contributions': 'Sync campaign contribution data from APIs',
                'POST /api/campaign-finance/sync/lobbying': 'Sync lobbying data from government sources',
                'POST /api/campaign-finance/sync/pacs': 'Sync PAC data from FEC',
                'POST /api/campaign-finance/sync/all': 'Comprehensive sync of all financial data',
                'GET /api/campaign-finance/member/:id/analysis': 'Get financial analysis for specific member',
                'GET /api/campaign-finance/visualization/influence-networks': 'Get financial influence visualization',
                'GET /api/campaign-finance/dashboard': 'Get comprehensive campaign finance dashboard',
                'GET /api/campaign-finance/industry-analysis': 'Analyze industry influence patterns',
                'GET /api/campaign-finance/lobbying-network/:id': 'Get member lobbying network analysis'
            },
            streaming: {
                'GET /api/streaming/status': 'Get real-time streaming service status',
                'GET /api/streaming/stats': 'Get connection statistics and metrics',
                'POST /api/streaming/test-broadcast': 'Trigger test broadcast for development',
                'GET /api/streaming/config': 'Get streaming service configuration',
                'GET /api/streaming/feed': 'Get sample real-time data feed',
                'WebSocket /': 'Real-time WebSocket connection for live updates'
            },
            sync: {
                'POST /api/sync/propublica': 'Manually trigger ProPublica congressional data sync',
                'GET /api/sync/propublica/status': 'Get current sync status and statistics',
                'GET /api/sync/propublica/history': 'Get sync history and logs',
                'POST /api/sync/propublica/test-unicode': 'Test Unicode handling with single member'
            },
            civic: {
                'POST /api/civic/campaigns': 'Create campaign or petition (requires auth)',
                'GET /api/civic/campaigns': 'Get campaigns with optional filtering',
                'GET /api/civic/campaigns/:id': 'Get specific campaign details',
                'PUT /api/civic/campaigns/:id': 'Update campaign (creator only, requires auth)',
                'POST /api/civic/petitions/:petitionId/sign': 'Sign a petition (requires auth)',
                'POST /api/civic/favorites': 'Add entity to favorites (requires auth)',
                'GET /api/civic/favorites': 'Get user favorites (requires auth)',
                'GET /api/civic/engagement/stats': 'Get user engagement statistics (requires auth)',
                'POST /api/civic/notifications/subscribe': 'Subscribe to notifications (requires auth)',
                'GET /api/civic/notifications': 'Get notification subscriptions (requires auth)',
                'POST /api/civic/contact-representative': 'Contact representative (requires auth)',
                'GET /api/civic/contact-history': 'Get contact history (requires auth)',
                'PUT /api/civic/contact/:contactId/status': 'Update contact status (requires auth)',
                'POST /api/civic/recommendations/generate': 'Generate personalized recommendations (requires auth)',
                'GET /api/civic/recommendations': 'Get civic action recommendations (requires auth)',
                'PUT /api/civic/recommendations/:recommendationId': 'Update recommendation status (requires auth)',
                'GET /api/civic/dashboard': 'Get civic engagement dashboard',
                'PUT /api/civic/interests': 'Update user interests (requires auth)'
            },
            socialSentiment: {
                'POST /api/social-sentiment/collect': 'Collect social media posts for analysis (requires auth)',
                'GET /api/social-sentiment/representatives/:id/mentions': 'Track representative mentions',
                'GET /api/social-sentiment/representatives/:id/mention-stats': 'Get mention statistics',
                'POST /api/social-sentiment/analyze': 'Analyze sentiment of text',
                'POST /api/social-sentiment/analyze/batch': 'Batch sentiment analysis (requires auth)',
                'POST /api/social-sentiment/topics/:topic/track': 'Track topic sentiment (requires auth)',
                'GET /api/social-sentiment/topics/:topic/trends': 'Get topic sentiment trends',
                'GET /api/social-sentiment/public-opinion/:type/:id': 'Analyze public opinion',
                'GET /api/social-sentiment/public-opinion/dashboard': 'Public opinion dashboard',
                'GET /api/social-sentiment/engagement/:type/:id': 'Get social engagement metrics',
                'GET /api/social-sentiment/engagement/dashboard': 'Social engagement dashboard',
                'GET /api/social-sentiment/hashtags/:hashtag/analytics': 'Get hashtag analytics',
                'GET /api/social-sentiment/hashtags/trending': 'Get trending hashtags',
                'GET /api/social-sentiment/influencers': 'Get political influencers analytics',
                'GET /api/social-sentiment/feed/live': 'Real-time sentiment feed info',
                'GET /api/social-sentiment/feed/sample': 'Sample sentiment data feed'
            },
            phase4Integration: {
                'GET /api/phase4-integration/representatives/:id/finance-sentiment-correlation': 'Analyze finance-sentiment correlation',
                'GET /api/phase4-integration/representatives/:id/civic-finance-transparency': 'Analyze civic finance transparency',
                'GET /api/phase4-integration/civic-finance-transparency': 'System-wide civic finance transparency',
                'GET /api/phase4-integration/civic-campaigns/:id/sentiment-impact': 'Civic campaign sentiment impact',
                'GET /api/phase4-integration/representatives/:id/influence-matrix': 'Public influence correlation matrix',
                'POST /api/phase4-integration/events/track': 'Track political influence events (requires auth)',
                'GET /api/phase4-integration/events/recent': 'Get recent political influence events',
                'GET /api/phase4-integration/trending/integrated-analysis': 'Integrated trending analysis',
                'GET /api/phase4-integration/accountability/metrics': 'Public accountability metrics',
                'GET /api/phase4-integration/system/health': 'System health metrics',
                'GET /api/phase4-integration/representatives/:id/dashboard': 'Representative integration dashboard',
                'GET /api/phase4-integration/dashboard/overview': 'System-wide integration overview',
                'GET /api/phase4-integration/analytics/correlations': 'Cross-component correlation analytics',
                'GET /api/phase4-integration/analytics/predictions': 'Predictive analytics across components'
            }
        }
    });
});

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Database connection and server startup
async function startServer() {
    try {
        console.log('🚀 Starting Union Civic Platform Backend...');
        console.log(`📍 Environment: ${process.env.NODE_ENV}`);
        
        // Connect to database
        await connectDatabase();
        console.log('✅ Database connected successfully');
        
        // Connect to Redis
        try {
            await redisClient.connect();
            console.log('✅ Redis connected successfully');
        } catch (error) {
            console.warn('⚠️ Redis connection failed:', error.message);
            console.log('📝 Caching will be disabled - application will continue without cache');
        }
        
        // Start server
        const server = app.listen(PORT, () => {
            console.log(`✅ Server running on port ${PORT}`);
            console.log(`📊 API Documentation: http://localhost:${PORT}/api`);
            console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
            console.log('');
            console.log('🎯 Ready to serve Union Civic Platform API requests!');
        });
        
        // Initialize WebSocket streaming service
        try {
            realTimeStreamingService.initialize(server);
            console.log(`🔴 WebSocket streaming service active on port ${PORT}`);
            console.log(`📡 Real-time updates: ws://localhost:${PORT}`);
        } catch (wsError) {
            console.warn('⚠️ WebSocket service failed to initialize:', wsError.message);
            console.log('📡 Streaming endpoints still available via REST API');
        }
        
        // Warm critical cache paths for performance
        try {
            const criticalPaths = [
                { path: '/api/congress/members', priority: 1, ttl: 600 },
                { path: '/api/analytics/dashboard', priority: 1, ttl: 300 },
                { path: '/api/networks/dashboard', priority: 2, ttl: 900 },
                { path: '/api/phase4-integration/dashboard/overview', priority: 2, ttl: 300 }
            ];
            
            await ApiCacheStrategies.warmCriticalPaths(criticalPaths);
            console.log('🔥 Critical cache paths warmed for optimal performance');
        } catch (error) {
            console.warn('⚠️ Cache warming failed (continuing without):', error.message);
        }

        // Initialize Phase 5 security maintenance
        try {
            await performSecurityMaintenance();
            console.log('🛡️ Security maintenance initialized');
            
            // Schedule periodic security maintenance (daily at 2 AM)
            setInterval(async () => {
                try {
                    await performSecurityMaintenance();
                    console.log('🧹 Daily security maintenance completed');
                } catch (error) {
                    console.error('Security maintenance error:', error);
                }
            }, 24 * 60 * 60 * 1000);
        } catch (error) {
            console.warn('⚠️ Security maintenance initialization failed:', error.message);
        }
        
        // Graceful shutdown
        process.on('SIGTERM', async () => {
            console.log('🔄 SIGTERM received, shutting down gracefully...');
            
            server.close(async () => {
                console.log('✅ HTTP server closed');
                
                // Shutdown streaming service
                try {
                    await realTimeStreamingService.shutdown();
                } catch (error) {
                    console.warn('⚠️ Error shutting down streaming service:', error.message);
                }
                
                // Disconnect Redis
                try {
                    await redisClient.disconnect();
                } catch (error) {
                    console.warn('⚠️ Redis disconnect error:', error.message);
                }
                
                await closeDatabaseConnection();
                console.log('✅ Database connection closed');
                process.exit(0);
            });
        });
        
        process.on('SIGINT', async () => {
            console.log('🔄 SIGINT received, shutting down gracefully...');
            
            server.close(async () => {
                console.log('✅ HTTP server closed');
                
                // Shutdown streaming service
                try {
                    await realTimeStreamingService.shutdown();
                } catch (error) {
                    console.warn('⚠️ Error shutting down streaming service:', error.message);
                }
                
                // Disconnect Redis
                try {
                    await redisClient.disconnect();
                } catch (error) {
                    console.warn('⚠️ Redis disconnect error:', error.message);
                }
                
                await closeDatabaseConnection();
                console.log('✅ Database connection closed');
                process.exit(0);
            });
        });
        
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Start the server
startServer();