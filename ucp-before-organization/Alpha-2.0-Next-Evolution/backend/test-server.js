import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.set('trust proxy', 1);

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
            scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"]
        }
    },
    crossOriginEmbedderPolicy: false
}));

const corsOptions = {
    origin: function (origin, callback) {
        // Allow all origins in test mode for integration testing
        if (process.env.NODE_ENV !== 'production') {
            return callback(null, true);
        }
        
        const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
        if (!origin) return callback(null, true);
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

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: 900
    },
    standardHeaders: true,
    legacyHeaders: false
});

app.use('/api/', limiter);
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Mock health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
        version: process.env.npm_package_version || '1.0.0',
        database: 'mocked'
    });
});

// Mock API endpoints for testing
app.get('/api', (req, res) => {
    res.json({
        message: 'Union Civic Platform API - Test Mode',
        version: '1.0.0',
        mode: 'integration-test',
        database: 'mocked',
        endpoints: {
            auth: {
                'POST /api/auth/register': 'Register a new user',
                'POST /api/auth/login': 'Login user',
                'GET /api/auth/user': 'Get current user (requires auth)'
            },
            congress: {
                'GET /api/congress/members': 'Get all congress members',
                'GET /api/congress/members/:id': 'Get specific congress member',
                'GET /api/congress/stats': 'Get congressional statistics'
            },
            user: {
                'GET /api/user/preferences': 'Get user preferences (requires auth)',
                'PUT /api/user/preferences': 'Update user preferences (requires auth)'
            },
            search: {
                'GET /api/search?q=query': 'Search entities across all types',
                'GET /api/search/congress?q=query': 'Search congress members'
            },
            organizations: {
                'GET /api/organizations': 'Get all organizations',
                'GET /api/organizations/:id': 'Get specific organization'
            },
            campaigns: {
                'GET /api/campaigns': 'Get all campaigns',
                'GET /api/campaigns/:id': 'Get specific campaign'
            },
            analytics: {
                'GET /api/analytics/dashboard': 'Get analytics dashboard overview',
                'GET /api/analytics/member/:id': 'Get voting analysis for member'
            },
            legislative: {
                'GET /api/legislative/dashboard': 'Get legislative tracking dashboard'
            },
            relationships: {
                'GET /api/relationships/dashboard': 'Get comprehensive relationship mapping dashboard'
            },
            predictive: {
                'GET /api/predictive/dashboard': 'Get predictive analytics dashboard overview'
            },
            streaming: {
                'GET /api/streaming/status': 'Get real-time streaming service status',
                'GET /api/streaming/stats': 'Get connection statistics and metrics'
            }
        }
    });
});

// Mock Congress API endpoints
app.get('/api/congress/members', (req, res) => {
    res.json({
        success: true,
        data: {
            members: [
                {
                    id: 1,
                    name: 'Test Member 1',
                    state: 'CA',
                    party: 'D',
                    chamber: 'house'
                },
                {
                    id: 2,
                    name: 'Test Member 2',
                    state: 'TX',
                    party: 'R',
                    chamber: 'senate'
                }
            ],
            total: 2,
            page: 1,
            limit: 50
        }
    });
});

app.get('/api/congress/members/:id', (req, res) => {
    const { id } = req.params;
    const numericId = parseInt(id);
    res.json({
        success: true,
        data: {
            member: {
                id: numericId,
                name: `Test Member ${id}`,
                state: 'CA',
                party: 'D',
                chamber: 'house',
                voting_score: 0.75,
                recent_votes: 156
            }
        }
    });
});

app.get('/api/congress/members/:id/votes', (req, res) => {
    const { id } = req.params;
    const limit = parseInt(req.query.limit) || 20;
    const mockVotes = [];
    
    for (let i = 0; i < limit; i++) {
        mockVotes.push({
            vote_id: `vote_${id}_${i + 1}`,
            bill: {
                number: `HR${Math.floor(Math.random() * 9999) + 1}`,
                title: `Sample Bill ${i + 1}`,
                subject: ['Healthcare', 'Defense', 'Education', 'Environment'][i % 4]
            },
            position: ['Yes', 'No', 'Present'][i % 3],
            vote_date: new Date(Date.now() - (i * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
            vote_result: ['Passed', 'Failed'][i % 2],
            party_position: ['Yes', 'No'][i % 2]
        });
    }
    
    res.json({
        success: true,
        data: {
            member_id: id,
            votes: mockVotes,
            total_votes: mockVotes.length,
            party_loyalty_score: 0.82,
            voting_frequency: 0.94
        }
    });
});

app.get('/api/congress/stats', (req, res) => {
    res.json({
        success: true,
        data: {
            total_members: 535,
            house_members: 435,
            senate_members: 100,
            parties: { D: 220, R: 213, I: 2 },
            integration_status: 'active',
            last_updated: new Date().toISOString()
        }
    });
});

// Mock Analytics API endpoints
app.get('/api/analytics/dashboard', (req, res) => {
    res.json({
        success: true,
        data: {
            total_votes_analyzed: 15420,
            active_members: 535,
            prediction_accuracy: 0.847,
            last_analysis: new Date().toISOString(),
            status: 'operational'
        }
    });
});

app.get('/api/analytics/member/:id', (req, res) => {
    const { id } = req.params;
    res.json({
        success: true,
        data: {
            member_id: id,
            voting_score: 0.75,
            party_loyalty: 0.82,
            bipartisan_index: 0.34,
            recent_votes: 156,
            alignment_score: 0.67
        }
    });
});

// Mock Legislative API endpoints
app.get('/api/legislative/dashboard', (req, res) => {
    res.json({
        success: true,
        data: {
            bills_tracked: 2840,
            active_bills: 1205,
            passed_bills: 847,
            failed_bills: 788,
            tracking_accuracy: 0.923,
            last_update: new Date().toISOString()
        }
    });
});

// Mock Relationships API endpoints
app.get('/api/relationships/dashboard', (req, res) => {
    res.json({
        success: true,
        data: {
            network_nodes: 535,
            relationship_edges: 12847,
            coalition_clusters: 8,
            influence_metrics_active: true,
            last_analysis: new Date().toISOString()
        }
    });
});

// Mock Predictive API endpoints
app.get('/api/predictive/dashboard', (req, res) => {
    res.json({
        success: true,
        data: {
            models_active: 4,
            prediction_accuracy: 0.847,
            predictions_made: 3420,
            confidence_threshold: 0.75,
            last_training: new Date().toISOString()
        }
    });
});

// Mock Streaming API endpoints
app.get('/api/streaming/status', (req, res) => {
    res.json({
        success: true,
        data: {
            streaming_service: {
                status: 'active',
                active_connections: 0,
                total_connections: 0,
                uptime: 3600000,
                last_broadcast: new Date().toISOString(),
                websocket_enabled: true
            }
        }
    });
});

app.get('/api/streaming/stats', (req, res) => {
    res.json({
        success: true,
        data: {
            active_connections: 0,
            total_messages_sent: 0,
            avg_response_time: 45,
            error_rate: 0.001,
            peak_connections: 0
        }
    });
});

app.get('/api/streaming/config', (req, res) => {
    res.json({
        success: true,
        data: {
            websocket_enabled: true,
            max_connections: 1000,
            heartbeat_interval: 30000,
            connection_timeout: 60000,
            supported_events: ['voting_updates', 'bill_status', 'member_updates']
        }
    });
});

app.get('/api/streaming/feed', (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    const mockFeedData = [];
    
    for (let i = 0; i < limit; i++) {
        mockFeedData.push({
            id: `feed_${Date.now()}_${i}`,
            type: ['voting_update', 'bill_status', 'member_update'][i % 3],
            title: `Sample Feed Item ${i + 1}`,
            data: {
                member_id: Math.floor(Math.random() * 535) + 1,
                bill_id: `HR${Math.floor(Math.random() * 9999) + 1}`,
                status: ['passed', 'failed', 'pending'][i % 3],
                vote_result: Math.random() > 0.5 ? 'yea' : 'nay'
            },
            timestamp: new Date(Date.now() - (i * 60000)).toISOString()
        });
    }
    
    res.json({
        success: true,
        data: {
            real_time_feed: {
                items: mockFeedData,
                total: mockFeedData.length,
                limit: limit,
                timestamp: new Date().toISOString()
            }
        }
    });
});

// Mock Search API endpoints
app.get('/api/search', (req, res) => {
    const query = req.query.q || '';
    const limit = parseInt(req.query.limit) || 10;
    
    if (!query) {
        return res.status(400).json({
            success: false,
            error: { message: 'Query parameter "q" is required' }
        });
    }
    
    const mockResults = [];
    for (let i = 0; i < Math.min(limit, 5); i++) {
        mockResults.push({
            id: `result_${i + 1}`,
            type: ['member', 'bill', 'organization'][i % 3],
            title: `${query} - Result ${i + 1}`,
            description: `Mock search result for "${query}"`,
            relevance_score: 1 - (i * 0.1),
            url: `/api/${['congress/members', 'legislative/bills', 'organizations'][i % 3]}/${i + 1}`
        });
    }
    
    res.json({
        success: true,
        data: {
            query: query,
            results: mockResults,
            total: mockResults.length,
            search_time_ms: Math.floor(Math.random() * 100) + 10
        }
    });
});

app.get('/api/search/congress', (req, res) => {
    const query = req.query.q || '';
    const mockMembers = [];
    
    for (let i = 0; i < 3; i++) {
        mockMembers.push({
            id: i + 1,
            name: `${query} Member ${i + 1}`,
            state: ['CA', 'TX', 'NY'][i],
            party: ['D', 'R', 'I'][i],
            chamber: ['house', 'senate'][i % 2],
            relevance_score: 1 - (i * 0.2)
        });
    }
    
    res.json({
        success: true,
        data: {
            query: query,
            members: mockMembers,
            total: mockMembers.length
        }
    });
});

app.get('/api/search/organizations', (req, res) => {
    const query = req.query.q || '';
    const mockOrgs = [];
    
    for (let i = 0; i < 3; i++) {
        mockOrgs.push({
            id: i + 1,
            name: `${query} Organization ${i + 1}`,
            type: ['advocacy', 'political', 'nonprofit'][i],
            description: `Mock organization matching "${query}"`,
            member_count: Math.floor(Math.random() * 10000) + 100
        });
    }
    
    res.json({
        success: true,
        data: {
            query: query,
            organizations: mockOrgs,
            total: mockOrgs.length
        }
    });
});

app.get('/api/search/suggestions', (req, res) => {
    const query = req.query.q || '';
    const suggestions = [
        `${query} voting records`,
        `${query} legislation`,
        `${query} committee assignments`,
        `${query} campaign finance`,
        `${query} recent activity`
    ].slice(0, 5);
    
    res.json({
        success: true,
        data: {
            query: query,
            suggestions: suggestions
        }
    });
});

app.get('/api/search/history', (req, res) => {
    const mockHistory = [
        { query: 'healthcare', timestamp: new Date(Date.now() - 3600000).toISOString() },
        { query: 'climate change', timestamp: new Date(Date.now() - 7200000).toISOString() },
        { query: 'defense spending', timestamp: new Date(Date.now() - 86400000).toISOString() }
    ];
    
    res.json({
        success: true,
        data: {
            search_history: mockHistory,
            total: mockHistory.length
        }
    });
});

// Mock User API endpoints
app.get('/api/user/preferences', (req, res) => {
    res.json({
        success: true,
        data: {
            notifications: true,
            email_updates: false,
            theme: 'light',
            default_view: 'dashboard',
            tracked_topics: ['healthcare', 'environment', 'economy']
        }
    });
});

app.put('/api/user/preferences', (req, res) => {
    res.json({
        success: true,
        message: 'Preferences updated successfully',
        data: req.body
    });
});

app.get('/api/user/favorites', (req, res) => {
    const mockFavorites = [
        { id: 1, type: 'member', name: 'Senator Smith', added: new Date().toISOString() },
        { id: 2, type: 'bill', name: 'HR 1234 - Healthcare Act', added: new Date().toISOString() }
    ];
    
    res.json({
        success: true,
        data: {
            favorites: mockFavorites,
            total: mockFavorites.length
        }
    });
});

// Mock Organizations API endpoints
app.get('/api/organizations', (req, res) => {
    const mockOrgs = [];
    for (let i = 0; i < 10; i++) {
        mockOrgs.push({
            id: i + 1,
            name: `Organization ${i + 1}`,
            type: ['advocacy', 'political', 'nonprofit'][i % 3],
            member_count: Math.floor(Math.random() * 5000) + 100,
            founded: 2000 + (i % 20)
        });
    }
    
    res.json({
        success: true,
        data: {
            organizations: mockOrgs,
            total: mockOrgs.length
        }
    });
});

app.get('/api/organizations/:id', (req, res) => {
    const { id } = req.params;
    res.json({
        success: true,
        data: {
            organization: {
                id: id,
                name: `Organization ${id}`,
                type: 'advocacy',
                description: `Detailed information about organization ${id}`,
                member_count: 2500,
                founded: 2010,
                website: `https://org${id}.example.com`
            }
        }
    });
});

// Mock Campaigns API endpoints
app.get('/api/campaigns', (req, res) => {
    const mockCampaigns = [];
    for (let i = 0; i < 8; i++) {
        mockCampaigns.push({
            id: i + 1,
            title: `Campaign ${i + 1}`,
            description: `Mock campaign description ${i + 1}`,
            signatures: Math.floor(Math.random() * 10000) + 500,
            target: 15000,
            status: ['active', 'completed', 'pending'][i % 3],
            created: new Date(Date.now() - (i * 7 * 24 * 60 * 60 * 1000)).toISOString()
        });
    }
    
    res.json({
        success: true,
        data: {
            campaigns: mockCampaigns,
            total: mockCampaigns.length
        }
    });
});

app.get('/api/campaigns/:id', (req, res) => {
    const { id } = req.params;
    res.json({
        success: true,
        data: {
            campaign: {
                id: id,
                title: `Campaign ${id}`,
                description: `Detailed description of campaign ${id}`,
                signatures: 7500,
                target: 15000,
                status: 'active',
                created: new Date().toISOString()
            }
        }
    });
});

// Mock test broadcast endpoint
app.post('/api/streaming/test-broadcast', (req, res) => {
    res.json({
        success: true,
        message: 'Test broadcast triggered successfully',
        broadcast_id: `test_${Date.now()}`,
        timestamp: new Date().toISOString()
    });
});

// Missing Phase 2 - Authentication endpoints
app.post('/api/auth/register', (req, res) => {
    res.status(201).json({
        success: true,
        data: {
            message: 'User registration endpoint (database required for full functionality)',
            user: { id: Date.now(), username: req.body?.username || 'testuser' }
        }
    });
});

app.post('/api/auth/login', (req, res) => {
    res.status(401).json({
        success: false,
        error: { message: 'Authentication endpoint (database required for full functionality)' }
    });
});

app.get('/api/user/profile', (req, res) => {
    res.status(401).json({
        success: false,
        error: { message: 'Protected endpoint (authentication required)' }
    });
});

app.get('/api/user/preferences', (req, res) => {
    res.status(401).json({
        success: false,
        error: { message: 'Protected endpoint (authentication required)' }
    });
});

// Missing Phase 3 - Data sync and legislative endpoints
app.get('/api/congress/sync/status', (req, res) => {
    res.json({
        success: true,
        data: {
            sync_status: {
                last_sync: new Date().toISOString(),
                status: 'active',
                total_members: 535,
                synced_members: 535,
                sync_progress: 100,
                api_status: 'ready'
            }
        }
    });
});

app.get('/api/legislative/bills/recent', (req, res) => {
    res.json({
        success: true,
        data: {
            bills: [
                {
                    bill_id: 'hr2024_001',
                    title: 'Sample Infrastructure Bill',
                    status: 'passed_house',
                    introduced_date: '2024-01-15'
                },
                {
                    bill_id: 's2024_001', 
                    title: 'Sample Healthcare Reform',
                    status: 'in_committee',
                    introduced_date: '2024-02-01'
                }
            ],
            total: 2
        }
    });
});

// Missing Phase 4 - Advanced analytics endpoints
app.get('/api/relationships/network', (req, res) => {
    res.json({
        success: true,
        data: {
            network: {
                nodes: [
                    { id: 'sanders-bernard', name: 'Bernie Sanders', party: 'I', connections: 127 },
                    { id: 'warren-elizabeth', name: 'Elizabeth Warren', party: 'D', connections: 98 }
                ],
                edges: [
                    { from: 'sanders-bernard', to: 'warren-elizabeth', weight: 0.85, type: 'voting_similarity' }
                ],
                total_nodes: 535,
                total_edges: 2847
            }
        }
    });
});

app.post('/api/predictive/vote/:id', (req, res) => {
    const { id } = req.params;
    res.json({
        success: true,
        data: {
            prediction: {
                member_id: id,
                predicted_vote: 'No',
                confidence: 0.73,
                bill_topic: req.body?.bill_topic || 'general',
                factors: ['party_loyalty', 'historical_pattern', 'constituency_pressure']
            }
        }
    });
});

app.get('/api/predictive/trends', (req, res) => {
    res.json({
        success: true,
        data: {
            trends: {
                party_unity: { current: 0.78, trend: 'increasing', change: 0.05 },
                bipartisan_cooperation: { current: 0.23, trend: 'stable', change: 0.01 },
                coalition_changes: ['progressive_coalition', 'moderate_alliance'],
                prediction_accuracy: 0.73
            }
        }
    });
});

app.post('/api/analytics/batch', (req, res) => {
    const memberIds = req.body?.member_ids || [];
    const metrics = req.body?.metrics || [];
    
    res.json({
        success: true,
        data: {
            batch_analytics: memberIds.map(id => ({
                member_id: id,
                loyalty_score: Math.random() * 100,
                influence_score: Math.random() * 100,
                voting_pattern: 'consistent'
            })),
            total_processed: memberIds.length,
            metrics_calculated: metrics
        }
    });
});

// Error handling middleware
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: `Cannot ${req.method} ${req.path}`,
        timestamp: new Date().toISOString()
    });
});

app.use((error, req, res, next) => {
    console.error('❌ Server error:', error);
    res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
        timestamp: new Date().toISOString()
    });
});

// Start test server
const server = app.listen(PORT, () => {
    console.log('🧪 Union Civic Platform Test Server Started');
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`📊 API Documentation: http://localhost:${PORT}/api`);
    console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
    console.log('🎯 Ready for integration testing!');
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('🔄 SIGTERM received, shutting down test server...');
    server.close(() => {
        console.log('✅ Test server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('🔄 SIGINT received, shutting down test server...');
    server.close(() => {
        console.log('✅ Test server closed');
        process.exit(0);
    });
});

export default app;