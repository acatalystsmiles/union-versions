import express from 'express';
import { body, param, query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import mlPredictionController from '../controllers/mlPredictionController.js';

const router = express.Router();

/**
 * GET /api/ml-predictions/dashboard
 * Get ML prediction dashboard overview
 */
router.get('/dashboard',
    [
        query('sample_member_ids').optional().isArray().withMessage('sample_member_ids must be an array'),
        query('sample_bill_category').optional().isString().withMessage('sample_bill_category must be a string')
    ],
    handleValidationErrors,
    asyncHandler(mlPredictionController.getMLPredictionDashboard)
);

/**
 * GET /api/ml-predictions/member/:id/patterns
 * Analyze historical voting patterns for a specific member
 */
router.get('/member/:id/patterns',
    [
        param('id').notEmpty().withMessage('Member ID is required'),
        query('timeframe').optional().isIn(['6months', '1year', '2years']).withMessage('Invalid timeframe'),
        query('category').optional().isString().withMessage('Category must be a string')
    ],
    handleValidationErrors,
    asyncHandler(mlPredictionController.analyzeHistoricalPatterns)
);

/**
 * POST /api/ml-predictions/similarity-analysis
 * Calculate member similarity scoring based on voting history
 */
router.post('/similarity-analysis',
    [
        body('member_ids')
            .isArray({ min: 2, max: 20 })
            .withMessage('member_ids must be an array with 2-20 member IDs'),
        body('member_ids.*')
            .isString()
            .notEmpty()
            .withMessage('Each member ID must be a non-empty string'),
        body('include_opposition')
            .optional()
            .isBoolean()
            .withMessage('include_opposition must be a boolean'),
        body('min_common_votes')
            .optional()
            .isInt({ min: 1, max: 1000 })
            .withMessage('min_common_votes must be an integer between 1 and 1000')
    ],
    handleValidationErrors,
    asyncHandler(mlPredictionController.calculateMemberSimilarity)
);

/**
 * POST /api/ml-predictions/bill-success
 * Predict bill success probability using ML algorithms
 */
router.post('/bill-success',
    [
        body('bill_info').isObject().withMessage('bill_info is required and must be an object'),
        body('bill_info.title').optional().isString().withMessage('bill title must be a string'),
        body('bill_info.category').optional().isString().withMessage('bill category must be a string'),
        body('bill_info.expected_democratic_support')
            .optional()
            .isFloat({ min: 0, max: 100 })
            .withMessage('expected_democratic_support must be a number between 0 and 100'),
        body('bill_info.expected_republican_support')
            .optional()
            .isFloat({ min: 0, max: 100 })
            .withMessage('expected_republican_support must be a number between 0 and 100'),
        body('bill_info.bipartisan_support')
            .optional()
            .isBoolean()
            .withMessage('bipartisan_support must be a boolean'),
        body('options.chamber')
            .optional()
            .isIn(['House', 'Senate', 'both'])
            .withMessage('chamber must be House, Senate, or both'),
        body('options.include_swing_analysis')
            .optional()
            .isBoolean()
            .withMessage('include_swing_analysis must be a boolean'),
        body('options.confidence_threshold')
            .optional()
            .isFloat({ min: 0, max: 1 })
            .withMessage('confidence_threshold must be a number between 0 and 1')
    ],
    handleValidationErrors,
    asyncHandler(mlPredictionController.predictBillSuccess)
);

/**
 * POST /api/ml-predictions/scenario-analysis
 * Perform what-if scenario analysis for proposed legislation
 */
router.post('/scenario-analysis',
    [
        body('bill_info').isObject().withMessage('bill_info is required and must be an object'),
        body('scenarios')
            .isArray({ min: 1, max: 10 })
            .withMessage('scenarios must be an array with 1-10 scenarios'),
        body('scenarios.*.name')
            .isString()
            .notEmpty()
            .withMessage('Each scenario must have a non-empty name'),
        body('scenarios.*.description')
            .isString()
            .notEmpty()
            .withMessage('Each scenario must have a non-empty description'),
        body('scenarios.*.type')
            .optional()
            .isString()
            .withMessage('scenario type must be a string'),
        body('scenarios.*.modifications')
            .optional()
            .isArray()
            .withMessage('scenario modifications must be an array'),
        body('options.include_detailed_analysis')
            .optional()
            .isBoolean()
            .withMessage('include_detailed_analysis must be a boolean')
    ],
    handleValidationErrors,
    asyncHandler(mlPredictionController.performWhatIfAnalysis)
);

/**
 * POST /api/ml-predictions/confidence-scoring
 * Build comprehensive confidence scoring for predictions
 */
router.post('/confidence-scoring',
    [
        body('prediction_data').isObject().withMessage('prediction_data is required and must be an object'),
        body('historical_accuracy')
            .optional()
            .isObject()
            .withMessage('historical_accuracy must be an object if provided'),
        body('prediction_data.sample_size')
            .optional()
            .isInt({ min: 1 })
            .withMessage('sample_size must be a positive integer'),
        body('prediction_data.data_completeness')
            .optional()
            .isFloat({ min: 0, max: 1 })
            .withMessage('data_completeness must be a number between 0 and 1'),
        body('prediction_data.prediction_type')
            .optional()
            .isString()
            .withMessage('prediction_type must be a string')
    ],
    handleValidationErrors,
    asyncHandler(mlPredictionController.buildConfidenceScoring)
);

/**
 * GET /api/ml-predictions/model-performance
 * Get prediction model performance metrics and validation results
 */
router.get('/model-performance',
    [
        query('model_type')
            .optional()
            .isIn(['bill_success_prediction', 'member_similarity', 'voting_pattern_analysis', 'all'])
            .withMessage('Invalid model_type'),
        query('time_period')
            .optional()
            .isIn(['3months', '6months', '1year'])
            .withMessage('Invalid time_period')
    ],
    handleValidationErrors,
    asyncHandler(mlPredictionController.getModelPerformance)
);

/**
 * POST /api/ml-predictions/batch-analysis
 * Perform batch analysis on multiple members and bills
 */
router.post('/batch-analysis',
    [
        body('member_ids')
            .optional()
            .isArray({ max: 50 })
            .withMessage('member_ids must be an array with max 50 members'),
        body('bill_infos')
            .optional()
            .isArray({ max: 20 })
            .withMessage('bill_infos must be an array with max 20 bills'),
        body('analysis_types')
            .isArray({ min: 1 })
            .withMessage('analysis_types must be an array with at least one type'),
        body('analysis_types.*')
            .isIn(['similarity', 'patterns', 'predictions', 'confidence'])
            .withMessage('Invalid analysis type'),
        body('options.parallel_processing')
            .optional()
            .isBoolean()
            .withMessage('parallel_processing must be a boolean')
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        const { member_ids = [], bill_infos = [], analysis_types, options = {} } = req.body;
        
        try {
            console.log(`🔄 Performing batch analysis: ${analysis_types.join(', ')}`);
            
            const results = {
                member_analyses: [],
                bill_predictions: [],
                similarity_analyses: [],
                confidence_scores: [],
                summary: {
                    total_members: member_ids.length,
                    total_bills: bill_infos.length,
                    analysis_types: analysis_types,
                    processing_time: Date.now()
                }
            };
            
            // Process member pattern analyses
            if (analysis_types.includes('patterns') && member_ids.length > 0) {
                for (const memberId of member_ids.slice(0, 10)) { // Limit to 10 for performance
                    try {
                        const analysis = await mlPredictionController.analyzeHistoricalPatterns({
                            params: { id: memberId },
                            query: {}
                        }, { json: () => {} });
                        results.member_analyses.push({ member_id: memberId, analysis });
                    } catch (error) {
                        results.member_analyses.push({ 
                            member_id: memberId, 
                            error: error.message 
                        });
                    }
                }
            }
            
            // Process bill predictions
            if (analysis_types.includes('predictions') && bill_infos.length > 0) {
                for (const billInfo of bill_infos.slice(0, 10)) { // Limit to 10 for performance
                    try {
                        const prediction = await mlPredictionController.predictBillSuccess({
                            body: { bill_info: billInfo }
                        }, { json: () => {} });
                        results.bill_predictions.push({ bill_info: billInfo, prediction });
                    } catch (error) {
                        results.bill_predictions.push({ 
                            bill_info: billInfo, 
                            error: error.message 
                        });
                    }
                }
            }
            
            // Process similarity analyses
            if (analysis_types.includes('similarity') && member_ids.length >= 2) {
                const batchSize = Math.min(member_ids.length, 5);
                try {
                    const similarity = await mlPredictionController.calculateMemberSimilarity({
                        body: { member_ids: member_ids.slice(0, batchSize) }
                    }, { json: () => {} });
                    results.similarity_analyses.push(similarity);
                } catch (error) {
                    results.similarity_analyses.push({ error: error.message });
                }
            }
            
            results.summary.processing_time = Date.now() - results.summary.processing_time;
            
            res.json({
                success: true,
                data: {
                    batch_results: results,
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            throw error;
        }
    })
);

export default router;