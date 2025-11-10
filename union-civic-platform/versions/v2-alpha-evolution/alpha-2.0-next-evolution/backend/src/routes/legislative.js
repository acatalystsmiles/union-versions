import express from 'express';
import { query, param } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import legislativeController from '../controllers/legislativeController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/legislative/dashboard
 * Get legislative tracking dashboard overview
 */
router.get('/dashboard', 
    asyncHandler(legislativeController.getDashboard)
);

/**
 * GET /api/legislative/bills/search
 * Search and filter tracked bills
 * Query params: ?q=query&party=Democratic&type=hr&status=enacted&committee=judiciary&from=2024-01-01&to=2024-12-31&limit=50&offset=0
 */
router.get('/bills/search',
    [
        query('q').optional().isString(),
        query('party').optional().isIn(['Democratic', 'Republican', 'Independent']),
        query('type').optional().isIn(['hr', 's', 'hjres', 'sjres']),
        query('status').optional().isIn(['introduced', 'passed', 'enacted']),
        query('committee').optional().isString(),
        query('from').optional().isISO8601(),
        query('to').optional().isISO8601(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(legislativeController.searchBills)
);

/**
 * POST /api/legislative/bills/:billId/track
 * Start tracking a specific bill
 */
router.post('/bills/:billId/track',
    [
        param('billId').notEmpty().withMessage('Bill ID is required')
    ],
    handleValidationErrors,
    asyncHandler(legislativeController.trackBill)
);

/**
 * DELETE /api/legislative/bills/:billId/track
 * Stop tracking a specific bill (requires authentication)
 */
router.delete('/bills/:billId/track',
    [
        param('billId').notEmpty().withMessage('Bill ID is required')
    ],
    handleValidationErrors,
    authenticateToken,
    asyncHandler(legislativeController.untrackBill)
);

/**
 * GET /api/legislative/bills/:billId
 * Get detailed information about a specific bill
 */
router.get('/bills/:billId',
    [
        param('billId').notEmpty().withMessage('Bill ID is required')
    ],
    handleValidationErrors,
    asyncHandler(legislativeController.getBillDetails)
);

/**
 * GET /api/legislative/bills/:billId/timeline
 * Get bill status timeline and legislative history
 */
router.get('/bills/:billId/timeline',
    [
        param('billId').notEmpty().withMessage('Bill ID is required')
    ],
    handleValidationErrors,
    asyncHandler(legislativeController.getBillTimeline)
);

/**
 * GET /api/legislative/networks/sponsors
 * Analyze sponsor networks and collaboration patterns
 * Query params: ?party=Democratic&chamber=Senate&timeframe=2years
 */
router.get('/networks/sponsors',
    [
        query('party').optional().isIn(['Democratic', 'Republican', 'Independent']),
        query('chamber').optional().isIn(['House', 'Senate']),
        query('timeframe').optional().isIn(['6months', '1year', '2years'])
    ],
    handleValidationErrors,
    asyncHandler(legislativeController.getSponsorNetworks)
);

/**
 * GET /api/legislative/stats
 * Get legislative statistics and trends
 * Query params: ?timeframe=1year
 */
router.get('/stats',
    [
        query('timeframe').optional().isIn(['3months', '6months', '1year', '2years'])
    ],
    handleValidationErrors,
    asyncHandler(legislativeController.getLegislativeStats)
);

/**
 * GET /api/legislative/user/tracked
 * Get user's tracked bills (requires authentication)
 */
router.get('/user/tracked',
    authenticateToken,
    asyncHandler(legislativeController.getUserTrackedBills)
);

export default router;