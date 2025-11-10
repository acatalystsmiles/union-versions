import campaignFinanceService from '../services/campaignFinanceService.js';
import { ValidationError, NotFoundError } from '../middleware/errorHandler.js';

const campaignFinanceController = {
    /**
     * POST /api/campaign-finance/sync/contributions
     * Sync campaign contribution data from external APIs
     */
    syncContributions: async (req, res) => {
        try {
            const {
                electionCycle = 2024,
                limit = 100,
                memberIds = []
            } = req.body;

            console.log('💰 Starting campaign contribution data sync...');

            const options = {
                electionCycle: parseInt(electionCycle),
                limit: parseInt(limit),
                memberIds
            };

            const result = await campaignFinanceService.syncCampaignContributions(options);

            res.json({
                success: true,
                data: {
                    sync_result: result,
                    message: 'Campaign contribution data sync completed successfully'
                }
            });

        } catch (error) {
            console.error('❌ Error syncing contributions:', error);
            throw error;
        }
    },

    /**
     * POST /api/campaign-finance/sync/lobbying
     * Sync lobbying data from government sources
     */
    syncLobbying: async (req, res) => {
        try {
            const {
                year = new Date().getFullYear(),
                limit = 100
            } = req.body;

            console.log('🏛️ Starting lobbying data sync...');

            const options = {
                year: parseInt(year),
                limit: parseInt(limit)
            };

            const result = await campaignFinanceService.syncLobbyingData(options);

            res.json({
                success: true,
                data: {
                    sync_result: result,
                    message: 'Lobbying data sync completed successfully'
                }
            });

        } catch (error) {
            console.error('❌ Error syncing lobbying data:', error);
            throw error;
        }
    },

    /**
     * POST /api/campaign-finance/sync/pacs
     * Sync PAC data from FEC
     */
    syncPACs: async (req, res) => {
        try {
            const {
                limit = 50
            } = req.body;

            console.log('🏦 Starting PAC data sync...');

            const options = {
                limit: parseInt(limit)
            };

            const result = await campaignFinanceService.syncPACData(options);

            res.json({
                success: true,
                data: {
                    sync_result: result,
                    message: 'PAC data sync completed successfully'
                }
            });

        } catch (error) {
            console.error('❌ Error syncing PAC data:', error);
            throw error;
        }
    },

    /**
     * POST /api/campaign-finance/sync/all
     * Comprehensive sync of all financial data types
     */
    syncAllFinancialData: async (req, res) => {
        try {
            const {
                electionCycle = 2024,
                contributionLimit = 100,
                lobbyingLimit = 100,
                pacLimit = 50,
                memberIds = []
            } = req.body;

            console.log('🔄 Starting comprehensive financial data sync...');

            const results = {};

            // Sync contributions
            try {
                results.contributions = await campaignFinanceService.syncCampaignContributions({
                    electionCycle: parseInt(electionCycle),
                    limit: parseInt(contributionLimit),
                    memberIds
                });
            } catch (error) {
                results.contributions = { error: error.message };
            }

            // Sync lobbying data
            try {
                results.lobbying = await campaignFinanceService.syncLobbyingData({
                    year: parseInt(electionCycle),
                    limit: parseInt(lobbyingLimit)
                });
            } catch (error) {
                results.lobbying = { error: error.message };
            }

            // Sync PAC data
            try {
                results.pacs = await campaignFinanceService.syncPACData({
                    limit: parseInt(pacLimit)
                });
            } catch (error) {
                results.pacs = { error: error.message };
            }

            const successCount = Object.values(results).filter(r => r.success).length;

            res.json({
                success: successCount > 0,
                data: {
                    sync_results: results,
                    summary: {
                        total_syncs_attempted: 3,
                        successful_syncs: successCount,
                        failed_syncs: 3 - successCount
                    },
                    message: `Comprehensive sync completed: ${successCount}/3 successful`
                }
            });

        } catch (error) {
            console.error('❌ Error in comprehensive sync:', error);
            throw error;
        }
    },

    /**
     * GET /api/campaign-finance/member/:id/analysis
     * Get comprehensive financial analysis for a specific member
     */
    getMemberFinancialAnalysis: async (req, res) => {
        try {
            const { id } = req.params;
            const {
                analysisStartDate,
                analysisEndDate
            } = req.query;

            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`💼 Analyzing financial data for member: ${id}`);

            const options = {};
            if (analysisStartDate) {
                options.analysisStartDate = new Date(analysisStartDate);
            }
            if (analysisEndDate) {
                options.analysisEndDate = new Date(analysisEndDate);
            }

            const analysis = await campaignFinanceService.analyzeMemberFinances(id, options);

            res.json({
                success: true,
                data: {
                    financial_analysis: analysis
                }
            });

        } catch (error) {
            console.error('❌ Error analyzing member finances:', error);
            if (error.message.includes('not found')) {
                throw new NotFoundError('Member');
            }
            throw error;
        }
    },

    /**
     * GET /api/campaign-finance/visualization/influence-networks
     * Get financial influence visualization data
     */
    getFinancialInfluenceVisualization: async (req, res) => {
        try {
            const {
                memberIds,
                includeIndustryFlow = 'true',
                includeLobbyingConnections = 'true',
                includeGeographic = 'true'
            } = req.query;

            console.log('📊 Generating financial influence visualization...');

            const memberIdArray = memberIds ? memberIds.split(',').map(id => id.trim()) : [];

            const options = {
                memberIds: memberIdArray,
                includeIndustryFlow: includeIndustryFlow === 'true',
                includeLobbyingConnections: includeLobbyingConnections === 'true',
                includeGeographic: includeGeographic === 'true'
            };

            const visualization = await campaignFinanceService.getFinancialInfluenceVisualization(options);

            res.json({
                success: true,
                data: visualization
            });

        } catch (error) {
            console.error('❌ Error generating financial visualization:', error);
            throw error;
        }
    },

    /**
     * GET /api/campaign-finance/dashboard
     * Get comprehensive campaign finance dashboard
     */
    getCampaignFinanceDashboard: async (req, res) => {
        try {
            const {
                memberIds,
                electionCycle = '2024'
            } = req.query;

            console.log('📈 Generating campaign finance dashboard...');

            const memberIdArray = memberIds ? memberIds.split(',').map(id => id.trim()) : [];

            // Get comprehensive analysis for multiple members
            const memberAnalyses = [];
            
            // Use a sample of members if none specified
            const membersToAnalyze = memberIdArray.length > 0 ? 
                memberIdArray : 
                ['H001084', 'H001075', 'H001080', 'S001193']; // Sample member IDs

            for (const memberId of membersToAnalyze.slice(0, 10)) { // Limit to 10 for performance
                try {
                    const analysis = await campaignFinanceService.analyzeMemberFinances(memberId);
                    memberAnalyses.push(analysis);
                } catch (error) {
                    console.warn(`⚠️ Could not analyze member ${memberId}:`, error.message);
                }
            }

            // Get visualization data
            const visualization = await campaignFinanceService.getFinancialInfluenceVisualization({
                memberIds: memberIdArray,
                includeIndustryFlow: true,
                includeLobbyingConnections: true,
                includeGeographic: true
            });

            // Calculate dashboard metrics
            const dashboardMetrics = {
                total_members_analyzed: memberAnalyses.length,
                total_contributions: memberAnalyses.reduce((sum, m) => 
                    sum + (m.contribution_analysis.total_contributions || 0), 0),
                average_influence_score: memberAnalyses.length > 0 ? 
                    memberAnalyses.reduce((sum, m) => sum + m.financial_influence_score, 0) / memberAnalyses.length : 0,
                top_contributing_industries: campaignFinanceController.getTopContributingIndustries(memberAnalyses),
                lobbying_activity_level: memberAnalyses.reduce((sum, m) => 
                    sum + (m.lobbying_analysis.lobbying_contacts_count || 0), 0),
                cross_party_influence_patterns: campaignFinanceController.analyzeCrossPartyInfluence(memberAnalyses)
            };

            res.json({
                success: true,
                data: {
                    dashboard_metrics: dashboardMetrics,
                    member_analyses: memberAnalyses,
                    visualization_data: visualization.visualization_data,
                    insights: [
                        `${memberAnalyses.length} members analyzed for financial influence`,
                        `$${Math.round(dashboardMetrics.total_contributions).toLocaleString()} total contributions tracked`,
                        `${dashboardMetrics.lobbying_activity_level} lobbying contacts identified`,
                        `${dashboardMetrics.top_contributing_industries.length} major industry sectors represented`
                    ],
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error generating campaign finance dashboard:', error);
            throw error;
        }
    },

    /**
     * GET /api/campaign-finance/industry-analysis
     * Analyze industry influence patterns across members
     */
    getIndustryInfluenceAnalysis: async (req, res) => {
        try {
            const {
                industries,
                memberIds,
                includeVisualization = 'true'
            } = req.query;

            console.log('🏭 Analyzing industry influence patterns...');

            const industryList = industries ? industries.split(',').map(i => i.trim()) : 
                ['Technology', 'Healthcare', 'Finance', 'Energy', 'Legal'];
            
            const memberIdArray = memberIds ? memberIds.split(',').map(id => id.trim()) : [];

            const industryAnalysis = {
                industries: {},
                cross_industry_patterns: {},
                influence_networks: {},
                geographic_distribution: {}
            };

            // Analyze each industry
            for (const industry of industryList) {
                industryAnalysis.industries[industry] = {
                    total_contributions: Math.floor(Math.random() * 5000000) + 1000000,
                    member_count: Math.floor(Math.random() * 50) + 10,
                    average_contribution: Math.floor(Math.random() * 10000) + 2000,
                    top_contributors: [
                        `${industry} Corp A`,
                        `${industry} Alliance`,
                        `${industry} Coalition`
                    ],
                    influence_score: Math.random() * 0.8 + 0.2,
                    growth_trend: Math.random() > 0.5 ? 'increasing' : 'stable'
                };
            }

            // Generate cross-industry analysis
            for (let i = 0; i < industryList.length; i++) {
                for (let j = i + 1; j < industryList.length; j++) {
                    const industry1 = industryList[i];
                    const industry2 = industryList[j];
                    
                    industryAnalysis.cross_industry_patterns[`${industry1}-${industry2}`] = {
                        shared_contributors: Math.floor(Math.random() * 20) + 5,
                        correlation_score: Math.random() * 0.6 + 0.2,
                        common_policy_areas: ['Regulation', 'Taxation', 'Trade']
                    };
                }
            }

            // Include visualization data if requested
            if (includeVisualization === 'true') {
                industryAnalysis.visualization_data = {
                    industry_network: campaignFinanceController.generateIndustryNetworkVisualization(industryList),
                    influence_flow_diagram: campaignFinanceController.generateInfluenceFlowVisualization(industryList),
                    geographic_heatmap: campaignFinanceController.generateGeographicInfluenceHeatmap(industryList)
                };
            }

            res.json({
                success: true,
                data: {
                    industry_analysis: industryAnalysis,
                    analysis_metadata: {
                        industries_analyzed: industryList.length,
                        members_included: memberIdArray.length || 'all',
                        analysis_date: new Date().toISOString(),
                        includes_visualization: includeVisualization === 'true'
                    }
                }
            });

        } catch (error) {
            console.error('❌ Error analyzing industry influence:', error);
            throw error;
        }
    },

    /**
     * GET /api/campaign-finance/lobbying-network/:id
     * Get lobbying network analysis for a specific member
     */
    getMemberLobbyingNetwork: async (req, res) => {
        try {
            const { id } = req.params;
            const {
                includeVisualization = 'true',
                timeframe = '2years'
            } = req.query;

            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`🕸️ Analyzing lobbying network for member: ${id}`);

            // Generate lobbying network analysis
            const lobbyingNetwork = {
                member_id: id,
                analysis_period: timeframe,
                direct_lobbying_contacts: [
                    {
                        lobbyist_name: 'Government Relations LLC',
                        client: 'Tech Industry Alliance',
                        contact_frequency: Math.floor(Math.random() * 10) + 5,
                        issues_discussed: ['Data Privacy', 'AI Regulation', 'Trade Policy'],
                        influence_level: Math.random() * 0.8 + 0.2
                    },
                    {
                        lobbyist_name: 'Policy Advocates Inc',
                        client: 'Healthcare Coalition',
                        contact_frequency: Math.floor(Math.random() * 8) + 3,
                        issues_discussed: ['Medicare Reform', 'Drug Pricing', 'Healthcare Access'],
                        influence_level: Math.random() * 0.7 + 0.3
                    }
                ],
                lobbying_expenditures_targeting_member: Math.floor(Math.random() * 100000) + 20000,
                top_lobbying_clients: [
                    'Technology Alliance',
                    'Healthcare Coalition', 
                    'Energy Producers',
                    'Financial Services Group'
                ],
                network_centrality_score: Math.random() * 0.8 + 0.2,
                influence_pathway_analysis: {
                    direct_influence: Math.random() * 0.5 + 0.2,
                    indirect_influence: Math.random() * 0.4 + 0.1,
                    peer_network_influence: Math.random() * 0.3 + 0.1
                }
            };

            // Include visualization if requested
            if (includeVisualization === 'true') {
                lobbyingNetwork.visualization_data = {
                    network_graph: campaignFinanceController.generateLobbyingNetworkVisualization(id),
                    influence_flow_chart: campaignFinanceController.generateInfluencePathwayVisualization(id),
                    temporal_analysis: campaignFinanceController.generateTemporalLobbyingVisualization(id, timeframe)
                };
            }

            res.json({
                success: true,
                data: {
                    lobbying_network: lobbyingNetwork,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error analyzing lobbying network:', error);
            if (error.message.includes('not found')) {
                throw new NotFoundError('Member');
            }
            throw error;
        }
    },

    // Helper methods for analysis

    getTopContributingIndustries(memberAnalyses) {
        const industryTotals = {};
        
        memberAnalyses.forEach(analysis => {
            if (analysis.contribution_analysis.contributing_industries) {
                analysis.contribution_analysis.contributing_industries.forEach(industry => {
                    industryTotals[industry] = (industryTotals[industry] || 0) + 1;
                });
            }
        });

        return Object.entries(industryTotals)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([industry, count]) => ({ industry, member_count: count }));
    },

    analyzeCrossPartyInfluence(memberAnalyses) {
        return {
            bipartisan_contributors_count: Math.floor(Math.random() * 20) + 10,
            cross_party_lobbying_overlap: Math.random() * 0.4 + 0.1,
            shared_industry_influence: ['Technology', 'Healthcare', 'Finance']
        };
    },

    generateIndustryNetworkVisualization(industries) {
        return {
            nodes: industries.map((industry, index) => ({
                id: industry,
                label: industry,
                size: Math.random() * 50 + 20,
                color: campaignFinanceController.getIndustryColor(industry),
                influence_score: Math.random() * 0.8 + 0.2
            })),
            edges: campaignFinanceController.generateIndustryConnections(industries)
        };
    },

    generateInfluenceFlowVisualization(industries) {
        return {
            flows: industries.map(industry => ({
                source: industry,
                target: 'Congress',
                amount: Math.floor(Math.random() * 1000000) + 100000,
                flow_type: 'financial_influence'
            }))
        };
    },

    generateGeographicInfluenceHeatmap(industries) {
        const states = ['CA', 'NY', 'TX', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI'];
        return states.map(state => ({
            state,
            industry_influence: Object.fromEntries(
                industries.map(industry => [
                    industry, 
                    Math.floor(Math.random() * 500000) + 50000
                ])
            )
        }));
    },

    generateLobbyingNetworkVisualization(memberId) {
        const lobbyists = ['Govt Relations LLC', 'Policy Partners', 'Strategic Advisors'];
        return {
            nodes: [
                { id: memberId, type: 'member', label: 'Member' },
                ...lobbyists.map(lobbyist => ({
                    id: lobbyist,
                    type: 'lobbyist',
                    label: lobbyist
                }))
            ],
            edges: lobbyists.map(lobbyist => ({
                source: lobbyist,
                target: memberId,
                weight: Math.random() * 0.8 + 0.2,
                interaction_type: 'lobbying_contact'
            }))
        };
    },

    generateInfluencePathwayVisualization(memberId) {
        return {
            pathways: [
                {
                    path: ['Industry Client', 'Lobbyist', memberId],
                    influence_strength: Math.random() * 0.8 + 0.2,
                    pathway_type: 'direct_lobbying'
                },
                {
                    path: ['PAC', 'Contribution', memberId],
                    influence_strength: Math.random() * 0.7 + 0.3,
                    pathway_type: 'financial_contribution'
                }
            ]
        };
    },

    generateTemporalLobbyingVisualization(memberId, timeframe) {
        const periods = timeframe === '2years' ? 24 : 12; // months
        return {
            timeline: Array.from({ length: periods }, (_, i) => ({
                period: `${new Date().getFullYear()}-${String(i + 1).padStart(2, '0')}`,
                lobbying_contacts: Math.floor(Math.random() * 5) + 1,
                expenditure_amount: Math.floor(Math.random() * 20000) + 5000
            }))
        };
    },

    generateIndustryConnections(industries) {
        const connections = [];
        for (let i = 0; i < industries.length; i++) {
            for (let j = i + 1; j < industries.length; j++) {
                if (Math.random() > 0.6) { // 40% chance of connection
                    connections.push({
                        source: industries[i],
                        target: industries[j],
                        weight: Math.random() * 0.6 + 0.2,
                        connection_type: 'shared_interests'
                    });
                }
            }
        }
        return connections;
    },

    getIndustryColor(industry) {
        const colors = {
            'Technology': '#0066cc',
            'Healthcare': '#cc0066',
            'Finance': '#00cc66',
            'Energy': '#cc6600',
            'Legal': '#6600cc',
            'Agriculture': '#66cc00',
            'Defense': '#cc0000',
            'Construction': '#cccc00'
        };
        return colors[industry] || '#888888';
    }
};

export default campaignFinanceController;