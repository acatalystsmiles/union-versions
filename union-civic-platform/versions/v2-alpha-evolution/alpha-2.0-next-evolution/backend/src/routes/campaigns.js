import express from 'express';
import { body, query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import campaignsController from '../controllers/campaignsController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Validation rules
const createCampaignValidation = [
    body('title')
        .trim()
        .isLength({ min: 5, max: 200 })
        .withMessage('Title must be between 5 and 200 characters'),
    body('description')
        .trim()
        .isLength({ min: 20, max: 2000 })
        .withMessage('Description must be between 20 and 2000 characters'),
    body('category')
        .isIn(['Political', 'Social', 'Environmental', 'Economic', 'Healthcare', 'Education'])
        .withMessage('Invalid category'),
    body('goal')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Goal must be a positive integer'),
    body('deadline')
        .optional()
        .isISO8601()
        .withMessage('Deadline must be a valid date'),
    body('tags')
        .optional()
        .isArray()
        .withMessage('Tags must be an array')
];

const updateCampaignValidation = [
    body('title')
        .optional()
        .trim()
        .isLength({ min: 5, max: 200 })
        .withMessage('Title must be between 5 and 200 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ min: 20, max: 2000 })
        .withMessage('Description must be between 20 and 2000 characters'),
    body('status')
        .optional()
        .isIn(['Active', 'Paused', 'Completed', 'Archived'])
        .withMessage('Invalid status')
];

/**
 * GET /api/campaigns
 * Get all campaigns with optional filtering
 */
router.get('/', 
    [
        query('status').optional().isIn(['Active', 'Paused', 'Completed', 'Archived']),
        query('category').optional().isIn(['Political', 'Social', 'Environmental', 'Economic', 'Healthcare', 'Education']),
        query('organizationId').optional().isUUID(),
        query('search').optional().isString(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt(),
        query('sortBy').optional().isIn(['created_at', 'signatures_count', 'deadline', 'title']),
        query('sortOrder').optional().isIn(['ASC', 'DESC'])
    ],
    handleValidationErrors,
    asyncHandler(campaignsController.getAllCampaigns)
);

/**
 * GET /api/campaigns/trending
 * Get trending campaigns (must be before /:id route)
 */
router.get('/trending', 
    [
        query('limit').optional().isInt({ min: 1, max: 50 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(campaignsController.getTrendingCampaigns)
);

/**
 * GET /api/campaigns/stats
 * Get campaign statistics (must be before /:id route)
 */
router.get('/stats', 
    asyncHandler(campaignsController.getCampaignStats)
);

/**
 * GET /api/campaigns/:id
 * Get specific campaign by ID
 */
router.get('/:id', 
    asyncHandler(campaignsController.getCampaignById)
);

/**
 * POST /api/campaigns
 * Create new campaign (requires authentication)
 */
router.post('/', 
    authenticateToken,
    createCampaignValidation,
    handleValidationErrors,
    asyncHandler(campaignsController.createCampaign)
);

/**
 * PUT /api/campaigns/:id
 * Update campaign (requires authentication and ownership)
 */
router.put('/:id', 
    authenticateToken,
    updateCampaignValidation,
    handleValidationErrors,
    asyncHandler(campaignsController.updateCampaign)
);

/**
 * DELETE /api/campaigns/:id
 * Delete campaign (requires authentication and ownership)
 */
router.delete('/:id', 
    authenticateToken,
    asyncHandler(campaignsController.deleteCampaign)
);

/**
 * POST /api/campaigns/:id/sign
 * Sign a campaign (requires authentication)
 */
router.post('/:id/sign', 
    authenticateToken,
    [
        body('comment')
            .optional()
            .trim()
            .isLength({ max: 500 })
            .withMessage('Comment must be less than 500 characters')
    ],
    handleValidationErrors,
    asyncHandler(campaignsController.signCampaign)
);

/**
 * DELETE /api/campaigns/:id/sign
 * Remove signature from campaign (requires authentication)
 */
router.delete('/:id/sign', 
    authenticateToken,
    asyncHandler(campaignsController.unsignCampaign)
);

/**
 * GET /api/campaigns/:id/signatures
 * Get campaign signatures
 */
router.get('/:id/signatures', 
    [
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(campaignsController.getCampaignSignatures)
);

export default router;