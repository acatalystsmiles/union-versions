const express = require('express');
const router = express.Router();
const { incrementEngagement, updateNodeRadiance } = require('../database/neo4j');
const { recordEngagement, getEngagementStats } = require('../database/postgres');
const { updateRadianceFromEngagement } = require('../algorithms/radiance');

/**
 * POST /api/engage
 * Record user engagement with a node
 */
router.post('/', async (req, res) => {
  try {
    const { nodeId, eventType, sessionId, metadata } = req.body;

    if (!nodeId || !eventType) {
      return res.status(400).json({ error: 'nodeId and eventType are required' });
    }

    // Valid event types
    const validEventTypes = ['view', 'click', 'spawn', 'bridge', 'tag'];
    if (!validEventTypes.includes(eventType)) {
      return res.status(400).json({ error: 'Invalid event type' });
    }

    // Record engagement in PostgreSQL
    await recordEngagement(nodeId, eventType, sessionId, metadata);

    // Increment engagement counter in Neo4j
    const updatedNode = await incrementEngagement(nodeId);

    // Get engagement statistics
    const stats = await getEngagementStats(nodeId);

    // Calculate engagement metrics
    const engagementMetrics = {
      views: stats.find(s => s.event_type === 'view')?.count || 0,
      clicks: stats.find(s => s.event_type === 'click')?.count || 0,
      spawned: stats.find(s => s.event_type === 'spawn')?.count || 0,
      bridges: stats.find(s => s.event_type === 'bridge')?.count || 0,
      uniqueSessions: stats.reduce((sum, s) => sum + parseInt(s.unique_sessions), 0)
    };

    // Update radiance based on engagement
    const newRadiance = updateRadianceFromEngagement(
      updatedNode.radiance,
      engagementMetrics
    );

    // Update radiance in database
    await updateNodeRadiance(nodeId, newRadiance);

    // Emit real-time update via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.emit('node:radiance:update', {
        nodeId,
        radiance: newRadiance,
        engagementCount: updatedNode.engagement_count
      });
    }

    res.json({
      success: true,
      nodeId,
      eventType,
      newRadiance,
      engagementCount: updatedNode.engagement_count
    });

  } catch (error) {
    console.error('Error recording engagement:', error);
    res.status(500).json({ error: 'Failed to record engagement' });
  }
});

/**
 * GET /api/engage/:nodeId/stats
 * Get engagement statistics for a specific node
 */
router.get('/:nodeId/stats', async (req, res) => {
  try {
    const { nodeId } = req.params;

    const stats = await getEngagementStats(nodeId);

    const formattedStats = {
      nodeId,
      events: stats.map(s => ({
        type: s.event_type,
        count: parseInt(s.count),
        uniqueSessions: parseInt(s.unique_sessions)
      })),
      summary: {
        totalEvents: stats.reduce((sum, s) => sum + parseInt(s.count), 0),
        uniqueUsers: stats.reduce((sum, s) => sum + parseInt(s.unique_sessions), 0)
      }
    };

    res.json(formattedStats);

  } catch (error) {
    console.error('Error fetching engagement stats:', error);
    res.status(500).json({ error: 'Failed to fetch engagement stats' });
  }
});

module.exports = router;
