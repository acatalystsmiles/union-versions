const { cosineSimilarity } = require('./similarity');
const natural = require('natural');
const TfIdf = natural.TfIdf;

/**
 * Union Alpha 3.1 - Hub Formation Algorithm
 *
 * Detects when 10+ nodes cluster together and forms labeled hubs.
 * Hubs represent recurring themes or obsessions in the topology.
 */

const MIN_HUB_SIZE = 10;
const SIMILARITY_THRESHOLD = 0.6; // Nodes must be at least 60% similar to cluster
const MAX_SPATIAL_DISTANCE = 80; // Maximum distance for nodes to be considered in same hub

/**
 * Detect hubs in the topology using density-based clustering
 * Returns array of hub objects with their member nodes
 */
function detectHubs(nodes) {
  if (!nodes || nodes.length < MIN_HUB_SIZE) {
    return [];
  }

  const hubs = [];
  const visited = new Set();
  const clustered = new Set();

  // For each unvisited node, attempt to form a cluster
  for (let i = 0; i < nodes.length; i++) {
    if (visited.has(nodes[i].id)) continue;
    visited.add(nodes[i].id);

    // Find all nodes semantically similar to this one
    const cluster = findSimilarNodes(nodes[i], nodes, visited, clustered);

    // If cluster is large enough, it's a hub
    if (cluster.length >= MIN_HUB_SIZE) {
      const hub = createHub(cluster, nodes);
      hubs.push(hub);

      // Mark all cluster members as clustered
      cluster.forEach(nodeId => clustered.add(nodeId));
    }
  }

  return hubs;
}

/**
 * Find all nodes similar to the seed node using recursive density search
 */
function findSimilarNodes(seedNode, allNodes, visited, clustered) {
  const cluster = [seedNode.id];
  const queue = [seedNode];

  while (queue.length > 0) {
    const current = queue.shift();

    // Find neighbors (similar + spatially close nodes)
    const neighbors = allNodes.filter(node => {
      // Skip if already visited or clustered
      if (visited.has(node.id) || clustered.has(node.id)) return false;
      if (node.id === current.id) return false;

      // Check semantic similarity
      const similarity = cosineSimilarity(current.embedding, node.embedding);
      if (similarity < SIMILARITY_THRESHOLD) return false;

      // Check spatial proximity (nodes should be nearby in X/Y space)
      const distance = calculateDistance2D(current, node);
      if (distance > MAX_SPATIAL_DISTANCE) return false;

      return true;
    });

    // Add neighbors to cluster
    neighbors.forEach(neighbor => {
      if (!cluster.includes(neighbor.id)) {
        cluster.push(neighbor.id);
        queue.push(neighbor);
        visited.add(neighbor.id);
      }
    });
  }

  return cluster;
}

/**
 * Calculate 2D distance (X/Y only, ignoring Z layers)
 */
function calculateDistance2D(nodeA, nodeB) {
  const dx = nodeA.x - nodeB.x;
  const dy = nodeA.y - nodeB.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Create a hub object from a cluster of nodes
 */
function createHub(clusterNodeIds, allNodes) {
  const clusterNodes = allNodes.filter(n => clusterNodeIds.includes(n.id));

  // Calculate hub center (average position)
  const center = calculateClusterCenter(clusterNodes);

  // Generate hub label
  const label = generateHubLabel(clusterNodes);

  // Calculate average radiance
  const avgRadiance = clusterNodes.reduce((sum, n) => sum + (n.radiance || 0.5), 0) / clusterNodes.length;

  // Calculate hub metadata
  const hub = {
    id: `hub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    label,
    center,
    nodeCount: clusterNodes.length,
    nodeIds: clusterNodeIds,
    radiance: avgRadiance,
    createdAt: new Date().toISOString(),
    radius: calculateHubRadius(clusterNodes)
  };

  return hub;
}

/**
 * Calculate the geometric center of a cluster
 */
function calculateClusterCenter(nodes) {
  const sum = nodes.reduce(
    (acc, node) => ({
      x: acc.x + (node.x || 0),
      y: acc.y + (node.y || 0),
      z: acc.z + (node.z || 0)
    }),
    { x: 0, y: 0, z: 0 }
  );

  return {
    x: sum.x / nodes.length,
    y: sum.y / nodes.length,
    z: sum.z / nodes.length
  };
}

/**
 * Calculate hub radius based on spatial extent of nodes
 */
function calculateHubRadius(nodes) {
  const center = calculateClusterCenter(nodes);

  // Find maximum distance from center to any node
  const maxDistance = Math.max(
    ...nodes.map(node => {
      const dx = node.x - center.x;
      const dy = node.y - center.y;
      return Math.sqrt(dx * dx + dy * dy);
    })
  );

  // Add padding
  return maxDistance + 10;
}

/**
 * Generate a descriptive label for the hub using TF-IDF
 * Extracts the most important keywords that define the cluster
 */
function generateHubLabel(nodes) {
  if (nodes.length === 0) return 'Unnamed Hub';

  // Combine all node texts
  const texts = nodes.map(n => n.text || '');

  // Use TF-IDF to find most important terms
  const tfidf = new TfIdf();
  texts.forEach(text => tfidf.addDocument(text));

  // Get top terms across all documents in cluster
  const termScores = {};

  texts.forEach((text, docIndex) => {
    tfidf.listTerms(docIndex).slice(0, 5).forEach(item => {
      const term = item.term;
      termScores[term] = (termScores[term] || 0) + item.tfidf;
    });
  });

  // Sort terms by total score
  const sortedTerms = Object.entries(termScores)
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term)
    .filter(term => term.length > 3) // Filter out short words
    .slice(0, 3); // Top 3 terms

  if (sortedTerms.length === 0) {
    return 'Unnamed Hub';
  }

  // Create label from top terms
  const label = sortedTerms
    .map(term => term.charAt(0).toUpperCase() + term.slice(1))
    .join(' · ');

  return label;
}

/**
 * Update hub labels when new nodes are added to topology
 * Call this periodically or when topology changes significantly
 */
function updateHubLabels(existingHubs, allNodes) {
  return existingHubs.map(hub => {
    const clusterNodes = allNodes.filter(n => hub.nodeIds.includes(n.id));

    if (clusterNodes.length < MIN_HUB_SIZE) {
      // Hub has dissolved - mark for removal
      return { ...hub, dissolved: true };
    }

    // Regenerate label
    const newLabel = generateHubLabel(clusterNodes);
    const avgRadiance = clusterNodes.reduce((sum, n) => sum + (n.radiance || 0.5), 0) / clusterNodes.length;

    return {
      ...hub,
      label: newLabel,
      nodeCount: clusterNodes.length,
      radiance: avgRadiance
    };
  });
}

/**
 * Assign new node to existing hub if it's similar enough
 * Returns hub ID if assigned, null otherwise
 */
function assignNodeToHub(node, hubs, allNodes) {
  for (const hub of hubs) {
    const hubNodes = allNodes.filter(n => hub.nodeIds.includes(n.id));

    // Check similarity to hub members
    const similarities = hubNodes.map(hubNode =>
      cosineSimilarity(node.embedding, hubNode.embedding)
    );

    const avgSimilarity = similarities.reduce((a, b) => a + b, 0) / similarities.length;

    // Check distance to hub center
    const distance = calculateDistance2D(node, hub.center);

    // If similar enough and close enough, assign to hub
    if (avgSimilarity >= SIMILARITY_THRESHOLD && distance <= hub.radius) {
      return hub.id;
    }
  }

  return null;
}

module.exports = {
  detectHubs,
  generateHubLabel,
  updateHubLabels,
  assignNodeToHub,
  calculateClusterCenter,
  MIN_HUB_SIZE,
  SIMILARITY_THRESHOLD
};
