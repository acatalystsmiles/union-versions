const express = require('express');
const router = express.Router();
const { createNode, findSimilarNodes, createRelationship } = require('../database/neo4j');
const { generateEmbedding } = require('../algorithms/similarity');
const { detectViolence } = require('../algorithms/violence-detection');
const { calculateRadiance } = require('../algorithms/radiance');
const { calculatePosition } = require('../algorithms/placement');

/**
 * POST /api/node
 * Create a new question or observation node
 */
router.post('/', async (req, res) => {
  try {
    const { text, type, relatedToNodeId } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }

    if (!['question', 'observation', 'obsession'].includes(type)) {
      return res.status(400).json({ error: 'Type must be "question", "observation", or "obsession"' });
    }

    // Check for violence/accusation
    const violenceCheck = detectViolence(text);

    if (!violenceCheck.accept) {
      return res.status(400).json({
        error: 'Content not accepted',
        feedback: violenceCheck.feedback,
        reason: violenceCheck.reason
      });
    }

    // Generate semantic embedding
    const embedding = generateEmbedding(text);

    // Find similar existing nodes to determine placement
    const similarNodes = await findSimilarNodes(embedding, 10);

    // Calculate radiance
    const radiance = calculateRadiance(text);

    // Calculate position in 3D space (with abstraction)
    const existingNodes = similarNodes.map(s => s.node);
    const position = calculatePosition(embedding, existingNodes, radiance, text);

    // Create the node
    const nodeData = {
      type,
      text,
      embedding,
      position,
      radiance,
      tags: []
    };

    const newNode = await createNode(nodeData);

    // Create relationship if this is a reflection on another node
    if (relatedToNodeId) {
      const relationshipType = type === 'observation' ? 'OBSERVES' : type === 'question' ? 'QUESTIONS' : 'RELATES_TO';
      const strength = 0.8; // Explicit relationships are strong

      await createRelationship(newNode.id, relatedToNodeId, relationshipType, strength);
    }

    // Auto-generate semantic relationships to similar nodes (creates visible connections)
    // This ensures ideas cluster and connect across the radiance spectrum
    const topSimilar = similarNodes.slice(0, 3); // Connect to top 3 similar nodes

    for (const similar of topSimilar) {
      const radianceDiff = Math.abs(newNode.radiance - similar.node.radiance);
      let relationshipType;

      if (radianceDiff < 0.2) {
        relationshipType = 'RELATES_TO'; // Same emotional layer
      } else if (radianceDiff < 0.5) {
        relationshipType = 'BRIDGES'; // Cross-layer connection
      } else {
        relationshipType = 'CONTRASTS'; // Very different radiance
      }

      try {
        await createRelationship(
          newNode.id,
          similar.node.id,
          relationshipType,
          similar.similarity // Use similarity score as strength
        );
      } catch (error) {
        // Continue if relationship creation fails (might already exist)
        console.error('Error creating auto-relationship:', error.message);
      }
    }

    // Emit real-time update via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.emit('topology:update', {
        action: 'node:created',
        node: newNode
      });
    }

    res.status(201).json({
      success: true,
      node: newNode,
      similarNodes: similarNodes.slice(0, 5),
      relatedTo: relatedToNodeId || null
    });

  } catch (error) {
    console.error('Error creating node:', error);
    res.status(500).json({ error: 'Failed to create node' });
  }
});

/**
 * GET /api/node/:id
 * Get a specific node by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { getTopology } = require('../database/neo4j');

    const topology = await getTopology();
    const nodeData = topology.find(item => item.node.id === id);

    if (!nodeData) {
      return res.status(404).json({ error: 'Node not found' });
    }

    res.json(nodeData);

  } catch (error) {
    console.error('Error fetching node:', error);
    res.status(500).json({ error: 'Failed to fetch node' });
  }
});

/**
 * POST /api/node/validate
 * Validate text without creating a node
 */
router.post('/validate', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const violenceCheck = detectViolence(text);

    res.json({
      valid: violenceCheck.accept,
      feedback: violenceCheck.feedback,
      score: violenceCheck.score,
      reason: violenceCheck.reason
    });

  } catch (error) {
    console.error('Error validating text:', error);
    res.status(500).json({ error: 'Failed to validate text' });
  }
});

module.exports = router;
