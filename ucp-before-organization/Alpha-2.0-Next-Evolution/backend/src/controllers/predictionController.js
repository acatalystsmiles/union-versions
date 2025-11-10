import votingPredictionService from '../services/votingPredictionService.js';
import { NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const predictionController = {
    /**
     * GET /api/predictions/member/:id/patterns
     * Analyze historical voting patterns for predictive modeling
     */
    getMemberVotingPatterns: async (req, res) => {
        try {
            const { id } = req.params;
            
            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`🧠 Analyzing voting patterns for predictive modeling: ${id}`);
            const patterns = await votingPredictionService.analyzeHistoricalVotingPatterns(id);

            res.json({
                success: true,
                data: {
                    patterns,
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
     * GET /api/predictions/similarity
     * Calculate member similarity scores based on voting history
     */
    calculateMemberSimilarity: async (req, res) => {
        try {
            const { memberA, memberB } = req.query;
            
            if (!memberA || !memberB) {
                throw new ValidationError('Both memberA and memberB parameters are required');
            }

            console.log(`📊 Calculating member similarity: ${memberA} vs ${memberB}`);
            const similarity = await votingPredictionService.calculateMemberSimilarity(memberA, memberB);

            res.json({
                success: true,
                data: {
                    member_a: memberA,
                    member_b: memberB,
                    similarity,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            if (error.message.includes('not found')) {
                throw new NotFoundError('One or both members');
            }
            throw error;
        }
    },

    /**
     * POST /api/predictions/bill-success
     * Predict bill success probability
     */
    predictBillSuccess: async (req, res) => {
        try {
            const { bill_info, target_chamber = 'both' } = req.body;
            
            if (!bill_info || !bill_info.title) {
                throw new ValidationError('Bill information with title is required');
            }

            console.log(`🎯 Predicting success for bill: ${bill_info.title}`);
            const prediction = await votingPredictionService.predictBillSuccess(bill_info, target_chamber);

            res.json({
                success: true,
                data: {
                    prediction,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * POST /api/predictions/what-if
     * Perform what-if scenario analysis for proposed legislation
     */
    performWhatIfAnalysis: async (req, res) => {
        try {
            const { bill_info, scenarios } = req.body;
            
            if (!bill_info || !bill_info.title) {
                throw new ValidationError('Bill information with title is required');
            }
            
            if (!scenarios || !Array.isArray(scenarios) || scenarios.length === 0) {
                throw new ValidationError('At least one scenario is required');
            }

            console.log(`🔮 Performing what-if analysis for: ${bill_info.title}`);
            const analysis = await votingPredictionService.performWhatIfAnalysis(bill_info, scenarios);

            res.json({
                success: true,
                data: {
                    analysis,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * POST /api/predictions/confidence-score
     * Calculate confidence score for a specific prediction
     */
    calculateConfidenceScore: async (req, res) => {
        try {
            const { prediction, factors = {} } = req.body;
            
            if (!prediction) {
                throw new ValidationError('Prediction object is required');
            }

            console.log(`📈 Calculating confidence score for prediction`);
            const confidenceScore = votingPredictionService.calculateConfidenceScore(prediction, factors);

            res.json({
                success: true,
                data: {
                    confidence_analysis: confidenceScore,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/predictions/member/:id/predict-vote
     * Predict how a member would vote on a hypothetical bill
     */
    predictMemberVote: async (req, res) => {
        try {
            const { id } = req.params;
            const { bill_info } = req.query;
            
            if (!id) {
                throw new ValidationError('Member ID is required');
            }
            
            if (!bill_info) {
                throw new ValidationError('Bill information is required as query parameter');
            }

            console.log(`🔮 Predicting vote for member ${id}`);
            
            // Parse bill_info if it's a JSON string
            let parsedBillInfo;
            try {
                parsedBillInfo = typeof bill_info === 'string' ? JSON.parse(bill_info) : bill_info;
            } catch (parseError) {
                throw new ValidationError('Invalid bill_info format - must be valid JSON');
            }

            // Get member data first
            const memberPatterns = await votingPredictionService.analyzeHistoricalVotingPatterns(id);
            
            // Predict the vote
            const votePrediction = votingPredictionService.predictIndividualMemberVote(
                memberPatterns.member_info, 
                parsedBillInfo
            );

            // Calculate confidence score
            const confidenceScore = votingPredictionService.calculateConfidenceScore(
                { type: 'member_vote', member_predictability: memberPatterns.predictive_metrics.predictability_score / 100 },
                {
                    data_quality: 0.8,
                    pattern_consistency: memberPatterns.predictive_metrics.predictability_score / 100,
                    volatility: (100 - memberPatterns.predictive_metrics.volatility_index) / 100
                }
            );

            res.json({
                success: true,
                data: {
                    member: memberPatterns.member_info,
                    bill: parsedBillInfo,
                    vote_prediction: votePrediction,
                    confidence_analysis: confidenceScore,
                    predictive_factors: {
                        party_loyalty: memberPatterns.voting_patterns.party_loyalty,
                        independence_score: memberPatterns.voting_patterns.party_loyalty.independence_score,
                        issue_preferences: memberPatterns.voting_patterns.issue_preferences
                    },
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
     * GET /api/predictions/batch-similarity
     * Calculate similarity scores for multiple member pairs
     */
    batchSimilarityAnalysis: async (req, res) => {
        try {
            const { members } = req.query;
            
            if (!members) {
                throw new ValidationError('Member IDs are required (use ?members=id1,id2,id3)');
            }

            const memberIds = members.split(',').map(id => id.trim()).filter(id => id);
            
            if (memberIds.length < 2) {
                throw new ValidationError('At least 2 member IDs are required for similarity analysis');
            }
            
            if (memberIds.length > 10) {
                throw new ValidationError('Maximum 10 members can be analyzed at once');
            }

            console.log(`📊 Batch similarity analysis for ${memberIds.length} members`);

            const similarities = [];
            const errors = [];

            // Calculate pairwise similarities
            for (let i = 0; i < memberIds.length; i++) {
                for (let j = i + 1; j < memberIds.length; j++) {
                    try {
                        const similarity = await votingPredictionService.calculateMemberSimilarity(
                            memberIds[i], 
                            memberIds[j]
                        );
                        
                        similarities.push({
                            member_a: memberIds[i],
                            member_b: memberIds[j],
                            similarity
                        });
                    } catch (error) {
                        errors.push({
                            member_a: memberIds[i],
                            member_b: memberIds[j],
                            error: error.message
                        });
                    }
                }
            }

            // Find most and least similar pairs
            let mostSimilar = null;
            let leastSimilar = null;
            
            if (similarities.length > 0) {
                mostSimilar = similarities.reduce((max, current) => 
                    current.similarity.overall_similarity > max.similarity.overall_similarity ? current : max
                );
                
                leastSimilar = similarities.reduce((min, current) => 
                    current.similarity.overall_similarity < min.similarity.overall_similarity ? current : min
                );
            }

            res.json({
                success: true,
                data: {
                    similarities,
                    analysis: {
                        total_pairs_analyzed: similarities.length,
                        total_errors: errors.length,
                        most_similar_pair: mostSimilar,
                        least_similar_pair: leastSimilar,
                        average_similarity: similarities.length > 0 ? 
                            Math.round(similarities.reduce((sum, s) => sum + s.similarity.overall_similarity, 0) / similarities.length) : 0
                    },
                    errors: errors.length > 0 ? errors : undefined,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/predictions/trending-predictions
     * Get trending predictions and insights
     */
    getTrendingPredictions: async (req, res) => {
        try {
            console.log(`📈 Generating trending predictions and insights`);
            
            // Generate sample trending predictions based on current political climate
            const trendingPredictions = {
                hot_topics: [
                    {
                        topic: 'Healthcare Reform',
                        predicted_activity: 'High',
                        success_likelihood: 65,
                        key_factors: ['Bipartisan support for specific provisions', 'Public pressure'],
                        confidence: 0.78
                    },
                    {
                        topic: 'Infrastructure Spending',
                        predicted_activity: 'Very High',
                        success_likelihood: 82,
                        key_factors: ['Broad economic benefits', 'Job creation appeal'],
                        confidence: 0.85
                    },
                    {
                        topic: 'Climate Legislation',
                        predicted_activity: 'Moderate',
                        success_likelihood: 45,
                        key_factors: ['Strong partisan divide', 'Regional economic concerns'],
                        confidence: 0.72
                    }
                ],
                swing_members: [
                    {
                        member_name: 'Moderate Member A',
                        predictability_score: 60,
                        recent_volatility: 'High',
                        influence_level: 'Significant',
                        key_issues: ['Healthcare', 'Economy']
                    }
                ],
                prediction_accuracy: {
                    last_month: 0.84,
                    last_quarter: 0.79,
                    overall: 0.82,
                    improving_trend: true
                },
                upcoming_focus_areas: [
                    'Budget reconciliation processes',
                    'Committee markup sessions',
                    'Amendment negotiations'
                ]
            };

            res.json({
                success: true,
                data: {
                    trending_predictions: trendingPredictions,
                    generated_at: new Date().toISOString(),
                    next_update: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours from now
                }
            });

        } catch (error) {
            throw error;
        }
    }
};

export default predictionController;