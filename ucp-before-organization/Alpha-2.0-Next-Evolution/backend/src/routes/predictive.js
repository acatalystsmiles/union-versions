import express from 'express';
import { query, param, body } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import predictiveController from '../controllers/predictiveController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/predictive/dashboard
 * Get comprehensive predictive analytics dashboard
 */
router.get('/dashboard', 
    asyncHandler(predictiveController.getPredictiveDashboard)
);

/**
 * POST /api/predictive/vote/:memberId
 * Predict voting behavior for specific member on a bill
 */
router.post('/vote/:memberId',
    [
        param('memberId').notEmpty().withMessage('Member ID is required'),
        body('bill_info').optional().isObject(),
        body('include_confidence_factors').optional().isBoolean(),
        body('model_version').optional().isIn(['v1.0', 'v2.0', 'v2.1']),
        body('historical_depth').optional().isIn(['1year', '2years', '4years'])
    ],
    handleValidationErrors,
    asyncHandler(predictiveController.predictMemberVote)
);

/**
 * GET /api/predictive/bill/:billId/success
 * Predict bill success probability and legislative outcomes
 */
router.get('/bill/:billId/success',
    [
        param('billId').notEmpty().withMessage('Bill ID is required'),
        query('include_timeline_prediction').optional().isBoolean(),
        query('include_amendment_likelihood').optional().isBoolean(),
        query('scenario_analysis').optional().isBoolean()
    ],
    handleValidationErrors,
    asyncHandler(predictiveController.predictBillSuccess)
);

/**
 * GET /api/predictive/trends
 * Analyze and predict political trends
 * Query params: ?timeframe=6months&categories=voting_patterns,coalition_shifts&confidence_threshold=0.6
 */
router.get('/trends',
    [
        query('timeframe').optional().isIn(['3months', '6months', '1year', '2years']),
        query('categories').optional().matches(/^[a-z_,]+$/),
        query('confidence_threshold').optional().isFloat({ min: 0, max: 1 })
    ],
    handleValidationErrors,
    asyncHandler(predictiveController.predictPoliticalTrends)
);

/**
 * POST /api/predictive/scenario
 * Run scenario analysis for what-if predictions
 */
router.post('/scenario',
    [
        body('scenario').notEmpty().withMessage('Scenario object is required'),
        body('scenario.name').notEmpty().withMessage('Scenario name is required'),
        body('scenario_type').optional().isIn(['voting_behavior', 'coalition_formation', 'bill_passage', 'influence_shift']),
        body('variables').optional().isObject(),
        body('confidence_threshold').optional().isFloat({ min: 0, max: 1 })
    ],
    handleValidationErrors,
    asyncHandler(predictiveController.runScenarioAnalysis)
);

/**
 * POST /api/predictive/batch
 * Get batch predictions for multiple members or bills
 */
router.post('/batch',
    [
        body('prediction_type').isIn(['voting_behavior', 'bill_success', 'influence_ranking']).withMessage('Valid prediction type is required'),
        body('target_ids').isArray({ min: 1, max: 50 }).withMessage('target_ids must be an array with 1-50 items'),
        body('bill_info').optional().isObject(),
        body('options').optional().isObject()
    ],
    handleValidationErrors,
    asyncHandler(predictiveController.getBatchPredictions)
);

/**
 * GET /api/predictive/models/performance
 * Get model performance metrics and analytics
 * Query params: ?model_type=voting_predictions&timeframe=3months&include_details=true
 */
router.get('/models/performance',
    [
        query('model_type').optional().isIn(['voting_predictions', 'bill_success', 'trend_analysis', 'all']),
        query('timeframe').optional().isIn(['1month', '3months', '6months', '1year']),
        query('include_details').optional().isBoolean()
    ],
    handleValidationErrors,
    asyncHandler(predictiveController.getModelPerformance)
);

export default router;