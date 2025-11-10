import phase4IntegrationService from '../services/phase4IntegrationService.js';

class Phase4IntegrationController {
    
    // ===== FINANCE-SENTIMENT CORRELATION =====
    
    analyzeFinanceSentimentCorrelation = async (req, res) => {
        try {
            const { representativeId } = req.params;
            const { timeRange = '30 days' } = req.query;
            
            const analysis = await phase4IntegrationService.analyzeFinanceSentimentCorrelation(
                representativeId, 
                timeRange
            );
            
            res.json({
                success: true,
                message: 'Finance-sentiment correlation analysis completed',
                data: analysis
            });
        } catch (error) {
            console.error('Error analyzing finance-sentiment correlation:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to analyze finance-sentiment correlation',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== CIVIC-FINANCE TRANSPARENCY =====
    
    analyzeCivicFinanceTransparency = async (req, res) => {
        try {
            const { representativeId } = req.params;
            const { timeRange = '90 days' } = req.query;
            
            const analysis = await phase4IntegrationService.analyzeCivicFinanceTransparency(
                representativeId, 
                timeRange
            );
            
            res.json({
                success: true,
                message: 'Civic finance transparency analysis completed',
                data: analysis
            });
        } catch (error) {
            console.error('Error analyzing civic finance transparency:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to analyze civic finance transparency',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== CIVIC-SENTIMENT IMPACT =====
    
    analyzeCivicSentimentImpact = async (req, res) => {
        try {
            const { campaignId } = req.params;
            const { platforms } = req.query;
            
            const platformList = platforms ? platforms.split(',') : ['twitter', 'reddit'];
            
            const analysis = await phase4IntegrationService.analyzeCivicSentimentImpact(
                campaignId, 
                platformList
            );
            
            res.json({
                success: true,
                message: 'Civic sentiment impact analysis completed',
                data: analysis
            });
        } catch (error) {
            console.error('Error analyzing civic sentiment impact:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to analyze civic sentiment impact',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== PUBLIC INFLUENCE MATRIX =====
    
    generatePublicInfluenceMatrix = async (req, res) => {
        try {
            const { representativeId } = req.params;
            const { timePeriod = 'monthly' } = req.query;
            
            const matrix = await phase4IntegrationService.generatePublicInfluenceMatrix(
                representativeId, 
                timePeriod
            );
            
            res.json({
                success: true,
                message: 'Public influence matrix generated',
                data: matrix
            });
        } catch (error) {
            console.error('Error generating public influence matrix:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate public influence matrix',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== POLITICAL EVENT TRACKING =====
    
    trackPoliticalInfluenceEvent = async (req, res) => {
        try {
            const eventData = req.body;
            
            // Validate required fields
            if (!eventData.event_type || !eventData.representative_id || !eventData.event_date) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: event_type, representative_id, event_date'
                });
            }
            
            const eventTracking = await phase4IntegrationService.trackPoliticalInfluenceEvent(eventData);
            
            res.json({
                success: true,
                message: 'Political influence event tracked successfully',
                data: eventTracking
            });
        } catch (error) {
            console.error('Error tracking political influence event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to track political influence event',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== INTEGRATED TRENDING ANALYSIS =====
    
    generateIntegratedTrendingAnalysis = async (req, res) => {
        try {
            const { timeframe = 'weekly' } = req.query;
            
            const analysis = await phase4IntegrationService.generateIntegratedTrendingAnalysis(timeframe);
            
            res.json({
                success: true,
                message: 'Integrated trending analysis generated',
                data: analysis
            });
        } catch (error) {
            console.error('Error generating integrated trending analysis:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate integrated trending analysis',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== PUBLIC ACCOUNTABILITY METRICS =====
    
    generateAccountabilityMetrics = async (req, res) => {
        try {
            const { date } = req.query;
            
            const metrics = await phase4IntegrationService.generateAccountabilityMetrics(date);
            
            res.json({
                success: true,
                message: 'Public accountability metrics generated',
                data: metrics
            });
        } catch (error) {
            console.error('Error generating accountability metrics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate accountability metrics',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== DASHBOARD AND SUMMARY ENDPOINTS =====
    
    getIntegrationDashboard = async (req, res) => {
        try {
            const { representativeId } = req.params;
            const { includeEvents = 'true', includeTrends = 'true' } = req.query;
            
            // Generate comprehensive integration dashboard
            const dashboard = {
                representative_id: representativeId,
                generated_at: new Date().toISOString()
            };
            
            // Get public influence matrix
            dashboard.influence_matrix = await phase4IntegrationService.generatePublicInfluenceMatrix(
                representativeId, 
                'monthly'
            );
            
            // Get recent events if requested
            if (includeEvents === 'true') {
                dashboard.recent_events = await this.getRecentEventsForRepresentative(representativeId);
            }
            
            // Get trending analysis if requested
            if (includeTrends === 'true') {
                dashboard.trending_analysis = await phase4IntegrationService.generateIntegratedTrendingAnalysis('weekly');
            }
            
            // Get correlations summary
            dashboard.correlations_summary = await this.getCorrelationsSummary(representativeId);
            
            res.json({
                success: true,
                message: 'Integration dashboard generated',
                data: dashboard
            });
        } catch (error) {
            console.error('Error generating integration dashboard:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate integration dashboard',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    getSystemHealthMetrics = async (req, res) => {
        try {
            const { date, includePredictions = 'false' } = req.query;
            
            // Get accountability metrics
            const accountabilityMetrics = await phase4IntegrationService.generateAccountabilityMetrics(date);
            
            // Get trending analysis
            const trendingAnalysis = await phase4IntegrationService.generateIntegratedTrendingAnalysis('daily');
            
            const systemHealth = {
                metric_date: date || new Date().toISOString().split('T')[0],
                accountability_metrics: accountabilityMetrics,
                trending_analysis: trendingAnalysis,
                system_status: this.calculateSystemStatus(accountabilityMetrics),
                health_indicators: {
                    transparency_health: accountabilityMetrics.transparency_metrics,
                    democratic_participation: accountabilityMetrics.democratic_health_score,
                    public_engagement_quality: accountabilityMetrics.public_engagement_health,
                    cross_component_integration: 'operational'
                }
            };
            
            // Add predictions if requested
            if (includePredictions === 'true') {
                systemHealth.predictive_insights = await this.generateSystemPredictions(systemHealth);
            }
            
            res.json({
                success: true,
                message: 'System health metrics generated',
                data: systemHealth
            });
        } catch (error) {
            console.error('Error generating system health metrics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate system health metrics',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== HELPER METHODS =====
    
    async getRecentEventsForRepresentative(representativeId) {
        // Mock implementation - would query political_influence_events table
        return [
            {
                event_type: 'major_donation',
                event_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
                impact_description: 'Significant campaign contribution received',
                event_severity: 'medium'
            },
            {
                event_type: 'viral_controversy',
                event_date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
                impact_description: 'Social media controversy around policy statement',
                event_severity: 'high'
            }
        ];
    }
    
    async getCorrelationsSummary(representativeId) {
        // Mock implementation - would aggregate correlation data
        return {
            finance_sentiment_correlation: 0.65,
            finance_civic_correlation: -0.23,
            sentiment_civic_correlation: 0.41,
            overall_integration_score: 0.61,
            trend: 'increasing'
        };
    }
    
    calculateSystemStatus(accountabilityMetrics) {
        const healthScore = accountabilityMetrics.democratic_health_score || 5;
        
        if (healthScore >= 8) return 'excellent';
        if (healthScore >= 6) return 'good';
        if (healthScore >= 4) return 'fair';
        return 'needs_attention';
    }
    
    async generateSystemPredictions(systemHealth) {
        // Mock predictive analysis
        return {
            democratic_health_trend: 'stable',
            transparency_outlook: 'improving',
            public_engagement_forecast: 'increasing',
            potential_issues: ['information_overload', 'partisan_polarization'],
            recommended_interventions: [
                'Enhance fact-checking mechanisms',
                'Improve cross-party dialogue platforms',
                'Strengthen financial disclosure requirements'
            ]
        };
    }
}

export default new Phase4IntegrationController();