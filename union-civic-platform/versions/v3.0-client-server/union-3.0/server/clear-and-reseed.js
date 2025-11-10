const neo4j = require('neo4j-driver');

const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD || 'mijmijMM66!!';

async function clearDatabase() {
  console.log('🗑️  Clearing existing database...\n');

  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  const session = driver.session();

  try {
    // Delete all nodes and relationships
    await session.run('MATCH (n) DETACH DELETE n');
    console.log('✅ Database cleared!\n');
  } catch (error) {
    console.error('Error clearing database:', error);
    throw error;
  } finally {
    await session.close();
    await driver.close();
  }
}

async function main() {
  console.log('═'.repeat(70));
  console.log('🔄 CLEARING AND RESEEDING UNION DATABASE');
  console.log('═'.repeat(70));
  console.log('\n⚠️  This will DELETE all existing nodes and relationships!');
  console.log('   Press Ctrl+C within 5 seconds to cancel...\n');

  // Give user 5 seconds to cancel
  await new Promise(resolve => setTimeout(resolve, 5000));

  try {
    // Step 1: Clear the database
    await clearDatabase();

    // Step 2: Run the seed script
    console.log('🌱 Starting reseed with emotionally diverse data...\n');
    console.log('Run: node server/seed-data.js\n');
    console.log('Or if the server is running, the seed script will run automatically.');

  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

main();
