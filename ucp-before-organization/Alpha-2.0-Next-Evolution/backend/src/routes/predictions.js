import express from 'express';
import { query, param, body } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import predictionController from '../controllers/predictionController.js';

const router = express.Router();

/**
 * GET /api/predictions/member/:id/patterns
 * Analyze historical voting patterns for predictive modeling
 */
router.get('/member/:id/patterns',
    [
        param('id').notEmpty().withMessage('Member ID is required')
    ],
    handleValidationErrors,
    asyncHandler(predictionController.getMemberVotingPatterns)
);

/**
 * GET /api/predictions/similarity
 * Calculate member similarity scores based on voting history
 * Query params: ?memberA=id1&memberB=id2
 */
router.get('/similarity',
    [
        query('memberA').notEmpty().withMessage('Member A ID is required'),
        query('memberB').notEmpty().withMessage('Member B ID is required')
    ],
    handleValidationErrors,
    asyncHandler(predictionController.calculateMemberSimilarity)
);

/**
 * POST /api/predictions/bill-success
 * Predict bill success probability
 * Body: { bill_info: {...}, target_chamber: "House|Senate|both" }
 */
router.post('/bill-success',
    [
        body('bill_info').isObject().withMessage('Bill information object is required'),
        body('bill_info.title').notEmpty().withMessage('Bill title is required'),
        body('target_chamber').optional().isIn(['House', 'Senate', 'both'])
    ],
    handleValidationErrors,
    asyncHandler(predictionController.predictBillSuccess)
);

/**
 * POST /api/predictions/what-if
 * Perform what-if scenario analysis for proposed legislation
 * Body: { bill_info: {...}, scenarios: [...] }
 */
router.post('/what-if',
    [
        body('bill_info').isObject().withMessage('Bill information object is required'),
        body('bill_info.title').notEmpty().withMessage('Bill title is required'),
        body('scenarios').isArray({ min: 1 }).withMessage('At least one scenario is required')
    ],
    handleValidationErrors,
    asyncHandler(predictionController.performWhatIfAnalysis)
);

/**
 * POST /api/predictions/confidence-score
 * Calculate confidence score for a specific prediction
 * Body: { prediction: {...}, factors?: {...} }
 */
router.post('/confidence-score',
    [
        body('prediction').isObject().withMessage('Prediction object is required'),
        body('factors').optional().isObject()
    ],
    handleValidationErrors,
    asyncHandler(predictionController.calculateConfidenceScore)
);

/**
 * GET /api/predictions/member/:id/predict-vote
 * Predict how a member would vote on a hypothetical bill
 * Query params: ?bill_info={"title":"Bill Name","category":"Healthcare",...}
 */
router.get('/member/:id/predict-vote',
    [
        param('id').notEmpty().withMessage('Member ID is required'),
        query('bill_info').notEmpty().withMessage('Bill information is required as JSON string')
    ],
    handleValidationErrors,
    asyncHandler(predictionController.predictMemberVote)
);

/**
 * GET /api/predictions/batch-similarity
 * Calculate similarity scores for multiple member pairs
 * Query params: ?members=id1,id2,id3,id4
 */
router.get('/batch-similarity',
    [
        query('members').notEmpty().withMessage('Member IDs are required (comma-separated)')
    ],
    handleValidationErrors,
    asyncHandler(predictionController.batchSimilarityAnalysis)
);

/**
 * GET /api/predictions/trending
 * Get trending predictions and insights
 */
router.get('/trending',
    asyncHandler(predictionController.getTrendingPredictions)
);

export default router;