import networkAnalysisService from '../services/networkAnalysisService.js';
import { ValidationError, NotFoundError } from '../middleware/errorHandler.js';

const networkController = {
    /**
     * GET /api/networks/coalitions
     * Find voting coalitions through network analysis
     */
    findVotingCoalitions: async (req, res) => {
        try {
            const {
                chamber = 'both',
                threshold = 0.7,
                minSize = 3
            } = req.query;

            console.log('🕸️ Finding voting coalitions through network analysis');

            const options = {
                chamber,
                threshold: parseFloat(threshold),
                minSize: parseInt(minSize)
            };

            const coalitionAnalysis = await networkAnalysisService.findVotingCoalitions(options);

            res.json({
                success: true,
                data: {
                    coalition_analysis: coalitionAnalysis
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/networks/committees
     * Analyze committee collaboration networks
     */
    analyzeCommitteeCollaboration: async (req, res) => {
        try {
            const {
                congress = 117,
                includeSubcommittees = true
            } = req.query;

            console.log('🤝 Analyzing committee collaboration networks');

            const options = {
                congress: parseInt(congress),
                includeSubcommittees: includeSubcommittees === 'true'
            };

            const collaborationAnalysis = await networkAnalysisService.analyzeCommitteeCollaboration(options);

            res.json({
                success: true,
                data: {
                    collaboration_analysis: collaborationAnalysis
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/networks/sponsorship
     * Build sponsorship relationship mapping
     */
    buildSponsorshipNetworks: async (req, res) => {
        try {
            const {
                timeframe = '1year',
                minCollaborations = 2,
                billType = 'all'
            } = req.query;

            console.log('📋 Building sponsorship relationship networks');

            const options = {
                timeframe,
                minCollaborations: parseInt(minCollaborations),
                billType
            };

            const sponsorshipAnalysis = await networkAnalysisService.buildSponsorshipNetworks(options);

            res.json({
                success: true,
                data: {
                    sponsorship_analysis: sponsorshipAnalysis
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/networks/influence
     * Calculate influence scores and centrality analysis
     */
    calculateInfluenceAndCentrality: async (req, res) => {
        try {
            const {
                networkType = 'voting',
                analysisType = 'all'
            } = req.query;

            console.log(`📊 Calculating influence scores and centrality for ${networkType} networks`);

            const options = {
                analysisType
            };

            const centralityAnalysis = await networkAnalysisService.calculateInfluenceAndCentrality(networkType, options);

            res.json({
                success: true,
                data: {
                    centrality_analysis: centralityAnalysis
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/networks/member/:id
     * Get detailed network analysis for a specific member
     */
    getMemberNetworkAnalysis: async (req, res) => {
        try {
            const { id } = req.params;

            if (!id) {
                throw new ValidationError('Member ID is required');
            }

            console.log(`👤 Analyzing network position for member: ${id}`);

            const memberAnalysis = await networkAnalysisService.getMemberNetworkAnalysis(id);

            res.json({
                success: true,
                data: {
                    member_analysis: memberAnalysis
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
     * GET /api/networks/alliances/hidden
     * Discover hidden political alliances
     */
    discoverHiddenAlliances: async (req, res) => {
        try {
            const {
                threshold = 0.6,
                includeUnexpected = true
            } = req.query;

            console.log('🔍 Discovering hidden political alliances');

            const options = {
                threshold: parseFloat(threshold),
                includeUnexpected: includeUnexpected === 'true'
            };

            const hiddenAlliances = await networkAnalysisService.discoverHiddenAlliances(options);

            res.json({
                success: true,
                data: hiddenAlliances
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/networks/visualization/3d
     * Generate 3D visualization data for relationship networks
     */
    generate3DVisualizationData: async (req, res) => {
        try {
            const {
                networkType = 'voting',
                layout = 'force',
                includeLabels = true
            } = req.query;

            console.log(`🎨 Generating 3D visualization data for ${networkType} networks`);

            const options = {
                layout,
                includeLabels: includeLabels === 'true'
            };

            const visualizationData = await networkAnalysisService.generate3DVisualizationData(networkType, options);

            res.json({
                success: true,
                data: visualizationData
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * GET /api/networks/dashboard
     * Get comprehensive network analysis dashboard
     */
    getNetworkDashboard: async (req, res) => {
        try {
            console.log('📈 Generating comprehensive network analysis dashboard');

            const dashboardData = await networkAnalysisService.getNetworkDashboard();

            res.json({
                success: true,
                data: dashboardData
            });

        } catch (error) {
            throw error;
        }
    }
};

export default networkController;