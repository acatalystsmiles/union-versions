const express = require('express');
const router = express.Router();
const { getTopology } = require('../database/neo4j');
const { detectHubs } = require('../algorithms/hubFormation');

/**
 * GET /api/topology
 * Retrieve the current map/topology of all nodes and relationships
 */
router.get('/', async (req, res) => {
  try {
    const { minRadiance, maxNodes, tags } = req.query;

    let topology = await getTopology();

    // Apply filters if provided
    if (minRadiance) {
      const threshold = parseFloat(minRadiance);
      topology = topology.filter(item => item.node.radiance >= threshold);
    }

    if (tags) {
      const tagList = tags.split(',');
      topology = topology.filter(item =>
        item.node.tags?.some(tag => tagList.includes(tag))
      );
    }

    if (maxNodes) {
      const limit = parseInt(maxNodes);
      topology = topology.slice(0, limit);
    }

    // Extract nodes - ensure we're using the properties object
    const nodes = topology.map(item =>
      item.node.properties ? item.node.properties : item.node
    );

    // Detect hubs if we have enough nodes
    const hubs = nodes.length >= 10 ? detectHubs(nodes) : [];

    // Format for frontend consumption
    const formattedTopology = {
      nodes,
      edges: topology.flatMap(item => {
        const sourceId = item.node.properties?.id || item.node.id;
        return item.connections
          .filter(conn => conn.node && conn.relationship)
          .map(conn => {
            const targetId = conn.node.properties?.id || conn.node.id;
            return {
              source: sourceId,
              target: targetId,
              strength: conn.relationship.properties?.strength || conn.relationship.strength || 0.5,
              type: conn.relationship.type
            };
          })
          .filter(edge => edge.source && edge.target); // Remove edges with missing IDs
      }),
      hubs,
      metadata: {
        totalNodes: topology.length,
        totalHubs: hubs.length,
        timestamp: new Date().toISOString()
      }
    };

    res.json(formattedTopology);

  } catch (error) {
    console.error('Error fetching topology:', error);
    res.status(500).json({ error: 'Failed to fetch topology' });
  }
});

/**
 * GET /api/topology/stats
 * Get statistics about the topology
 */
router.get('/stats', async (req, res) => {
  try {
    const topology = await getTopology();

    const stats = {
      totalNodes: topology.length,
      questions: topology.filter(item => item.node.text?.toLowerCase().includes('wonder')).length,
      observations: topology.filter(item => item.node.text?.toLowerCase().includes('notice')).length,
      averageRadiance: topology.reduce((sum, item) => sum + (item.node.radiance || 0), 0) / topology.length,
      totalConnections: topology.reduce((sum, item) => sum + (item.connections?.length || 0), 0),
      highRadianceNodes: topology.filter(item => item.node.radiance > 0.7).length,
      lowRadianceNodes: topology.filter(item => item.node.radiance < 0.3).length
    };

    res.json(stats);

  } catch (error) {
    console.error('Error calculating topology stats:', error);
    res.status(500).json({ error: 'Failed to calculate stats' });
  }
});

module.exports = router;
