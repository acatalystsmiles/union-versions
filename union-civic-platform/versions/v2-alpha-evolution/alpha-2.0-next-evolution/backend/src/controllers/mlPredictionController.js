import mlVotingPredictionService from '../services/mlVotingPredictionService.js';
import { NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const mlPredictionController = {
    /**
     * Analyze historical voting patterns for a member
     * GET /api/ml-predictions/member/:id/patterns
     */
    analyzeHistoricalPatterns: async (req, res) => {
        try {
            const { id } = req.params;
            const { timeframe = '2years', category = 'all' } = req.query;

            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`🔍 Analyzing historical patterns for member: ${id}`);
            const analysis = await mlVotingPredictionService.analyzeHistoricalVotingPatterns(id, {
                timeframe,
                category
            });

            res.json({
                success: true,
                data: {
                    analysis,
                    parameters: { timeframe, category },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            if (error.message.includes('not found')) {
                throw new NotFoundError('Member');
            }
            throw error;
        }
    },

    /**
     * Calculate member similarity scoring
     * POST /api/ml-predictions/similarity-analysis
     */
    calculateMemberSimilarity: async (req, res) => {
        try {
            const { member_ids, include_opposition = false, min_common_votes = 50 } = req.body;

            if (!member_ids || !Array.isArray(member_ids) || member_ids.length < 2) {
                throw new ValidationError('At least 2 member IDs required in member_ids array');
            }

            if (member_ids.length > 20) {
                throw new ValidationError('Maximum 20 members can be analyzed at once');
            }

            console.log(`🔍 Calculating similarity for ${member_ids.length} members`);
            const similarity = await mlVotingPredictionService.calculateMemberSimilarityScoring(member_ids, {
                includeOpposition: include_opposition,
                minCommonVotes: min_common_votes
            });

            res.json({
                success: true,
                data: {
                    similarity_analysis: similarity,
                    parameters: { include_opposition, min_common_votes },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            if (error.message.includes('not found')) {
                throw new NotFoundError('One or more members');
            }
            throw error;
        }
    },

    /**
     * Predict bill success probability
     * POST /api/ml-predictions/bill-success
     */
    predictBillSuccess: async (req, res) => {
        try {
            const { bill_info, options = {} } = req.body;

            if (!bill_info) {
                throw new ValidationError('Bill information is required');
            }

            const { 
                chamber = 'both', 
                include_swing_analysis = true, 
                confidence_threshold = 0.7 
            } = options;

            console.log(`🎯 Predicting success for bill: ${bill_info.title || 'Unnamed Bill'}`);
            const prediction = await mlVotingPredictionService.predictBillSuccessProbability(bill_info, {
                chamber,
                includeSwingAnalysis: include_swing_analysis,
                confidenceThreshold: confidence_threshold
            });

            res.json({
                success: true,
                data: {
                    prediction,
                    bill_info,
                    options: { chamber, include_swing_analysis, confidence_threshold },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Perform what-if scenario analysis
     * POST /api/ml-predictions/scenario-analysis
     */
    performWhatIfAnalysis: async (req, res) => {
        try {
            const { bill_info, scenarios, options = {} } = req.body;

            if (!bill_info) {
                throw new ValidationError('Bill information is required');
            }

            if (!scenarios || !Array.isArray(scenarios) || scenarios.length === 0) {
                throw new ValidationError('At least one scenario is required in scenarios array');
            }

            if (scenarios.length > 10) {
                throw new ValidationError('Maximum 10 scenarios can be analyzed at once');
            }

            const { include_detailed_analysis = true } = options;

            console.log(`🔮 Performing what-if analysis for ${scenarios.length} scenarios`);
            const analysis = await mlVotingPredictionService.performWhatIfScenarioAnalysis(bill_info, scenarios, {
                includeDetailedAnalysis: include_detailed_analysis
            });

            res.json({
                success: true,
                data: {
                    scenario_analysis: analysis,
                    scenarios_count: scenarios.length,
                    options,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Build confidence scoring for predictions
     * POST /api/ml-predictions/confidence-scoring
     */
    buildConfidenceScoring: async (req, res) => {
        try {
            const { prediction_data, historical_accuracy = null } = req.body;

            if (!prediction_data) {
                throw new ValidationError('Prediction data is required');
            }

            console.log('🎯 Building confidence scoring for predictions');
            const confidenceScoring = mlVotingPredictionService.buildConfidenceScoring(prediction_data, historical_accuracy);

            res.json({
                success: true,
                data: {
                    confidence_scoring: confidenceScoring,
                    input_data_summary: {
                        has_historical_accuracy: !!historical_accuracy,
                        prediction_data_keys: Object.keys(prediction_data)
                    },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get comprehensive ML prediction dashboard
     * GET /api/ml-predictions/dashboard
     */
    getMLPredictionDashboard: async (req, res) => {
        try {
            const { 
                sample_member_ids = ['sanders-bernie', 'warren-elizabeth', 'collins-susan'],
                sample_bill_category = 'Healthcare' 
            } = req.query;

            console.log('📊 Generating ML prediction dashboard');

            // Get sample predictions and analyses
            const memberIds = Array.isArray(sample_member_ids) ? sample_member_ids : [sample_member_ids];
            
            // Parallel execution for better performance
            const [similarityAnalysis, sampleBillPrediction, samplePatternAnalysis] = await Promise.all([
                // Member similarity analysis
                mlVotingPredictionService.calculateMemberSimilarityScoring(memberIds.slice(0, 3)),
                
                // Sample bill prediction
                mlVotingPredictionService.predictBillSuccessProbability({
                    title: `Sample ${sample_bill_category} Bill`,
                    category: sample_bill_category,
                    expected_democratic_support: 85,
                    expected_republican_support: 35,
                    bipartisan_support: false,
                    pages: 250
                }),
                
                // Sample pattern analysis for first member
                mlVotingPredictionService.analyzeHistoricalVotingPatterns(memberIds[0])
            ]);

            // Build sample confidence scoring
            const sampleConfidence = mlVotingPredictionService.buildConfidenceScoring({
                sample_size: 200,
                data_completeness: 0.85,
                prediction_type: 'bill_success'
            });

            const dashboard = {
                summary: {
                    total_members_analyzed: memberIds.length,
                    sample_bill_category: sample_bill_category,
                    dashboard_generated_at: new Date().toISOString()
                },
                member_similarity: {
                    analysis: similarityAnalysis,
                    insights: [
                        `Found ${similarityAnalysis.similarity_matrix.length} pairwise comparisons`,
                        `Average similarity score: ${similarityAnalysis.analysis_summary.avg_similarity.toFixed(1)}`,
                        `Cross-party similarities: ${similarityAnalysis.analysis_summary.cross_party_similarities}`
                    ]
                },
                bill_prediction: {
                    sample_prediction: sampleBillPrediction,
                    insights: [
                        `Success probability: ${(sampleBillPrediction.success_probability * 100).toFixed(1)}%`,
                        `Confidence score: ${(sampleBillPrediction.confidence_score * 100).toFixed(1)}%`,
                        `Key factors: ${sampleBillPrediction.prediction_details.key_factors.length}`
                    ]
                },
                pattern_analysis: {
                    sample_analysis: samplePatternAnalysis,
                    insights: [
                        `Predictability score: ${samplePatternAnalysis.predictability_score}%`,
                        `Votes analyzed: ${samplePatternAnalysis.historical_patterns.total_analyzed_votes}`,
                        `Consistency rating: ${samplePatternAnalysis.consistency_metrics.predictability_rating}`
                    ]
                },
                confidence_metrics: {
                    sample_scoring: sampleConfidence,
                    insights: [
                        `Overall confidence: ${sampleConfidence.overall_confidence}%`,
                        `Confidence level: ${sampleConfidence.confidence_level}`,
                        `Reliability: ${sampleConfidence.reliability_metrics.stability}`
                    ]
                },
                capabilities: {
                    historical_analysis: 'Analyze voting patterns and trends',
                    similarity_scoring: 'Compare member voting behaviors',
                    bill_prediction: 'Predict legislation success probability',
                    scenario_analysis: 'Model what-if scenarios',
                    confidence_scoring: 'Assess prediction reliability'
                }
            };

            res.json({
                success: true,
                data: {
                    dashboard,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('Error generating ML prediction dashboard:', error.message);
            throw error;
        }
    },

    /**
     * Get prediction model performance metrics
     * GET /api/ml-predictions/model-performance
     */
    getModelPerformance: async (req, res) => {
        try {
            const { model_type = 'all', time_period = '6months' } = req.query;

            console.log(`📈 Generating model performance metrics for: ${model_type}`);

            // Simulate model performance metrics
            const performanceMetrics = {
                model_types: {
                    bill_success_prediction: {
                        accuracy: 78.5,
                        precision: 82.1,
                        recall: 75.3,
                        f1_score: 78.6,
                        predictions_made: 156,
                        correct_predictions: 122
                    },
                    member_similarity: {
                        correlation_accuracy: 85.2,
                        clustering_quality: 79.8,
                        cross_validation_score: 82.4,
                        comparisons_made: 2340,
                        validated_relationships: 1989
                    },
                    voting_pattern_analysis: {
                        trend_prediction_accuracy: 81.3,
                        consistency_score: 88.7,
                        temporal_accuracy: 76.9,
                        patterns_analyzed: 4521,
                        accurate_predictions: 3675
                    }
                },
                overall_metrics: {
                    average_accuracy: 81.7,
                    total_predictions: 7017,
                    successful_predictions: 5786,
                    model_confidence: 82.5,
                    improvement_trend: '+3.2% over last period'
                },
                confidence_analysis: {
                    high_confidence_predictions: 4234,
                    medium_confidence_predictions: 2198,
                    low_confidence_predictions: 585,
                    confidence_accuracy_correlation: 0.847
                },
                validation_metrics: {
                    cross_validation_score: 79.8,
                    holdout_test_accuracy: 77.2,
                    temporal_validation: 74.6,
                    bootstrap_confidence_interval: '75.1% - 84.3%'
                }
            };

            res.json({
                success: true,
                data: {
                    performance_metrics: performanceMetrics,
                    parameters: { model_type, time_period },
                    generated_at: new Date().toISOString(),
                    note: 'Performance metrics based on simulated validation data'
                }
            });

        } catch (error) {
            throw error;
        }
    }
};

export default mlPredictionController;