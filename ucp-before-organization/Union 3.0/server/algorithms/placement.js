const { cosineSimilarity } = require('./similarity');
const { measureAbstraction, calculateLayer } = require('./radiance');

/**
 * Calculate spatial position for a new node based on semantic similarity
 * Returns { x, y, z, radius } coordinates
 *
 * Union 3.1 positioning:
 * - X/Y: Semantic similarity clustering
 * - Z: Emotional quality (calculateLayer from radiance)
 * - Radius from hub center: Abstraction level (abstract=close, specific=far)
 */
function calculatePosition(newNodeEmbedding, existingNodes, radiance, text) {
  // Calculate Z-axis layer based on radiance
  const z = calculateLayer(radiance);

  // Calculate abstraction level
  const abstraction = measureAbstraction(text);

  // If no existing nodes, place at origin
  if (!existingNodes || existingNodes.length === 0) {
    const angle = Math.random() * Math.PI * 2;
    const radius = abstraction * 50 + 10; // Specific thoughts orbit farther out

    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z,
      abstraction
    };
  }

  // Find semantically similar nodes
  const similarities = existingNodes.map(node => ({
    node,
    similarity: cosineSimilarity(newNodeEmbedding, node.embedding)
  }));

  // Sort by similarity
  similarities.sort((a, b) => b.similarity - a.similarity);

  // Get top 5 most similar nodes
  const topSimilar = similarities.slice(0, 5).filter(s => s.similarity > 0.3);

  if (topSimilar.length === 0) {
    // No similar nodes, find sparse area
    const sparse = findSparseArea(existingNodes);
    sparse.z = z;
    sparse.abstraction = abstraction;
    return sparse;
  }

  // Calculate weighted center of similar nodes (hub center)
  let totalWeight = 0;
  let weightedX = 0;
  let weightedY = 0;

  topSimilar.forEach(({ node, similarity }) => {
    weightedX += node.x * similarity;
    weightedY += node.y * similarity;
    totalWeight += similarity;
  });

  const hubCenterX = weightedX / totalWeight;
  const hubCenterY = weightedY / totalWeight;

  // Determine orbital radius based on abstraction
  // Abstract thoughts closer to hub center, specific thoughts farther
  const orbitalRadius = (1 - abstraction) * 50 + 5;

  // Random angle around hub
  const angle = Math.random() * Math.PI * 2;

  const x = hubCenterX + Math.cos(angle) * orbitalRadius;
  const y = hubCenterY + Math.sin(angle) * orbitalRadius;

  return { x, y, z, abstraction };
}

/**
 * Find a sparse area in the topology where there aren't many nodes
 */
function findSparseArea(existingNodes) {
  // Define grid size
  const gridSize = 50;
  const cellSize = 20;

  // Count nodes in each grid cell
  const grid = {};

  existingNodes.forEach(node => {
    const cellX = Math.floor(node.x / cellSize);
    const cellY = Math.floor(node.y / cellSize);
    const key = `${cellX},${cellY}`;

    grid[key] = (grid[key] || 0) + 1;
  });

  // Find least populated cell
  let minCount = Infinity;
  let sparseCell = null;

  for (let x = -gridSize / 2; x < gridSize / 2; x++) {
    for (let y = -gridSize / 2; y < gridSize / 2; y++) {
      const key = `${x},${y}`;
      const count = grid[key] || 0;

      if (count < minCount) {
        minCount = count;
        sparseCell = { x, y };
      }
    }
  }

  if (!sparseCell) {
    sparseCell = { x: 0, y: 0 };
  }

  return {
    x: sparseCell.x * cellSize + (Math.random() - 0.5) * cellSize,
    y: sparseCell.y * cellSize + (Math.random() - 0.5) * cellSize,
    z: 0
  };
}

/**
 * Calculate distance between two nodes
 */
function calculateDistance(nodeA, nodeB) {
  const dx = nodeA.x - nodeB.x;
  const dy = nodeA.y - nodeB.y;
  const dz = nodeA.z - nodeB.z;

  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculate relationship strength between two nodes
 * Based on semantic similarity, co-engagement, and explicit bridges
 */
function calculateRelationshipStrength(nodeA, nodeB, coEngagement = 0, explicitBridge = false) {
  // Semantic similarity
  const semantic = cosineSimilarity(nodeA.embedding, nodeB.embedding);

  // Co-engagement factor (0 to 1)
  const coEngagementFactor = Math.min(coEngagement / 10, 1.0);

  // Explicit bridge bonus
  const bridgeBonus = explicitBridge ? 0.3 : 0;

  // Weighted combination
  const strength =
    semantic * 0.5 +
    coEngagementFactor * 0.3 +
    bridgeBonus;

  return Math.max(0, Math.min(1, strength));
}

/**
 * Apply force-directed graph physics to improve layout
 * Returns updated positions for all nodes
 */
function applyForceDirectedLayout(nodes, relationships, iterations = 50) {
  const k = 10; // Optimal distance between nodes
  const c = 0.1; // Damping factor

  let positions = nodes.map(node => ({
    id: node.id,
    x: node.x,
    y: node.y,
    z: node.z,
    vx: 0,
    vy: 0,
    vz: 0
  }));

  for (let iter = 0; iter < iterations; iter++) {
    // Calculate repulsive forces (all nodes repel each other)
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const dx = positions[j].x - positions[i].x;
        const dy = positions[j].y - positions[i].y;
        const dz = positions[j].z - positions[i].z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

        const force = (k * k) / distance;

        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;
        const fz = (dz / distance) * force;

        positions[i].vx -= fx;
        positions[i].vy -= fy;
        positions[i].vz -= fz;

        positions[j].vx += fx;
        positions[j].vy += fy;
        positions[j].vz += fz;
      }
    }

    // Calculate attractive forces (connected nodes attract)
    relationships.forEach(rel => {
      const sourceIndex = positions.findIndex(p => p.id === rel.source);
      const targetIndex = positions.findIndex(p => p.id === rel.target);

      if (sourceIndex === -1 || targetIndex === -1) return;

      const dx = positions[targetIndex].x - positions[sourceIndex].x;
      const dy = positions[targetIndex].y - positions[sourceIndex].y;
      const dz = positions[targetIndex].z - positions[sourceIndex].z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

      const force = (distance * distance) / k;

      const fx = (dx / distance) * force * rel.strength;
      const fy = (dy / distance) * force * rel.strength;
      const fz = (dz / distance) * force * rel.strength;

      positions[sourceIndex].vx += fx;
      positions[sourceIndex].vy += fy;
      positions[sourceIndex].vz += fz;

      positions[targetIndex].vx -= fx;
      positions[targetIndex].vy -= fy;
      positions[targetIndex].vz -= fz;
    });

    // Update positions with damping
    positions.forEach(pos => {
      pos.x += pos.vx * c;
      pos.y += pos.vy * c;
      pos.z += pos.vz * c;

      // Damping
      pos.vx *= 0.9;
      pos.vy *= 0.9;
      pos.vz *= 0.9;
    });
  }

  return positions;
}

module.exports = {
  calculatePosition,
  findSparseArea,
  calculateDistance,
  calculateRelationshipStrength,
  applyForceDirectedLayout
};
