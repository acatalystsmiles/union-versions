# Union Civic Platform - Implementation Reference

## 📋 Current Working Base

**Primary File**: `union-civic-platform-v3-2-0.html`
- **Status**: Working 3D visualization with mode switching
- **CDN Dependencies**: Three.js 0.140.0, TailwindCSS
- **Architecture**: Single HTML file with embedded JavaScript class

## 🎯 Implementation Goals (1-3 Priority Order)

### 1. Quick Wins - Add Interactivity to Current Prototype
### 2. Backend Infrastructure - Node.js + PostgreSQL
### 3. Specific Feature Focus - Congressional Data with Real ProPublica API

---

## 📊 Audit Findings - What Needs Fixing

### Missing Interactivity (Priority 1 - Quick Wins)
```javascript
// Current issues from audit:
- "Entity click detection" - MISSING
- "Entity hover tooltips" - MISSING  
- "Entity selection info panel updates" - MISSING
- "Party/type filtering" - MISSING
- "Search results display" - MISSING
```

### Data & Backend Issues (Priority 2 - Infrastructure)
```javascript
// Current limitations:
- "Using mock data instead of real APIs" - MISSING
- "User authentication system" - MISSING
- "User preference storage" - MISSING
- "Personal alignment calculation" - MISSING
- "ProPublica Congress API integration" - MISSING
```

---

## 🔧 PRIORITY 1: Quick Wins Implementation Details

### 1.1 Entity Click Detection System

**Current Code Location**: 
- File: `union-civic-platform-v3-2-0.html`
- Method: `onEntityClick()` exists but non-functional
- Lines: ~1050 (approximate)

**Required Implementation**:
```javascript
// Fix the raycasting system
onEntityClick(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    
    const entityMeshes = Array.from(this.entities.values());
    const intersects = raycaster.intersectObjects(entityMeshes);
    
    if (intersects.length > 0) {
        const clickedMesh = intersects[0].object;
        this.selectEntity(clickedMesh);
    }
}

selectEntity(entityMesh) {
    // Clear previous selection
    if (this.selectedEntity) {
        this.selectedEntity.material.emissive.setHex(0x000000);
    }
    
    // Highlight new selection
    this.selectedEntity = entityMesh;
    entityMesh.material.emissive.setHex(0x444444);
    
    // Update info panel with real data
    const entity = entityMesh.userData.entity;
    this.updateSelectionInfo(this.generateDetailedEntityInfo(entity));
}
```

### 1.2 Entity Hover Tooltips

**Current Code Location**: 
- Method: `onEntityHover()` exists but shows placeholder
- Tooltip element: `#tooltip` exists in DOM

**Required Implementation**:
```javascript
onEntityHover(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    
    const entityMeshes = Array.from(this.entities.values());
    const intersects = raycaster.intersectObjects(entityMeshes);
    
    const tooltip = document.getElementById('tooltip');
    
    if (intersects.length > 0) {
        const entity = intersects[0].object.userData.entity;
        tooltip.innerHTML = this.generateTooltipContent(entity);
        tooltip.style.left = event.clientX + 10 + 'px';
        tooltip.style.top = event.clientY + 10 + 'px';
        tooltip.style.display = 'block';
        
        // Change cursor
        this.renderer.domElement.style.cursor = 'pointer';
    } else {
        tooltip.style.display = 'none';
        this.renderer.domElement.style.cursor = 'default';
    }
}

generateTooltipContent(entity) {
    if (entity.chamber) {
        return `
            <div class="font-semibold">${entity.name}</div>
            <div class="text-sm text-slate-300">${entity.party} • ${entity.state}</div>
            <div class="text-sm text-slate-300">${entity.chamber}</div>
            ${entity.leadership ? `<div class="text-sm text-blue-300">${entity.leadership}</div>` : ''}
        `;
    } else if (entity.type) {
        return `
            <div class="font-semibold">${entity.name}</div>
            <div class="text-sm text-slate-300">${entity.type}</div>
            <div class="text-sm text-slate-300">${entity.members?.toLocaleString()} members</div>
        `;
    } else if (entity.platform) {
        return `
            <div class="font-semibold">${entity.name}</div>
            <div class="text-sm text-slate-300">${entity.platform}</div>
            <div class="text-sm text-green-300">${entity.signatures?.toLocaleString()} signatures</div>
        `;
    }
    return `<div class="font-semibold">${entity.name || 'Unknown Entity'}</div>`;
}
```

### 1.3 Working Party/Type Filters

**Current Code Location**:
- Method: `filterEntities()` exists but incomplete
- Controls: `select.control-select` elements exist

**Required Implementation**:
```javascript
// Fix the filter system in updateModeControls
updateModeControls(mode) {
    // ... existing code ...
    
    // Add working event listeners
    setTimeout(() => {
        const viewFilter = document.getElementById('viewFilter');
        if (viewFilter) {
            viewFilter.addEventListener('change', (e) => {
                this.filterEntities('party', e.target.value);
            });
        }
        
        const connectionThreshold = document.getElementById('connectionThreshold');
        if (connectionThreshold) {
            connectionThreshold.addEventListener('input', (e) => {
                this.updateConnectionVisibility(parseFloat(e.target.value));
            });
        }
    }, 100);
}

filterEntities(filterType, value) {
    this.entities.forEach((mesh, id) => {
        const entity = mesh.userData.entity;
        let visible = true;
        
        if (value !== 'all') {
            if (filterType === 'party') {
                if (value === 'democratic') visible = entity.party === 'Democratic';
                else if (value === 'republican') visible = entity.party === 'Republican';  
                else if (value === 'independent') visible = entity.party === 'Independent' || !entity.party;
            } else if (filterType === 'type') {
                visible = entity.type?.toLowerCase() === value.toLowerCase();
            }
        }
        
        mesh.visible = visible;
    });
    
    // Update connections visibility
    this.connections.forEach(connection => {
        const startVisible = this.entities.get(connection.userData.startId)?.visible;
        const endVisible = this.entities.get(connection.userData.endId)?.visible;
        connection.visible = startVisible && endVisible;
    });
    
    console.log(`Filtered entities by ${filterType}: ${value}`);
}
```

### 1.4 Functional Search System

**Current Code Location**:
- Input: `#globalSearch` exists
- Method: `performSearch()` exists but placeholder

**Required Implementation**:
```javascript
performSearch(query) {
    if (!query.trim()) {
        this.clearSearchHighlights();
        this.updateSelectionInfo("Enter a search term to find representatives, organizations, or campaigns.");
        return;
    }
    
    const results = this.searchEntities(query);
    this.displaySearchResults(query, results);
    this.highlightSearchResults(results);
}

searchEntities(query) {
    const results = [];
    const searchTerms = query.toLowerCase().split(' ');
    
    this.entities.forEach((mesh, id) => {
        const entity = mesh.userData.entity;
        if (!entity.name) return;
        
        const searchableText = [
            entity.name,
            entity.party,
            entity.state,
            entity.type,
            entity.office,
            entity.platform,
            ...(entity.committees || [])
        ].filter(Boolean).join(' ').toLowerCase();
        
        const matches = searchTerms.some(term => 
            searchableText.includes(term)
        );
        
        if (matches) {
            // Calculate relevance score
            const nameMatch = entity.name.toLowerCase().includes(query.toLowerCase());
            const score = nameMatch ? 10 : 1;
            
            results.push({ 
                entity, 
                mesh, 
                score,
                mode: mesh.userData.mode
            });
        }
    });
    
    // Sort by relevance
    return results.sort((a, b) => b.score - a.score).slice(0, 10);
}

displaySearchResults(query, results) {
    if (results.length === 0) {
        this.updateSelectionInfo(`No results found for "${query}"`);
        return;
    }
    
    let html = `
        <div class="mb-3">
            <strong>Search Results for "${query}"</strong>
            <span class="text-sm text-slate-400 ml-2">(${results.length} found)</span>
        </div>
    `;
    
    results.forEach((result, index) => {
        const entity = result.entity;
        html += `
            <div class="mb-2 p-3 bg-slate-800 rounded cursor-pointer hover:bg-slate-700" 
                 onclick="platform.focusOnEntity('${result.mesh.userData.id}')">
                <div class="font-semibold text-blue-300">${entity.name}</div>
                <div class="text-sm text-slate-400">
                    ${entity.party || entity.type || entity.platform || 'Unknown'} • 
                    ${result.mode} mode
                </div>
                ${entity.state ? `<div class="text-xs text-slate-500">State: ${entity.state}</div>` : ''}
            </div>
        `;
    });
    
    this.updateSelectionInfo(html);
}

focusOnEntity(entityId) {
    const entityMesh = this.entities.get(entityId);
    if (entityMesh) {
        // Switch to correct mode if needed
        const requiredMode = entityMesh.userData.mode;
        if (requiredMode !== this.currentMode) {
            this.switchMode(requiredMode);
            setTimeout(() => this.focusOnSpecificEntity(entityId), 500);
        } else {
            this.focusOnSpecificEntity(entityId);
        }
    }
}

focusOnSpecificEntity(entityId) {
    const entityMesh = this.entities.get(entityId);
    if (!entityMesh) return;
    
    // Select the entity
    this.selectEntity(entityMesh);
    
    // Focus camera on entity
    const targetPosition = entityMesh.position.clone();
    targetPosition.add(new THREE.Vector3(20, 20, 20));
    
    // Animate camera to position
    this.animateCameraTo(targetPosition, entityMesh.position);
}
```

### 1.5 Local Preference Storage

**Required Implementation**:
```javascript
// Add to class constructor
constructor() {
    // ... existing code ...
    this.userPreferences = this.loadUserPreferences();
}

loadUserPreferences() {
    try {
        const saved = localStorage.getItem('unionCivicPreferences');
        return saved ? JSON.parse(saved) : {
            favoriteEntities: [],
            hiddenTypes: [],
            defaultMode: 'congress',
            alignmentValues: null,
            searchHistory: []
        };
    } catch (error) {
        console.error('Error loading preferences:', error);
        return {};
    }
}

saveUserPreferences() {
    try {
        localStorage.setItem('unionCivicPreferences', JSON.stringify(this.userPreferences));
        console.log('✅ User preferences saved');
    } catch (error) {
        console.error('Error saving preferences:', error);
    }
}

addToFavorites(entityId) {
    if (!this.userPreferences.favoriteEntities.includes(entityId)) {
        this.userPreferences.favoriteEntities.push(entityId);
        this.saveUserPreferences();
        console.log(`Added ${entityId} to favorites`);
    }
}
```

---

## 🏗️ PRIORITY 2: Backend Infrastructure Details

### 2.1 Technology Stack Decision

**Recommended**: Node.js + Express + PostgreSQL
**Alternative**: Python + FastAPI + PostgreSQL

**Why Node.js**:
- JavaScript consistency with frontend
- Great ecosystem for API integration
- Fast development for prototypes
- Easy deployment options

### 2.2 Project Structure
```
union-platform-backend/
├── src/
│   ├── controllers/        # API route handlers
│   ├── services/          # Business logic
│   ├── models/            # Database models
│   ├── middleware/        # Authentication, validation
│   ├── config/            # Database, API keys
│   └── utils/             # Helper functions
├── migrations/            # Database schema changes
├── tests/                 # Unit and integration tests
├── package.json
└── docker-compose.yml     # Local development setup
```

### 2.3 Core API Endpoints Needed
```javascript
// Authentication
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/user

// Congressional Data
GET  /api/congress/members
GET  /api/congress/members/:id
GET  /api/congress/members/:id/votes
POST /api/congress/members/:id/positions

// User Features
GET  /api/user/preferences
PUT  /api/user/preferences
GET  /api/user/alignment
POST /api/user/alignment/calculate

// Search
GET  /api/search?q=:query&mode=:mode&limit=:limit

// External Data
GET  /api/external/propublica/sync
GET  /api/external/campaigns/sync
```

### 2.4 Database Schema
```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    preferences JSONB DEFAULT '{}',
    alignment_values FLOAT[3],
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Congressional members
CREATE TABLE congress_members (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    party VARCHAR(50),
    chamber VARCHAR(20),
    state VARCHAR(2),
    district VARCHAR(10),
    position FLOAT[3],
    leadership_role VARCHAR(255),
    committees TEXT[],
    voting_record JSONB DEFAULT '{}',
    last_updated TIMESTAMP DEFAULT NOW()
);

-- User favorites
CREATE TABLE user_favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    entity_id VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, entity_id)
);

-- Search history
CREATE TABLE user_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    results_count INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🎯 PRIORITY 3: ProPublica API Integration Details

### 3.1 API Key Setup
- Register at: https://www.propublica.org/datastore/api/propublica-congress-api
- Free tier: 5000 requests per day
- Required headers: `X-API-Key: YOUR_KEY_HERE`

### 3.2 Key Endpoints for Integration
```javascript
// Get all members of current Congress
GET https://api.propublica.org/congress/v1/117/both/members.json

// Get member details and recent votes  
GET https://api.propublica.org/congress/v1/members/{member-id}.json

// Get recent votes by member
GET https://api.propublica.org/congress/v1/members/{member-id}/votes.json

// Get specific vote details
GET https://api.propublica.org/congress/v1/117/both/sessions/2/votes/{vote-number}.json
```

### 3.3 Data Processing Pipeline
```javascript
class ProPublicaService {
    async fetchAndProcessMembers() {
        const members = await this.fetchAllMembers();
        
        for (const member of members) {
            // Get detailed voting record
            const votes = await this.fetchMemberVotes(member.id);
            
            // Calculate position based on votes
            const position = this.calculatePoliticalPosition(votes);
            
            // Store in database
            await this.storeMember(member, position, votes);
        }
    }
    
    calculatePoliticalPosition(votes) {
        let economic = 0, social = 0, institutional = 0;
        let totalVotes = 0;
        
        votes.forEach(vote => {
            const billCategory = this.categorizeBill(vote.bill);
            const voteValue = vote.position === 'Yes' ? 1 : -1;
            
            switch(billCategory) {
                case 'economic':
                    economic += this.isProgressiveVote(vote) ? -voteValue : voteValue;
                    break;
                case 'social':
                    social += this.isLibertarianVote(vote) ? voteValue : -voteValue;
                    break;
                case 'institutional':
                    institutional += this.isReformVote(vote) ? -voteValue : voteValue;
                    break;
            }
            totalVotes++;
        });
        
        return [
            Math.max(-1, Math.min(1, economic / totalVotes)),
            Math.max(-1, Math.min(1, social / totalVotes)),
            Math.max(-1, Math.min(1, institutional / totalVotes))
        ];
    }
}
```

---

## 📁 File References

### Current Working Files
- **Primary**: `union-civic-platform-v3-2-0.html` (Latest working version)
- **Backup**: `union-civic-platform-v3-1-1.html` (Simplified debug version)
- **Test**: `union-civic-platform-test.html` (Diagnostic tool)

### Generated Files
- **Audit**: `platform-audit-results.json` (Playwright test results)
- **Documentation**: `ACTION_PLAN.md` (Comprehensive strategy)
- **Version Control**: `VERSION_CONTROL.md` (Change tracking)

### Data References
- **Congressional Mock Data**: 200 members with realistic positions
- **Organization Mock Data**: 8 major organizations with influence scores
- **Campaign Mock Data**: 4 active campaigns with momentum tracking

---

## 🔗 External API Keys Needed

### For Priority 3 Implementation
1. **ProPublica Congress API**: Free, register at propublica.org
2. **Change.org API**: Contact for access (may require approval)
3. **Reddit API**: Free, register at reddit.com/dev
4. **OpenStates API**: Free for non-commercial, openstates.org

### For Future Enhancements
1. **Google Civics API**: Free tier available
2. **Ballotpedia API**: Paid service
3. **VoteSmart API**: Free for non-commercial

---

## 🚀 Implementation Order Summary

1. **PRIORITY 1** (Quick Wins - Current File Enhancement)
   - Fix entity clicking and tooltips
   - Implement working filters
   - Add functional search
   - Local preference storage

2. **PRIORITY 2** (Backend Infrastructure)
   - Node.js + Express setup
   - PostgreSQL database
   - User authentication
   - API structure

3. **PRIORITY 3** (Real Data Integration)
   - ProPublica API connection
   - Position calculation engine
   - Data processing pipeline
   - Real-time updates

**Success Metrics**:
- Priority 1: Interactive entities, working search/filters
- Priority 2: User accounts, data persistence
- Priority 3: Live Congressional data, accurate positions

This reference provides everything needed for systematic implementation of the Union Civic Platform evolution from prototype to production system.