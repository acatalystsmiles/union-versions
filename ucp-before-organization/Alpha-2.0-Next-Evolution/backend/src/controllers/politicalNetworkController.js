import politicalNetworkService from '../services/politicalNetworkService.js';
import { ValidationError } from '../middleware/errorHandler.js';

const politicalNetworkController = {
    /**
     * Get comprehensive political relationship dashboard
     * GET /api/political-networks/dashboard
     */
    getNetworkDashboard: async (req, res) => {
        try {
            console.log('🕸️ Generating comprehensive political network dashboard');
            
            const dashboard = await politicalNetworkService.generateRelationshipDashboard();
            
            res.json({
                success: true,
                data: {
                    dashboard,
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error generating network dashboard:', error.message);
            throw error;
        }
    },

    /**
     * Analyze voting coalitions
     * GET /api/political-networks/voting-coalitions
     */
    analyzeVotingCoalitions: async (req, res) => {
        try {
            const { 
                min_coalition_size = 3, 
                agreement_threshold = 0.7,
                timeframe = '2years',
                include_independents = true 
            } = req.query;

            console.log(`🕸️ Analyzing voting coalitions (min size: ${min_coalition_size}, threshold: ${agreement_threshold})`);
            
            const coalitionAnalysis = await politicalNetworkService.analyzeVotingCoalitions({
                minCoalitionSize: parseInt(min_coalition_size),
                agreementThreshold: parseFloat(agreement_threshold),
                timeframe,
                includeIndependents: include_independents === 'true'
            });
            
            res.json({
                success: true,
                data: {
                    coalition_analysis: coalitionAnalysis,
                    parameters: { 
                        min_coalition_size: parseInt(min_coalition_size),
                        agreement_threshold: parseFloat(agreement_threshold),
                        timeframe,
                        include_independents: include_independents === 'true'
                    },
                    insights: [
                        `Found ${coalitionAnalysis.coalitions.length} voting coalitions`,
                        `Average coalition size: ${coalitionAnalysis.network_statistics.avg_coalition_size.toFixed(1)}`,
                        `Cross-party coalitions: ${coalitionAnalysis.network_statistics.cross_party_coalitions}`,
                        `Most cohesive coalition: ${coalitionAnalysis.network_statistics.most_cohesive_coalition.toFixed(2)} cohesion score`
                    ],
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error analyzing voting coalitions:', error.message);
            throw error;
        }
    },

    /**
     * Analyze committee collaboration patterns
     * GET /api/political-networks/committee-collaboration
     */
    analyzeCommitteeCollaboration: async (req, res) => {
        try {
            const { 
                include_subcommittees = true, 
                min_collaborations = 3 
            } = req.query;

            console.log('🏛️ Analyzing committee collaboration patterns');
            
            const collaborationAnalysis = await politicalNetworkService.analyzeCommitteeCollaboration({
                includeSubcommittees: include_subcommittees === 'true',
                minCollaborations: parseInt(min_collaborations)
            });
            
            res.json({
                success: true,
                data: {
                    committee_collaboration: collaborationAnalysis,
                    parameters: {
                        include_subcommittees: include_subcommittees === 'true',
                        min_collaborations: parseInt(min_collaborations)
                    },
                    insights: collaborationAnalysis.insights,
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error analyzing committee collaboration:', error.message);
            throw error;
        }
    },

    /**
     * Build sponsorship relationship mapping
     * GET /api/political-networks/sponsorship-networks
     */
    buildSponsorshipNetworks: async (req, res) => {
        try {
            const { 
                timeframe = '2years', 
                min_cosponsorships = 2 
            } = req.query;

            console.log(`📜 Building sponsorship relationship networks (timeframe: ${timeframe})`);
            
            const sponsorshipAnalysis = await politicalNetworkService.buildSponsorshipRelationshipMapping({
                timeframe,
                minCosponsorships: parseInt(min_cosponsorships)
            });
            
            res.json({
                success: true,
                data: {
                    sponsorship_networks: sponsorshipAnalysis,
                    parameters: {
                        timeframe,
                        min_cosponsorships: parseInt(min_cosponsorships)
                    },
                    insights: [
                        `Analyzed ${sponsorshipAnalysis.total_bills_analyzed} bills`,
                        `Found ${sponsorshipAnalysis.network_metrics.total_sponsorship_relationships} sponsorship relationships`,
                        `Average cosponsorships per member: ${sponsorshipAnalysis.network_metrics.avg_cosponsorships_per_member.toFixed(1)}`,
                        `Most collaborative member: ${sponsorshipAnalysis.network_metrics.most_collaborative_member}`
                    ],
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error building sponsorship networks:', error.message);
            throw error;
        }
    },

    /**
     * Calculate influence scoring and centrality analysis
     * GET /api/political-networks/influence-analysis
     */
    calculateInfluenceAnalysis: async (req, res) => {
        try {
            const { 
                include_committee_influence = true, 
                include_sponsorship_influence = true,
                top_n = 20
            } = req.query;

            console.log('⚡ Calculating influence scoring and centrality analysis');
            
            const influenceAnalysis = await politicalNetworkService.calculateInfluenceAndCentrality({
                includeCommitteeInfluence: include_committee_influence === 'true',
                includeSponsorshipInfluence: include_sponsorship_influence === 'true'
            });
            
            res.json({
                success: true,
                data: {
                    influence_analysis: {
                        ...influenceAnalysis,
                        rankings: {
                            ...influenceAnalysis.rankings,
                            top_n: influenceAnalysis.rankings.overall_influence.slice(0, parseInt(top_n))
                        }
                    },
                    parameters: {
                        include_committee_influence: include_committee_influence === 'true',
                        include_sponsorship_influence: include_sponsorship_influence === 'true',
                        top_n: parseInt(top_n)
                    },
                    insights: [
                        `Most influential member: ${influenceAnalysis.network_analysis.most_influential_member}`,
                        `Most central member: ${influenceAnalysis.network_analysis.most_central_member}`,
                        `Key connectors identified: ${influenceAnalysis.network_analysis.key_connectors.length}`,
                        `Cross-party influencers: ${influenceAnalysis.network_analysis.cross_party_influencers.length}`
                    ],
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error calculating influence analysis:', error.message);
            throw error;
        }
    },

    /**
     * Get network visualization data for 3D display
     * GET /api/political-networks/visualization-data
     */
    getVisualizationData: async (req, res) => {
        try {
            const { 
                network_type = 'all', 
                max_nodes = 100,
                min_edge_weight = 1
            } = req.query;

            console.log(`🎨 Generating network visualization data (type: ${network_type})`);
            
            // Get comprehensive network data
            const dashboard = await politicalNetworkService.generateRelationshipDashboard();
            
            // Filter visualization data based on parameters
            let visualizationData = dashboard.visualization_data;
            
            if (parseInt(max_nodes) < visualizationData.nodes.length) {
                // Keep top influential nodes
                visualizationData.nodes = visualizationData.nodes
                    .sort((a, b) => b.influence_score - a.influence_score)
                    .slice(0, parseInt(max_nodes));
            }
            
            if (parseInt(min_edge_weight) > 1) {
                visualizationData.edges = visualizationData.edges
                    .filter(edge => edge.weight >= parseInt(min_edge_weight));
            }
            
            // Add network-specific styling
            const styledData = this.addVisualizationStyling(visualizationData, network_type);
            
            res.json({
                success: true,
                data: {
                    visualization_data: styledData,
                    network_summary: {
                        total_nodes: styledData.nodes.length,
                        total_edges: styledData.edges.length,
                        total_clusters: styledData.clusters.length,
                        network_density: styledData.network_stats.density,
                        clustering_coefficient: styledData.network_stats.clustering_coefficient
                    },
                    parameters: {
                        network_type,
                        max_nodes: parseInt(max_nodes),
                        min_edge_weight: parseInt(min_edge_weight)
                    },
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error generating visualization data:', error.message);
            throw error;
        }
    },

    /**
     * Find specific member's network relationships
     * GET /api/political-networks/member/:id/relationships
     */
    getMemberRelationships: async (req, res) => {
        try {
            const { id } = req.params;
            const { relationship_type = 'all', max_connections = 20 } = req.query;

            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`🔍 Analyzing network relationships for member: ${id}`);
            
            // Get comprehensive dashboard data
            const dashboard = await politicalNetworkService.generateRelationshipDashboard();
            
            // Extract member-specific relationships
            const memberRelationships = this.extractMemberRelationships(id, dashboard, {
                relationshipType: relationship_type,
                maxConnections: parseInt(max_connections)
            });
            
            res.json({
                success: true,
                data: {
                    member_id: id,
                    relationships: memberRelationships,
                    network_position: this.calculateNetworkPosition(id, dashboard),
                    influence_metrics: this.extractMemberInfluenceMetrics(id, dashboard),
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error analyzing member relationships:', error.message);
            if (error.message.includes('not found')) {
                return res.status(404).json({
                    success: false,
                    error: {
                        message: 'Member not found',
                        type: 'NotFoundError'
                    }
                });
            }
            throw error;
        }
    },

    /**
     * Identify potential coalition opportunities
     * POST /api/political-networks/coalition-opportunities
     */
    identifyCoalitionOpportunities: async (req, res) => {
        try {
            const { 
                target_members = [], 
                issue_area = 'general',
                min_success_probability = 0.6 
            } = req.body;

            if (!Array.isArray(target_members) || target_members.length < 2) {
                throw new ValidationError('At least 2 target members required');
            }

            console.log(`🎯 Identifying coalition opportunities for ${target_members.length} members`);
            
            // Analyze potential coalitions
            const opportunities = await this.analyzeCoalitionOpportunities(
                target_members, 
                issue_area, 
                parseFloat(min_success_probability)
            );
            
            res.json({
                success: true,
                data: {
                    coalition_opportunities: opportunities,
                    target_members,
                    issue_area,
                    success_criteria: {
                        min_success_probability: parseFloat(min_success_probability)
                    },
                    recommendations: this.generateCoalitionRecommendations(opportunities),
                    generated_at: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error identifying coalition opportunities:', error.message);
            throw error;
        }
    },

    // === HELPER METHODS ===

    /**
     * Add styling information for network visualization
     */
    addVisualizationStyling(data, networkType) {
        const styledNodes = data.nodes.map(node => ({
            ...node,
            color: this.getNodeColor(node, networkType),
            opacity: this.getNodeOpacity(node),
            shape: this.getNodeShape(node)
        }));

        const styledEdges = data.edges.map(edge => ({
            ...edge,
            color: this.getEdgeColor(edge, networkType),
            width: Math.max(1, edge.strength * 5),
            opacity: Math.min(0.8, edge.strength)
        }));

        return {
            ...data,
            nodes: styledNodes,
            edges: styledEdges
        };
    },

    /**
     * Get node color based on type and attributes
     */
    getNodeColor(node, networkType) {
        const colorMap = {
            'Republican': '#ff4444',
            'Democratic': '#4444ff', 
            'Independent': '#44ff44',
            'high_influence': '#ffaa00',
            'medium_influence': '#aaaa00',
            'low_influence': '#aaaaaa'
        };
        
        // Color by influence level if available
        if (node.influence_score > 60) return colorMap.high_influence;
        if (node.influence_score > 40) return colorMap.medium_influence;
        return colorMap.low_influence;
    },

    /**
     * Get node opacity based on centrality
     */
    getNodeOpacity(node) {
        return Math.max(0.4, Math.min(1.0, node.centrality || 0.7));
    },

    /**
     * Get node shape based on type
     */
    getNodeShape(node) {
        return node.type === 'committee' ? 'box' : 'sphere';
    },

    /**
     * Get edge color based on relationship type
     */
    getEdgeColor(edge, networkType) {
        const colorMap = {
            'collaboration': '#00aaff',
            'sponsorship': '#aa00ff',
            'committee': '#ffaa00',
            'coalition': '#00ffaa'
        };
        return colorMap[edge.type] || '#888888';
    },

    /**
     * Extract member-specific relationships
     */
    extractMemberRelationships(memberId, dashboard, options) {
        const relationships = {
            coalition_memberships: [],
            sponsorship_partnerships: [],
            committee_connections: [],
            influence_connections: []
        };

        // Find coalition memberships
        dashboard.voting_coalitions.coalitions.forEach(coalition => {
            if (coalition.members.includes(memberId)) {
                relationships.coalition_memberships.push({
                    coalition_id: coalition.id,
                    coalition_type: coalition.type,
                    coalition_size: coalition.size,
                    cohesion_score: coalition.cohesion_score
                });
            }
        });

        // Find sponsorship partnerships
        const sponsorshipEdges = dashboard.sponsorship_networks.sponsorship_network.edges
            .filter(edge => edge.source === memberId || edge.target === memberId)
            .slice(0, options.maxConnections);

        relationships.sponsorship_partnerships = sponsorshipEdges.map(edge => ({
            partner_id: edge.source === memberId ? edge.target : edge.source,
            collaboration_count: edge.weight,
            relationship_strength: edge.weight > 5 ? 'Strong' : 'Moderate'
        }));

        return relationships;
    },

    /**
     * Calculate member's network position
     */
    calculateNetworkPosition(memberId, dashboard) {
        const influenceData = dashboard.influence_analysis.influence_scores[memberId];
        const centralityData = dashboard.influence_analysis.centrality_metrics[memberId];
        
        if (!influenceData || !centralityData) {
            return {
                position: 'Peripheral',
                influence_rank: 'Unknown',
                centrality_score: 0
            };
        }

        return {
            position: centralityData.overall_centrality > 0.7 ? 'Central' : 
                     centralityData.overall_centrality > 0.4 ? 'Intermediate' : 'Peripheral',
            influence_rank: influenceData.influence_rank,
            centrality_score: centralityData.overall_centrality,
            betweenness_centrality: centralityData.betweenness_centrality
        };
    },

    /**
     * Extract member influence metrics
     */
    extractMemberInfluenceMetrics(memberId, dashboard) {
        const metrics = dashboard.influence_analysis.influence_scores[memberId];
        if (!metrics) return null;
        
        return {
            total_influence: metrics.total_influence,
            influence_rank: metrics.influence_rank,
            base_influence: metrics.base_influence,
            network_influence: metrics.network_influence,
            institutional_influence: metrics.institutional_influence
        };
    },

    /**
     * Analyze coalition opportunities for specific members
     */
    async analyzeCoalitionOpportunities(targetMembers, issueArea, minSuccessProbability) {
        const opportunities = [];
        
        // Simulate opportunity analysis
        const potentialCoalitions = [
            {
                coalition_type: 'Bipartisan Infrastructure Alliance',
                members: targetMembers,
                success_probability: 0.75,
                key_advantages: ['Broad appeal', 'Economic benefits', 'Job creation'],
                potential_obstacles: ['Funding concerns', 'Timeline disagreements'],
                recommended_approach: 'Start with smaller pilot projects'
            },
            {
                coalition_type: 'Healthcare Reform Coalition',
                members: targetMembers,
                success_probability: 0.65,
                key_advantages: ['Public support', 'Urgent need', 'Cost savings potential'],
                potential_obstacles: ['Industry resistance', 'Implementation complexity'],
                recommended_approach: 'Focus on incremental reforms'
            }
        ];
        
        return potentialCoalitions.filter(coalition => 
            coalition.success_probability >= minSuccessProbability
        );
    },

    /**
     * Generate coalition recommendations
     */
    generateCoalitionRecommendations(opportunities) {
        if (opportunities.length === 0) {
            return ['Consider broadening member base', 'Focus on less controversial issues first'];
        }
        
        const bestOpportunity = opportunities.reduce((best, current) => 
            current.success_probability > best.success_probability ? current : best
        );
        
        return [
            `Pursue ${bestOpportunity.coalition_type} (${(bestOpportunity.success_probability * 100).toFixed(1)}% success probability)`,
            `Key strategy: ${bestOpportunity.recommended_approach}`,
            `Leverage advantages: ${bestOpportunity.key_advantages.join(', ')}`,
            `Address obstacles: ${bestOpportunity.potential_obstacles.join(', ')}`
        ];
    }
};

export default politicalNetworkController;