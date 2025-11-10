/**
 * Database Initialization Script
 * Run this to set up Neo4j and PostgreSQL databases for Union Alpha 3.0
 */

require('dotenv').config();
const neo4jDb = require('./database/neo4j');
const postgresDb = require('./database/postgres');

async function initializeDatabases() {
  console.log('🚀 Initializing Union Alpha 3.0 databases...\n');

  try {
    // Initialize Neo4j
    console.log('📊 Setting up Neo4j graph database...');
    await neo4jDb.initializeDatabase();
    console.log('✅ Neo4j initialized successfully\n');

    // Initialize PostgreSQL (optional)
    console.log('📊 Setting up PostgreSQL metadata database...');
    try {
      await postgresDb.initializeDatabase();
      console.log('✅ PostgreSQL initialized successfully\n');
    } catch (pgError) {
      console.warn('⚠️  PostgreSQL initialization failed - continuing without it');
      console.warn('   Some features (tags, detailed analytics) will be limited\n');
    }

    console.log('🎉 Database initialization complete!');
    console.log('\nYou can now start the server with: npm run dev');

  } catch (error) {
    console.error('❌ Error initializing databases:', error);
    console.error('\nPlease ensure:');
    console.error('1. Neo4j is running with the correct password');
    console.error('2. Neo4j URI in .env is correct (neo4j://127.0.0.1:7687)');
    process.exit(1);
  } finally {
    // Close connections
    await neo4jDb.closeConnection();
    await postgresDb.closeConnection();
    process.exit(0);
  }
}

// Run initialization
initializeDatabases();
