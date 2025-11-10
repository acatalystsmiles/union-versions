import advanced3DVisualizationService from '../services/advanced3DVisualizationService.js';
import { ValidationError } from '../middleware/errorHandler.js';

const advanced3DController = {
    /**
     * GET /api/visualization/interactive-network
     * Generate interactive 3D network graphs showing member relationships
     */
    generateInteractiveNetworkGraph: async (req, res) => {
        try {
            const {
                networkType = 'voting',
                interactionLevel = 'high',
                layoutAlgorithm = 'force_directed',
                includeAnimations = 'true',
                clusterByParty = 'true',
                showInfluenceRadius = 'true'
            } = req.query;

            console.log('🌐 Generating interactive 3D network graph');

            const options = {
                networkType,
                interactionLevel,
                layoutAlgorithm,
                includeAnimations: includeAnimations === 'true',
                clusterByParty: clusterByParty === 'true',
                showInfluenceRadius: showInfluenceRadius === 'true'
            };

            const networkGraph = await advanced3DVisualizationService.generateInteractiveNetworkGraph(options);

            res.json({
                success: true,
                data: {
                    interactive_network: networkGraph,
                    generation_timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error generating interactive network graph:', error);
            throw error;
        }
    },

    /**
     * GET /api/visualization/time-based-animation
     * Generate time-based voting pattern animations
     */
    generateTimeBasedAnimations: async (req, res) => {
        try {
            const {
                timeRange = '2years',
                animationDuration = '30000',
                keyFrames = '60',
                smoothingFactor = '0.8',
                showVotingWaves = 'true',
                highlightPivotalVotes = 'true'
            } = req.query;

            console.log('⏰ Generating time-based voting pattern animations');

            const options = {
                timeRange,
                animationDuration: parseInt(animationDuration),
                keyFrames: parseInt(keyFrames),
                smoothingFactor: parseFloat(smoothingFactor),
                showVotingWaves: showVotingWaves === 'true',
                highlightPivotalVotes: highlightPivotalVotes === 'true'
            };

            const animations = await advanced3DVisualizationService.generateTimeBasedVotingAnimations(options);

            res.json({
                success: true,
                data: {
                    time_based_animations: animations,
                    generation_timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error generating time-based animations:', error);
            throw error;
        }
    },

    /**
     * GET /api/visualization/geographic-overlay
     * Generate geographic voting pattern overlays
     */
    generateGeographicOverlays: async (req, res) => {
        try {
            const {
                mapProjection = 'albers_usa',
                overlayType = 'heatmap',
                regionalization = 'state',
                votingMetric = 'alignment_score',
                includeFlowLines = 'true',
                show3DTerrain = 'false',
                temporalMode = 'false'
            } = req.query;

            console.log('🗺️ Generating geographic voting pattern overlays');

            const options = {
                mapProjection,
                overlayType,
                regionalization,
                votingMetric,
                includeFlowLines: includeFlowLines === 'true',
                show3DTerrain: show3DTerrain === 'true',
                temporalMode: temporalMode === 'true'
            };

            const geographicOverlays = await advanced3DVisualizationService.generateGeographicVotingOverlays(options);

            res.json({
                success: true,
                data: {
                    geographic_overlays: geographicOverlays,
                    generation_timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error generating geographic overlays:', error);
            throw error;
        }
    },

    /**
     * GET /api/visualization/bill-journey
     * Generate interactive bill journey visualization
     */
    generateBillJourneyVisualization: async (req, res) => {
        try {
            const {
                billIds,
                journeyType = 'legislative_process',
                includeCommitteeStages = 'true',
                showVotingProgression = 'true',
                animateJourney = 'true',
                highlightInfluencers = 'true',
                trackAmendments = 'true'
            } = req.query;

            console.log('📜 Generating interactive bill journey visualization');

            const billIdArray = billIds ? billIds.split(',').map(id => id.trim()) : [];

            const options = {
                billIds: billIdArray,
                journeyType,
                includeCommitteeStages: includeCommitteeStages === 'true',
                showVotingProgression: showVotingProgression === 'true',
                animateJourney: animateJourney === 'true',
                highlightInfluencers: highlightInfluencers === 'true',
                trackAmendments: trackAmendments === 'true'
            };

            const billJourney = await advanced3DVisualizationService.generateBillJourneyVisualization(options);

            res.json({
                success: true,
                data: {
                    bill_journey_visualization: billJourney,
                    generation_timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error generating bill journey visualization:', error);
            throw error;
        }
    },

    /**
     * POST /api/visualization/performance-optimize
     * Optimize visualization data for large datasets
     */
    optimizeForPerformance: async (req, res) => {
        try {
            const {
                visualizationData,
                targetFPS = 60,
                qualityLevel = 'adaptive',
                enableLOD = true,
                useClustering = true,
                enableCulling = true
            } = req.body;

            if (!visualizationData) {
                throw new ValidationError('Visualization data is required for optimization');
            }

            console.log('⚡ Optimizing visualization for large datasets');

            const options = {
                targetFPS: parseInt(targetFPS),
                qualityLevel,
                enableLOD,
                useClustering,
                enableCulling
            };

            const optimizations = await advanced3DVisualizationService.optimizeForLargeDatasets(
                visualizationData, 
                options
            );

            res.json({
                success: true,
                data: {
                    performance_optimizations: optimizations,
                    original_data_size: visualizationData.nodes?.length || 0,
                    optimization_timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error optimizing for performance:', error);
            throw error;
        }
    },

    /**
     * GET /api/visualization/comprehensive-3d
     * Generate comprehensive 3D visualization with all advanced features
     */
    generateComprehensive3DVisualization: async (req, res) => {
        try {
            const {
                includeInteractiveNetwork = 'true',
                includeTimeAnimations = 'true',
                includeGeographicOverlay = 'true',
                includeBillJourney = 'false',
                optimizePerformance = 'true',
                customBillIds
            } = req.query;

            console.log('🎨 Generating comprehensive 3D visualization experience');

            const results = {};

            // Generate interactive network if requested
            if (includeInteractiveNetwork === 'true') {
                results.interactive_network = await advanced3DVisualizationService.generateInteractiveNetworkGraph({
                    networkType: 'voting',
                    interactionLevel: 'high',
                    includeAnimations: true
                });
            }

            // Generate time-based animations if requested
            if (includeTimeAnimations === 'true') {
                results.time_animations = await advanced3DVisualizationService.generateTimeBasedVotingAnimations({
                    timeRange: '2years',
                    keyFrames: 60,
                    showVotingWaves: true
                });
            }

            // Generate geographic overlays if requested
            if (includeGeographicOverlay === 'true') {
                results.geographic_overlays = await advanced3DVisualizationService.generateGeographicVotingOverlays({
                    overlayType: 'heatmap',
                    includeFlowLines: true
                });
            }

            // Generate bill journey if requested
            if (includeBillJourney === 'true') {
                const billIds = customBillIds ? customBillIds.split(',').map(id => id.trim()) : [];
                results.bill_journey = await advanced3DVisualizationService.generateBillJourneyVisualization({
                    billIds,
                    animateJourney: true,
                    highlightInfluencers: true
                });
            }

            // Optimize for performance if requested
            if (optimizePerformance === 'true' && results.interactive_network) {
                results.performance_optimizations = await advanced3DVisualizationService.optimizeForLargeDatasets(
                    results.interactive_network.graph_data,
                    { targetFPS: 60, qualityLevel: 'adaptive' }
                );
            }

            res.json({
                success: true,
                data: {
                    comprehensive_visualization: results,
                    features_included: {
                        interactive_network: includeInteractiveNetwork === 'true',
                        time_animations: includeTimeAnimations === 'true',
                        geographic_overlay: includeGeographicOverlay === 'true',
                        bill_journey: includeBillJourney === 'true',
                        performance_optimized: optimizePerformance === 'true'
                    },
                    generation_timestamp: new Date().toISOString(),
                    recommended_usage: {
                        rendering_engine: 'WebGL 2.0 or higher',
                        minimum_memory: '4GB RAM',
                        recommended_memory: '8GB RAM',
                        gpu_acceleration: 'Recommended for datasets > 100 nodes',
                        browser_support: ['Chrome 80+', 'Firefox 75+', 'Safari 13+', 'Edge 80+']
                    }
                }
            });

        } catch (error) {
            console.error('❌ Error generating comprehensive 3D visualization:', error);
            throw error;
        }
    },

    /**
     * GET /api/visualization/real-time-updates
     * Get real-time visualization updates for live data
     */
    getRealTimeVisualizationUpdates: async (req, res) => {
        try {
            const {
                updateType = 'incremental',
                dataTypes = 'network,voting,geographic',
                updateFrequency = '5000' // milliseconds
            } = req.query;

            console.log('📡 Setting up real-time visualization updates');

            const updateTypes = dataTypes.split(',').map(type => type.trim());
            const updates = {};

            // Generate sample real-time updates for each requested type
            if (updateTypes.includes('network')) {
                updates.network_updates = {
                    new_connections: Math.floor(Math.random() * 5),
                    updated_nodes: Math.floor(Math.random() * 10),
                    coalition_changes: Math.floor(Math.random() * 3)
                };
            }

            if (updateTypes.includes('voting')) {
                updates.voting_updates = {
                    new_votes: Math.floor(Math.random() * 8),
                    alignment_changes: Math.floor(Math.random() * 12),
                    influence_shifts: Math.floor(Math.random() * 6)
                };
            }

            if (updateTypes.includes('geographic')) {
                updates.geographic_updates = {
                    regional_pattern_changes: Math.floor(Math.random() * 4),
                    flow_line_updates: Math.floor(Math.random() * 7),
                    heatmap_intensity_changes: Math.floor(Math.random() * 9)
                };
            }

            res.json({
                success: true,
                data: {
                    real_time_updates: updates,
                    update_configuration: {
                        update_type: updateType,
                        frequency_ms: parseInt(updateFrequency),
                        data_types: updateTypes
                    },
                    streaming_info: {
                        websocket_endpoint: '/api/streaming/visualization',
                        supports_incremental_updates: true,
                        batch_update_threshold: 50,
                        compression_enabled: true
                    },
                    timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error setting up real-time updates:', error);
            throw error;
        }
    },

    /**
     * GET /api/visualization/export-config
     * Get configuration for exporting 3D visualizations
     */
    getExportConfiguration: async (req, res) => {
        try {
            const {
                exportFormat = 'json',
                includeMetadata = 'true',
                compressionLevel = 'medium',
                exportResolution = 'high'
            } = req.query;

            console.log('💾 Generating export configuration for 3D visualizations');

            const exportConfig = {
                supported_formats: [
                    {
                        format: 'json',
                        description: 'Complete data export with full fidelity',
                        file_extension: '.json',
                        supports_compression: true,
                        typical_size: 'Large'
                    },
                    {
                        format: 'gltf',
                        description: '3D model export for external rendering engines',
                        file_extension: '.gltf',
                        supports_animation: true,
                        typical_size: 'Medium'
                    },
                    {
                        format: 'csv',
                        description: 'Tabular data export for analysis tools',
                        file_extension: '.csv',
                        supports_relationships: false,
                        typical_size: 'Small'
                    },
                    {
                        format: 'obj',
                        description: '3D mesh export for 3D modeling software',
                        file_extension: '.obj',
                        supports_textures: true,
                        typical_size: 'Medium'
                    }
                ],
                export_options: {
                    resolution_levels: ['low', 'medium', 'high', 'ultra'],
                    compression_levels: ['none', 'low', 'medium', 'high'],
                    metadata_inclusion: ['none', 'basic', 'complete'],
                    animation_export: ['static', 'keyframes', 'full_timeline']
                },
                current_configuration: {
                    format: exportFormat,
                    include_metadata: includeMetadata === 'true',
                    compression: compressionLevel,
                    resolution: exportResolution
                },
                estimated_export_size: advanced3DController.calculateExportSize(exportFormat, exportResolution),
                export_limitations: {
                    max_nodes: 10000,
                    max_edges: 50000,
                    max_animation_duration: 600000, // 10 minutes
                    max_file_size: '500MB'
                }
            };

            res.json({
                success: true,
                data: {
                    export_configuration: exportConfig,
                    generation_timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error generating export configuration:', error);
            throw error;
        }
    },

    // Helper method for export size calculation
    calculateExportSize(format, resolution) {
        const baseSizes = {
            json: { low: '5MB', medium: '15MB', high: '45MB', ultra: '120MB' },
            gltf: { low: '2MB', medium: '8MB', high: '25MB', ultra: '70MB' },
            csv: { low: '0.5MB', medium: '1.5MB', high: '4MB', ultra: '10MB' },
            obj: { low: '3MB', medium: '10MB', high: '30MB', ultra: '85MB' }
        };

        return baseSizes[format]?.[resolution] || '10MB';
    }
};

export default advanced3DController;