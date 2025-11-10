import express from 'express';
import { body, param, query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import civicEngagementController from '../controllers/civicEngagementController.js';

const router = express.Router();

// ===== CAMPAIGN MANAGEMENT ROUTES =====

/**
 * POST /api/civic/campaigns
 * Create a new campaign or petition
 * Requires authentication
 */
router.post('/campaigns',
    authenticateToken,
    [
        body('title').isLength({ min: 10, max: 255 }).withMessage('Title must be 10-255 characters'),
        body('description').isLength({ min: 50 }).withMessage('Description must be at least 50 characters'),
        body('campaignType').isIn(['petition', 'awareness', 'fundraising', 'advocacy']).withMessage('Invalid campaign type'),
        body('targetSignatures').optional().isInt({ min: 1, max: 1000000 }).withMessage('Target signatures must be 1-1,000,000'),
        body('targetDate').optional().isISO8601().withMessage('Target date must be valid ISO 8601 date'),
        body('tags').optional().isArray().withMessage('Tags must be an array'),
        body('geographicScope').optional().isIn(['local', 'state', 'national']).withMessage('Invalid geographic scope'),
        // Petition-specific fields
        body('petitionText').if(body('campaignType').equals('petition')).notEmpty().withMessage('Petition text required for petitions'),
        body('targetEntity').if(body('campaignType').equals('petition')).notEmpty().withMessage('Target entity required for petitions'),
        body('targetEntityType').if(body('campaignType').equals('petition')).isIn(['representative', 'committee', 'agency', 'organization']).withMessage('Invalid target entity type')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.createCampaign)
);

/**
 * GET /api/civic/campaigns
 * Get campaigns with optional filtering
 * Public endpoint
 */
router.get('/campaigns',
    [
        query('status').optional().isIn(['draft', 'active', 'completed', 'suspended']).withMessage('Invalid status'),
        query('type').optional().isIn(['petition', 'awareness', 'fundraising', 'advocacy']).withMessage('Invalid campaign type'),
        query('scope').optional().isIn(['local', 'state', 'national']).withMessage('Invalid geographic scope'),
        query('tags').optional().isString().withMessage('Tags must be comma-separated string'),
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
        query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be non-negative'),
        query('sortBy').optional().isIn(['created_at', 'updated_at', 'current_signatures', 'title']).withMessage('Invalid sort field'),
        query('sortOrder').optional().isIn(['ASC', 'DESC']).withMessage('Sort order must be ASC or DESC')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.getCampaigns)
);

/**
 * GET /api/civic/campaigns/:id
 * Get specific campaign details
 * Public endpoint
 */
router.get('/campaigns/:id',
    [
        param('id').isUUID().withMessage('Invalid campaign ID')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.getCampaignById)
);

/**
 * PUT /api/civic/campaigns/:id
 * Update campaign (only by creator)
 * Requires authentication
 */
router.put('/campaigns/:id',
    authenticateToken,
    [
        param('id').isUUID().withMessage('Invalid campaign ID'),
        body('title').optional().isLength({ min: 10, max: 255 }).withMessage('Title must be 10-255 characters'),
        body('description').optional().isLength({ min: 50 }).withMessage('Description must be at least 50 characters'),
        body('targetSignatures').optional().isInt({ min: 1, max: 1000000 }).withMessage('Target signatures must be 1-1,000,000'),
        body('targetDate').optional().isISO8601().withMessage('Target date must be valid ISO 8601 date'),
        body('tags').optional().isArray().withMessage('Tags must be an array'),
        body('status').optional().isIn(['draft', 'active', 'completed', 'suspended']).withMessage('Invalid status')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.updateCampaign)
);

// ===== PETITION SIGNING ROUTES =====

/**
 * POST /api/civic/petitions/:petitionId/sign
 * Sign a petition
 * Requires authentication
 */
router.post('/petitions/:petitionId/sign',
    authenticateToken,
    [
        param('petitionId').isUUID().withMessage('Invalid petition ID'),
        body('signatureName').isLength({ min: 2, max: 255 }).withMessage('Signature name must be 2-255 characters'),
        body('email').optional().isEmail().withMessage('Invalid email address'),
        body('zipCode').optional().isLength({ min: 5, max: 10 }).withMessage('Invalid zip code'),
        body('comments').optional().isLength({ max: 1000 }).withMessage('Comments must be less than 1000 characters'),
        body('isAnonymous').optional().isBoolean().withMessage('isAnonymous must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.signPetition)
);

// ===== USER ENGAGEMENT ROUTES =====

/**
 * POST /api/civic/favorites
 * Add entity to user favorites
 * Requires authentication
 */
router.post('/favorites',
    authenticateToken,
    [
        body('entityType').notEmpty().withMessage('Entity type is required'),
        body('entityId').notEmpty().withMessage('Entity ID is required'),
        body('metadata').optional().isObject().withMessage('Metadata must be an object')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.addToFavorites)
);

/**
 * GET /api/civic/favorites
 * Get user favorites
 * Requires authentication
 */
router.get('/favorites',
    authenticateToken,
    [
        query('entityType').optional().isString().withMessage('Entity type must be string')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.getUserFavorites)
);

/**
 * GET /api/civic/engagement/stats
 * Get user engagement statistics
 * Requires authentication
 */
router.get('/engagement/stats',
    authenticateToken,
    asyncHandler(civicEngagementController.getUserEngagementStats)
);

// ===== NOTIFICATION ROUTES =====

/**
 * POST /api/civic/notifications/subscribe
 * Subscribe to notifications
 * Requires authentication
 */
router.post('/notifications/subscribe',
    authenticateToken,
    [
        body('notificationType').isIn(['bill_updates', 'voting_alerts', 'campaign_milestones', 'petition_updates', 'representative_responses', 'civic_reminders']).withMessage('Invalid notification type'),
        body('entityType').optional().isString().withMessage('Entity type must be string'),
        body('entityId').optional().isString().withMessage('Entity ID must be string'),
        body('keywords').optional().isArray().withMessage('Keywords must be an array'),
        body('deliveryMethod').optional().isIn(['email', 'sms', 'push', 'in_app']).withMessage('Invalid delivery method'),
        body('frequency').optional().isIn(['immediate', 'daily', 'weekly']).withMessage('Invalid frequency')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.subscribeToNotifications)
);

/**
 * GET /api/civic/notifications
 * Get user notification subscriptions
 * Requires authentication
 */
router.get('/notifications',
    authenticateToken,
    asyncHandler(civicEngagementController.getUserNotifications)
);

/**
 * POST /api/civic/notifications/bill/:billId
 * Send bill update notification (admin/system use)
 * Requires authentication
 */
router.post('/notifications/bill/:billId',
    authenticateToken,
    [
        param('billId').notEmpty().withMessage('Bill ID is required'),
        body('updateType').notEmpty().withMessage('Update type is required'),
        body('content').notEmpty().withMessage('Content is required')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.sendBillUpdateNotification)
);

// ===== REPRESENTATIVE CONTACT ROUTES =====

/**
 * POST /api/civic/contact-representative
 * Contact a representative
 * Requires authentication
 */
router.post('/contact-representative',
    authenticateToken,
    [
        body('representativeId').notEmpty().withMessage('Representative ID is required'),
        body('contactType').isIn(['email', 'phone', 'form', 'letter', 'meeting']).withMessage('Invalid contact type'),
        body('subject').isLength({ min: 10, max: 255 }).withMessage('Subject must be 10-255 characters'),
        body('message').isLength({ min: 50, max: 5000 }).withMessage('Message must be 50-5000 characters'),
        body('contactMethodUsed').optional().isString().withMessage('Contact method must be string'),
        body('campaignId').optional().isUUID().withMessage('Invalid campaign ID'),
        body('billId').optional().isString().withMessage('Bill ID must be string')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.contactRepresentative)
);

/**
 * GET /api/civic/contact-history
 * Get user's representative contact history
 * Requires authentication
 */
router.get('/contact-history',
    authenticateToken,
    [
        query('representativeId').optional().isString().withMessage('Representative ID must be string')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.getContactHistory)
);

/**
 * PUT /api/civic/contact/:contactId/status
 * Update contact status (response received, etc.)
 * Requires authentication
 */
router.put('/contact/:contactId/status',
    authenticateToken,
    [
        param('contactId').isUUID().withMessage('Invalid contact ID'),
        body('status').optional().isIn(['draft', 'sent', 'delivered', 'responded', 'failed']).withMessage('Invalid status'),
        body('responseReceived').optional().isBoolean().withMessage('responseReceived must be boolean'),
        body('responseContent').optional().isString().withMessage('Response content must be string'),
        body('responseDate').optional().isISO8601().withMessage('Response date must be valid ISO 8601 date')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.updateContactStatus)
);

// ===== RECOMMENDATION ROUTES =====

/**
 * POST /api/civic/recommendations/generate
 * Generate personalized civic action recommendations
 * Requires authentication
 */
router.post('/recommendations/generate',
    authenticateToken,
    asyncHandler(civicEngagementController.generateRecommendations)
);

/**
 * GET /api/civic/recommendations
 * Get user's civic action recommendations
 * Requires authentication
 */
router.get('/recommendations',
    authenticateToken,
    [
        query('includeCompleted').optional().isBoolean().withMessage('includeCompleted must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.getUserRecommendations)
);

/**
 * PUT /api/civic/recommendations/:recommendationId
 * Update recommendation status (dismiss, complete, etc.)
 * Requires authentication
 */
router.put('/recommendations/:recommendationId',
    authenticateToken,
    [
        param('recommendationId').isUUID().withMessage('Invalid recommendation ID'),
        body('isDismissed').optional().isBoolean().withMessage('isDismissed must be boolean'),
        body('isCompleted').optional().isBoolean().withMessage('isCompleted must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.updateRecommendationStatus)
);

// ===== ANALYTICS ROUTES =====

/**
 * GET /api/civic/dashboard
 * Get civic engagement dashboard with metrics
 * Optional authentication for user-specific stats
 */
router.get('/dashboard',
    optionalAuth,
    [
        query('dateRange').optional().isString().withMessage('Date range must be string')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.getEngagementDashboard)
);

// ===== USER INTEREST MANAGEMENT =====

/**
 * PUT /api/civic/interests
 * Update user interests for personalized recommendations
 * Requires authentication
 */
router.put('/interests',
    authenticateToken,
    [
        body('interests').isArray().withMessage('Interests must be an array'),
        body('interests.*.category').notEmpty().withMessage('Interest category is required'),
        body('interests.*.subcategory').optional().isString().withMessage('Subcategory must be string'),
        body('interests.*.interestLevel').isInt({ min: 1, max: 10 }).withMessage('Interest level must be 1-10'),
        body('interests.*.keywords').optional().isArray().withMessage('Keywords must be an array')
    ],
    handleValidationErrors,
    asyncHandler(civicEngagementController.updateUserInterests)
);

export default router;