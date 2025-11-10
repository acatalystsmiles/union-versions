# Union Alpha 3.0 - Complete Build Documentation

## Project Overview

Union Alpha 3.0 is a consciousness mapping platform that visualizes collective human obsession. Users enter what they can't stop thinking about, and their thoughts find natural positions in a 3D topology based on semantic meaning and emotional radiance.

## Core Architecture Decisions

### Technology Stack (Middle Ground Approach)
- **Frontend**: Three.js, React, WebSockets
- **Backend**: Node.js, Express, Socket.io
- **Database**: Neo4j (local instance), SQLite (analytics)
- **AI/ML**: Sentence-transformers (GPU-accelerated)
- **Deployment**: Electron app for museum installation

### Performance Targets
- Input to visualization: <3.5 seconds
- 60fps with 10,000 visible nodes
- Real-time updates without stuttering
- Smooth LOD transitions on zoom

---

## Team Member Build Instructions

### Lead Developer - Core Pipeline & Integration

**Primary Responsibility**: System architecture, component integration, performance optimization

**Build Tasks**:

1. **Project Setup**
```bash
# Initialize monorepo structure
union-alpha-3/
├── packages/
│   ├── frontend/      # React/Three.js app
│   ├── backend/       # Node.js server
│   ├── shared/        # Common types/constants
│   └── electron/      # Museum wrapper
├── docker-compose.yml # Local services
└── package.json       # Workspace config
```

2. **Core Pipeline Implementation**
```javascript
// packages/backend/src/pipeline/index.js
class ProcessingPipeline {
  async processInput(text) {
    // 1. Validate input
    const sanitized = await this.validateInput(text);
    
    // 2. Check for duplicates
    const similar = await this.findSimilar(sanitized);
    if (similar) return this.handleDuplicate(similar);
    
    // 3. Generate embedding
    const embedding = await this.embeddingService.generate(sanitized);
    
    // 4. Calculate position
    const position = await this.positionService.calculate(embedding);
    
    // 5. Determine radiance
    const radiance = await this.radianceService.analyze(sanitized);
    
    // 6. Store in graph
    const node = await this.graphService.createNode({
      text: sanitized,
      embedding,
      position,
      radiance,
      timestamp: Date.now()
    });
    
    // 7. Broadcast update
    this.socketService.broadcast('node:created', node);
    
    return node;
  }
}
```

3. **LOD System**
```javascript
// packages/frontend/src/rendering/LOD.js
class LODManager {
  constructor(camera, scene) {
    this.levels = [
      { distance: 0, detail: 'full' },     // Full text + connections
      { distance: 100, detail: 'simple' }, // Dots + labels
      { distance: 500, detail: 'point' },  // Just points
      { distance: 1000, detail: 'cluster' } // Merged clusters
    ];
  }
  
  update() {
    // Dynamically adjust detail based on camera distance
    // Pre-compute cluster boundaries
    // Load/unload text geometry as needed
  }
}
```

**Integration Points**:
- Coordinate with Backend on API contracts
- Sync with Frontend on WebSocket events
- Define shared types with all teams

---

### Backend Engineer - Data & AI Services

**Primary Responsibility**: Graph database, AI embeddings, real-time updates

**Build Tasks**:

1. **Neo4j Setup & Schema**
```cypher
// Database schema
CREATE CONSTRAINT unique_node_id ON (n:Thought) ASSERT n.id IS UNIQUE;
CREATE INDEX thought_timestamp FOR (n:Thought) ON (n.timestamp);
CREATE INDEX thought_radiance FOR (n:Thought) ON (n.radiance);

// Node structure
(:Thought {
  id: string,
  text: string,
  embedding: float[],
  position: {x: float, y: float, z: float},
  radiance: float,
  engagement_count: int,
  decay_factor: float,
  timestamp: datetime,
  hub_label: string?
})

// Relationships
(:Thought)-[:RELATES_TO {strength: float}]->(:Thought)
(:Thought)-[:ORBITS]->(:Hub)
```

2. **Embedding Service**
```javascript
// packages/backend/src/services/EmbeddingService.js
const { pipeline } = require('@xenova/transformers');

class EmbeddingService {
  async initialize() {
    this.model = await pipeline(
      'feature-extraction',
      'sentence-transformers/all-MiniLM-L6-v2'
    );
  }
  
  async generate(text) {
    const output = await this.model(text);
    return Array.from(output.data);
  }
  
  async findSimilar(embedding, threshold = 0.85) {
    // Query vector similarity in Neo4j
    const query = `
      MATCH (n:Thought)
      WHERE gds.similarity.cosine(n.embedding, $embedding) > $threshold
      RETURN n
      ORDER BY gds.similarity.cosine(n.embedding, $embedding) DESC
      LIMIT 10
    `;
    return this.neo4j.run(query, { embedding, threshold });
  }
}
```

3. **Position Calculation**
```javascript
// packages/backend/src/services/PositionService.js
class PositionService {
  async calculate(embedding, existingNodes) {
    // Find semantic neighbors
    const neighbors = await this.findNeighbors(embedding);
    
    if (neighbors.length > 0) {
      // Calculate weighted centroid
      const position = this.weightedCentroid(neighbors);
      
      // Determine abstraction level (z-axis offset)
      const abstraction = this.measureAbstraction(text);
      position.radius = abstraction * 50; // Distance from hub center
      
      return position;
    } else {
      // Find sparse area in map
      return this.findSparseArea();
    }
  }
  
  measureAbstraction(text) {
    // More specific = further from center
    // "Why do we exist?" = 0.1 (very abstract, near center)
    // "Why did my dad leave?" = 0.9 (specific, orbital)
    // Implementation uses word specificity scores
  }
}
```

4. **Hub Generation**
```javascript
// packages/backend/src/services/HubService.js
class HubService {
  async checkForHubFormation(nodes) {
    // Cluster nodes by similarity
    const clusters = await this.clusterNodes(nodes);
    
    for (const cluster of clusters) {
      if (cluster.size >= 10 && !cluster.hasHub) {
        // Generate hub label using AI
        const label = await this.generateHubLabel(cluster.nodes);
        
        // Create hub node
        const hub = await this.createHub(label, cluster.center);
        
        // Reorganize cluster around hub
        await this.reorganizeAroundHub(cluster.nodes, hub);
      }
    }
  }
  
  async generateHubLabel(nodes) {
    // Extract common themes
    const texts = nodes.map(n => n.text);
    const prompt = `Given these related thoughts, generate a 1-3 word label that captures their essence: ${texts.join(', ')}`;
    
    // Use lightweight LLM for label generation
    return this.llm.generate(prompt);
  }
}
```

**Upgrade Path Preparation**:
```javascript
// Use interfaces for easy swapping
class IEmbeddingService {
  async generate(text) { throw new Error('Not implemented'); }
}

class LocalEmbeddingService extends IEmbeddingService {
  // Current implementation
}

class CloudEmbeddingService extends IEmbeddingService {
  // Future upgrade - Pinecone/Weaviate
}
```

---

### Frontend Developer - Visualization & Interaction

**Primary Responsibility**: 3D visualization, minimal UI, user interactions

**Build Tasks**:

1. **Three.js Scene Setup**
```javascript
// packages/frontend/src/three/Scene.js
import * as THREE from 'three';

class UnionScene {
  constructor(container) {
    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true
    });
    this.renderer.setClearColor(0x0A0A0F); // Deep space grey
    
    // Camera
    this.camera = new THREE.PerspectiveCamera(
      60, 
      window.innerWidth / window.innerHeight,
      0.1,
      10000
    );
    
    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0A0A0F, 0.0005);
    
    // Instanced mesh for points (performance)
    this.setupInstancedMesh();
  }
  
  setupInstancedMesh() {
    const geometry = new THREE.SphereGeometry(1, 6, 6);
    const material = new THREE.MeshBasicMaterial();
    
    // Can handle 100k+ points
    this.instancedMesh = new THREE.InstancedMesh(
      geometry,
      material,
      100000
    );
  }
}
```

2. **Node Rendering with Radiance**
```javascript
// packages/frontend/src/three/NodeRenderer.js
class NodeRenderer {
  createNodeMaterial(radiance) {
    // Map radiance to color/brightness
    const color = this.radianceToColor(radiance);
    const opacity = Math.max(0.1, radiance);
    
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      emissive: radiance > 0.7 ? color : 0x000000,
      emissiveIntensity: radiance
    });
  }
  
  radianceToColor(radiance) {
    // Spectrum from bright curiosity to dim hatred
    const colors = [
      { r: 0.1, c: 0x1A0808 },  // Near-black (hatred)
      { r: 0.3, c: 0x4A3A3A },  // Dark brown (accusation)
      { r: 0.5, c: 0xFFE4B8 },  // Neutral amber
      { r: 0.7, c: 0xE8F4FF },  // Cool white (curiosity)
      { r: 1.0, c: 0xFFFFFF }   // Pure white (wonder)
    ];
    
    // Interpolate between colors based on radiance
    return this.interpolateColor(colors, radiance);
  }
}
```

3. **Minimal UI Components**
```jsx
// packages/frontend/src/components/Input.jsx
import React, { useState } from 'react';
import './Input.css';

function Input({ onSubmit }) {
  const [text, setText] = useState('');
  const [mode, setMode] = useState('obsession'); // obsession | notice | wonder
  
  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSubmit({ text, mode });
      setText('');
      
      // Fade input after submission
      setMode(null);
      setTimeout(() => setMode('notice'), 2000);
    }
  };
  
  if (!mode) return null;
  
  return (
    <div className="input-container">
      {mode === 'obsession' ? (
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSubmit(e)}
          placeholder="What is something you can't stop thinking about?"
          className="obsession-input"
          autoFocus
        />
      ) : (
        <div className="secondary-input">
          <button onClick={() => setMode('notice')}>I notice...</button>
          <button onClick={() => setMode('wonder')}>I wonder...</button>
        </div>
      )}
    </div>
  );
}
```

4. **Layer Navigation**
```javascript
// packages/frontend/src/components/LayerNav.js
class LayerNavigator {
  constructor(scene, camera) {
    this.currentLayer = 0;
    this.layers = [
      { z: 100, name: 'Curiosity' },
      { z: 50, name: 'Observation' },
      { z: 0, name: 'Neutral' },
      { z: -50, name: 'Frustration' },
      { z: -100, name: 'Shadow' }
    ];
  }
  
  navigateToLayer(index) {
    const target = this.layers[index];
    
    // Smooth camera transition
    gsap.to(this.camera.position, {
      z: target.z,
      duration: 1.5,
      ease: "power2.inOut"
    });
    
    // Hide nodes outside current layer
    this.updateVisibility(target.z);
  }
}
```

**CSS Specifications**:
```css
/* packages/frontend/src/styles/union.css */
:root {
  --space-void: #0A0A0F;
  --thought-bright: #E8F4FF;
  --thought-neutral: #FFE4B8;
  --thought-dim: #4A3A3A;
  --thought-dark: #1A0808;
  --accent-connection: #00D4FF;
  --font-ui: 'IBM Plex Mono', monospace;
  --font-thought: 'Crimson Text', serif;
}

body {
  background: var(--space-void);
  color: var(--thought-bright);
  font-family: var(--font-ui);
  margin: 0;
  overflow: hidden;
}

.input-container {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
}

.obsession-input {
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--thought-bright);
  color: var(--thought-bright);
  font-family: var(--font-thought);
  font-size: 18px;
  padding: 10px;
  width: 600px;
  text-align: center;
}

/* No buttons, no chrome - data is the interface */
```

---

### AI Engineer - Intelligence Services

**Primary Responsibility**: Semantic analysis, radiance calculation, hub generation

**Build Tasks**:

1. **Radiance Analysis Service**
```javascript
// packages/backend/src/ai/RadianceAnalyzer.js
class RadianceAnalyzer {
  analyze(text) {
    const scores = {
      curiosity: this.detectCuriosity(text),
      observation: this.detectObservation(text),
      accusation: this.detectAccusation(text),
      hatred: this.detectHatred(text),
      assertion: this.detectAssertion(text)
    };
    
    return this.computeRadiance(scores);
  }
  
  detectCuriosity(text) {
    const patterns = [
      /\?$/,                    // Ends with question
      /^(why|how|what if)/i,    // Starts with question word
      /wonder/i,                 // Contains "wonder"
      /curious/i,               // Contains "curious"
    ];
    
    const questionWords = ['why', 'how', 'what', 'when', 'where', 'who'];
    const score = patterns.reduce((acc, pattern) => 
      pattern.test(text) ? acc + 0.2 : acc, 0
    );
    
    return Math.min(1, score);
  }
  
  detectAccusation(text) {
    const patterns = [
      /they always/i,
      /they never/i,
      /those people/i,
      /[group] are/i,
    ];
    
    const absoluteWords = ['always', 'never', 'all', 'none', 'every'];
    const hasAbsolutes = absoluteWords.some(word => 
      text.toLowerCase().includes(word)
    );
    
    return hasAbsolutes ? 0.7 : 0;
  }
  
  computeRadiance(scores) {
    // Weighted combination
    const radiance = 
      scores.curiosity * 1.0 +
      scores.observation * 0.7 +
      scores.assertion * -0.3 +
      scores.accusation * -0.6 +
      scores.hatred * -1.0;
    
    // Normalize to 0-1
    return Math.max(0, Math.min(1, (radiance + 1) / 2));
  }
}
```

2. **Duplicate Detection**
```javascript
// packages/backend/src/ai/DuplicateDetector.js
class DuplicateDetector {
  async checkDuplicate(text, embedding) {
    // Semantic similarity check
    const similar = await this.embeddingService.findSimilar(
      embedding, 
      0.92  // High threshold for duplicates
    );
    
    if (similar.length > 0) {
      // Return potential duplicate for user confirmation
      return {
        isDuplicate: true,
        original: similar[0],
        similarity: similar[0].similarity
      };
    }
    
    return { isDuplicate: false };
  }
}
```

3. **Hub Label Generation**
```javascript
// packages/backend/src/ai/HubLabeler.js
class HubLabeler {
  async generateLabel(nodes) {
    // Extract key terms using TF-IDF
    const terms = this.extractKeyTerms(nodes.map(n => n.text));
    
    // Check for named entities first
    const entities = this.extractEntities(nodes);
    if (entities.length > 0) {
      return entities[0]; // "Gaza", "Elon Musk", etc.
    }
    
    // Generate abstract label
    const commonTheme = this.findCommonTheme(terms);
    return this.simplifyToLabel(commonTheme);
  }
  
  extractEntities(nodes) {
    // Use NER to find people, places, events
    // Returns ["Gaza", "COVID", "Trump", etc.]
  }
  
  findCommonTheme(terms) {
    // Find conceptual overlap
    // Returns abstract concept that encompasses terms
  }
}
```

---

### Infrastructure Lead - Museum Installation

**Primary Responsibility**: Hardware setup, reliability, monitoring

**Build Tasks**:

1. **Electron Wrapper Configuration**
```javascript
// packages/electron/main.js
const { app, BrowserWindow } = require('electron');

function createWindow() {
  const win = new BrowserWindow({
    width: 1920,
    height: 1080,
    fullscreen: true,
    kiosk: true,  // Museum mode - no escape
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  
  win.loadURL('http://localhost:3000');
  
  // Auto-restart on crash
  win.webContents.on('crashed', () => {
    app.relaunch();
    app.exit(0);
  });
  
  // Hide cursor after 5 seconds of inactivity
  let cursorTimer;
  win.on('mousemove', () => {
    win.webContents.send('show-cursor');
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(() => {
      win.webContents.send('hide-cursor');
    }, 5000);
  });
}

// Auto-start on boot
app.setLoginItemSettings({
  openAtLogin: true,
  path: app.getPath('exe')
});
```

2. **Local Service Management**
```yaml
# docker-compose.yml
version: '3.8'

services:
  neo4j:
    image: neo4j:5-community
    ports:
      - "7474:7474"
      - "7687:7687"
    environment:
      - NEO4J_AUTH=neo4j/union2024
      - NEO4J_PLUGINS=["graph-data-science"]
    volumes:
      - ./data/neo4j:/data
      - ./backups:/backups
    restart: always
  
  backend:
    build: ./packages/backend
    ports:
      - "3001:3001"
    environment:
      - NEO4J_URI=bolt://neo4j:7687
      - NODE_ENV=production
    depends_on:
      - neo4j
    restart: always
  
  frontend:
    build: ./packages/frontend
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_API_URL=http://localhost:3001
    depends_on:
      - backend
    restart: always
```

3. **Monitoring & Admin Dashboard**
```javascript
// packages/backend/src/admin/dashboard.js
class AdminDashboard {
  constructor() {
    // Hidden route: /admin
    // Accessed via: Ctrl+Shift+A
  }
  
  getMetrics() {
    return {
      totalNodes: this.db.countNodes(),
      activeHubs: this.db.countHubs(),
      radianceDistribution: this.db.getRadianceHistogram(),
      recentFlags: this.db.getFlaggedContent(),
      performanceMetrics: {
        avgResponseTime: this.metrics.avgResponseTime,
        embedTime: this.metrics.avgEmbedTime,
        renderFPS: this.metrics.currentFPS
      }
    };
  }
  
  async cullFlagged(nodeIds) {
    // Bulk remove problematic content
    await this.db.deleteNodes(nodeIds);
    this.socketService.broadcast('nodes:removed', nodeIds);
  }
}
```

4. **Backup Strategy**
```bash
#!/bin/bash
# backup.sh - Run nightly via cron

# Export Neo4j database
docker exec union-neo4j neo4j-admin database dump neo4j --to-path=/backups

# Copy to USB if mounted
if [ -d "/media/union-backup" ]; then
  cp -r /backups/* /media/union-backup/
fi

# Rotate old backups (keep 7 days)
find /backups -name "*.dump" -mtime +7 -delete
```

---

### Security Engineer - Safety & Moderation

**Primary Responsibility**: Spam prevention, content monitoring, legal compliance

**Build Tasks**:

1. **Rate Limiting**
```javascript
// packages/backend/src/security/RateLimiter.js
class RateLimiter {
  constructor() {
    this.submissions = new Map(); // IP -> timestamp[]
    this.limits = {
      perMinute: 10,
      perHour: 50,
      burstSize: 3
    };
  }
  
  async checkLimit(ip) {
    const now = Date.now();
    const submissions = this.submissions.get(ip) || [];
    
    // Remove old entries
    const recentSubs = submissions.filter(t => 
      now - t < 3600000 // 1 hour
    );
    
    // Check limits
    const lastMinute = recentSubs.filter(t => 
      now - t < 60000
    );
    
    if (lastMinute.length >= this.limits.perMinute) {
      throw new Error('Rate limit exceeded');
    }
    
    // Update and allow
    recentSubs.push(now);
    this.submissions.set(ip, recentSubs);
    return true;
  }
}
```

2. **Pattern Detection**
```javascript
// packages/backend/src/security/PatternDetector.js
class PatternDetector {
  detectSpam(text) {
    const patterns = [
      /(.)\1{10,}/,           // Repeated characters (aaaaaaaaaa)
      /^[^a-zA-Z]*$/,        // No letters (keyboard mash)
      /(buy|sell|click)/i,   // Commercial spam
    ];
    
    return patterns.some(p => p.test(text));
  }
  
  async flagForReview(node) {
    await this.db.addFlag(node.id, 'auto-detected');
    
    // Add to admin queue but don't remove
    this.adminQueue.add({
      node,
      reason: 'Pattern match',
      timestamp: Date.now()
    });
  }
}
```

3. **Legal Compliance Layer**
```javascript
// packages/backend/src/security/Compliance.js
class ComplianceManager {
  constructor() {
    // Museum mode: More permissive
    // Online mode: Stricter rules
    this.mode = process.env.DEPLOYMENT_MODE || 'museum';
  }
  
  async checkContent(text) {
    if (this.mode === 'museum') {
      // Only filter extreme content
      return this.filterExtreme(text);
    } else {
      // Online: More careful
      return this.filterForPublic(text);
    }
  }
  
  filterExtreme(text) {
    // Only remove illegal content
    // Let everything else through (even hatred - it sinks)
    const illegal = this.detectIllegal(text);
    return !illegal;
  }
}
```

---

### UX Researcher - Testing & Analytics

**Primary Responsibility**: Usage patterns, confusion points, iteration guidance

**Build Tasks**:

1. **Analytics Collection**
```javascript
// packages/backend/src/analytics/Collector.js
class AnalyticsCollector {
  constructor() {
    this.events = [];
    this.sessions = new Map();
  }
  
  track(event) {
    this.events.push({
      type: event.type,
      data: event.data,
      timestamp: Date.now(),
      sessionId: event.sessionId
    });
    
    // Key metrics to track
    if (event.type === 'input:submitted') {
      this.trackInputPattern(event);
    } else if (event.type === 'node:explored') {
      this.trackExploration(event);
    }
  }
  
  trackInputPattern(event) {
    // Track: First input? Multiple inputs? 
    // Time between inputs?
    // Abandon rate?
  }
  
  trackExploration(event) {
    // Track: Do they explore after input?
    // How deep do they go?
    // Which layers do they visit?
  }
  
  generateReport() {
    return {
      totalSessions: this.sessions.size,
      avgInputsPerSession: this.calculateAvgInputs(),
      explorationRate: this.calculateExplorationRate(),
      confusionPoints: this.identifyConfusion(),
      popularHubs: this.getMostVisitedHubs()
    };
  }
}
```

2. **Confusion Detection**
```javascript
// packages/frontend/src/analytics/ConfusionTracker.js
class ConfusionTracker {
  detectConfusion() {
    const signals = {
      rapidClicking: this.detectRapidClicks(),
      hoveringWithoutAction: this.detectHoverStall(),
      repeatedSameAction: this.detectRepetition(),
      quickExit: this.detectBounce()
    };
    
    // If multiple signals, user might be confused
    const confusionScore = Object.values(signals)
      .filter(Boolean).length;
    
    if (confusionScore >= 2) {
      this.logConfusionPoint({
        location: this.getCurrentView(),
        signals,
        timestamp: Date.now()
      });
    }
  }
}
```

---

## Integration Timeline

### Week 1: Foundation
- Lead: Setup monorepo, core pipeline
- Backend: Neo4j schema, basic embeddings
- Frontend: Three.js scene, basic rendering
- Infra: Local environment setup

### Week 2: Core Features
- Lead: LOD system implementation
- Backend: Position calculation, similarity search
- Frontend: Input interface, node visualization
- AI: Radiance analyzer

### Week 3: Intelligence Layer
- Backend: Hub formation logic
- AI: Hub labeling, duplicate detection
- Frontend: Layer navigation
- Security: Rate limiting

### Week 4: Polish & Testing
- All: Integration testing
- Frontend: Animation polish
- UX: Analytics implementation
- Infra: Museum hardening

### Week 5: Installation
- Infra: Physical setup
- Security: Admin dashboard
- UX: Initial testing with users
- All: Bug fixes and optimization

### Week 6: Refinement
- Based on user testing
- Performance optimization
- Final adjustments

---

## Success Criteria

1. **Performance**: <3.5 second response time, 60fps rendering
2. **Scale**: Handles 10,000+ nodes smoothly
3. **Intelligence**: Meaningful clustering and hub formation
4. **Experience**: Users understand without instruction
5. **Reliability**: Runs 8+ hours without intervention
6. **Safety**: Inappropriate content naturally segregates

---

## MCP Integrations for Claude Code

Enable these servers for autonomous development:
- **Filesystem**: Full project access
- **Git**: Version control
- **PostgreSQL/SQLite**: Database operations
- **Brave Search**: Library documentation
- **Memory**: Track decisions and iterations

---

## Notes

This is Union Alpha 3.0 - A consciousness mapping experiment where humanity's obsessions organize themselves naturally in space. Build with the understanding that we're creating a mirror for collective thought, not another social platform.

The goal: Make visible what was always there but never seen.