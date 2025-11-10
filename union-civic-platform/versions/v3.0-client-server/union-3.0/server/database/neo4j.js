const neo4j = require('neo4j-driver');

const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD;

let driver;

function getDriver() {
  if (!driver) {
    driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }
  return driver;
}

async function initializeDatabase() {
  const driver = getDriver();
  const session = driver.session();

  try {
    // Create constraints and indexes
    await session.run(`
      CREATE CONSTRAINT node_id IF NOT EXISTS
      FOR (n:Question) REQUIRE n.id IS UNIQUE
    `);

    await session.run(`
      CREATE CONSTRAINT observation_id IF NOT EXISTS
      FOR (n:Observation) REQUIRE n.id IS UNIQUE
    `);

    // Create index on embeddings for faster similarity searches
    await session.run(`
      CREATE INDEX node_embedding IF NOT EXISTS
      FOR (n:Question)
      ON (n.embedding)
    `);

    await session.run(`
      CREATE INDEX observation_embedding IF NOT EXISTS
      FOR (n:Observation)
      ON (n.embedding)
    `);

    console.log('Neo4j database initialized successfully');
  } catch (error) {
    console.error('Error initializing Neo4j database:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function createNode(nodeData) {
  const driver = getDriver();
  const session = driver.session();

  try {
    const { type, text, embedding, position, radiance, tags } = nodeData;
    const label = type === 'question' ? 'Question' : 'Observation';

    const result = await session.run(
      `CREATE (n:${label} {
        id: randomUUID(),
        text: $text,
        embedding: $embedding,
        x: $x,
        y: $y,
        z: $z,
        radiance: $radiance,
        tags: $tags,
        created_at: datetime(),
        engagement_count: 0
      })
      RETURN n`,
      {
        text,
        embedding,
        x: position.x,
        y: position.y,
        z: position.z,
        radiance,
        tags: tags || []
      }
    );

    return result.records[0].get('n').properties;
  } catch (error) {
    console.error('Error creating node:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function findSimilarNodes(embedding, limit = 10) {
  const driver = getDriver();
  const session = driver.session();

  try {
    // Using cosine similarity for semantic distance
    const result = await session.run(
      `MATCH (n)
       WHERE n:Question OR n:Observation
       WITH n,
         reduce(dot = 0.0, i IN range(0, size($embedding)-1) |
           dot + ($embedding[i] * n.embedding[i])) AS similarity
       WHERE similarity > 0.5
       RETURN n, similarity
       ORDER BY similarity DESC
       LIMIT $limit`,
      { embedding, limit: neo4j.int(limit) }
    );

    return result.records.map(record => ({
      node: record.get('n').properties,
      similarity: record.get('similarity')
    }));
  } catch (error) {
    console.error('Error finding similar nodes:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function createRelationship(nodeId1, nodeId2, relationshipType, strength) {
  const driver = getDriver();
  const session = driver.session();

  try {
    const result = await session.run(
      `MATCH (a), (b)
       WHERE a.id = $nodeId1 AND b.id = $nodeId2
       CREATE (a)-[r:${relationshipType} {strength: $strength, created_at: datetime()}]->(b)
       RETURN r`,
      { nodeId1, nodeId2, strength }
    );

    return result.records[0]?.get('r').properties;
  } catch (error) {
    console.error('Error creating relationship:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function getTopology(filters = {}) {
  const driver = getDriver();
  const session = driver.session();

  try {
    const result = await session.run(
      `MATCH (n)
       WHERE n:Question OR n:Observation
       OPTIONAL MATCH (n)-[r]-(connected)
       RETURN n, collect({node: connected, relationship: r}) as connections
       ORDER BY n.created_at DESC
       LIMIT 1000`
    );

    return result.records.map(record => ({
      node: record.get('n').properties,
      connections: record.get('connections')
    }));
  } catch (error) {
    console.error('Error getting topology:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function updateNodeRadiance(nodeId, newRadiance) {
  const driver = getDriver();
  const session = driver.session();

  try {
    const result = await session.run(
      `MATCH (n {id: $nodeId})
       SET n.radiance = $newRadiance, n.updated_at = datetime()
       RETURN n`,
      { nodeId, newRadiance }
    );

    return result.records[0]?.get('n').properties;
  } catch (error) {
    console.error('Error updating node radiance:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function incrementEngagement(nodeId) {
  const driver = getDriver();
  const session = driver.session();

  try {
    const result = await session.run(
      `MATCH (n {id: $nodeId})
       SET n.engagement_count = n.engagement_count + 1
       RETURN n`,
      { nodeId }
    );

    return result.records[0]?.get('n').properties;
  } catch (error) {
    console.error('Error incrementing engagement:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function closeConnection() {
  if (driver) {
    await driver.close();
    driver = null;
  }
}

module.exports = {
  getDriver,
  initializeDatabase,
  createNode,
  findSimilarNodes,
  createRelationship,
  getTopology,
  updateNodeRadiance,
  incrementEngagement,
  closeConnection
};
