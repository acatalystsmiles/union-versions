import express from 'express';
import { query, param, body } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import campaignFinanceController from '../controllers/campaignFinanceController.js';

const router = express.Router();

/**
 * POST /api/campaign-finance/sync/contributions
 * Sync campaign contribution data from external APIs
 * Body: { electionCycle: 2024, limit: 100, memberIds: ["H001080", "S001193"] }
 */
router.post('/sync/contributions',
    [
        body('electionCycle').optional().isInt({ min: 2000, max: 2030 }).withMessage('Election cycle must be between 2000-2030'),
        body('limit').optional().isInt({ min: 1, max: 1000 }).withMessage('Limit must be between 1-1000'),
        body('memberIds').optional().isArray().withMessage('Member IDs must be an array')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.syncContributions)
);

/**
 * POST /api/campaign-finance/sync/lobbying
 * Sync lobbying data from government sources
 * Body: { year: 2024, limit: 100 }
 */
router.post('/sync/lobbying',
    [
        body('year').optional().isInt({ min: 2000, max: 2030 }).withMessage('Year must be between 2000-2030'),
        body('limit').optional().isInt({ min: 1, max: 500 }).withMessage('Limit must be between 1-500')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.syncLobbying)
);

/**
 * POST /api/campaign-finance/sync/pacs
 * Sync PAC data from FEC
 * Body: { limit: 50 }
 */
router.post('/sync/pacs',
    [
        body('limit').optional().isInt({ min: 1, max: 200 }).withMessage('Limit must be between 1-200')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.syncPACs)
);

/**
 * POST /api/campaign-finance/sync/all
 * Comprehensive sync of all financial data types
 * Body: { electionCycle: 2024, contributionLimit: 100, lobbyingLimit: 100, pacLimit: 50, memberIds: [] }
 */
router.post('/sync/all',
    [
        body('electionCycle').optional().isInt({ min: 2000, max: 2030 }).withMessage('Election cycle must be between 2000-2030'),
        body('contributionLimit').optional().isInt({ min: 1, max: 1000 }).withMessage('Contribution limit must be between 1-1000'),
        body('lobbyingLimit').optional().isInt({ min: 1, max: 500 }).withMessage('Lobbying limit must be between 1-500'),
        body('pacLimit').optional().isInt({ min: 1, max: 200 }).withMessage('PAC limit must be between 1-200'),
        body('memberIds').optional().isArray().withMessage('Member IDs must be an array')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.syncAllFinancialData)
);

/**
 * GET /api/campaign-finance/member/:id/analysis
 * Get comprehensive financial analysis for a specific member
 * Query params: ?analysisStartDate=2022-01-01&analysisEndDate=2024-12-31
 */
router.get('/member/:id/analysis',
    [
        param('id').notEmpty().withMessage('Member ID is required'),
        query('analysisStartDate').optional().isISO8601().withMessage('Analysis start date must be valid ISO 8601 date'),
        query('analysisEndDate').optional().isISO8601().withMessage('Analysis end date must be valid ISO 8601 date')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.getMemberFinancialAnalysis)
);

/**
 * GET /api/campaign-finance/visualization/influence-networks
 * Get financial influence visualization data
 * Query params: ?memberIds=H001080,S001193&includeIndustryFlow=true&includeLobbyingConnections=true&includeGeographic=true
 */
router.get('/visualization/influence-networks',
    [
        query('memberIds').optional().isString().withMessage('Member IDs must be comma-separated string'),
        query('includeIndustryFlow').optional().isBoolean().withMessage('includeIndustryFlow must be boolean'),
        query('includeLobbyingConnections').optional().isBoolean().withMessage('includeLobbyingConnections must be boolean'),
        query('includeGeographic').optional().isBoolean().withMessage('includeGeographic must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.getFinancialInfluenceVisualization)
);

/**
 * GET /api/campaign-finance/dashboard
 * Get comprehensive campaign finance dashboard
 * Query params: ?memberIds=H001080,S001193&electionCycle=2024
 */
router.get('/dashboard',
    [
        query('memberIds').optional().isString().withMessage('Member IDs must be comma-separated string'),
        query('electionCycle').optional().isInt({ min: 2000, max: 2030 }).withMessage('Election cycle must be between 2000-2030')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.getCampaignFinanceDashboard)
);

/**
 * GET /api/campaign-finance/industry-analysis
 * Analyze industry influence patterns across members
 * Query params: ?industries=Technology,Healthcare,Finance&memberIds=H001080,S001193&includeVisualization=true
 */
router.get('/industry-analysis',
    [
        query('industries').optional().isString().withMessage('Industries must be comma-separated string'),
        query('memberIds').optional().isString().withMessage('Member IDs must be comma-separated string'),
        query('includeVisualization').optional().isBoolean().withMessage('includeVisualization must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.getIndustryInfluenceAnalysis)
);

/**
 * GET /api/campaign-finance/lobbying-network/:id
 * Get lobbying network analysis for a specific member
 * Query params: ?includeVisualization=true&timeframe=2years
 */
router.get('/lobbying-network/:id',
    [
        param('id').notEmpty().withMessage('Member ID is required'),
        query('includeVisualization').optional().isBoolean().withMessage('includeVisualization must be boolean'),
        query('timeframe').optional().isIn(['1year', '2years', '5years']).withMessage('Invalid timeframe')
    ],
    handleValidationErrors,
    asyncHandler(campaignFinanceController.getMemberLobbyingNetwork)
);

export default router;