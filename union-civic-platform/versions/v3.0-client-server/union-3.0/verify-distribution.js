const { getTopology } = require('./server/database/neo4j');

async function verifyDistribution() {
  console.log('📊 Verifying Radiance Distribution\n');
  console.log('='.repeat(70));

  try {
    const topology = await getTopology();
    const nodes = topology.map(item => item.node.properties || item.node);

    console.log(`Total nodes: ${nodes.length}\n`);

    // Categorize by actual radiance values
    const distribution = {
      pure_curiosity: { min: 0.85, max: 1.0, nodes: [] },
      observation: { min: 0.7, max: 0.85, nodes: [] },
      neutral: { min: 0.5, max: 0.7, nodes: [] },
      frustration: { min: 0.3, max: 0.5, nodes: [] },
      shadow: { min: 0.0, max: 0.3, nodes: [] }
    };

    nodes.forEach(node => {
      const radiance = node.radiance || 0.5;
      if (radiance >= 0.85) distribution.pure_curiosity.nodes.push(node);
      else if (radiance >= 0.7) distribution.observation.nodes.push(node);
      else if (radiance >= 0.5) distribution.neutral.nodes.push(node);
      else if (radiance >= 0.3) distribution.frustration.nodes.push(node);
      else distribution.shadow.nodes.push(node);
    });

    console.log('Radiance Distribution:');
    console.log('-'.repeat(70));

    Object.entries(distribution).forEach(([layer, data]) => {
      const count = data.nodes.length;
      const percentage = (count / nodes.length * 100).toFixed(1);
      const bar = '█'.repeat(Math.round(percentage / 2)) + '░'.repeat(50 - Math.round(percentage / 2));

      let emoji;
      if (layer === 'pure_curiosity') emoji = '✨';
      else if (layer === 'observation') emoji = '💡';
      else if (layer === 'neutral') emoji = '⚖️ ';
      else if (layer === 'frustration') emoji = '😤';
      else emoji = '🌑';

      console.log(`${emoji} ${layer.padEnd(18)} ${count.toString().padStart(4)} nodes (${percentage.padStart(5)}%) ${bar}`);
    });

    console.log('-'.repeat(70));

    // Show sample from each layer
    console.log('\n📝 Sample Nodes from Each Layer:\n');

    Object.entries(distribution).forEach(([layer, data]) => {
      if (data.nodes.length > 0) {
        const sample = data.nodes[Math.floor(Math.random() * data.nodes.length)];
        const radiance = (sample.radiance * 100).toFixed(1);
        console.log(`${layer.toUpperCase()}: (${radiance}%)`);
        console.log(`  "${sample.text}"\n`);
      }
    });

    console.log('='.repeat(70));

    // Calculate statistics
    const radiances = nodes.map(n => n.radiance || 0.5);
    const avg = radiances.reduce((a, b) => a + b, 0) / radiances.length;
    const min = Math.min(...radiances);
    const max = Math.max(...radiances);
    const median = radiances.sort((a, b) => a - b)[Math.floor(radiances.length / 2)];

    console.log('\n📈 Statistics:');
    console.log(`  Average:  ${(avg * 100).toFixed(1)}%`);
    console.log(`  Median:   ${(median * 100).toFixed(1)}%`);
    console.log(`  Range:    ${(min * 100).toFixed(1)}% - ${(max * 100).toFixed(1)}%`);
    console.log(`  Spread:   ${((max - min) * 100).toFixed(1)}%\n`);

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

verifyDistribution();
