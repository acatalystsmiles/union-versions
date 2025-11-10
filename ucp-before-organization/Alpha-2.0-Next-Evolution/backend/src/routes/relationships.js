import express from 'express';
import { query, param } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import relationshipController from '../controllers/relationshipController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/relationships/dashboard
 * Get comprehensive relationship mapping dashboard
 */
router.get('/dashboard', 
    asyncHandler(relationshipController.getRelationshipDashboard)
);

/**
 * GET /api/relationships/voting
 * Analyze voting relationships between congress members
 * Query params: ?party=Democratic&chamber=Senate&timeframe=1year&min_votes=10&threshold=0.7
 */
router.get('/voting',
    [
        query('party').optional().isIn(['Democratic', 'Republican', 'Independent']),
        query('chamber').optional().isIn(['House', 'Senate']),
        query('timeframe').optional().isIn(['6months', '1year', '2years']),
        query('min_votes').optional().isInt({ min: 5, max: 100 }).toInt(),
        query('threshold').optional().isFloat({ min: 0, max: 1 })
    ],
    handleValidationErrors,
    asyncHandler(relationshipController.getVotingRelationships)
);

/**
 * GET /api/relationships/committees
 * Analyze committee co-membership relationships
 * Query params: ?chamber=Senate&type=standing
 */
router.get('/committees',
    [
        query('chamber').optional().isIn(['House', 'Senate', 'Joint']),
        query('type').optional().isIn(['standing', 'select', 'joint', 'subcommittee'])
    ],
    handleValidationErrors,
    asyncHandler(relationshipController.getCommitteeRelationships)
);

/**
 * GET /api/relationships/sponsorship
 * Analyze sponsorship and co-sponsorship relationships
 * Query params: ?timeframe=2years&min_collaborations=5&bill_types=hr,s
 */
router.get('/sponsorship',
    [
        query('timeframe').optional().isIn(['1year', '2years', '4years']),
        query('min_collaborations').optional().isInt({ min: 1, max: 50 }).toInt(),
        query('bill_types').optional().matches(/^[a-z,]+$/)
    ],
    handleValidationErrors,
    asyncHandler(relationshipController.getSponsorshipRelationships)
);

/**
 * GET /api/relationships/member/:memberId
 * Get comprehensive network analysis for specific member
 * Query params: ?types=voting,committee,sponsorship
 */
router.get('/member/:memberId',
    [
        param('memberId').notEmpty().withMessage('Member ID is required'),
        query('types').optional().matches(/^[a-z,]+$/)
    ],
    handleValidationErrors,
    asyncHandler(relationshipController.getMemberNetworkAnalysis)
);

/**
 * GET /api/relationships/coalitions
 * Get coalition analysis and political groupings
 * Query params: ?min_members=3&strength_threshold=0.6&include_cross_party=true
 */
router.get('/coalitions',
    [
        query('min_members').optional().isInt({ min: 2, max: 50 }).toInt(),
        query('strength_threshold').optional().isFloat({ min: 0, max: 1 }),
        query('include_cross_party').optional().isBoolean()
    ],
    handleValidationErrors,
    asyncHandler(relationshipController.getCoalitionAnalysis)
);

/**
 * GET /api/relationships/influence
 * Get influence network and centrality analysis
 * Query params: ?type=comprehensive&limit=20
 */
router.get('/influence',
    [
        query('type').optional().isIn(['comprehensive', 'voting', 'legislative', 'committee']),
        query('limit').optional().isInt({ min: 5, max: 100 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(relationshipController.getInfluenceNetworkAnalysis)
);

export default router;