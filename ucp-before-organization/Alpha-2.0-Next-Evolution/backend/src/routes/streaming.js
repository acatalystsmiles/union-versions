import express from 'express';
import { query, body } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import streamingController from '../controllers/streamingController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/streaming/status
 * Get streaming service status and connection info
 */
router.get('/status', 
    asyncHandler(streamingController.getStreamingStatus)
);

/**
 * GET /api/streaming/stats
 * Get real-time connection statistics and metrics
 * Query params: ?include_user_breakdown=true&include_subscription_details=true
 */
router.get('/stats',
    [
        query('include_user_breakdown').optional().isBoolean(),
        query('include_subscription_details').optional().isBoolean()
    ],
    handleValidationErrors,
    asyncHandler(streamingController.getConnectionStats)
);

/**
 * POST /api/streaming/test-broadcast
 * Trigger manual data broadcast for testing (admin only)
 */
router.post('/test-broadcast',
    [
        body('event_type').isIn([
            'vote_update', 'bill_status_change', 'member_activity', 
            'analytics_update', 'prediction_update', 'system_alert'
        ]).withMessage('Valid event type is required'),
        body('test_data').optional().isObject(),
        body('target_stream').optional().isString()
    ],
    handleValidationErrors,
    // authenticateToken, // Uncomment for production - requires admin authentication
    asyncHandler(streamingController.triggerTestBroadcast)
);

/**
 * GET /api/streaming/config
 * Get streaming service configuration and settings
 */
router.get('/config',
    asyncHandler(streamingController.getStreamingConfig)
);

/**
 * GET /api/streaming/feed
 * Get sample real-time data feed for demonstration
 * Query params: ?feed_type=mixed&limit=10&since=2024-01-01T00:00:00Z
 */
router.get('/feed',
    [
        query('feed_type').optional().isIn(['mixed', 'votes', 'bills', 'analytics']),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('since').optional().isISO8601()
    ],
    handleValidationErrors,
    asyncHandler(streamingController.getDataFeed)
);

export default router;