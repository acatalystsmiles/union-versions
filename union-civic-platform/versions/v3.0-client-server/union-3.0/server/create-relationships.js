const { getTopology, createRelationship } = require('./database/neo4j');
const { cosineSimilarity } = require('./algorithms/similarity');

/**
 * Generate semantic relationships between existing nodes
 * This creates the visible connection lines in the visualization
 */
async function generateRelationships() {
  console.log('🔗 Starting relationship generation...\n');

  try {
    // Get all existing nodes
    const topology = await getTopology();
    const nodes = topology.map(item => item.node);

    console.log(`📊 Found ${nodes.length} nodes in the database`);
    console.log(`🎨 Creating relationships across the radiance spectrum...\n`);

    let relationshipsCreated = 0;
    let errors = 0;

    // For each node, find similar nodes and create relationships
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];

      if ((i + 1) % 50 === 0) {
        console.log(`  Processing node ${i + 1}/${nodes.length}...`);
      }

      // Calculate similarity to all other nodes
      const similarities = [];

      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue; // Skip self

        const otherNode = nodes[j];

        // Calculate cosine similarity between embeddings
        const similarity = cosineSimilarity(node.embedding, otherNode.embedding);

        // Only consider nodes with similarity > 0.6 (moderately similar)
        if (similarity > 0.6) {
          similarities.push({
            node: otherNode,
            similarity
          });
        }
      }

      // Sort by similarity and take top 3-5 connections
      similarities.sort((a, b) => b.similarity - a.similarity);
      const topConnections = similarities.slice(0, Math.min(5, similarities.length));

      // Create relationships to top similar nodes
      for (const connection of topConnections) {
        try {
          // Calculate relationship strength based on similarity
          const strength = connection.similarity;

          // Determine relationship type based on radiance difference
          const radianceDiff = Math.abs(node.radiance - connection.node.radiance);
          let relationshipType;

          if (radianceDiff < 0.2) {
            // Same emotional layer
            relationshipType = 'RELATES_TO';
          } else if (radianceDiff < 0.5) {
            // Across layers (this creates beautiful cross-spectrum connections!)
            relationshipType = 'BRIDGES';
          } else {
            // Very different radiance (curiosity to shadow, etc.)
            relationshipType = 'CONTRASTS';
          }

          // Check if relationship already exists (avoid duplicates)
          const existing = topology.find(item =>
            item.node.id === node.id &&
            item.connections.some(c => c.node?.id === connection.node.id)
          );

          if (!existing) {
            await createRelationship(
              node.id,
              connection.node.id,
              relationshipType,
              strength
            );
            relationshipsCreated++;
          }

        } catch (error) {
          errors++;
          // Continue with other relationships even if one fails
        }
      }
    }

    console.log('\n✅ Relationship generation complete!');
    console.log(`📈 Created: ${relationshipsCreated} relationships`);
    console.log(`❌ Errors: ${errors}`);
    console.log(`\n🌐 Relationships now span across the radiance spectrum!`);
    console.log(`   - RELATES_TO: Similar radiance (same emotional layer)`);
    console.log(`   - BRIDGES: Moderate radiance difference (cross-layer)`);
    console.log(`   - CONTRASTS: Large radiance difference (curiosity ↔ shadow)\n`);

  } catch (error) {
    console.error('Error generating relationships:', error);
    throw error;
  }
}

// Run the script
generateRelationships()
  .then(() => {
    console.log('🎉 Done! Refresh your browser to see the connection lines.');
    process.exit(0);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
