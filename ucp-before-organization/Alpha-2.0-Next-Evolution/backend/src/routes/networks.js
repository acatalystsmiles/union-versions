import express from 'express';
import { query, param, body } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import networkController from '../controllers/networkController.js';

const router = express.Router();

/**
 * GET /api/networks/coalitions
 * Find voting coalitions and political blocs
 * Query params: ?chamber=House|Senate&threshold=0.7&minSize=3
 */
router.get('/coalitions',
    [
        query('chamber').optional().isIn(['House', 'Senate']).withMessage('Chamber must be House or Senate'),
        query('threshold').optional().isFloat({ min: 0, max: 1 }).withMessage('Threshold must be between 0 and 1'),
        query('minSize').optional().isInt({ min: 2 }).withMessage('Min size must be at least 2')
    ],
    handleValidationErrors,
    asyncHandler(networkController.findVotingCoalitions)
);

/**
 * GET /api/networks/committees
 * Analyze committee collaboration networks
 * Query params: ?congress=117&includeSubcommittees=true
 */
router.get('/committees',
    [
        query('congress').optional().isInt({ min: 110 }).withMessage('Congress must be a valid number'),
        query('includeSubcommittees').optional().isBoolean().withMessage('includeSubcommittees must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(networkController.analyzeCommitteeCollaboration)
);

/**
 * GET /api/networks/sponsorship
 * Build sponsorship relationship mapping
 * Query params: ?timeframe=1year&minCollaborations=2&billType=all
 */
router.get('/sponsorship',
    [
        query('timeframe').optional().isIn(['6months', '1year', '2years', 'all']).withMessage('Invalid timeframe'),
        query('minCollaborations').optional().isInt({ min: 1 }).withMessage('Min collaborations must be at least 1'),
        query('billType').optional().isAlpha().withMessage('Bill type must be alphabetic')
    ],
    handleValidationErrors,
    asyncHandler(networkController.buildSponsorshipNetworks)
);

/**
 * GET /api/networks/influence
 * Calculate influence scores and centrality analysis
 * Query params: ?networkType=voting&analysisType=all
 */
router.get('/influence',
    [
        query('networkType').optional().isIn(['voting', 'committee', 'sponsorship', 'combined']).withMessage('Invalid network type'),
        query('analysisType').optional().isIn(['centrality', 'influence', 'all']).withMessage('Invalid analysis type')
    ],
    handleValidationErrors,
    asyncHandler(networkController.calculateInfluenceAndCentrality)
);

/**
 * GET /api/networks/member/:id
 * Get detailed network analysis for a specific member
 */
router.get('/member/:id',
    [
        param('id').notEmpty().withMessage('Member ID is required')
    ],
    handleValidationErrors,
    asyncHandler(networkController.getMemberNetworkAnalysis)
);

/**
 * GET /api/networks/alliances/hidden
 * Discover hidden political alliances and cross-party coalitions
 * Query params: ?threshold=0.6&includeUnexpected=true
 */
router.get('/alliances/hidden',
    [
        query('threshold').optional().isFloat({ min: 0, max: 1 }).withMessage('Threshold must be between 0 and 1'),
        query('includeUnexpected').optional().isBoolean().withMessage('includeUnexpected must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(networkController.discoverHiddenAlliances)
);

/**
 * GET /api/networks/visualization/3d
 * Generate 3D visualization data for relationship networks
 * Query params: ?networkType=voting&layout=force&includeLabels=true
 */
router.get('/visualization/3d',
    [
        query('networkType').optional().isIn(['voting', 'committee', 'sponsorship', 'combined']).withMessage('Invalid network type'),
        query('layout').optional().isIn(['force', 'circular', 'hierarchical']).withMessage('Invalid layout type'),
        query('includeLabels').optional().isBoolean().withMessage('includeLabels must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(networkController.generate3DVisualizationData)
);

/**
 * GET /api/networks/dashboard
 * Get comprehensive network analysis dashboard
 */
router.get('/dashboard',
    asyncHandler(networkController.getNetworkDashboard)
);

export default router;