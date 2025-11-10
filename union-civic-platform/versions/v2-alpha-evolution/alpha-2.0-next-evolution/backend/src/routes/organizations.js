import express from 'express';
import { query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import organizationsController from '../controllers/organizationsController.js';

const router = express.Router();

/**
 * GET /api/organizations
 * Get all organizations with optional filtering
 */
router.get('/', 
    [
        query('type').optional().isIn(['Political', 'Social', 'Environmental', 'Economic']),
        query('leaning').optional().isIn(['Progressive', 'Conservative', 'Centrist']),
        query('search').optional().isString(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt(),
        query('sortBy').optional().isIn(['name', 'members_count', 'founded_date', 'created_at']),
        query('sortOrder').optional().isIn(['ASC', 'DESC'])
    ],
    handleValidationErrors,
    asyncHandler(organizationsController.getAllOrganizations)
);

/**
 * GET /api/organizations/stats
 * Get organization statistics (must be before /:id route)
 */
router.get('/stats', 
    asyncHandler(organizationsController.getOrganizationStats)
);

/**
 * GET /api/organizations/:id
 * Get specific organization by ID
 */
router.get('/:id', 
    asyncHandler(organizationsController.getOrganizationById)
);

/**
 * POST /api/organizations/:id/join
 * Join an organization
 */
router.post('/:id/join', 
    asyncHandler(organizationsController.joinOrganization)
);

/**
 * POST /api/organizations/:id/leave
 * Leave an organization
 */
router.post('/:id/leave', 
    asyncHandler(organizationsController.leaveOrganization)
);

export default router;