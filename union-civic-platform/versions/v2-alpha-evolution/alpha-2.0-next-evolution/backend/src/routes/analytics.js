import express from 'express';
import { query, param } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import analyticsController from '../controllers/analyticsController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/analytics/dashboard
 * Get analytics dashboard overview
 */
router.get('/dashboard', 
    asyncHandler(analyticsController.getAnalyticsDashboard)
);

/**
 * GET /api/analytics/member/:id
 * Get voting pattern analysis for specific member
 */
router.get('/member/:id',
    [
        param('id').notEmpty().withMessage('Member ID is required')
    ],
    handleValidationErrors,
    asyncHandler(analyticsController.getMemberVotingAnalysis)
);

/**
 * GET /api/analytics/compare
 * Compare voting patterns between multiple members
 * Query params: ?members=id1,id2,id3
 */
router.get('/compare',
    [
        query('members').notEmpty().withMessage('Member IDs are required')
    ],
    handleValidationErrors,
    asyncHandler(analyticsController.compareVotingPatterns)
);

/**
 * GET /api/analytics/trends
 * Analyze voting trends over time
 * Query params: ?timeframe=3months|6months|1year
 */
router.get('/trends',
    [
        query('timeframe').optional().isIn(['3months', '6months', '1year'])
    ],
    handleValidationErrors,
    asyncHandler(analyticsController.getVotingTrends)
);

/**
 * POST /api/analytics/predict/:id
 * Predict voting behavior for member on hypothetical bill
 */
router.post('/predict/:id',
    [
        param('id').notEmpty().withMessage('Member ID is required')
    ],
    handleValidationErrors,
    asyncHandler(analyticsController.predictVotingBehavior)
);

/**
 * GET /api/analytics/batch
 * Get analytics for multiple members
 * Query params: ?members=id1,id2,id3&include_predictions=true
 */
router.get('/batch',
    [
        query('members').notEmpty().withMessage('Member IDs are required'),
        query('include_predictions').optional().isBoolean()
    ],
    handleValidationErrors,
    asyncHandler(analyticsController.getBatchAnalytics)
);

/**
 * GET /api/analytics/correlation
 * Get voting correlation matrix
 * Query params: ?party=Democratic&chamber=Senate&limit=20
 */
router.get('/correlation',
    [
        query('party').optional().isIn(['Democratic', 'Republican', 'Independent']),
        query('chamber').optional().isIn(['House', 'Senate']),
        query('limit').optional().isInt({ min: 5, max: 100 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(analyticsController.getVotingCorrelationMatrix)
);

export default router;