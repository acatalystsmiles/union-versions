import socialSentimentService from '../services/socialSentimentService.js';

class SocialSentimentController {
    // ===== SOCIAL MEDIA DATA COLLECTION =====
    
    collectSocialMediaData = async (req, res) => {
        try {
            const { query, platforms, limit, sinceDate, includeReplies, languageFilter } = req.body;
            
            if (!query) {
                return res.status(400).json({
                    success: false,
                    message: 'Search query is required'
                });
            }
            
            const options = {
                limit: limit || 100,
                sinceDate: sinceDate ? new Date(sinceDate) : null,
                includeReplies: includeReplies || false,
                languageFilter: languageFilter || 'en'
            };
            
            const result = await socialSentimentService.collectSocialMediaPosts(
                query, 
                platforms || ['twitter', 'reddit'], 
                options
            );
            
            res.json({
                success: true,
                message: `Collected ${result.collected} posts, analyzed ${result.analyzed}`,
                data: result
            });
        } catch (error) {
            console.error('Error collecting social media data:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to collect social media data',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    // ===== REPRESENTATIVE MENTION TRACKING =====
    
    trackRepresentativeMentions = async (req, res) => {
        try {
            const { representativeId } = req.params;
            const { platforms, timeRange, includeIndirect } = req.query;
            
            const options = {
                timeRange: timeRange || '7 days',
                includeIndirect: includeIndirect === 'true'
            };
            
            const result = await socialSentimentService.trackRepresentativeMentions(
                representativeId,
                platforms ? platforms.split(',') : ['twitter', 'reddit'],
                options
            );
            
            res.json({
                success: true,
                message: `Found ${result.totalMentions} mentions for representative`,
                data: result
            });
        } catch (error) {
            console.error('Error tracking representative mentions:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to track representative mentions',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    getRepresentativeMentionStats = async (req, res) => {
        try {
            const { representativeId } = req.params;
            const { timeRange = '30 days', groupBy = 'daily' } = req.query;
            
            // Calculate mention statistics
            const stats = await this.calculateMentionStats(representativeId, timeRange, groupBy);
            
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            console.error('Error getting mention stats:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get mention statistics'
            });
        }
    };
    
    async calculateMentionStats(representativeId, timeRange, groupBy) {
        // This would query the database for aggregated mention statistics
        // For now, return mock data
        return {
            representative_id: representativeId,
            time_range: timeRange,
            total_mentions: Math.floor(Math.random() * 1000) + 100,
            average_sentiment: (Math.random() * 2 - 1).toFixed(3),
            sentiment_breakdown: {
                very_positive: Math.floor(Math.random() * 20) + 5,
                positive: Math.floor(Math.random() * 30) + 15,
                neutral: Math.floor(Math.random() * 40) + 30,
                negative: Math.floor(Math.random() * 25) + 10,
                very_negative: Math.floor(Math.random() * 15) + 5
            },
            platform_breakdown: {
                twitter: Math.floor(Math.random() * 400) + 100,
                reddit: Math.floor(Math.random() * 200) + 50,
                facebook: Math.floor(Math.random() * 150) + 25
            },
            trending_topics: ['healthcare reform', 'infrastructure bill', 'climate policy'],
            engagement_metrics: {
                total_likes: Math.floor(Math.random() * 10000) + 1000,
                total_shares: Math.floor(Math.random() * 5000) + 500,
                total_comments: Math.floor(Math.random() * 2000) + 200
            }
        };
    }
    
    // ===== SENTIMENT ANALYSIS =====
    
    analyzeSentiment = async (req, res) => {
        try {
            const { text, includeEmotions, detectBias } = req.body;
            
            if (!text) {
                return res.status(400).json({
                    success: false,
                    message: 'Text is required for sentiment analysis'
                });
            }
            
            const options = {
                includeEmotions: includeEmotions || false,
                detectBias: detectBias || false
            };
            
            const result = await socialSentimentService.analyzeSentiment(text, options);
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            console.error('Error analyzing sentiment:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to analyze sentiment'
            });
        }
    };
    
    batchAnalyzeSentiment = async (req, res) => {
        try {
            const { texts, includeEmotions, detectBias } = req.body;
            
            if (!texts || !Array.isArray(texts)) {
                return res.status(400).json({
                    success: false,
                    message: 'Texts array is required for batch sentiment analysis'
                });
            }
            
            if (texts.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: 'Maximum 100 texts allowed per batch'
                });
            }
            
            const options = {
                includeEmotions: includeEmotions || false,
                detectBias: detectBias || false
            };
            
            const results = [];
            for (const text of texts) {
                const result = await socialSentimentService.analyzeSentiment(text, options);
                results.push({
                    text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
                    analysis: result
                });
            }
            
            res.json({
                success: true,
                message: `Analyzed sentiment for ${results.length} texts`,
                data: results
            });
        } catch (error) {
            console.error('Error in batch sentiment analysis:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to perform batch sentiment analysis'
            });
        }
    };
    
    // ===== TOPIC SENTIMENT TRACKING =====
    
    trackTopicSentiment = async (req, res) => {
        try {
            const { topic } = req.params;
            const { platforms, timeRange, aggregateBy } = req.query;
            
            const options = {
                timeRange: timeRange || '24 hours',
                aggregateBy: aggregateBy || 'daily'
            };
            
            const result = await socialSentimentService.trackTopicSentiment(
                topic,
                platforms ? platforms.split(',') : ['twitter', 'reddit'],
                options
            );
            
            res.json({
                success: true,
                message: `Tracked sentiment for topic: ${topic}`,
                data: result
            });
        } catch (error) {
            console.error('Error tracking topic sentiment:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to track topic sentiment'
            });
        }
    };
    
    getTopicTrends = async (req, res) => {
        try {
            const { topic } = req.params;
            const { days = 7, platforms } = req.query;
            
            // Query topic sentiment trends from database
            const trends = await this.queryTopicTrends(topic, days, platforms);
            
            res.json({
                success: true,
                data: {
                    topic: topic,
                    timeframe: `${days} days`,
                    trends: trends
                }
            });
        } catch (error) {
            console.error('Error getting topic trends:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get topic trends'
            });
        }
    };
    
    async queryTopicTrends(topic, days, platforms) {
        // Mock trend data - in practice would query sentiment_trends table
        const trends = [];
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        
        for (let i = 0; i < days; i++) {
            const date = new Date(startDate);
            date.setDate(date.getDate() + i);
            
            trends.push({
                date: date.toISOString().split('T')[0],
                sentiment_score: (Math.random() * 2 - 1).toFixed(3),
                volume: Math.floor(Math.random() * 500) + 50,
                engagement: Math.floor(Math.random() * 5000) + 500,
                top_hashtags: ['#politics', '#news', '#policy'].slice(0, Math.floor(Math.random() * 3) + 1)
            });
        }
        
        return trends;
    }
    
    // ===== PUBLIC OPINION ANALYSIS =====
    
    analyzePublicOpinion = async (req, res) => {
        try {
            const { subjectId, subjectType } = req.params;
            const { timePeriod, platforms, includeInfluencers, includeDemographics } = req.query;
            
            const options = {
                timePeriod: timePeriod || 'daily',
                platforms: platforms ? platforms.split(',') : ['twitter', 'reddit'],
                includeInfluencers: includeInfluencers === 'true',
                includeDemographics: includeDemographics === 'true'
            };
            
            const result = await socialSentimentService.analyzePublicOpinion(
                subjectId,
                subjectType,
                options
            );
            
            res.json({
                success: true,
                message: `Public opinion analysis completed for ${subjectType}: ${subjectId}`,
                data: result
            });
        } catch (error) {
            console.error('Error analyzing public opinion:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to analyze public opinion'
            });
        }
    };
    
    getPublicOpinionDashboard = async (req, res) => {
        try {
            const { timeframe = 'weekly' } = req.query;
            
            // Get aggregated public opinion data for dashboard
            const dashboard = await this.buildOpinionDashboard(timeframe);
            
            res.json({
                success: true,
                data: dashboard
            });
        } catch (error) {
            console.error('Error building opinion dashboard:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to build public opinion dashboard'
            });
        }
    };
    
    async buildOpinionDashboard(timeframe) {
        // Mock dashboard data - in practice would aggregate from multiple tables
        return {
            timeframe: timeframe,
            overall_metrics: {
                total_posts_analyzed: Math.floor(Math.random() * 100000) + 50000,
                average_sentiment: (Math.random() * 2 - 1).toFixed(3),
                trending_topics: ['healthcare', 'climate change', 'economy', 'education'],
                most_mentioned_representatives: [
                    { id: 'H001080', name: 'Rep. Smith', mentions: 1245, sentiment: 0.3 },
                    { id: 'S001193', name: 'Sen. Johnson', mentions: 987, sentiment: -0.1 },
                    { id: 'H002089', name: 'Rep. Davis', mentions: 756, sentiment: 0.6 }
                ]
            },
            platform_breakdown: {
                twitter: {
                    posts: Math.floor(Math.random() * 50000) + 25000,
                    engagement: Math.floor(Math.random() * 500000) + 250000,
                    sentiment: (Math.random() * 2 - 1).toFixed(3)
                },
                reddit: {
                    posts: Math.floor(Math.random() * 20000) + 10000,
                    engagement: Math.floor(Math.random() * 200000) + 100000,
                    sentiment: (Math.random() * 2 - 1).toFixed(3)
                },
                facebook: {
                    posts: Math.floor(Math.random() * 15000) + 7500,
                    engagement: Math.floor(Math.random() * 150000) + 75000,
                    sentiment: (Math.random() * 2 - 1).toFixed(3)
                }
            },
            sentiment_trends: this.generateMockSentimentTrends(7),
            top_hashtags: [
                { hashtag: '#healthcare', usage: 15420, sentiment: 0.2 },
                { hashtag: '#climatechange', usage: 12350, sentiment: 0.6 },
                { hashtag: '#economy', usage: 9870, sentiment: -0.1 },
                { hashtag: '#infrastructure', usage: 7650, sentiment: 0.4 },
                { hashtag: '#education', usage: 6540, sentiment: 0.3 }
            ]
        };
    }
    
    generateMockSentimentTrends(days) {
        const trends = [];
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            
            trends.push({
                date: date.toISOString().split('T')[0],
                sentiment: (Math.random() * 2 - 1).toFixed(3),
                volume: Math.floor(Math.random() * 10000) + 5000
            });
        }
        return trends;
    }
    
    // ===== SOCIAL ENGAGEMENT METRICS =====
    
    getSocialEngagementMetrics = async (req, res) => {
        try {
            const { subjectId, subjectType } = req.params;
            const { date, platforms } = req.query;
            
            const result = await socialSentimentService.calculateSocialEngagementMetrics(
                subjectId,
                subjectType,
                date,
                platforms ? platforms.split(',') : ['twitter', 'reddit']
            );
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            console.error('Error getting engagement metrics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get social engagement metrics'
            });
        }
    };
    
    getEngagementDashboard = async (req, res) => {
        try {
            const { timeframe = 'weekly' } = req.query;
            
            const dashboard = {
                timeframe: timeframe,
                overall_engagement: {
                    total_posts: Math.floor(Math.random() * 50000) + 25000,
                    total_engagement: Math.floor(Math.random() * 500000) + 250000,
                    engagement_rate: (Math.random() * 0.1 + 0.05).toFixed(4),
                    viral_posts: Math.floor(Math.random() * 50) + 10
                },
                platform_performance: {
                    twitter: {
                        posts: Math.floor(Math.random() * 25000) + 12500,
                        engagement_rate: (Math.random() * 0.08 + 0.04).toFixed(4),
                        reach: Math.floor(Math.random() * 1000000) + 500000
                    },
                    reddit: {
                        posts: Math.floor(Math.random() * 10000) + 5000,
                        engagement_rate: (Math.random() * 0.15 + 0.08).toFixed(4),
                        reach: Math.floor(Math.random() * 500000) + 250000
                    }
                },
                trending_content: [
                    { type: 'hashtag', content: '#HealthcareReform', engagement: 25430, sentiment: 0.3 },
                    { type: 'hashtag', content: '#ClimateAction', engagement: 18760, sentiment: 0.6 },
                    { type: 'topic', content: 'Infrastructure Bill', engagement: 15230, sentiment: 0.1 }
                ],
                engagement_trends: this.generateMockEngagementTrends(7)
            };
            
            res.json({
                success: true,
                data: dashboard
            });
        } catch (error) {
            console.error('Error building engagement dashboard:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to build engagement dashboard'
            });
        }
    };
    
    generateMockEngagementTrends(days) {
        const trends = [];
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            
            trends.push({
                date: date.toISOString().split('T')[0],
                posts: Math.floor(Math.random() * 5000) + 2500,
                engagement: Math.floor(Math.random() * 50000) + 25000,
                engagement_rate: (Math.random() * 0.1 + 0.05).toFixed(4)
            });
        }
        return trends;
    }
    
    // ===== HASHTAG ANALYTICS =====
    
    getHashtagAnalytics = async (req, res) => {
        try {
            const { hashtag } = req.params;
            const { timeframe = '7 days', platforms } = req.query;
            
            const analytics = await this.buildHashtagAnalytics(hashtag, timeframe, platforms);
            
            res.json({
                success: true,
                data: analytics
            });
        } catch (error) {
            console.error('Error getting hashtag analytics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get hashtag analytics'
            });
        }
    };
    
    async buildHashtagAnalytics(hashtag, timeframe, platforms) {
        // Mock hashtag analytics - in practice would query hashtag_analytics table
        return {
            hashtag: hashtag,
            timeframe: timeframe,
            total_usage: Math.floor(Math.random() * 10000) + 1000,
            reach: Math.floor(Math.random() * 100000) + 50000,
            engagement: Math.floor(Math.random() * 50000) + 25000,
            sentiment_analysis: {
                average_sentiment: (Math.random() * 2 - 1).toFixed(3),
                sentiment_distribution: {
                    positive: Math.floor(Math.random() * 40) + 20,
                    neutral: Math.floor(Math.random() * 30) + 20,
                    negative: Math.floor(Math.random() * 30) + 10
                }
            },
            trending_score: (Math.random() * 100).toFixed(1),
            related_hashtags: ['#politics', '#news', '#policy', '#government'],
            top_posts: [
                { content: 'Sample post about ' + hashtag, engagement: 1250, sentiment: 0.5 },
                { content: 'Another post mentioning ' + hashtag, engagement: 980, sentiment: -0.2 }
            ],
            platform_breakdown: {
                twitter: { usage: Math.floor(Math.random() * 5000) + 500, engagement: Math.floor(Math.random() * 25000) },
                reddit: { usage: Math.floor(Math.random() * 2000) + 200, engagement: Math.floor(Math.random() * 10000) }
            }
        };
    }
    
    getTrendingHashtags = async (req, res) => {
        try {
            const { limit = 20, timeframe = '24 hours', platforms } = req.query;
            
            const trending = await this.getTrendingHashtagsData(limit, timeframe, platforms);
            
            res.json({
                success: true,
                data: trending
            });
        } catch (error) {
            console.error('Error getting trending hashtags:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get trending hashtags'
            });
        }
    };
    
    async getTrendingHashtagsData(limit, timeframe, platforms) {
        // Mock trending hashtags - in practice would query and rank from hashtag_analytics
        const hashtags = [
            '#healthcare', '#climate', '#economy', '#education', '#infrastructure',
            '#democracy', '#voting', '#policy', '#congress', '#senate',
            '#election2024', '#reform', '#justice', '#equality', '#freedom'
        ];
        
        return hashtags.slice(0, limit).map((hashtag, index) => ({
            hashtag: hashtag,
            ranking: index + 1,
            usage_count: Math.floor(Math.random() * 10000) + (5000 - index * 200),
            trending_score: (Math.random() * 100).toFixed(1),
            sentiment: (Math.random() * 2 - 1).toFixed(3),
            growth_rate: (Math.random() * 0.5 + 0.1).toFixed(3),
            platform_distribution: {
                twitter: Math.floor(Math.random() * 60) + 30,
                reddit: Math.floor(Math.random() * 30) + 10,
                other: Math.floor(Math.random() * 20) + 5
            }
        }));
    }
    
    // ===== INFLUENCER TRACKING =====
    
    getInfluencerAnalytics = async (req, res) => {
        try {
            const { topic, platforms, limit = 20 } = req.query;
            
            const influencers = await this.getTopInfluencers(topic, platforms, limit);
            
            res.json({
                success: true,
                data: {
                    topic: topic || 'all',
                    influencers: influencers
                }
            });
        } catch (error) {
            console.error('Error getting influencer analytics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get influencer analytics'
            });
        }
    };
    
    async getTopInfluencers(topic, platforms, limit) {
        // Mock influencer data - in practice would query influencer_tracking table
        const influencers = [];
        const names = ['PoliticalWatcher', 'PolicyExpert', 'NewsAnalyst', 'CivicVoice', 'DemocracyNow'];
        
        for (let i = 0; i < limit; i++) {
            influencers.push({
                username: names[i % names.length] + (i + 1),
                platform: ['twitter', 'reddit', 'facebook'][i % 3],
                follower_count: Math.floor(Math.random() * 100000) + 10000,
                influence_score: (Math.random() * 10).toFixed(2),
                engagement_rate: (Math.random() * 0.1 + 0.02).toFixed(4),
                political_lean: ['liberal', 'conservative', 'neutral'][i % 3],
                topics_discussed: ['healthcare', 'economy', 'climate', 'education'].slice(0, Math.floor(Math.random() * 3) + 1),
                recent_sentiment: (Math.random() * 2 - 1).toFixed(3),
                posts_last_week: Math.floor(Math.random() * 20) + 5
            });
        }
        
        return influencers.sort((a, b) => parseFloat(b.influence_score) - parseFloat(a.influence_score));
    }
}

export default new SocialSentimentController();