import express from 'express';
import { body, param, query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import socialSentimentController from '../controllers/socialSentimentController.js';

const router = express.Router();

// ===== SOCIAL MEDIA DATA COLLECTION =====

/**
 * POST /api/social-sentiment/collect
 * Collect social media posts for sentiment analysis
 * Requires authentication for extensive data collection
 */
router.post('/collect',
    authenticateToken,
    [
        body('query').notEmpty().withMessage('Search query is required'),
        body('platforms').optional().isArray().withMessage('Platforms must be an array'),
        body('limit').optional().isInt({ min: 1, max: 1000 }).withMessage('Limit must be between 1-1000'),
        body('sinceDate').optional().isISO8601().withMessage('Since date must be valid ISO 8601 date'),
        body('includeReplies').optional().isBoolean().withMessage('includeReplies must be boolean'),
        body('languageFilter').optional().isLength({ min: 2, max: 5 }).withMessage('Language filter must be 2-5 characters')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.collectSocialMediaData)
);

// ===== REPRESENTATIVE MENTION TRACKING =====

/**
 * GET /api/social-sentiment/representatives/:representativeId/mentions
 * Track mentions of a specific representative across social media
 * Public endpoint with rate limiting
 */
router.get('/representatives/:representativeId/mentions',
    [
        param('representativeId').notEmpty().withMessage('Representative ID is required'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string'),
        query('timeRange').optional().isIn(['1 hour', '24 hours', '7 days', '30 days']).withMessage('Invalid time range'),
        query('includeIndirect').optional().isBoolean().withMessage('includeIndirect must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.trackRepresentativeMentions)
);

/**
 * GET /api/social-sentiment/representatives/:representativeId/mention-stats
 * Get aggregated mention statistics for a representative
 * Public endpoint
 */
router.get('/representatives/:representativeId/mention-stats',
    [
        param('representativeId').notEmpty().withMessage('Representative ID is required'),
        query('timeRange').optional().isIn(['24 hours', '7 days', '30 days', '90 days']).withMessage('Invalid time range'),
        query('groupBy').optional().isIn(['hourly', 'daily', 'weekly']).withMessage('Invalid groupBy parameter')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getRepresentativeMentionStats)
);

// ===== SENTIMENT ANALYSIS =====

/**
 * POST /api/social-sentiment/analyze
 * Analyze sentiment of provided text
 * Public endpoint with rate limiting
 */
router.post('/analyze',
    [
        body('text').isLength({ min: 1, max: 5000 }).withMessage('Text must be 1-5000 characters'),
        body('includeEmotions').optional().isBoolean().withMessage('includeEmotions must be boolean'),
        body('detectBias').optional().isBoolean().withMessage('detectBias must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.analyzeSentiment)
);

/**
 * POST /api/social-sentiment/analyze/batch
 * Batch analyze sentiment for multiple texts
 * Requires authentication for bulk analysis
 */
router.post('/analyze/batch',
    authenticateToken,
    [
        body('texts').isArray({ min: 1, max: 100 }).withMessage('Texts must be array of 1-100 items'),
        body('texts.*').isLength({ min: 1, max: 5000 }).withMessage('Each text must be 1-5000 characters'),
        body('includeEmotions').optional().isBoolean().withMessage('includeEmotions must be boolean'),
        body('detectBias').optional().isBoolean().withMessage('detectBias must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.batchAnalyzeSentiment)
);

// ===== TOPIC SENTIMENT TRACKING =====

/**
 * POST /api/social-sentiment/topics/:topic/track
 * Track sentiment for a specific political topic
 * Requires authentication
 */
router.post('/topics/:topic/track',
    authenticateToken,
    [
        param('topic').isLength({ min: 2, max: 100 }).withMessage('Topic must be 2-100 characters'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string'),
        query('timeRange').optional().isIn(['1 hour', '24 hours', '7 days', '30 days']).withMessage('Invalid time range'),
        query('aggregateBy').optional().isIn(['hourly', 'daily', 'weekly']).withMessage('Invalid aggregation period')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.trackTopicSentiment)
);

/**
 * GET /api/social-sentiment/topics/:topic/trends
 * Get sentiment trends for a political topic over time
 * Public endpoint
 */
router.get('/topics/:topic/trends',
    [
        param('topic').isLength({ min: 2, max: 100 }).withMessage('Topic must be 2-100 characters'),
        query('days').optional().isInt({ min: 1, max: 90 }).withMessage('Days must be between 1-90'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getTopicTrends)
);

// ===== PUBLIC OPINION ANALYSIS =====

/**
 * GET /api/social-sentiment/public-opinion/:subjectType/:subjectId
 * Analyze public opinion for representatives, bills, or topics
 * Public endpoint
 */
router.get('/public-opinion/:subjectType/:subjectId',
    [
        param('subjectType').isIn(['representative', 'bill', 'topic', 'party', 'policy']).withMessage('Invalid subject type'),
        param('subjectId').notEmpty().withMessage('Subject ID is required'),
        query('timePeriod').optional().isIn(['hourly', 'daily', 'weekly', 'monthly']).withMessage('Invalid time period'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string'),
        query('includeInfluencers').optional().isBoolean().withMessage('includeInfluencers must be boolean'),
        query('includeDemographics').optional().isBoolean().withMessage('includeDemographics must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.analyzePublicOpinion)
);

/**
 * GET /api/social-sentiment/public-opinion/dashboard
 * Get comprehensive public opinion dashboard
 * Public endpoint
 */
router.get('/public-opinion/dashboard',
    [
        query('timeframe').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid timeframe')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getPublicOpinionDashboard)
);

// ===== SOCIAL ENGAGEMENT METRICS =====

/**
 * GET /api/social-sentiment/engagement/:subjectType/:subjectId
 * Get social engagement metrics for specific subjects
 * Public endpoint
 */
router.get('/engagement/:subjectType/:subjectId',
    [
        param('subjectType').isIn(['representative', 'topic', 'campaign', 'bill']).withMessage('Invalid subject type'),
        param('subjectId').notEmpty().withMessage('Subject ID is required'),
        query('date').optional().isISO8601().withMessage('Date must be valid ISO 8601 date'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getSocialEngagementMetrics)
);

/**
 * GET /api/social-sentiment/engagement/dashboard
 * Get comprehensive social engagement dashboard
 * Public endpoint
 */
router.get('/engagement/dashboard',
    [
        query('timeframe').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid timeframe')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getEngagementDashboard)
);

// ===== HASHTAG ANALYTICS =====

/**
 * GET /api/social-sentiment/hashtags/:hashtag/analytics
 * Get detailed analytics for a specific hashtag
 * Public endpoint
 */
router.get('/hashtags/:hashtag/analytics',
    [
        param('hashtag').matches(/^[a-zA-Z0-9_]+$/).withMessage('Hashtag must contain only letters, numbers, and underscores'),
        query('timeframe').optional().isIn(['24 hours', '7 days', '30 days']).withMessage('Invalid timeframe'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getHashtagAnalytics)
);

/**
 * GET /api/social-sentiment/hashtags/trending
 * Get trending hashtags in political discourse
 * Public endpoint
 */
router.get('/hashtags/trending',
    [
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),
        query('timeframe').optional().isIn(['1 hour', '24 hours', '7 days']).withMessage('Invalid timeframe'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getTrendingHashtags)
);

// ===== INFLUENCER TRACKING =====

/**
 * GET /api/social-sentiment/influencers
 * Get political influencers and their impact metrics
 * Public endpoint
 */
router.get('/influencers',
    [
        query('topic').optional().isLength({ min: 2, max: 50 }).withMessage('Topic must be 2-50 characters'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string'),
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100')
    ],
    handleValidationErrors,
    asyncHandler(socialSentimentController.getInfluencerAnalytics)
);

// ===== REAL-TIME SENTIMENT FEEDS =====

/**
 * GET /api/social-sentiment/feed/live
 * Get live sentiment feed for political topics
 * WebSocket upgrade endpoint for real-time data
 */
router.get('/feed/live', (req, res) => {
    res.json({
        message: 'Real-time sentiment feed',
        websocket_endpoint: 'ws://localhost:3001/ws/sentiment-feed',
        supported_topics: ['politics', 'congress', 'election', 'policy'],
        update_frequency: 'Every 30 seconds'
    });
});

/**
 * GET /api/social-sentiment/feed/sample
 * Get sample real-time sentiment data
 * Public endpoint for testing and demos
 */
router.get('/feed/sample',
    [
        query('topic').optional().isString().withMessage('Topic must be string'),
        query('count').optional().isInt({ min: 1, max: 50 }).withMessage('Count must be between 1-50')
    ],
    handleValidationErrors,
    (req, res) => {
        const { topic = 'politics', count = 10 } = req.query;
        
        const samplePosts = [];
        const sentiments = ['very_positive', 'positive', 'neutral', 'negative', 'very_negative'];
        const platforms = ['twitter', 'reddit', 'facebook'];
        
        for (let i = 0; i < count; i++) {
            samplePosts.push({
                id: `sample_${Date.now()}_${i}`,
                platform: platforms[Math.floor(Math.random() * platforms.length)],
                author: `user_${Math.floor(Math.random() * 1000)}`,
                content: `Sample post about ${topic}. This is example content for demonstration.`,
                timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
                sentiment: {
                    label: sentiments[Math.floor(Math.random() * sentiments.length)],
                    score: (Math.random() * 2 - 1).toFixed(3),
                    confidence: (0.7 + Math.random() * 0.3).toFixed(3)
                },
                engagement: {
                    likes: Math.floor(Math.random() * 100),
                    shares: Math.floor(Math.random() * 50),
                    comments: Math.floor(Math.random() * 25)
                },
                topics: [topic, 'politics'],
                hashtags: [`#${topic}`, '#politics']
            });
        }
        
        res.json({
            success: true,
            data: {
                topic: topic,
                posts: samplePosts,
                generated_at: new Date().toISOString()
            }
        });
    }
);

export default router;