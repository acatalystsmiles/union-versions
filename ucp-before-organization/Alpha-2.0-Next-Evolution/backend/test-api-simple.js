import express from 'express';
import cors from 'cors';
import pg from 'pg';
import dotenv from 'dotenv';
import dataSyncService from './src/services/dataSyncService.js';
import searchService from './src/services/searchService.js';
import memberProfileService from './src/services/memberProfileService.js';
import analyticsService from './src/services/analyticsService.js';
import authService from './src/services/authService.js';

dotenv.config();

const app = express();
const port = 3001;

// Database client
const client = new pg.Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'union_civic_platform'
});

// Middleware
app.use(cors());
app.use(express.json());

// Connect to database
async function connectDB() {
    try {
        await client.connect();
        console.log('✅ Connected to PostgreSQL');
    } catch (error) {
        console.error('❌ Database connection failed:', error);
    }
}

// Authentication middleware
async function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access token required'
        });
    }

    try {
        const validation = await authService.validateSession(token);
        if (validation.success) {
            req.user = validation.data.user;
            next();
        } else {
            res.status(403).json({
                success: false,
                message: validation.message
            });
        }
    } catch (error) {
        res.status(403).json({
            success: false,
            message: 'Invalid token'
        });
    }
}

// Optional authentication middleware (doesn't fail if no token)
async function optionalAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    const guestId = req.headers['x-guest-id'];

    req.guestId = guestId;

    if (token) {
        try {
            const validation = await authService.validateSession(token);
            if (validation.success) {
                req.user = validation.data.user;
            }
        } catch (error) {
            // Continue as guest if token validation fails
            console.warn('Token validation failed, continuing as guest:', error.message);
        }
    }

    next();
}

// API Routes
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        message: 'Union Civic Platform API is running',
        timestamp: new Date().toISOString()
    });
});

// Test congress members endpoint
app.get('/api/congress/members', async (req, res) => {
    try {
        const result = await client.query('SELECT * FROM congress_members ORDER BY name LIMIT 20');
        res.json({
            success: true,
            count: result.rows.length,
            members: result.rows
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Enhanced member profile endpoint
app.get('/api/congress/members/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { profile_type = 'complete' } = req.query;
        
        let memberData;
        
        if (profile_type === '3d') {
            // Condensed profile for 3D visualization
            memberData = await memberProfileService.get3DEntityProfile(id);
        } else {
            // Complete profile with all data
            memberData = await memberProfileService.getCompleteProfile(id);
        }
        
        if (memberData.error) {
            const statusCode = memberData.code === 'MEMBER_NOT_FOUND' ? 404 : 500;
            return res.status(statusCode).json({
                success: false,
                error: memberData.error,
                code: memberData.code
            });
        }
        
        res.json({
            success: true,
            member: memberData,
            profileType: profile_type
        });
        
    } catch (error) {
        console.error('Member profile error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Member comparison endpoint
app.get('/api/congress/members/:id1/compare/:id2', async (req, res) => {
    try {
        const { id1, id2 } = req.params;
        
        const comparison = await memberProfileService.compareMembers(id1, id2);
        
        if (comparison.error) {
            return res.status(404).json({
                success: false,
                error: comparison.error,
                details: comparison.details
            });
        }
        
        res.json({
            success: true,
            comparison: comparison
        });
        
    } catch (error) {
        console.error('Member comparison error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Member voting analysis endpoint
app.get('/api/congress/members/:id/voting-analysis', async (req, res) => {
    try {
        const { id } = req.params;
        const profile = await memberProfileService.getCompleteProfile(id);
        
        if (profile.error) {
            const statusCode = profile.code === 'MEMBER_NOT_FOUND' ? 404 : 500;
            return res.status(statusCode).json({
                success: false,
                error: profile.error
            });
        }
        
        res.json({
            success: true,
            memberId: id,
            memberName: profile.name,
            votingAnalysis: profile.votingAnalysis,
            recentVotes: profile.recentVotes,
            votingRecord: profile.votingRecord,
            statistics: profile.statistics
        });
        
    } catch (error) {
        console.error('Voting analysis error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Enhanced search endpoint
app.get('/api/search', async (req, res) => {
    try {
        const { 
            q: query = '', 
            type = 'all',
            party,
            state, 
            chamber,
            district,
            limit = 20,
            offset = 0,
            sort = 'relevance',
            include_inactive
        } = req.query;

        // Build filters from query parameters
        const filters = {};
        if (party) filters.party = party;
        if (state) filters.state = state;
        if (chamber) filters.chamber = chamber;
        if (district) filters.district = district;

        const searchOptions = {
            query,
            type,
            filters,
            limit: parseInt(limit),
            offset: parseInt(offset),
            sortBy: sort,
            includeInactive: include_inactive === 'true'
        };

        const results = await searchService.search(searchOptions);
        
        res.json({
            success: true,
            ...results,
            meta: {
                query,
                type,
                filters,
                limit: parseInt(limit),
                offset: parseInt(offset),
                sort
            }
        });
        
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            query: req.query.q || ''
        });
    }
});

// Autocomplete endpoint
app.get('/api/search/autocomplete', async (req, res) => {
    try {
        const { q: query = '', limit = 10 } = req.query;
        
        if (query.length < 2) {
            return res.json({
                success: true,
                suggestions: []
            });
        }

        const suggestions = await searchService.autocomplete(query, parseInt(limit));
        
        res.json({
            success: true,
            query,
            suggestions
        });
        
    } catch (error) {
        console.error('Autocomplete error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            suggestions: []
        });
    }
});

// Search suggestions endpoint
app.get('/api/search/suggestions', async (req, res) => {
    try {
        const { q: query = '' } = req.query;
        
        const suggestions = await searchService.generateSuggestions(query);
        
        res.json({
            success: true,
            query,
            suggestions
        });
        
    } catch (error) {
        console.error('Suggestions error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            suggestions: []
        });
    }
});

// Popular/featured content endpoint
app.get('/api/search/popular', async (req, res) => {
    try {
        const { type = 'members', limit = 10 } = req.query;
        
        const results = await searchService.getPopularResults(type, parseInt(limit));
        
        res.json({
            success: true,
            ...results
        });
        
    } catch (error) {
        console.error('Popular content error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            results: []
        });
    }
});

// Authentication Endpoints
app.post('/api/auth/register', async (req, res) => {
    try {
        const { firstName, lastName, email, password } = req.body;
        
        if (!firstName || !lastName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }
        
        const result = await authService.register({ firstName, lastName, email, password });
        
        if (result.success) {
            res.status(201).json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed'
        });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }
        
        const result = await authService.login(email, password);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(401).json(result);
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Login failed'
        });
    }
});

app.post('/api/auth/google', async (req, res) => {
    try {
        const { idToken } = req.body;
        
        if (!idToken) {
            return res.status(400).json({
                success: false,
                message: 'Google ID token is required'
            });
        }
        
        const result = await authService.googleAuth(idToken);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(401).json(result);
        }
    } catch (error) {
        console.error('Google auth error:', error);
        res.status(500).json({
            success: false,
            message: 'Google authentication failed'
        });
    }
});

app.get('/api/auth/user', authenticateToken, async (req, res) => {
    res.json({
        success: true,
        data: {
            user: req.user
        }
    });
});

app.post('/api/auth/logout', authenticateToken, async (req, res) => {
    try {
        const token = req.headers['authorization'].split(' ')[1];
        const result = await authService.logout(token);
        res.json(result);
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Logout failed'
        });
    }
});

// User Preferences & Favorites Endpoints
app.get('/api/user/preferences', authenticateToken, async (req, res) => {
    try {
        const result = await authService.getUserPreferences(req.user.id);
        res.json(result);
    } catch (error) {
        console.error('Get preferences error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get preferences'
        });
    }
});

app.put('/api/user/preferences', authenticateToken, async (req, res) => {
    try {
        const result = await authService.updateUserPreferences(req.user.id, req.body);
        res.json(result);
    } catch (error) {
        console.error('Update preferences error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update preferences'
        });
    }
});

app.get('/api/user/favorites', authenticateToken, async (req, res) => {
    try {
        const result = await authService.getUserFavorites(req.user.id);
        res.json(result);
    } catch (error) {
        console.error('Get favorites error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get favorites'
        });
    }
});

app.post('/api/user/favorites', authenticateToken, async (req, res) => {
    try {
        const { entityType, entityId, metadata } = req.body;
        const result = await authService.addFavorite(req.user.id, entityType, entityId, metadata);
        res.json(result);
    } catch (error) {
        console.error('Add favorite error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add favorite'
        });
    }
});

app.delete('/api/user/favorites/:entityId', authenticateToken, async (req, res) => {
    try {
        const { entityId } = req.params;
        const { entityType } = req.query;
        const result = await authService.removeFavorite(req.user.id, entityType || 'member', entityId);
        res.json(result);
    } catch (error) {
        console.error('Remove favorite error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to remove favorite'
        });
    }
});

app.post('/api/user/merge-guest-preferences', authenticateToken, async (req, res) => {
    try {
        const { guestId, preferences } = req.body;
        const result = await authService.mergeGuestPreferences(req.user.id, guestId, preferences);
        res.json(result);
    } catch (error) {
        console.error('Merge guest preferences error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to merge guest preferences'
        });
    }
});

// Enhanced Analytics Endpoints
app.get('/api/analytics/overview', async (req, res) => {
    try {
        const analytics = await analyticsService.getOverviewAnalytics();
        res.json(analytics);
    } catch (error) {
        console.error('Analytics overview error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analytics/voting-patterns', async (req, res) => {
    try {
        const { timeframe = '1year' } = req.query;
        const patterns = await analyticsService.getVotingPatterns(timeframe);
        res.json(patterns);
    } catch (error) {
        console.error('Voting patterns error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analytics/party-statistics', async (req, res) => {
    try {
        const partyStats = await analyticsService.getPartyStatistics();
        res.json(partyStats);
    } catch (error) {
        console.error('Party statistics error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analytics/dashboard', async (req, res) => {
    try {
        const dashboard = await analyticsService.getDashboardData();
        res.json(dashboard);
    } catch (error) {
        console.error('Dashboard data error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analytics/export', async (req, res) => {
    try {
        const { format = 'json', party, chamber, state, minVotes } = req.query;
        const filters = { party, chamber, state, minVotes };
        
        const exportData = await analyticsService.exportData(format, filters);
        
        if (exportData.success && format === 'csv') {
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${exportData.export.filename}"`);
            return res.send(exportData.export.content);
        }
        
        res.json(exportData);
    } catch (error) {
        console.error('Data export error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Sync endpoints
app.post('/api/sync/congress', async (req, res) => {
    try {
        console.log('🔄 Manual congressional data sync requested');
        const options = req.body || {};
        
        const result = await dataSyncService.syncCongressMembers(options);
        
        res.json({
            success: true,
            message: 'Congressional data sync completed',
            stats: result
        });
    } catch (error) {
        console.error('❌ Congressional sync failed:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/sync/status', async (req, res) => {
    try {
        const status = dataSyncService.getStatus();
        res.json({
            success: true,
            status: status
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.post('/api/sync/all', async (req, res) => {
    try {
        console.log('🔄 Full data sync requested');
        const options = req.body || {};
        
        const result = await dataSyncService.syncAllData(options);
        
        res.json({
            success: true,
            message: 'Full data sync completed',
            summary: result
        });
    } catch (error) {
        console.error('❌ Full sync failed:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Start server
connectDB().then(() => {
    app.listen(port, () => {
        console.log(`🚀 Simple API test server running on http://localhost:${port}`);
        console.log(`📊 Test endpoints:`);
        console.log(`   GET /api/health`);
        console.log(`   GET /api/congress/members`);
        console.log(`   GET /api/congress/members/:id?profile_type=complete`);
        console.log(`   GET /api/congress/members/:id1/compare/:id2`);
        console.log(`   GET /api/congress/members/:id/voting-analysis`);
        console.log(`   GET /api/search?q=term&party=Democratic&state=CA`);
        console.log(`   GET /api/search/autocomplete?q=ber`);
        console.log(`   GET /api/search/suggestions?q=california`);
        console.log(`   GET /api/search/popular?type=members`);
        console.log(`   GET /api/analytics/overview`);
        console.log(`   GET /api/analytics/voting-patterns?timeframe=1year`);
        console.log(`   GET /api/analytics/party-statistics`);
        console.log(`   GET /api/analytics/dashboard`);
        console.log(`   GET /api/analytics/export?format=json&party=Democratic`);
        console.log(`   POST /api/auth/register`);
        console.log(`   POST /api/auth/login`);
        console.log(`   POST /api/auth/google`);
        console.log(`   GET /api/auth/user (authenticated)`);
        console.log(`   POST /api/auth/logout (authenticated)`);
        console.log(`   GET /api/user/preferences (authenticated)`);
        console.log(`   POST /api/user/favorites (authenticated)`);
        console.log(`   POST /api/sync/congress`);
        console.log(`   GET /api/sync/status`);
        console.log(`   POST /api/sync/all`);
    });
});

export default app;