# Union Alpha 3.0 - Implementation Guide for Claude Code

## Project Overview

Union Alpha 3.0 is a revolutionary consciousness mapping platform that visualizes collective human curiosity and attention. Unlike social media that divides through tribal identity, Union reveals unexpected connections between minds through shared questions and observations.

**Core Innovation**: Instead of sorting people into ideological camps, Union maps what captures human attention - the questions we can't put down, the patterns we notice. This creates a living topology of collective consciousness where ideological enemies discover they're obsessed with the same mysteries.

## Philosophical Foundation

Union operates on these principles:
- Everyone's moral worth is non-negotiable
- Questions create space for multiple truths; assertions create conflict
- We map curiosity, not conviction
- Visual feedback (radiance/dimness) replaces algorithmic moderation
- The topology teaches through beauty and natural consequences

## Technical Architecture

### Core Concept
Users input either:
- "I wonder..." (questions)
- "I notice..." (observations)

These create nodes in a 3D space where:
- **X/Y axes**: Semantic similarity and relationship patterns
- **Z axis**: Quality/radiance (curious questions float forward, violent content sinks back)
- **Brightness**: Engagement quality and generative potential
- **Connections**: Conceptual bridges between related thoughts

### Technology Stack

```
Frontend:
- Three.js for 3D visualization (or start with D3.js for 2D)
- React for UI components
- WebSockets for real-time updates
- Minimal CSS - prioritize elegance and simplicity

Backend:
- Node.js with Express (or Python/FastAPI)
- Neo4j graph database for relationships
- PostgreSQL for metadata (tags, timestamps)
- Redis for real-time state

AI/NLP:
- Sentence Transformers for semantic similarity
- Basic sentiment analysis
- Violence/accusation detection
```

## Implementation Phases

### Phase 1: Core Mechanics (Week 1-2)
**Goal**: Basic input and graph storage working

```javascript
// Minimal viable structure
- Text input interface (two modes: "I wonder..." / "I notice...")
- Violence detection (shake animation for rejected content)
- Graph database setup with Neo4j
- Basic API endpoints:
  POST /api/node - Create question/observation
  GET /api/topology - Retrieve current map
  POST /api/engage - Record engagement
```

**Key Files to Create**:
- `server.js` - Express server with WebSocket support
- `database.js` - Neo4j connection and queries
- `nlp.js` - Semantic similarity calculations
- `frontend/Input.jsx` - Simple, beautiful input interface
- `frontend/Visualization.jsx` - Initial 2D or simple 3D view

### Phase 2: Spatial Intelligence (Week 3-4)
**Goal**: Nodes position themselves meaningfully

```python
# Core algorithm for spatial placement
def place_node(text):
    embedding = get_semantic_embedding(text)
    similar_nodes = find_nearest_neighbors(embedding)
    
    if similar_nodes:
        position = calculate_weighted_center(similar_nodes)
    else:
        position = find_sparse_area()
    
    z_depth = calculate_quality_score(text)  # Violence sinks, curiosity rises
    return position + z_depth
```

**Key Files to Create**:
- `algorithms/placement.js` - Spatial positioning logic
- `algorithms/radiance.js` - Calculate brightness/quality
- `algorithms/distance.js` - Relationship strength calculations

### Phase 3: Living Topology (Week 5-6)
**Goal**: The map breathes and evolves

```javascript
// Real-time topology updates
- Implement force-directed graph physics
- Add smooth animations for node movement
- Create edge/connection visualizations
- Implement zoom levels (galaxy view → local cluster)
- Add tagging system for community characterization
```

**Key Files to Create**:
- `frontend/ForceGraph.jsx` - Physics simulation
- `frontend/Navigation.jsx` - Zoom and exploration controls
- `api/tags.js` - Community tagging endpoints

## Critical Algorithms

### 1. Radiance Calculation
```javascript
function calculateRadiance(node) {
  const factors = {
    curiosity: detectGenuineInquiry(node.text),
    diversity: measurePerspectiveDiversity(node.engagements),
    bridges: countConnectionsCreated(node),
    violence: detectAccusation(node.text),
    generative: measureSpawnedQuestions(node)
  };
  
  return weightedAverage(factors);
}
```

### 2. Semantic Distance
```javascript
function calculateDistance(nodeA, nodeB) {
  const semantic = cosineSimilarity(nodeA.embedding, nodeB.embedding);
  const coEngagement = sharedUsers(nodeA, nodeB) / totalUsers;
  const explicitBridges = getUserBridges(nodeA, nodeB);
  
  return combineDistances(semantic, coEngagement, explicitBridges);
}
```

### 3. Violence/Accusation Detection
```javascript
function detectViolence(text) {
  // Check for accusatory patterns
  const patterns = [
    /why are \[group\] so \[negative\]/,
    /\[group\] always \[harmful action\]/,
    // Add more patterns
  ];
  
  // Return shake instruction if violent
  if (matchesPatterns(text)) {
    return { accept: false, feedback: 'shake' };
  }
}
```

## File Structure

```
union-alpha-3/
├── server/
│   ├── server.js           # Main Express server
│   ├── database/
│   │   ├── neo4j.js        # Graph database
│   │   └── postgres.js     # Metadata storage
│   ├── algorithms/
│   │   ├── placement.js    # Spatial positioning
│   │   ├── radiance.js     # Quality scoring
│   │   └── similarity.js   # Semantic analysis
│   └── api/
│       ├── nodes.js        # Node CRUD operations
│       ├── topology.js     # Graph state
│       └── engagement.js   # User interactions
├── client/
│   ├── src/
│   │   ├── App.jsx         # Main React app
│   │   ├── components/
│   │   │   ├── Input.jsx   # Question/observation input
│   │   │   ├── Graph.jsx   # 3D visualization
│   │   │   └── Navigation.jsx # Exploration controls
│   │   └── three/
│   │       ├── Scene.js    # Three.js setup
│   │       └── Nodes.js    # Node rendering
│   └── public/
│       └── index.html
└── shared/
    └── constants.js        # Shared configuration
```

## MCP (Model Context Protocol) Integrations

To help Claude Code build more effectively, enable these MCP servers:

### 1. Filesystem MCP
- Full read/write access to project directory
- Ability to create complex file structures
- Navigate and modify existing code

### 2. Git MCP
- Initialize repository
- Commit progress incrementally
- Create branches for experimental features

### 3. PostgreSQL MCP
- Direct database setup and queries
- Schema creation and migration
- Test data insertion

### 4. Brave Search MCP
- Look up Three.js examples
- Find Neo4j query patterns
- Research NLP library usage

### 5. Memory MCP
- Store architectural decisions
- Remember algorithm iterations
- Track what's been tried

## Development Priorities

### Must Have (Alpha)
1. Basic input interface
2. Semantic similarity clustering
3. Simple visualization (even 2D is fine initially)
4. Real-time updates
5. Violence/accusation detection

### Should Have (Beta)
1. 3D depth for quality
2. Tagging system
3. Beautiful animations
4. Zoom navigation
5. Persistence layer

### Could Have (Future)
1. User accounts
2. Explicit bridging tools
3. Time-based filtering
4. Advanced AI assistance
5. Mobile interface

## Testing Approach

Start with these test cases:
1. Single user entering questions - do they position logically?
2. Multiple perspectives on same question - do they cluster?
3. Violent content - does it sink and dim?
4. Curious questions - do they rise and brighten?
5. Semantic bridges - do related questions connect?

## Design Principles

**Visual**: 
- Minimalist interface, complexity emerges from data
- Think constellation map or neural network
- Beauty comes from the patterns, not decorations
- Dark background with glowing nodes recommended

**Interaction**:
- One primary input box
- Click to explore, scroll to zoom
- No menus or complex UI
- Let the topology teach through exploration

**Feedback**:
- Window shake for rejected violent content
- Smooth animations for all transitions
- Visual radiance/dimness as quality indicator
- No text warnings or explanations

## Getting Started

1. **Setup Project Structure**
```bash
mkdir union-alpha-3
cd union-alpha-3
npm init -y
npm install express neo4j-driver three react socket.io
```

2. **Create Basic Server**
Start with a simple Express server that accepts text input and stores in Neo4j

3. **Build Input Interface** 
Single text field that distinguishes "I wonder..." from "I notice..."

4. **Implement Semantic Clustering**
Use sentence-transformers to create embeddings and position nodes

5. **Add Basic Visualization**
Start with 2D if needed, nodes as circles, lines as connections

6. **Iterate Based on Behavior**
Watch how test users interact, adjust algorithms accordingly

## Success Criteria

The Alpha is successful when:
- A user can input a question and see it appear in the topology
- Related questions cluster naturally
- The interface feels immediately intuitive
- The visualization is beautiful even with minimal data
- Violent content naturally segregates from curious content

## Notes for Claude Code

- Prioritize working code over perfect code initially
- Use console.logs liberally to debug spatial algorithms
- Start with 2D visualization if 3D proves complex
- Test with provocative content to ensure detection works
- Create sample data generators for testing clustering
- Commit working versions before major refactors
- The goal is a prototype that demonstrates the core concept

## Productive Tasks for Extended Sessions

1. **Build Complete MVP** (8-12 hours)
   - Set up full stack
   - Implement core algorithms
   - Create basic visualization
   - Add real-time updates

2. **Refine Spatial Intelligence** (4-6 hours)
   - Tune semantic similarity
   - Improve placement algorithms
   - Add physics simulation
   - Optimize performance

3. **Polish Visual Design** (4-6 hours)
   - Implement Three.js properly
   - Add smooth animations
   - Create zoom levels
   - Design beautiful node rendering

4. **Test and Document** (2-4 hours)
   - Create test data
   - Document API
   - Write user guide
   - Record demo video

## Final Notes

Union Alpha 3.0 aims to reveal that beneath ideological division, humans share profound curiosities and observations. The platform should feel more like exploring a beautiful map than using social media. Every design decision should support the core insight: we're all part of the same questioning organism, temporarily confused by the illusion of separation.

The prototype succeeds if it makes visible the unexpected connections between minds that already exist but are currently hidden by the noise of tribal identity.

Build with curiosity, not conviction. Let the topology emerge, don't force it. Trust that beauty and meaning will arise from mapping genuine human attention.

Welcome to the Union experiment.