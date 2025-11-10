const { Pool } = require('pg');

let pool = null;
let isConnected = false;

try {
  pool = new Pool({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: process.env.POSTGRES_PORT || 5432,
    database: process.env.POSTGRES_DB || 'union_alpha3',
    user: process.env.POSTGRES_USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD,
  });
} catch (error) {
  console.warn('PostgreSQL pool creation failed:', error.message);
}

async function initializeDatabase() {
  if (!pool) {
    console.warn('⚠️  PostgreSQL not configured - skipping PostgreSQL initialization');
    return;
  }

  const client = await pool.connect();

  try {
    // Create tags table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tags (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create node_tags junction table
    await client.query(`
      CREATE TABLE IF NOT EXISTS node_tags (
        node_id VARCHAR(36) NOT NULL,
        tag_id INTEGER REFERENCES tags(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (node_id, tag_id)
      )
    `);

    // Create engagement_events table
    await client.query(`
      CREATE TABLE IF NOT EXISTS engagement_events (
        id SERIAL PRIMARY KEY,
        node_id VARCHAR(36) NOT NULL,
        event_type VARCHAR(50) NOT NULL,
        session_id VARCHAR(100),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_engagement_node_id
      ON engagement_events(node_id)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_engagement_created_at
      ON engagement_events(created_at DESC)
    `);

    console.log('PostgreSQL database initialized successfully');
    isConnected = true;
  } catch (error) {
    console.error('Error initializing PostgreSQL database:', error);
    console.warn('⚠️  Continuing without PostgreSQL - some features will be limited');
  } finally {
    client.release();
  }
}

async function createTag(name, description) {
  if (!pool || !isConnected) return null;
  try {
    const result = await pool.query(
      'INSERT INTO tags (name, description) VALUES ($1, $2) RETURNING *',
      [name, description]
    );
    return result.rows[0];
  } catch (error) {
    console.warn('PostgreSQL error:', error.message);
    return null;
  }
}

async function addTagToNode(nodeId, tagId) {
  if (!pool || !isConnected) return null;
  try {
    const result = await pool.query(
      'INSERT INTO node_tags (node_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING *',
      [nodeId, tagId]
    );
    return result.rows[0];
  } catch (error) {
    console.warn('PostgreSQL error:', error.message);
    return null;
  }
}

async function getTagsForNode(nodeId) {
  if (!pool || !isConnected) return [];
  try {
    const result = await pool.query(
      `SELECT t.* FROM tags t
       JOIN node_tags nt ON t.id = nt.tag_id
       WHERE nt.node_id = $1`,
      [nodeId]
    );
    return result.rows;
  } catch (error) {
    console.warn('PostgreSQL error:', error.message);
    return [];
  }
}

async function recordEngagement(nodeId, eventType, sessionId, metadata = {}) {
  if (!pool || !isConnected) return null;
  try {
    const result = await pool.query(
      'INSERT INTO engagement_events (node_id, event_type, session_id, metadata) VALUES ($1, $2, $3, $4) RETURNING *',
      [nodeId, eventType, sessionId, JSON.stringify(metadata)]
    );
    return result.rows[0];
  } catch (error) {
    console.warn('PostgreSQL error:', error.message);
    return null;
  }
}

async function getEngagementStats(nodeId) {
  if (!pool || !isConnected) return [];
  try {
    const result = await pool.query(
      `SELECT
         event_type,
         COUNT(*) as count,
         COUNT(DISTINCT session_id) as unique_sessions
       FROM engagement_events
       WHERE node_id = $1
       GROUP BY event_type`,
      [nodeId]
    );
    return result.rows;
  } catch (error) {
    console.warn('PostgreSQL error:', error.message);
    return [];
  }
}

async function closeConnection() {
  if (pool) {
    await pool.end();
  }
}

module.exports = {
  pool,
  initializeDatabase,
  createTag,
  addTagToNode,
  getTagsForNode,
  recordEngagement,
  getEngagementStats,
  closeConnection
};
