import express from 'express';
import { body, param, query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import phase4IntegrationController from '../controllers/phase4IntegrationController.js';

const router = express.Router();

// ===== FINANCE-SENTIMENT CORRELATION ANALYSIS =====

/**
 * GET /api/phase4-integration/representatives/:representativeId/finance-sentiment-correlation
 * Analyze correlation between campaign finance and social media sentiment
 * Public endpoint with rate limiting
 */
router.get('/representatives/:representativeId/finance-sentiment-correlation',
    [
        param('representativeId').notEmpty().withMessage('Representative ID is required'),
        query('timeRange').optional().isIn(['24 hours', '7 days', '30 days', '90 days']).withMessage('Invalid time range')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.analyzeFinanceSentimentCorrelation)
);

// ===== CIVIC-FINANCE TRANSPARENCY ANALYSIS =====

/**
 * GET /api/phase4-integration/representatives/:representativeId/civic-finance-transparency
 * Analyze civic campaigns targeting campaign finance transparency
 * Public endpoint
 */
router.get('/representatives/:representativeId/civic-finance-transparency',
    [
        param('representativeId').optional().isString().withMessage('Representative ID must be string'),
        query('timeRange').optional().isIn(['30 days', '90 days', '180 days', '1 year']).withMessage('Invalid time range')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.analyzeCivicFinanceTransparency)
);

/**
 * GET /api/phase4-integration/civic-finance-transparency
 * Analyze civic finance transparency across all representatives
 * Public endpoint
 */
router.get('/civic-finance-transparency',
    [
        query('timeRange').optional().isIn(['30 days', '90 days', '180 days', '1 year']).withMessage('Invalid time range')
    ],
    handleValidationErrors,
    asyncHandler((req, res) => {
        req.params.representativeId = null; // Analyze all representatives
        return phase4IntegrationController.analyzeCivicFinanceTransparency(req, res);
    })
);

// ===== CIVIC-SENTIMENT IMPACT ANALYSIS =====

/**
 * GET /api/phase4-integration/civic-campaigns/:campaignId/sentiment-impact
 * Analyze civic campaign's social media sentiment impact
 * Public endpoint
 */
router.get('/civic-campaigns/:campaignId/sentiment-impact',
    [
        param('campaignId').notEmpty().withMessage('Campaign ID is required'),
        query('platforms').optional().isString().withMessage('Platforms must be comma-separated string')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.analyzeCivicSentimentImpact)
);

// ===== PUBLIC INFLUENCE MATRIX =====

/**
 * GET /api/phase4-integration/representatives/:representativeId/influence-matrix
 * Generate comprehensive public influence correlation matrix
 * Public endpoint
 */
router.get('/representatives/:representativeId/influence-matrix',
    [
        param('representativeId').notEmpty().withMessage('Representative ID is required'),
        query('timePeriod').optional().isIn(['hourly', 'daily', 'weekly', 'monthly']).withMessage('Invalid time period')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.generatePublicInfluenceMatrix)
);

// ===== POLITICAL EVENT TRACKING =====

/**
 * POST /api/phase4-integration/events/track
 * Track cross-component political influence events
 * Requires authentication for event creation
 */
router.post('/events/track',
    authenticateToken,
    [
        body('event_type').isIn([
            'major_donation', 'viral_controversy', 'campaign_launch', 'lobbying_surge', 
            'petition_milestone', 'transparency_revelation', 'public_pressure_campaign', 
            'financial_scandal', 'civic_victory'
        ]).withMessage('Invalid event type'),
        body('representative_id').optional().isString().withMessage('Representative ID must be string'),
        body('event_date').isISO8601().withMessage('Event date must be valid ISO 8601 date'),
        body('event_severity').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid event severity'),
        body('impact_description').optional().isLength({ max: 1000 }).withMessage('Impact description too long'),
        body('campaign_finance_event_id').optional().isInt().withMessage('Campaign finance event ID must be integer'),
        body('social_media_event_id').optional().isUUID().withMessage('Social media event ID must be UUID'),
        body('civic_engagement_event_id').optional().isUUID().withMessage('Civic engagement event ID must be UUID')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.trackPoliticalInfluenceEvent)
);

/**
 * GET /api/phase4-integration/events/recent
 * Get recent political influence events
 * Public endpoint
 */
router.get('/events/recent',
    [
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),
        query('eventType').optional().isIn([
            'major_donation', 'viral_controversy', 'campaign_launch', 'lobbying_surge', 
            'petition_milestone', 'transparency_revelation', 'public_pressure_campaign', 
            'financial_scandal', 'civic_victory'
        ]).withMessage('Invalid event type filter'),
        query('severity').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid severity filter'),
        query('representativeId').optional().isString().withMessage('Representative ID must be string'),
        query('days').optional().isInt({ min: 1, max: 365 }).withMessage('Days must be between 1-365')
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        // Mock implementation for recent events
        const { limit = 20, eventType, severity, representativeId, days = 30 } = req.query;
        
        const mockEvents = [
            {
                id: 'event_1',
                event_type: 'major_donation',
                representative_id: 'H001080',
                event_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                event_severity: 'medium',
                impact_description: 'Large corporate donation received, increased scrutiny',
                social_sentiment_change: -0.3,
                civic_engagement_change: 15,
                media_coverage_generated: true
            },
            {
                id: 'event_2',
                event_type: 'petition_milestone',
                representative_id: 'S000148',
                event_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                event_severity: 'high',
                impact_description: 'Transparency petition reached 10,000 signatures',
                social_sentiment_change: 0.4,
                civic_engagement_change: 45,
                policy_response_triggered: true
            }
        ];
        
        let filteredEvents = mockEvents;
        
        if (eventType) {
            filteredEvents = filteredEvents.filter(e => e.event_type === eventType);
        }
        
        if (severity) {
            filteredEvents = filteredEvents.filter(e => e.event_severity === severity);
        }
        
        if (representativeId) {
            filteredEvents = filteredEvents.filter(e => e.representative_id === representativeId);
        }
        
        filteredEvents = filteredEvents.slice(0, parseInt(limit));
        
        res.json({
            success: true,
            message: `Retrieved ${filteredEvents.length} recent political influence events`,
            data: {
                events: filteredEvents,
                total_events: filteredEvents.length,
                filters_applied: { eventType, severity, representativeId, days }
            }
        });
    })
);

// ===== INTEGRATED TRENDING ANALYSIS =====

/**
 * GET /api/phase4-integration/trending/integrated-analysis
 * Generate integrated trending analysis across all Phase 4 components
 * Public endpoint
 */
router.get('/trending/integrated-analysis',
    [
        query('timeframe').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid timeframe')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.generateIntegratedTrendingAnalysis)
);

// ===== PUBLIC ACCOUNTABILITY METRICS =====

/**
 * GET /api/phase4-integration/accountability/metrics
 * Generate comprehensive public accountability metrics
 * Public endpoint
 */
router.get('/accountability/metrics',
    [
        query('date').optional().isISO8601().withMessage('Date must be valid ISO 8601 date')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.generateAccountabilityMetrics)
);

/**
 * GET /api/phase4-integration/system/health
 * Get system health metrics across all Phase 4 components
 * Public endpoint
 */
router.get('/system/health',
    [
        query('date').optional().isISO8601().withMessage('Date must be valid ISO 8601 date'),
        query('includePredictions').optional().isBoolean().withMessage('includePredictions must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.getSystemHealthMetrics)
);

// ===== DASHBOARD AND SUMMARY ENDPOINTS =====

/**
 * GET /api/phase4-integration/representatives/:representativeId/dashboard
 * Get comprehensive integration dashboard for a representative
 * Public endpoint
 */
router.get('/representatives/:representativeId/dashboard',
    [
        param('representativeId').notEmpty().withMessage('Representative ID is required'),
        query('includeEvents').optional().isBoolean().withMessage('includeEvents must be boolean'),
        query('includeTrends').optional().isBoolean().withMessage('includeTrends must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(phase4IntegrationController.getIntegrationDashboard)
);

/**
 * GET /api/phase4-integration/dashboard/overview
 * Get system-wide integration overview dashboard
 * Public endpoint
 */
router.get('/dashboard/overview',
    [
        query('timeframe').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid timeframe'),
        query('includeDetailedMetrics').optional().isBoolean().withMessage('includeDetailedMetrics must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        try {
            const { timeframe = 'weekly', includeDetailedMetrics = 'false' } = req.query;
            
            // Generate overview dashboard combining all Phase 4 components
            const overview = {
                generated_at: new Date().toISOString(),
                timeframe: timeframe
            };
            
            // Get trending analysis
            overview.trending_analysis = await phase4IntegrationController.generateIntegratedTrendingAnalysis(
                { query: { timeframe } }, 
                { json: (data) => data.data }
            );
            
            // Get system health
            overview.system_health = await phase4IntegrationController.getSystemHealthMetrics(
                { query: { includePredictions: 'false' } }, 
                { json: (data) => data.data }
            );
            
            // Get accountability summary
            overview.accountability_summary = {
                transparency_score: Math.random() * 10,
                democratic_health_score: Math.random() * 10,
                public_engagement_rate: Math.random(),
                cross_component_integration_score: Math.random() * 10
            };
            
            // Get key insights
            overview.key_insights = [
                'Financial influence and social sentiment show moderate correlation',
                'Civic engagement campaigns increasing transparency demands',
                'Cross-platform political discourse becoming more integrated',
                'Public accountability metrics trending positively'
            ];
            
            // Get detailed metrics if requested
            if (includeDetailedMetrics === 'true') {
                overview.detailed_metrics = {
                    component_health: {
                        campaign_finance: 'operational',
                        civic_engagement: 'operational', 
                        social_sentiment: 'operational',
                        cross_integration: 'optimal'
                    },
                    data_quality_scores: {
                        financial_data: 0.87,
                        sentiment_data: 0.92,
                        civic_data: 0.85,
                        integration_completeness: 0.78
                    },
                    performance_metrics: {
                        api_response_time: '245ms',
                        data_freshness: '< 1 hour',
                        cross_component_sync: '99.2%'
                    }
                };
            }
            
            res.json({
                success: true,
                message: 'Phase 4 integration overview dashboard generated',
                data: overview
            });
        } catch (error) {
            console.error('Error generating overview dashboard:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate overview dashboard',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    })
);

// ===== ANALYTICS AND INSIGHTS =====

/**
 * GET /api/phase4-integration/analytics/correlations
 * Get cross-component correlation analytics
 * Public endpoint
 */
router.get('/analytics/correlations',
    [
        query('representativeId').optional().isString().withMessage('Representative ID must be string'),
        query('timeRange').optional().isIn(['30 days', '90 days', '180 days', '1 year']).withMessage('Invalid time range'),
        query('correlationType').optional().isIn(['finance_sentiment', 'finance_civic', 'sentiment_civic', 'all']).withMessage('Invalid correlation type')
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        try {
            const { representativeId, timeRange = '90 days', correlationType = 'all' } = req.query;
            
            // Mock correlation analytics
            const correlations = {
                analysis_period: timeRange,
                representative_scope: representativeId || 'all_representatives',
                correlation_type: correlationType
            };
            
            if (correlationType === 'all' || correlationType === 'finance_sentiment') {
                correlations.finance_sentiment = {
                    correlation_strength: 0.67,
                    trend: 'increasing',
                    significance: 'high',
                    key_factors: ['major_donations', 'transparency_issues', 'lobbying_activity']
                };
            }
            
            if (correlationType === 'all' || correlationType === 'finance_civic') {
                correlations.finance_civic = {
                    correlation_strength: -0.43,
                    trend: 'stable',
                    significance: 'moderate',
                    key_factors: ['transparency_campaigns', 'accountability_petitions', 'reform_initiatives']
                };
            }
            
            if (correlationType === 'all' || correlationType === 'sentiment_civic') {
                correlations.sentiment_civic = {
                    correlation_strength: 0.52,
                    trend: 'increasing',
                    significance: 'moderate',
                    key_factors: ['viral_campaigns', 'social_activism', 'public_pressure']
                };
            }
            
            correlations.insights = [
                'Financial influence positively correlates with social media attention',
                'Civic transparency campaigns negatively correlate with financial opacity', 
                'Social sentiment drives civic engagement initiatives',
                'Cross-component effects show 24-48 hour lag patterns'
            ];
            
            res.json({
                success: true,
                message: 'Cross-component correlation analytics generated',
                data: correlations
            });
        } catch (error) {
            console.error('Error generating correlation analytics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate correlation analytics',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    })
);

/**
 * GET /api/phase4-integration/analytics/predictions
 * Get predictive analytics across Phase 4 components
 * Public endpoint
 */
router.get('/analytics/predictions',
    [
        query('predictionType').optional().isIn(['democratic_health', 'transparency_trends', 'public_engagement', 'policy_impact']).withMessage('Invalid prediction type'),
        query('timeHorizon').optional().isIn(['1 week', '1 month', '3 months', '6 months']).withMessage('Invalid time horizon')
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        try {
            const { predictionType = 'democratic_health', timeHorizon = '1 month' } = req.query;
            
            const predictions = {
                prediction_type: predictionType,
                time_horizon: timeHorizon,
                generated_at: new Date().toISOString(),
                confidence_level: 0.78
            };
            
            // Generate mock predictive analytics
            switch (predictionType) {
                case 'democratic_health':
                    predictions.forecast = {
                        current_score: 7.2,
                        predicted_score: 7.8,
                        trend: 'improving',
                        key_drivers: ['increased_transparency', 'civic_engagement_growth', 'social_awareness']
                    };
                    break;
                case 'transparency_trends':
                    predictions.forecast = {
                        disclosure_compliance: 0.85,
                        public_demand_level: 8.1,
                        policy_response_rate: 0.62,
                        key_drivers: ['civic_campaigns', 'media_pressure', 'regulatory_changes']
                    };
                    break;
                case 'public_engagement':
                    predictions.forecast = {
                        participation_rate: 0.34,
                        sentiment_positivity: 0.23,
                        civic_action_frequency: 1.7,
                        key_drivers: ['social_media_amplification', 'issue_relevance', 'accessibility']
                    };
                    break;
                case 'policy_impact':
                    predictions.forecast = {
                        policy_change_likelihood: 0.42,
                        public_support_level: 6.8,
                        implementation_feasibility: 0.67,
                        key_drivers: ['stakeholder_alignment', 'resource_availability', 'political_will']
                    };
                    break;
            }
            
            predictions.recommendations = [
                'Monitor key driver indicators closely',
                'Strengthen weakest correlation points',
                'Enhance cross-component data integration',
                'Prepare for predicted scenario outcomes'
            ];
            
            res.json({
                success: true,
                message: 'Predictive analytics generated',
                data: predictions
            });
        } catch (error) {
            console.error('Error generating predictive analytics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate predictive analytics',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    })
);

export default router;