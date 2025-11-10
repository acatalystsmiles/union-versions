import votingAnalyticsService from '../services/votingAnalyticsService.js';
import { NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const analyticsController = {
    /**
     * Get voting pattern analysis for a specific member
     */
    getMemberVotingAnalysis: async (req, res) => {
        try {
            const { id } = req.params;
            
            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`📊 Analyzing voting patterns for member: ${id}`);
            const analysis = await votingAnalyticsService.analyzeMemberVotingPatterns(id);

            res.json({
                success: true,
                data: {
                    analysis,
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
     * Compare voting patterns between multiple members
     */
    compareVotingPatterns: async (req, res) => {
        try {
            const { members } = req.query;
            
            if (!members) {
                throw new ValidationError('Member IDs are required (use ?members=id1,id2,id3)');
            }

            const memberIds = members.split(',').map(id => id.trim()).filter(id => id);
            
            if (memberIds.length < 2) {
                throw new ValidationError('At least 2 member IDs are required for comparison');
            }

            if (memberIds.length > 10) {
                throw new ValidationError('Maximum 10 members can be compared at once');
            }

            console.log(`🔍 Comparing voting patterns for: ${memberIds.join(', ')}`);
            const comparison = await votingAnalyticsService.compareVotingPatterns(memberIds);

            res.json({
                success: true,
                data: {
                    comparison,
                    member_count: memberIds.length,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Analyze voting trends over time
     */
    getVotingTrends: async (req, res) => {
        try {
            const { timeframe = '1year' } = req.query;
            
            const validTimeframes = ['3months', '6months', '1year'];
            if (!validTimeframes.includes(timeframe)) {
                throw new ValidationError(`Invalid timeframe. Valid options: ${validTimeframes.join(', ')}`);
            }

            console.log(`📈 Analyzing voting trends for timeframe: ${timeframe}`);
            const trends = await votingAnalyticsService.analyzeVotingTrends(timeframe);

            res.json({
                success: true,
                data: {
                    trends,
                    timeframe,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Predict voting behavior for a member on a hypothetical bill
     */
    predictVotingBehavior: async (req, res) => {
        try {
            const { id } = req.params;
            const { bill_info } = req.body;

            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`🔮 Predicting voting behavior for member: ${id}`);
            const prediction = await votingAnalyticsService.predictVotingBehavior(id, bill_info);

            res.json({
                success: true,
                data: {
                    prediction,
                    disclaimer: 'Predictions are estimates based on historical patterns and should not be considered definitive',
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
     * Get analytics dashboard overview
     */
    getAnalyticsDashboard: async (req, res) => {
        try {
            console.log('📊 Generating analytics dashboard');
            const dashboard = await votingAnalyticsService.getDashboardAnalytics();

            res.json({
                success: true,
                data: {
                    dashboard,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get voting analytics summary for multiple members
     */
    getBatchAnalytics: async (req, res) => {
        try {
            const { members, include_predictions = false } = req.query;
            
            if (!members) {
                throw new ValidationError('Member IDs are required (use ?members=id1,id2,id3)');
            }

            const memberIds = members.split(',').map(id => id.trim()).filter(id => id);
            
            if (memberIds.length > 50) {
                throw new ValidationError('Maximum 50 members can be analyzed at once');
            }

            console.log(`📊 Batch analyzing ${memberIds.length} members`);

            const batchResults = [];
            const errors = [];

            for (const memberId of memberIds) {
                try {
                    const analysis = await votingAnalyticsService.analyzeMemberVotingPatterns(memberId);
                    
                    let prediction = null;
                    if (include_predictions === 'true') {
                        try {
                            prediction = await votingAnalyticsService.predictVotingBehavior(memberId, {});
                        } catch (predError) {
                            console.warn(`Prediction failed for ${memberId}:`, predError.message);
                        }
                    }

                    batchResults.push({
                        member_id: memberId,
                        analysis,
                        prediction: prediction || null
                    });

                } catch (error) {
                    errors.push({
                        member_id: memberId,
                        error: error.message
                    });
                }
            }

            res.json({
                success: true,
                data: {
                    results: batchResults,
                    errors,
                    analyzed_count: batchResults.length,
                    error_count: errors.length,
                    total_requested: memberIds.length,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get voting correlation matrix between members
     */
    getVotingCorrelationMatrix: async (req, res) => {
        try {
            const { party, chamber, limit = 20 } = req.query;
            
            console.log('📊 Generating voting correlation matrix');

            // This would be a complex analysis - for now, return a structured response
            // In a full implementation, this would calculate correlation coefficients
            
            const correlationData = {
                matrix_type: 'voting_correlation',
                parameters: {
                    party: party || 'all',
                    chamber: chamber || 'all',
                    limit: parseInt(limit)
                },
                correlations: [
                    // Placeholder structure - would contain actual correlation data
                    {
                        member_a: 'sample-id-1',
                        member_b: 'sample-id-2',
                        correlation_coefficient: 0.87,
                        common_votes: 156,
                        agreement_rate: 0.92
                    }
                ],
                metadata: {
                    calculation_method: 'pearson_correlation',
                    confidence_level: 0.95,
                    data_period: '118th Congress'
                },
                generated_at: new Date().toISOString()
            };

            res.json({
                success: true,
                data: correlationData,
                note: 'This is a preview implementation. Full correlation analysis requires extensive vote data processing.'
            });

        } catch (error) {
            throw error;
        }
    }
};

export default analyticsController;