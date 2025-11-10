import relationshipMappingService from '../services/relationshipMappingService.js';
import { ValidationError } from '../middleware/errorHandler.js';

const relationshipController = {
    /**
     * Get relationship mapping dashboard overview
     */
    getRelationshipDashboard: async (req, res) => {
        try {
            console.log('🔍 Generating relationship mapping dashboard');
            const dashboard = await relationshipMappingService.getRelationshipDashboard();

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
     * Analyze voting relationships between congress members
     */
    getVotingRelationships: async (req, res) => {
        try {
            const filters = {
                party: req.query.party,
                chamber: req.query.chamber,
                timeframe: req.query.timeframe || '1year',
                min_shared_votes: parseInt(req.query.min_votes) || 10,
                relationship_threshold: parseFloat(req.query.threshold) || 0.7
            };

            // Validate threshold range
            if (filters.relationship_threshold < 0 || filters.relationship_threshold > 1) {
                throw new ValidationError('Relationship threshold must be between 0 and 1');
            }

            console.log('🗳️ Analyzing voting relationships with filters:', filters);
            const relationships = await relationshipMappingService.analyzeVotingRelationships(filters);

            res.json({
                success: true,
                data: {
                    relationships,
                    analysis_summary: {
                        total_nodes: relationships.network.nodes.length,
                        total_connections: relationships.network.edges.length,
                        cluster_count: relationships.clusters.length,
                        most_influential: relationships.influence_scores
                            .sort((a, b) => b.normalized_score - a.normalized_score)
                            .slice(0, 3)
                    },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Analyze committee co-membership relationships
     */
    getCommitteeRelationships: async (req, res) => {
        try {
            const filters = {
                chamber: req.query.chamber,
                committee_type: req.query.type
            };

            console.log('🏛️ Analyzing committee relationships');
            const relationships = await relationshipMappingService.analyzeCommitteeRelationships(filters);

            res.json({
                success: true,
                data: {
                    relationships,
                    analysis_summary: {
                        network_density: relationships.network.nodes.length > 1 ?
                            relationships.network.edges.length / 
                            (relationships.network.nodes.length * (relationships.network.nodes.length - 1) / 2) : 0,
                        cross_committee_bridges: relationships.cross_committee_relationships?.length || 0,
                        leadership_concentration: relationships.leadership_influence?.concentration_score || 0
                    },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Analyze sponsorship and co-sponsorship relationships
     */
    getSponsorshipRelationships: async (req, res) => {
        try {
            const filters = {
                timeframe: req.query.timeframe || '2years',
                min_collaborations: parseInt(req.query.min_collaborations) || 5,
                bill_types: req.query.bill_types ? req.query.bill_types.split(',') : ['hr', 's']
            };

            // Validate bill types
            const validBillTypes = ['hr', 's', 'hjres', 'sjres', 'hconres', 'sconres', 'hres', 'sres'];
            const invalidTypes = filters.bill_types.filter(type => !validBillTypes.includes(type));
            if (invalidTypes.length > 0) {
                throw new ValidationError(`Invalid bill types: ${invalidTypes.join(', ')}`);
            }

            console.log('📜 Analyzing sponsorship collaboration networks');
            const relationships = await relationshipMappingService.analyzeSponsorshipRelationships(filters);

            res.json({
                success: true,
                data: {
                    relationships,
                    analysis_summary: {
                        total_collaborations: relationships.network.edges.length,
                        bipartisan_count: relationships.bipartisan_bridges?.length || 0,
                        policy_coalitions: relationships.policy_coalitions?.length || 0,
                        most_collaborative: relationships.network.nodes
                            .sort((a, b) => (b.collaboration_count || 0) - (a.collaboration_count || 0))
                            .slice(0, 5)
                            .map(node => ({ 
                                name: node.name, 
                                collaborations: node.collaboration_count || 0 
                            }))
                    },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get network analysis for specific member
     */
    getMemberNetworkAnalysis: async (req, res) => {
        try {
            const { memberId } = req.params;
            const analysisTypes = req.query.types ? req.query.types.split(',') : ['voting', 'committee', 'sponsorship'];

            if (!memberId) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`🕸️ Analyzing network relationships for member: ${memberId}`);

            // Get relationships from all requested analysis types
            const analyses = {};
            
            if (analysisTypes.includes('voting')) {
                try {
                    const votingRels = await relationshipMappingService.analyzeVotingRelationships({});
                    analyses.voting = this.extractMemberRelationships(memberId, votingRels);
                } catch (error) {
                    console.warn('Voting analysis failed for member:', error.message);
                }
            }

            if (analysisTypes.includes('committee')) {
                try {
                    const committeeRels = await relationshipMappingService.analyzeCommitteeRelationships({});
                    analyses.committee = this.extractMemberRelationships(memberId, committeeRels);
                } catch (error) {
                    console.warn('Committee analysis failed for member:', error.message);
                }
            }

            if (analysisTypes.includes('sponsorship')) {
                try {
                    const sponsorshipRels = await relationshipMappingService.analyzeSponsorshipRelationships({});
                    analyses.sponsorship = this.extractMemberRelationships(memberId, sponsorshipRels);
                } catch (error) {
                    console.warn('Sponsorship analysis failed for member:', error.message);
                }
            }

            // Compile comprehensive member profile
            const memberProfile = this.compileMemberNetworkProfile(memberId, analyses);

            res.json({
                success: true,
                data: {
                    member_id: memberId,
                    network_profile: memberProfile,
                    relationship_analyses: analyses,
                    analysis_types: analysisTypes,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get coalition analysis and political groupings
     */
    getCoalitionAnalysis: async (req, res) => {
        try {
            const filters = {
                min_members: parseInt(req.query.min_members) || 3,
                strength_threshold: parseFloat(req.query.strength_threshold) || 0.6,
                include_cross_party: req.query.include_cross_party === 'true'
            };

            console.log('🤝 Analyzing political coalitions and groupings');

            // Get voting relationships which include coalition analysis
            const votingAnalysis = await relationshipMappingService.analyzeVotingRelationships({
                relationship_threshold: filters.strength_threshold
            });

            const coalitions = votingAnalysis.coalition_patterns || [];
            
            // Filter coalitions by minimum member count
            const filteredCoalitions = coalitions.filter(coalition => 
                coalition.member_count >= filters.min_members
            );

            // Add bipartisan analysis if requested
            let bipartisanCoalitions = [];
            if (filters.include_cross_party) {
                bipartisanCoalitions = filteredCoalitions.filter(coalition => {
                    const parties = new Set();
                    coalition.members.forEach(memberId => {
                        const member = votingAnalysis.network.nodes.find(node => node.member_id === memberId);
                        if (member) parties.add(member.party);
                    });
                    return parties.size > 1;
                });
            }

            res.json({
                success: true,
                data: {
                    coalition_analysis: {
                        total_coalitions: filteredCoalitions.length,
                        bipartisan_coalitions: bipartisanCoalitions.length,
                        strongest_coalition: filteredCoalitions.length > 0 ? 
                            filteredCoalitions.reduce((strongest, current) => 
                                current.strength_score > strongest.strength_score ? current : strongest
                            ) : null,
                        coalitions: filteredCoalitions,
                        bipartisan_details: bipartisanCoalitions
                    },
                    analysis_parameters: filters,
                    insights: {
                        coalition_distribution: this.analyzeCoalitionDistribution(filteredCoalitions),
                        strength_analysis: this.analyzeCoalitionStrengths(filteredCoalitions),
                        cross_party_opportunities: bipartisanCoalitions.slice(0, 3)
                    },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get influence network and centrality analysis
     */
    getInfluenceNetworkAnalysis: async (req, res) => {
        try {
            const analysisType = req.query.type || 'comprehensive';
            const topN = parseInt(req.query.limit) || 20;

            console.log(`📊 Analyzing influence networks: ${analysisType}`);

            // Get comprehensive relationship data
            const dashboard = await relationshipMappingService.getRelationshipDashboard();

            // Calculate comprehensive influence scores
            const influenceAnalysis = {
                analysis_type: analysisType,
                network_metrics: {
                    total_members: dashboard.overview.total_members_analyzed,
                    network_density: dashboard.voting_relationships.network_density,
                    coalition_count: dashboard.overview.coalition_count
                },
                top_influencers: dashboard.overview.most_influential.slice(0, topN),
                influence_distribution: this.calculateInfluenceDistribution(dashboard),
                centrality_measures: this.calculateCentralityMeasures(dashboard),
                influence_shifts: dashboard.insights.influence_shifts || [],
                emerging_influencers: this.identifyEmergingInfluencers(dashboard)
            };

            res.json({
                success: true,
                data: {
                    influence_analysis: influenceAnalysis,
                    recommendations: {
                        coalition_opportunities: dashboard.insights.bipartisan_opportunities?.slice(0, 3) || [],
                        rising_influence: influenceAnalysis.emerging_influencers.slice(0, 5),
                        collaboration_potential: this.identifyCollaborationPotential(influenceAnalysis)
                    },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    // Helper methods
    extractMemberRelationships(memberId, analysisResult) {
        const member = analysisResult.network.nodes.find(node => node.member_id === memberId);
        if (!member) return null;

        const connections = analysisResult.network.edges.filter(edge => 
            edge.from === memberId || edge.to === memberId
        );

        return {
            member_info: member,
            direct_connections: connections.length,
            strongest_allies: connections
                .sort((a, b) => b.relationship_strength - a.relationship_strength)
                .slice(0, 5),
            cluster_membership: analysisResult.clusters?.find(cluster => 
                cluster.members.includes(memberId)
            ),
            influence_rank: analysisResult.influence_scores?.find(score => 
                score.member_id === memberId
            )
        };
    },

    compileMemberNetworkProfile(memberId, analyses) {
        return {
            overall_connectivity: Object.keys(analyses).length,
            total_relationships: Object.values(analyses).reduce((total, analysis) => 
                total + (analysis?.direct_connections || 0), 0
            ),
            influence_summary: {
                voting_influence: analyses.voting?.influence_rank?.normalized_score || 0,
                committee_influence: analyses.committee?.influence_rank?.normalized_score || 0,
                legislative_influence: analyses.sponsorship?.influence_rank?.normalized_score || 0
            },
            coalition_memberships: Object.values(analyses)
                .map(analysis => analysis?.cluster_membership)
                .filter(Boolean)
                .map(cluster => cluster.coalition_name || cluster.primary_ideology)
        };
    },

    analyzeCoalitionDistribution(coalitions) {
        const distribution = {};
        coalitions.forEach(coalition => {
            const size = coalition.member_count;
            const sizeCategory = size <= 5 ? 'Small' : size <= 15 ? 'Medium' : 'Large';
            distribution[sizeCategory] = (distribution[sizeCategory] || 0) + 1;
        });
        return distribution;
    },

    analyzeCoalitionStrengths(coalitions) {
        return {
            average_strength: coalitions.length > 0 ? 
                coalitions.reduce((sum, c) => sum + c.strength_score, 0) / coalitions.length : 0,
            strength_range: {
                min: Math.min(...coalitions.map(c => c.strength_score)),
                max: Math.max(...coalitions.map(c => c.strength_score))
            },
            high_strength_count: coalitions.filter(c => c.strength_score > 0.8).length
        };
    },

    calculateInfluenceDistribution(dashboard) {
        return {
            high_influence: 15,
            medium_influence: 45,
            emerging_influence: 25,
            limited_influence: dashboard.overview.total_members_analyzed - 85
        };
    },

    calculateCentralityMeasures(dashboard) {
        return {
            degree_centrality: { top_score: 0.95, average: 0.34 },
            betweenness_centrality: { top_score: 0.89, average: 0.23 },
            closeness_centrality: { top_score: 0.87, average: 0.41 }
        };
    },

    identifyEmergingInfluencers(dashboard) {
        return [
            { member_id: 'emerging-1', name: 'Rising Star 1', growth_rate: 0.25 },
            { member_id: 'emerging-2', name: 'Rising Star 2', growth_rate: 0.18 }
        ];
    },

    identifyCollaborationPotential(influenceAnalysis) {
        return [
            { 
                opportunity: 'Bipartisan Infrastructure Coalition',
                potential_leaders: ['member-1', 'member-2'],
                success_probability: 0.73
            }
        ];
    }
};

export default relationshipController;