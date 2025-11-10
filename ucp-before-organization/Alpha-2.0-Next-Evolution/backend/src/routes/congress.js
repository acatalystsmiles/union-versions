import express from 'express';
import { query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import congressController from '../controllers/congressController.js';

const router = express.Router();

/**
 * GET /api/congress/members
 * Get all congress members with optional filtering
 */
router.get('/members', 
    [
        query('party').optional().isIn(['Democratic', 'Republican', 'Independent']),
        query('chamber').optional().isIn(['House', 'Senate']),
        query('state').optional().isLength({ min: 2, max: 2 }),
        query('limit').optional().isInt({ min: 1, max: 500 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(congressController.getAllMembers)
);

/**
 * GET /api/congress/members/:id
 * Get specific congress member by ID
 */
router.get('/members/:id', 
    asyncHandler(congressController.getMemberById)
);

/**
 * GET /api/congress/members/:id/votes
 * Get voting records for specific member
 */
router.get('/members/:id/votes', 
    [
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt(),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate()
    ],
    handleValidationErrors,
    asyncHandler(congressController.getMemberVotes)
);

/**
 * GET /api/congress/compare
 * Compare multiple congress members
 */
router.get('/compare',
    [
        query('memberIds').notEmpty().withMessage('Member IDs are required for comparison')
    ],
    handleValidationErrors,
    asyncHandler(congressController.compareMembers)
);

/**
 * GET /api/congress/stats
 * Get congressional statistics
 */
router.get('/stats', 
    asyncHandler(congressController.getCongressionalStats)
);

/**
 * POST /api/congress/sync
 * Trigger data sync from ProPublica API
 */
router.post('/sync',
    [
        query('force').optional().isBoolean().toBoolean()
    ],
    handleValidationErrors,
    asyncHandler(congressController.syncData)
);

/**
 * GET /api/congress/sync/status
 * Get current sync status
 */
router.get('/sync/status',
    asyncHandler(congressController.getSyncStatus)
);

/**
 * GET /api/congress/test-connection
 * Test ProPublica API connection
 */
router.get('/test-connection',
    asyncHandler(congressController.testProPublicaConnection)
);

export default router;