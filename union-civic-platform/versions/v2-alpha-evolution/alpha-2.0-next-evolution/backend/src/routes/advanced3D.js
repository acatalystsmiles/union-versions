import express from 'express';
import { query, body } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import advanced3DController from '../controllers/advanced3DController.js';

const router = express.Router();

/**
 * GET /api/visualization/interactive-network
 * Generate interactive 3D network graphs showing member relationships
 * Query params: ?networkType=voting&interactionLevel=high&layoutAlgorithm=force_directed&includeAnimations=true&clusterByParty=true&showInfluenceRadius=true
 */
router.get('/interactive-network',
    [
        query('networkType').optional().isIn(['voting', 'committee', 'sponsorship', 'combined']).withMessage('Invalid network type'),
        query('interactionLevel').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid interaction level'),
        query('layoutAlgorithm').optional().isIn(['force_directed', 'circular', 'hierarchical', 'spring']).withMessage('Invalid layout algorithm'),
        query('includeAnimations').optional().isBoolean().withMessage('includeAnimations must be boolean'),
        query('clusterByParty').optional().isBoolean().withMessage('clusterByParty must be boolean'),
        query('showInfluenceRadius').optional().isBoolean().withMessage('showInfluenceRadius must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.generateInteractiveNetworkGraph)
);

/**
 * GET /api/visualization/time-based-animation
 * Generate time-based voting pattern animations
 * Query params: ?timeRange=2years&animationDuration=30000&keyFrames=60&smoothingFactor=0.8&showVotingWaves=true&highlightPivotalVotes=true
 */
router.get('/time-based-animation',
    [
        query('timeRange').optional().isIn(['6months', '1year', '2years', '5years']).withMessage('Invalid time range'),
        query('animationDuration').optional().isInt({ min: 5000, max: 300000 }).withMessage('Animation duration must be between 5000-300000ms'),
        query('keyFrames').optional().isInt({ min: 10, max: 200 }).withMessage('Key frames must be between 10-200'),
        query('smoothingFactor').optional().isFloat({ min: 0, max: 1 }).withMessage('Smoothing factor must be between 0-1'),
        query('showVotingWaves').optional().isBoolean().withMessage('showVotingWaves must be boolean'),
        query('highlightPivotalVotes').optional().isBoolean().withMessage('highlightPivotalVotes must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.generateTimeBasedAnimations)
);

/**
 * GET /api/visualization/geographic-overlay
 * Generate geographic voting pattern overlays
 * Query params: ?mapProjection=albers_usa&overlayType=heatmap&regionalization=state&votingMetric=alignment_score&includeFlowLines=true&show3DTerrain=false&temporalMode=false
 */
router.get('/geographic-overlay',
    [
        query('mapProjection').optional().isIn(['albers_usa', 'mercator', 'orthographic', 'equirectangular']).withMessage('Invalid map projection'),
        query('overlayType').optional().isIn(['heatmap', 'choropleth', 'bubble', 'flow']).withMessage('Invalid overlay type'),
        query('regionalization').optional().isIn(['state', 'district', 'region', 'county']).withMessage('Invalid regionalization'),
        query('votingMetric').optional().isIn(['alignment_score', 'party_loyalty', 'bipartisan_index', 'influence_score']).withMessage('Invalid voting metric'),
        query('includeFlowLines').optional().isBoolean().withMessage('includeFlowLines must be boolean'),
        query('show3DTerrain').optional().isBoolean().withMessage('show3DTerrain must be boolean'),
        query('temporalMode').optional().isBoolean().withMessage('temporalMode must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.generateGeographicOverlays)
);

/**
 * GET /api/visualization/bill-journey
 * Generate interactive bill journey visualization
 * Query params: ?billIds=BILL1,BILL2&journeyType=legislative_process&includeCommitteeStages=true&showVotingProgression=true&animateJourney=true&highlightInfluencers=true&trackAmendments=true
 */
router.get('/bill-journey',
    [
        query('billIds').optional().isString().withMessage('Bill IDs must be comma-separated string'),
        query('journeyType').optional().isIn(['legislative_process', 'influence_tracking', 'timeline_view']).withMessage('Invalid journey type'),
        query('includeCommitteeStages').optional().isBoolean().withMessage('includeCommitteeStages must be boolean'),
        query('showVotingProgression').optional().isBoolean().withMessage('showVotingProgression must be boolean'),
        query('animateJourney').optional().isBoolean().withMessage('animateJourney must be boolean'),
        query('highlightInfluencers').optional().isBoolean().withMessage('highlightInfluencers must be boolean'),
        query('trackAmendments').optional().isBoolean().withMessage('trackAmendments must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.generateBillJourneyVisualization)
);

/**
 * POST /api/visualization/performance-optimize
 * Optimize visualization data for large datasets
 * Body: { visualizationData: {...}, targetFPS: 60, qualityLevel: "adaptive", enableLOD: true, useClustering: true, enableCulling: true }
 */
router.post('/performance-optimize',
    [
        body('visualizationData').isObject().withMessage('Visualization data object is required'),
        body('targetFPS').optional().isInt({ min: 15, max: 120 }).withMessage('Target FPS must be between 15-120'),
        body('qualityLevel').optional().isIn(['low', 'medium', 'high', 'adaptive']).withMessage('Invalid quality level'),
        body('enableLOD').optional().isBoolean().withMessage('enableLOD must be boolean'),
        body('useClustering').optional().isBoolean().withMessage('useClustering must be boolean'),
        body('enableCulling').optional().isBoolean().withMessage('enableCulling must be boolean')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.optimizeForPerformance)
);

/**
 * GET /api/visualization/comprehensive-3d
 * Generate comprehensive 3D visualization with all advanced features
 * Query params: ?includeInteractiveNetwork=true&includeTimeAnimations=true&includeGeographicOverlay=true&includeBillJourney=false&optimizePerformance=true&customBillIds=BILL1,BILL2
 */
router.get('/comprehensive-3d',
    [
        query('includeInteractiveNetwork').optional().isBoolean().withMessage('includeInteractiveNetwork must be boolean'),
        query('includeTimeAnimations').optional().isBoolean().withMessage('includeTimeAnimations must be boolean'),
        query('includeGeographicOverlay').optional().isBoolean().withMessage('includeGeographicOverlay must be boolean'),
        query('includeBillJourney').optional().isBoolean().withMessage('includeBillJourney must be boolean'),
        query('optimizePerformance').optional().isBoolean().withMessage('optimizePerformance must be boolean'),
        query('customBillIds').optional().isString().withMessage('Custom bill IDs must be comma-separated string')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.generateComprehensive3DVisualization)
);

/**
 * GET /api/visualization/real-time-updates
 * Get real-time visualization updates for live data
 * Query params: ?updateType=incremental&dataTypes=network,voting,geographic&updateFrequency=5000
 */
router.get('/real-time-updates',
    [
        query('updateType').optional().isIn(['incremental', 'full_refresh', 'differential']).withMessage('Invalid update type'),
        query('dataTypes').optional().isString().withMessage('Data types must be comma-separated string'),
        query('updateFrequency').optional().isInt({ min: 1000, max: 60000 }).withMessage('Update frequency must be between 1000-60000ms')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.getRealTimeVisualizationUpdates)
);

/**
 * GET /api/visualization/export-config
 * Get configuration for exporting 3D visualizations
 * Query params: ?exportFormat=json&includeMetadata=true&compressionLevel=medium&exportResolution=high
 */
router.get('/export-config',
    [
        query('exportFormat').optional().isIn(['json', 'gltf', 'csv', 'obj']).withMessage('Invalid export format'),
        query('includeMetadata').optional().isBoolean().withMessage('includeMetadata must be boolean'),
        query('compressionLevel').optional().isIn(['none', 'low', 'medium', 'high']).withMessage('Invalid compression level'),
        query('exportResolution').optional().isIn(['low', 'medium', 'high', 'ultra']).withMessage('Invalid export resolution')
    ],
    handleValidationErrors,
    asyncHandler(advanced3DController.getExportConfiguration)
);

export default router;