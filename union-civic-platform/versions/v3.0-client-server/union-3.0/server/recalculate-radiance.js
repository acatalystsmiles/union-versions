const { getTopology, updateNodeRadiance } = require('./database/neo4j');
const { calculateRadiance } = require('./algorithms/radiance');

/**
 * Recalculate radiance for all existing nodes using improved algorithm
 */
async function recalculateAllRadiance() {
  console.log('🔄 Recalculating radiance for all nodes...\n');

  try {
    // Get all existing nodes
    const topology = await getTopology();
    const nodes = topology.map(item => item.node.properties || item.node);

    console.log(`📊 Found ${nodes.length} nodes to process\n`);

    let updated = 0;
    let errors = 0;

    // Track radiance distribution
    const radianceDistribution = {
      pure_curiosity: 0,    // >= 0.85
      observation: 0,       // 0.7 - 0.85
      neutral: 0,           // 0.5 - 0.7
      frustration: 0,       // 0.3 - 0.5
      shadow: 0             // < 0.3
    };

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];

      if ((i + 1) % 100 === 0) {
        console.log(`  Processing node ${i + 1}/${nodes.length}...`);
      }

      try {
        // Recalculate radiance with new algorithm
        const newRadiance = calculateRadiance(node.text);

        // Update in database
        await updateNodeRadiance(node.id, newRadiance);

        // Track distribution
        if (newRadiance >= 0.85) radianceDistribution.pure_curiosity++;
        else if (newRadiance >= 0.7) radianceDistribution.observation++;
        else if (newRadiance >= 0.5) radianceDistribution.neutral++;
        else if (newRadiance >= 0.3) radianceDistribution.frustration++;
        else radianceDistribution.shadow++;

        updated++;
      } catch (error) {
        console.error(`  ✗ Error updating node ${node.id}:`, error.message);
        errors++;
      }
    }

    console.log('\n✅ Recalculation complete!');
    console.log(`📈 Updated: ${updated} nodes`);
    console.log(`❌ Errors: ${errors}\n`);

    console.log('📊 New Radiance Distribution:');
    console.log('='.repeat(50));
    console.log(`✨ Pure Curiosity (0.85-1.0):  ${radianceDistribution.pure_curiosity} nodes (${(radianceDistribution.pure_curiosity / nodes.length * 100).toFixed(1)}%)`);
    console.log(`💡 Observation (0.7-0.85):    ${radianceDistribution.observation} nodes (${(radianceDistribution.observation / nodes.length * 100).toFixed(1)}%)`);
    console.log(`⚖️  Neutral (0.5-0.7):         ${radianceDistribution.neutral} nodes (${(radianceDistribution.neutral / nodes.length * 100).toFixed(1)}%)`);
    console.log(`😤 Frustration (0.3-0.5):     ${radianceDistribution.frustration} nodes (${(radianceDistribution.frustration / nodes.length * 100).toFixed(1)}%)`);
    console.log(`🌑 Shadow (0.0-0.3):          ${radianceDistribution.shadow} nodes (${(radianceDistribution.shadow / nodes.length * 100).toFixed(1)}%)`);
    console.log('='.repeat(50));
    console.log('\n🎉 Layers should now be more distinct!\n');

  } catch (error) {
    console.error('Fatal error:', error);
    throw error;
  }
}

// Run the recalculation
recalculateAllRadiance()
  .then(() => {
    console.log('✅ Done! Refresh your browser to see the new distribution.');
    process.exit(0);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
