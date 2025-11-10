import express from 'express';
import { body, param } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import userController from '../controllers/userController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All user routes require authentication
router.use(authenticateToken);

/**
 * GET /api/user/preferences
 * Get user preferences
 */
router.get('/preferences', 
    asyncHandler(userController.getPreferences)
);

/**
 * PUT /api/user/preferences
 * Update user preferences
 */
router.put('/preferences', 
    [
        body('favoriteEntities').optional().isArray(),
        body('hiddenTypes').optional().isArray(),
        body('defaultMode').optional().isIn(['congress', 'ecosystem', 'voting', 'campaigns', 'local', 'dashboard', 'education']),
        body('alignmentValues').optional().isArray({ min: 3, max: 3 })
    ],
    handleValidationErrors,
    asyncHandler(userController.updatePreferences)
);

/**
 * GET /api/user/favorites
 * Get user's favorite entities
 */
router.get('/favorites', 
    asyncHandler(userController.getFavorites)
);

/**
 * POST /api/user/favorites
 * Add entity to favorites
 */
router.post('/favorites', 
    [
        body('entityId').notEmpty().withMessage('Entity ID is required'),
        body('entityType').isIn(['congressional', 'organization', 'campaign']).withMessage('Valid entity type required')
    ],
    handleValidationErrors,
    asyncHandler(userController.addToFavorites)
);

/**
 * DELETE /api/user/favorites/:entityId
 * Remove entity from favorites
 */
router.delete('/favorites/:entityId', 
    [param('entityId').notEmpty()],
    handleValidationErrors,
    asyncHandler(userController.removeFromFavorites)
);

/**
 * GET /api/user/alignment
 * Get user's political alignment analysis
 */
router.get('/alignment', 
    asyncHandler(userController.getAlignment)
);

/**
 * PUT /api/user/alignment
 * Update user's alignment values
 */
router.put('/alignment', 
    [
        body('economic').isFloat({ min: -1, max: 1 }),
        body('social').isFloat({ min: -1, max: 1 }),
        body('institutional').isFloat({ min: -1, max: 1 })
    ],
    handleValidationErrors,
    asyncHandler(userController.updateAlignment)
);

export default router;