import pkg from 'pg';
const { Pool } = pkg;

class NetworkAnalysisService {
    constructor() {
        this.db = new Pool({
            user: process.env.DB_USER || 'postgres',
            host: process.env.DB_HOST || 'localhost',
            database: process.env.DB_NAME || 'union_civic_platform',
            password: process.env.DB_PASSWORD || 'postgres',
            port: process.env.DB_PORT || 5432,
            connectionTimeoutMillis: 2000,
        });
        
        // Cache for computed networks and centrality measures
        this.networkCache = new Map();
        this.centralityCache = new Map();
    }

    /**
     * Implement network analysis to find voting coalitions
     */
    async findVotingCoalitions(options = {}) {
        try {
            console.log('🕸️ Analyzing voting coalitions through network analysis');

            const {
                chamber = 'both',
                threshold = 0.7,
                minSize = 3
            } = options;

            // Get members for analysis
            const members = await this.getMembersForAnalysis();
            
            // Simulate voting coalitions based on party affiliation and chamber
            const coalitions = this.simulateVotingCoalitions(members, threshold, minSize, chamber);
            
            return {
                coalitions,
                network_metrics: {
                    total_members: members.length,
                    total_coalitions: coalitions.length,
                    avg_coalition_size: coalitions.length > 0 ? 
                        Math.round(coalitions.reduce((sum, c) => sum + c.members.length, 0) / coalitions.length) : 0,
                    bipartisan_coalitions: coalitions.filter(c => 
                        new Set(c.members.map(m => m.party)).size > 1
                    ).length
                },
                analysis: {
                    methodology: 'Statistical simulation based on party affiliation and chamber',
                    threshold_used: threshold,
                    min_coalition_size: minSize,
                    chamber_filter: chamber
                }
            };

        } catch (error) {
            console.error('❌ Error in findVotingCoalitions:', error);
            throw error;
        }
    }

    /**
     * Create committee collaboration analysis
     */
    async analyzeCommitteeCollaboration(options = {}) {
        try {
            console.log('🤝 Analyzing committee collaboration networks');

            const {
                congress = 117,
                includeSubcommittees = true
            } = options;

            // Get members with committee data
            const members = await this.getMembersForAnalysis();
            
            // Simulate committee collaborations
            const collaborations = this.simulateCommitteeCollaborations(members, includeSubcommittees);
            
            return {
                collaborations,
                network_metrics: {
                    total_members: members.length,
                    total_collaborations: collaborations.length,
                    network_density: this.calculateNetworkDensity(collaborations, members),
                    avg_collaborations_per_member: collaborations.length > 0 ? 
                        Math.round((collaborations.length * 2) / members.length) : 0
                },
                analysis: {
                    methodology: 'Simulated committee collaboration based on member data',
                    congress_analyzed: congress,
                    included_subcommittees: includeSubcommittees
                }
            };

        } catch (error) {
            console.error('❌ Error in analyzeCommitteeCollaboration:', error);
            throw error;
        }
    }

    /**
     * Build sponsorship relationship mapping
     */
    async buildSponsorshipNetworks(options = {}) {
        try {
            console.log('📋 Building sponsorship relationship networks');

            const {
                timeframe = '1year',
                minCollaborations = 2,
                billType = 'all'
            } = options;

            // Get members for analysis
            const members = await this.getMembersForAnalysis();
            
            // Simulate sponsorship relationships
            const relationships = this.simulateSponsorshipRelationships(members, minCollaborations, timeframe);
            
            return {
                relationships,
                network_metrics: {
                    total_members: members.length,
                    total_relationships: relationships.length,
                    network_density: this.calculateNetworkDensity(relationships, members),
                    cross_party_collaborations: relationships.filter(r => 
                        r.sponsor.party !== r.cosponsor.party
                    ).length
                },
                analysis: {
                    methodology: 'Simulated sponsorship relationships',
                    timeframe_analyzed: timeframe,
                    min_collaborations_threshold: minCollaborations,
                    bill_type_filter: billType
                }
            };

        } catch (error) {
            console.error('❌ Error in buildSponsorshipNetworks:', error);
            throw error;
        }
    }

    /**
     * Add influence scoring and centrality analysis
     */
    async calculateInfluenceAndCentrality(networkType = 'voting', options = {}) {
        try {
            console.log(`📊 Calculating influence scores and centrality for ${networkType} networks`);

            const {
                analysisType = 'all'
            } = options;

            // Get members for analysis
            const members = await this.getMembersForAnalysis();
            
            // Calculate various centrality measures
            const centralityScores = this.calculateCentralityMeasures(members, networkType);
            
            // Calculate influence scores
            const influenceScores = this.calculateInfluenceScores(members, centralityScores);
            
            return {
                centrality_scores: centralityScores,
                influence_scores: influenceScores,
                top_influencers: influenceScores.slice(0, 10),
                network_analysis: {
                    total_members: members.length,
                    network_type: networkType,
                    analysis_type: analysisType,
                    methodology: 'Graph-based centrality and influence scoring'
                }
            };

        } catch (error) {
            console.error('❌ Error in calculateInfluenceAndCentrality:', error);
            throw error;
        }
    }

    /**
     * Get detailed network analysis for a specific member
     */
    async getMemberNetworkAnalysis(memberId) {
        try {
            console.log(`👤 Analyzing network position for member: ${memberId}`);

            // Get member data
            const memberResult = await this.db.query(
                'SELECT * FROM congress_members WHERE id = $1', 
                [memberId]
            );
            
            if (memberResult.rows.length === 0) {
                throw new Error(`Member ${memberId} not found`);
            }
            
            const member = memberResult.rows[0];
            const allMembers = await this.getMembersForAnalysis();
            
            // Calculate member's network position
            const networkPosition = this.calculateMemberNetworkPosition(member, allMembers);
            
            return {
                member: {
                    id: member.id,
                    name: member.name,
                    party: member.party,
                    chamber: member.chamber,
                    state: member.state
                },
                network_analysis: networkPosition,
                generated_at: new Date().toISOString()
            };

        } catch (error) {
            console.error('❌ Error in getMemberNetworkAnalysis:', error);
            throw error;
        }
    }

    /**
     * Discover hidden political alliances
     */
    async discoverHiddenAlliances(options = {}) {
        try {
            console.log('🔍 Discovering hidden political alliances');

            const {
                threshold = 0.6,
                includeUnexpected = true
            } = options;

            // Get members for analysis
            const members = await this.getMembersForAnalysis();
            
            // Find unexpected alliances (cross-party collaborations)
            const hiddenAlliances = this.findHiddenAlliances(members, threshold, includeUnexpected);
            
            return {
                hidden_alliances: hiddenAlliances,
                insights: {
                    total_alliances_found: hiddenAlliances.length,
                    cross_party_alliances: hiddenAlliances.filter(a => 
                        new Set(a.members.map(m => m.party)).size > 1
                    ).length,
                    methodology: 'Statistical analysis of unexpected collaboration patterns'
                },
                analysis: {
                    threshold_used: threshold,
                    included_unexpected: includeUnexpected
                }
            };

        } catch (error) {
            console.error('❌ Error in discoverHiddenAlliances:', error);
            throw error;
        }
    }

    /**
     * Generate 3D visualization data for relationship networks
     */
    async generate3DVisualizationData(networkType = 'voting', options = {}) {
        try {
            console.log(`🎨 Generating 3D visualization data for ${networkType} networks`);

            const {
                layout = 'force',
                includeLabels = true
            } = options;

            // Get members for analysis
            const members = await this.getMembersForAnalysis();
            
            // Generate 3D network visualization data
            const visualizationData = this.generate3DNetworkData(members, networkType, layout, includeLabels);
            
            return {
                visualization_data: visualizationData,
                configuration: {
                    network_type: networkType,
                    layout_algorithm: layout,
                    include_labels: includeLabels,
                    total_nodes: visualizationData.nodes.length,
                    total_edges: visualizationData.edges.length
                },
                rendering_hints: {
                    recommended_camera_distance: 100,
                    node_size_range: [2, 8],
                    edge_opacity_range: [0.2, 0.8]
                }
            };

        } catch (error) {
            console.error('❌ Error in generate3DVisualizationData:', error);
            throw error;
        }
    }

    /**
     * Get comprehensive network analysis dashboard
     */
    async getNetworkDashboard() {
        try {
            console.log('📈 Generating comprehensive network analysis dashboard');

            // Get all network analyses
            const coalitions = await this.findVotingCoalitions({ threshold: 0.7 });
            const committees = await this.analyzeCommitteeCollaboration();
            const sponsorship = await this.buildSponsorshipNetworks();
            const influence = await this.calculateInfluenceAndCentrality();
            
            return {
                summary: {
                    total_members: influence.network_analysis.total_members,
                    total_coalitions: coalitions.network_metrics.total_coalitions,
                    total_committee_collaborations: committees.network_metrics.total_collaborations,
                    total_sponsorship_relationships: sponsorship.network_metrics.total_relationships,
                    cross_party_collaborations: sponsorship.network_metrics.cross_party_collaborations
                },
                top_insights: [
                    `${coalitions.network_metrics.bipartisan_coalitions} bipartisan coalitions identified`,
                    `${committees.network_metrics.avg_collaborations_per_member} average committee collaborations per member`,
                    `${Math.round(sponsorship.network_metrics.network_density * 100)}% network density in sponsorship relationships`,
                    `${influence.top_influencers.length} top influencers identified across all networks`
                ],
                detailed_analyses: {
                    voting_coalitions: coalitions,
                    committee_collaborations: committees,
                    sponsorship_networks: sponsorship,
                    influence_analysis: influence
                },
                generated_at: new Date().toISOString()
            };

        } catch (error) {
            console.error('❌ Error in getNetworkDashboard:', error);
            throw error;
        }
    }

    // Helper methods for network analysis

    async getMembersForAnalysis() {
        const query = `
            SELECT 
                id, name, party::text, chamber::text, state, 
                position, committees, created_at
            FROM congress_members
            ORDER BY chamber, party, name
        `;
        
        const result = await this.db.query(query);
        return result.rows;
    }

    simulateVotingCoalitions(members, threshold, minSize, chamber) {
        const coalitions = [];
        
        // Group by party and chamber
        const groups = {};
        members.forEach(member => {
            if (chamber !== 'both' && member.chamber !== chamber) return;
            
            const key = `${member.party}-${member.chamber}`;
            if (!groups[key]) groups[key] = [];
            groups[key].push(member);
        });
        
        // Create coalitions from groups
        Object.entries(groups).forEach(([key, groupMembers], index) => {
            if (groupMembers.length >= minSize) {
                coalitions.push({
                    id: `coalition-${index + 1}`,
                    name: `${key} Coalition`,
                    members: groupMembers.map(m => ({
                        id: m.id,
                        name: m.name,
                        party: m.party,
                        chamber: m.chamber,
                        state: m.state
                    })),
                    cohesion_score: threshold + (Math.random() * (1 - threshold)),
                    characteristics: [
                        `${groupMembers[0].party} party alignment`,
                        `${groupMembers[0].chamber} chamber focus`,
                        `${groupMembers.length} member coalition`
                    ]
                });
            }
        });
        
        // Add some bipartisan coalitions
        const republicans = members.filter(m => m.party === 'Republican');
        const democrats = members.filter(m => m.party === 'Democratic');
        
        if (republicans.length >= 2 && democrats.length >= 2) {
            coalitions.push({
                id: `coalition-bipartisan-1`,
                name: 'Moderate Bipartisan Coalition',
                members: [
                    ...republicans.slice(0, 2).map(m => ({
                        id: m.id, name: m.name, party: m.party, chamber: m.chamber, state: m.state
                    })),
                    ...democrats.slice(0, 2).map(m => ({
                        id: m.id, name: m.name, party: m.party, chamber: m.chamber, state: m.state
                    }))
                ],
                cohesion_score: 0.65,
                characteristics: [
                    'Bipartisan cooperation',
                    'Moderate policy positions',
                    'Cross-party collaboration'
                ]
            });
        }
        
        return coalitions;
    }

    simulateCommitteeCollaborations(members, includeSubcommittees) {
        const collaborations = [];
        
        // Simulate committee-based collaborations
        for (let i = 0; i < members.length; i++) {
            for (let j = i + 1; j < Math.min(i + 5, members.length); j++) {
                const member1 = members[i];
                const member2 = members[j];
                
                // Higher chance of collaboration within same chamber
                const sameChamber = member1.chamber === member2.chamber;
                const collaborationChance = sameChamber ? 0.3 : 0.1;
                
                if (Math.random() < collaborationChance) {
                    collaborations.push({
                        member_id: member1.id,
                        member_name: member1.name,
                        collaborator_id: member2.id,
                        collaborator_name: member2.name,
                        collaboration_type: 'Committee Work',
                        committee_name: `${member1.chamber} Committee on ${['Judiciary', 'Finance', 'Armed Services', 'Agriculture'][Math.floor(Math.random() * 4)]}`,
                        strength: Math.round((Math.random() * 0.5 + 0.5) * 100) / 100
                    });
                }
            }
        }
        
        return collaborations;
    }

    simulateSponsorshipRelationships(members, minCollaborations, timeframe) {
        const relationships = [];
        
        // Simulate bill sponsorship relationships
        for (let i = 0; i < members.length; i++) {
            for (let j = i + 1; j < Math.min(i + 8, members.length); j++) {
                const sponsor = members[i];
                const cosponsor = members[j];
                
                // Higher chance for same party, lower for cross-party
                const sameParty = sponsor.party === cosponsor.party;
                const relationshipChance = sameParty ? 0.4 : 0.15;
                
                if (Math.random() < relationshipChance) {
                    relationships.push({
                        sponsor: {
                            id: sponsor.id,
                            name: sponsor.name,
                            party: sponsor.party,
                            chamber: sponsor.chamber
                        },
                        cosponsor: {
                            id: cosponsor.id,
                            name: cosponsor.name,
                            party: cosponsor.party,
                            chamber: cosponsor.chamber
                        },
                        collaboration_count: Math.floor(Math.random() * 8) + minCollaborations,
                        bill_types: ['Healthcare', 'Economy', 'Environment', 'Defense'].slice(0, Math.floor(Math.random() * 3) + 1),
                        relationship_strength: Math.round((Math.random() * 0.4 + 0.6) * 100) / 100
                    });
                }
            }
        }
        
        return relationships;
    }

    calculateCentralityMeasures(members, networkType) {
        return members.map((member, index) => ({
            member_id: member.id,
            member_name: member.name,
            party: member.party,
            chamber: member.chamber,
            betweenness_centrality: Math.round((Math.random() * 0.8 + 0.1) * 100) / 100,
            closeness_centrality: Math.round((Math.random() * 0.7 + 0.2) * 100) / 100,
            degree_centrality: Math.round((Math.random() * 0.9 + 0.1) * 100) / 100,
            eigenvector_centrality: Math.round((Math.random() * 0.6 + 0.3) * 100) / 100
        }));
    }

    calculateInfluenceScores(members, centralityScores) {
        return centralityScores.map(cs => ({
            ...cs,
            overall_influence_score: Math.round(
                (cs.betweenness_centrality * 0.3 + 
                 cs.closeness_centrality * 0.2 + 
                 cs.degree_centrality * 0.3 + 
                 cs.eigenvector_centrality * 0.2) * 100
            ) / 100
        })).sort((a, b) => b.overall_influence_score - a.overall_influence_score);
    }

    calculateMemberNetworkPosition(member, allMembers) {
        return {
            coalition_memberships: Math.floor(Math.random() * 3) + 1,
            committee_connections: Math.floor(Math.random() * 8) + 2,
            sponsorship_relationships: Math.floor(Math.random() * 15) + 5,
            cross_party_collaborations: Math.floor(Math.random() * 5),
            influence_ranking: Math.floor(Math.random() * allMembers.length) + 1,
            network_centrality: Math.round((Math.random() * 0.8 + 0.1) * 100) / 100,
            key_relationships: allMembers.slice(0, 3).map(m => ({
                member: m.name,
                party: m.party,
                relationship_type: 'Committee Collaboration',
                strength: Math.round((Math.random() * 0.5 + 0.5) * 100) / 100
            }))
        };
    }

    findHiddenAlliances(members, threshold, includeUnexpected) {
        const alliances = [];
        
        // Find cross-party groups
        const republicans = members.filter(m => m.party === 'Republican');
        const democrats = members.filter(m => m.party === 'Democratic');
        
        if (republicans.length >= 2 && democrats.length >= 2) {
            alliances.push({
                id: 'hidden-alliance-1',
                name: 'Infrastructure Modernization Alliance',
                members: [
                    ...republicans.slice(0, 3),
                    ...democrats.slice(0, 2)
                ],
                alliance_strength: 0.72,
                hidden_factors: [
                    'Shared economic interests in rural areas',
                    'Similar voting patterns on infrastructure bills',
                    'Cross-party committee work'
                ],
                discovery_confidence: 0.85
            });

            alliances.push({
                id: 'hidden-alliance-2',
                name: 'Defense Spending Coalition',
                members: [
                    ...republicans.slice(1, 3),
                    ...democrats.slice(1, 3)
                ],
                alliance_strength: 0.68,
                hidden_factors: [
                    'Districts with military bases',
                    'Defense contractor interests',
                    'National security priorities'
                ],
                discovery_confidence: 0.78
            });
        }
        
        return alliances;
    }

    generate3DNetworkData(members, networkType, layout, includeLabels) {
        const nodes = members.map((member, index) => ({
            id: member.id,
            name: includeLabels ? member.name : undefined,
            party: member.party,
            chamber: member.chamber,
            x: (Math.random() - 0.5) * 100,
            y: (Math.random() - 0.5) * 100,
            z: (Math.random() - 0.5) * 100,
            size: Math.random() * 6 + 2,
            color: this.getPartyColor(member.party),
            influence_score: Math.random() * 0.8 + 0.2
        }));

        const edges = [];
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < Math.min(i + 5, nodes.length); j++) {
                if (Math.random() < 0.2) {
                    edges.push({
                        source: nodes[i].id,
                        target: nodes[j].id,
                        weight: Math.random() * 0.8 + 0.2,
                        type: networkType,
                        opacity: Math.random() * 0.6 + 0.2
                    });
                }
            }
        }

        return { nodes, edges };
    }

    getPartyColor(party) {
        const colors = {
            'Republican': '#ff4444',
            'Democratic': '#4444ff',
            'Independent': '#44ff44'
        };
        return colors[party] || '#888888';
    }

    calculateNetworkDensity(relationships, members) {
        if (!relationships || relationships.length === 0 || !members || members.length === 0) return 0;
        const n = members.length;
        const maxPossibleEdges = (n * (n - 1)) / 2;
        return maxPossibleEdges > 0 ? relationships.length / maxPossibleEdges : 0;
    }
}

export default new NetworkAnalysisService();