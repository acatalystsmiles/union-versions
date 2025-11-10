# Union Platform - Power Mapping & Coalition Intelligence Integration Plan

## Executive Summary

This document outlines the integration of advanced power mapping, coalition cartography, and strategic intelligence features into the existing Union platform. These features transform Union from a passive civic map into an active democratic organizing tool by visualizing power flows, identifying coalition opportunities, and providing strategic intelligence for bridge-building.

## Integration Overview

### Existing Foundation (What You Have)

- 3D spatial visualization with 3000+ users
- Congressional positions from voting records
- Values assessment and user positioning
- Basic agreement calculations
- Community formation mechanics
- Backend data pipeline

### New Capabilities (What We're Adding)

1. **Power Flow Visualization** - Money, lobbying, media attention
2. **Coalition Cartography** - Strategic alliance detection
3. **Disagreement Topology** - Terrain mapping between positions
4. **Emotional Climate Mapping** - Sentiment and energy analysis
5. **Representation Shadows** - Gaps between citizens and power

## Architecture Integration

### Data Layer Enhancement

```javascript
// Extend existing user/entity structure
{
  entity: {
    // Existing fields
    id, type, name, position, values,
    
    // New power metrics
    power: {
      financial: {
        total_raised: 0,
        small_donors: 0,
        large_donors: 0,
        pac_money: 0,
        independence_score: 0
      },
      influence: {
        media_mentions: 0,
        social_reach: 0,
        lobbying_received: 0,
        committee_power: 0
      },
      representation: {
        constituents: 0,
        actual_alignment: 0,
        representation_gap: 0
      }
    },
    
    // New relationship metrics
    topology: {
      bridges_to: [], // Easier connections
      cliffs_from: [], // Fundamental breaks
      valleys_near: [] // Potential bridges
    },
    
    // New emotional metrics
    climate: {
      sentiment: 0, // -1 to 1
      energy: 0, // 0 to 1
      volatility: 0, // 0 to 1
      last_updated: timestamp
    }
  }
}
```

### Database Schema Additions

```sql
-- New tables to add to existing schema

-- Power flow tracking
CREATE TABLE power_flows (
  id UUID PRIMARY KEY,
  source_id UUID REFERENCES entities(id),
  target_id UUID REFERENCES entities(id),
  flow_type VARCHAR(50), -- 'donation', 'lobbying', 'media'
  amount DECIMAL,
  date DATE,
  metadata JSONB
);

-- Coalition opportunities
CREATE TABLE coalition_opportunities (
  id UUID PRIMARY KEY,
  member_ids UUID[],
  shared_values JSONB,
  combined_power DECIMAL,
  viability_score FLOAT,
  suggested_strategy TEXT,
  discovered_at TIMESTAMP
);

-- Topology relationships
CREATE TABLE topology_map (
  entity_a UUID REFERENCES entities(id),
  entity_b UUID REFERENCES entities(id),
  topology_type VARCHAR(50), -- 'cliff', 'valley', 'ridge'
  bridgeability FLOAT,
  path_metadata JSONB,
  PRIMARY KEY (entity_a, entity_b)
);

-- Emotional climate tracking
CREATE TABLE emotional_climate (
  id UUID PRIMARY KEY,
  entity_id UUID REFERENCES entities(id),
  timestamp TIMESTAMP,
  sentiment FLOAT,
  energy FLOAT,
  volatility FLOAT,
  source_data JSONB
);
```

## Implementation Phases

### Phase 1: Power Flow Foundation (Week 1-2)

#### 1.1 Campaign Finance Integration

```javascript
// OpenSecrets.org API Integration
class CampaignFinanceCollector {
  async collectFinanceData(entityId) {
    // Fetch from OpenSecrets API
    const donations = await openSecrets.getCandidateSummary(entityId);
    const donors = await openSecrets.getDonors(entityId);
    const industries = await openSecrets.getIndustries(entityId);
    
    // Process into power metrics
    return {
      total_raised: donations.total,
      small_donor_percentage: donations.small_donors / donations.total,
      top_industries: industries.slice(0, 5),
      independence_score: calculateIndependence(donations)
    };
  }
}

// FEC Bulk Data Processing
class FECDataProcessor {
  async processBulkData() {
    // Download FEC bulk data files
    // Parse contribution records
    // Build donor networks
    // Calculate flow patterns
  }
}
```

#### 1.2 Visualization Components

```javascript
// Three.js components for power visualization
class PowerFlowRenderer {
  renderFinancialFlows(scene, flows) {
    // Animated pipes between donors and recipients
    // Thickness = amount
    // Color = source type
    // Pulsing = recency
  }
  
  renderLobbyingPressure(scene, lobbying) {
    // Particle clouds around targets
    // Density = spending amount
    // Color = industry
  }
  
  renderMediaSpotlights(scene, coverage) {
    // Cone lights on high-coverage entities
    // Intensity = coverage volume
    // Color = sentiment
  }
}
```

### Phase 2: Coalition Intelligence (Week 3-4)

#### 2.1 Coalition Detection Algorithm

```javascript
class CoalitionDetector {
  findViableCoalitions(entities, issues) {
    const coalitions = [];
    
    // For each issue
    for (let issue of issues) {
      // Find entities with compatible positions
      const aligned = entities.filter(e => 
        e.values[issue] > 0.6
      );
      
      // Calculate combined power
      const combinedPower = aligned.reduce((sum, e) => 
        sum + e.power.financial.total_raised + 
        e.power.influence.media_mentions, 0
      );
      
      // Assess bridgeability
      const topology = this.calculateTopology(aligned);
      
      // Score viability
      const viability = this.scoreCoalition(
        aligned, 
        combinedPower, 
        topology
      );
      
      if (viability > 0.7) {
        coalitions.push({
          members: aligned,
          issue: issue,
          power: combinedPower,
          viability: viability,
          strategy: this.suggestStrategy(aligned, issue)
        });
      }
    }
    
    return coalitions;
  }
}
```

#### 2.2 Strategic Recommendations

```javascript
class StrategyEngine {
  recommendBridgeBuilding(userPosition, coalitions) {
    // Find coalitions user could bridge
    const bridgeOpportunities = coalitions.filter(c => {
      const alignment = calculateAlignment(userPosition, c.center);
      return alignment > 0.4 && alignment < 0.7;
    });
    
    // Rank by impact potential
    return bridgeOpportunities.sort((a, b) => 
      (a.power * a.gap_size) - (b.power * b.gap_size)
    );
  }
  
  suggestMessaging(coalition) {
    // Analyze shared values
    // Find common language
    // Avoid trigger words
    // Return messaging framework
  }
}
```

### Phase 3: Disagreement Topology (Week 5)

#### 3.1 Topology Calculation

```javascript
class TopologyMapper {
  calculateTopology(entityA, entityB) {
    const valueDiff = this.compareValues(entityA.values, entityB.values);
    const approachDiff = this.compareApproaches(entityA, entityB);
    
    // Classify disagreement type
    if (valueDiff.fundamental && approachDiff.opposite) {
      return {
        type: 'cliff',
        bridgeability: 0.1,
        strategy: 'Requires intermediary'
      };
    } else if (valueDiff.minor && approachDiff.similar) {
      return {
        type: 'valley', 
        bridgeability: 0.8,
        strategy: 'Direct dialogue possible'
      };
    } else if (valueDiff.shared_base && approachDiff.divergent) {
      return {
        type: 'ridge',
        bridgeability: 0.5,
        strategy: 'Focus on shared foundation'
      };
    }
  }
  
  findBridgePaths(topology) {
    // Pathfinding through political terrain
    // Avoid cliffs
    // Follow valleys
    // Use ridges as bridges
  }
}
```

#### 3.2 Terrain Visualization

```javascript
class TerrainRenderer {
  renderTopology(scene, topologyMap) {
    // Height map between positions
    // Valleys as depressions
    // Cliffs as walls
    // Ridges as elevated paths
    // Color by bridgeability
  }
  
  animatePathfinding(scene, start, end, topology) {
    // Show optimal path through terrain
    // Highlight bridge points
    // Show alternative routes
  }
}
```

### Phase 4: Emotional Climate (Week 6)

#### 4.1 Sentiment Analysis Pipeline

```javascript
class EmotionalClimateAnalyzer {
  async analyzeClimate(entity) {
    // Collect recent discourse
    const tweets = await twitter.getRecentMentions(entity);
    const reddit = await reddit.getDiscussions(entity);
    const news = await mediaCloud.getCoverage(entity);
    
    // Sentiment analysis
    const sentiment = await nlp.analyzeSentiment([
      ...tweets, ...reddit, ...news
    ]);
    
    // Energy level (engagement rate)
    const energy = this.calculateEnergy(tweets, reddit);
    
    // Volatility (sentiment variance)
    const volatility = this.calculateVolatility(sentiment);
    
    return {
      sentiment: sentiment.average,
      energy: energy,
      volatility: volatility,
      trending: this.detectTrends(sentiment)
    };
  }
}
```

#### 4.2 Climate Visualization

```javascript
class ClimateRenderer {
  renderEmotionalWeather(scene, climateData) {
    // Weather effects overlay
    // Storm clouds for high volatility
    // Heat waves for high energy
    // Fog for confusion/uncertainty
    // Clear skies for consensus
  }
  
  renderEmotionalFlow(scene, flows) {
    // Emotion contagion paths
    // Viral outrage spread
    // Empathy bridges
    // Trust networks
  }
}
```

### Phase 5: Representation Analysis (Week 7)

#### 5.1 Gap Detection

```javascript
class RepresentationAnalyzer {
  findRepresentationGaps(citizens, representatives) {
    const gaps = [];
    
    // Cluster citizens
    const citizenClusters = this.clusterByValues(citizens);
    
    for (let cluster of citizenClusters) {
      // Find nearest representative
      const nearest = this.findNearest(cluster.center, representatives);
      const distance = this.calculateDistance(cluster.center, nearest);
      
      if (distance > 0.3) {
        gaps.push({
          position: cluster.center,
          citizens: cluster.size,
          nearest_rep: nearest,
          distance: distance,
          organizing_potential: this.assessPotential(cluster)
        });
      }
    }
    
    return gaps;
  }
}
```

#### 5.2 Shadow Visualization

```javascript
class ShadowRenderer {
  renderRepresentationShadows(scene, gaps) {
    // Dark zones where citizens lack representation
    // Brightness = representation quality
    // Size = number of unrepresented
    // Color = primary values of gap
  }
  
  renderOrganizingPotential(scene, gaps) {
    // Highlight high-potential gaps
    // Show resources needed
    // Suggest coalition partners
    // Display pathway to power
  }
}
```

## API Integration Points

### Required External APIs

```yaml
apis:
  financial:
    - name: OpenSecrets.org
      endpoint: https://www.opensecrets.org/api
      auth: API_KEY
      rate_limit: 200/day
      data: Campaign finance
    
    - name: FEC API
      endpoint: https://api.open.fec.gov/v1
      auth: API_KEY
      rate_limit: 1000/hour
      data: Federal campaign finance
  
  media:
    - name: MediaCloud
      endpoint: https://api.mediacloud.org/
      auth: API_KEY
      rate_limit: Academic access
      data: News coverage analysis
    
    - name: Google Trends
      endpoint: Pytrends library
      auth: None
      rate_limit: Unofficial
      data: Search interest
  
  social:
    - name: Twitter Academic
      endpoint: https://api.twitter.com/2
      auth: Bearer token
      rate_limit: 10M tweets/month
      data: Political discourse
    
    - name: Reddit
      endpoint: PRAW library
      auth: OAuth
      rate_limit: 60 requests/minute
      data: Community discussions
  
  government:
    - name: ProPublica Congress
      endpoint: https://projects.propublica.org/api-docs/congress-api/
      auth: API_KEY
      rate_limit: 5000/day
      data: Voting records, bills
    
    - name: GovTrack
      endpoint: https://www.govtrack.us/api/v2/
      auth: None
      rate_limit: Reasonable use
      data: Legislative data
```

### Data Update Schedule

```javascript
const updateSchedule = {
  financial: 'daily',      // New donations daily
  voting: 'immediate',     // As votes happen
  media: 'hourly',        // Media cycles quickly
  sentiment: '4_hourly',  // Emotional climate shifts
  topology: 'weekly',     // Relationships evolve slowly
  coalitions: 'daily'     // Opportunities emerge daily
};
```

## Performance Optimization

### Caching Strategy

```javascript
const cacheStrategy = {
  // Client-side (IndexedDB)
  client: {
    topology: '7_days',      // Rarely changes
    financial: '24_hours',   // Daily updates
    positions: '1_hour',     // May shift with news
    emotional: '15_minutes'  // Volatile
  },
  
  // Server-side (Redis)
  server: {
    api_responses: '1_hour',
    calculations: '6_hours',
    ml_predictions: '24_hours'
  },
  
  // CDN (Cloudflare)
  cdn: {
    static_maps: '7_days',
    historical_data: '30_days'
  }
};
```

### Scaling Considerations

```javascript
// Handle increasing load
const scalingPlan = {
  initial: '1000 users',
  phase1: '10,000 users',
  phase2: '100,000 users',
  
  strategies: {
    database: 'Horizontal sharding by geography',
    compute: 'Auto-scaling container clusters',
    websocket: 'Multiple socket servers with Redis pub/sub',
    ml_processing: 'Queue-based with worker pools'
  }
};
```

## User Interface Integration

### New UI Components

```javascript
// Coalition Builder Interface
const CoalitionBuilder = {
  components: [
    'AllianceSelector',      // Drag to select potential allies
    'PowerCalculator',       // Show combined resources
    'ViabilityScore',       // Real-time coalition strength
    'StrategyAdvisor',      // Suggested messaging and tactics
    'LaunchButton'          // Activate coalition
  ]
};

// Power Dashboard
const PowerDashboard = {
  views: [
    'FinancialFlows',      // Money movement visualization
    'MediaAttention',      // Coverage heat map
    'LobbyingPressure',   // Influence clouds
    'GrassrootsPower'     // People-powered nodes
  ]
};

// Bridge Builder Toolkit
const BridgeToolkit = {
  tools: [
    'TopologyScanner',    // Find bridgeable disagreements
    'EmotionMonitor',     // Check climate before engaging
    'PathFinder',         // Optimal route between positions
    'TranslatorAI'        // Convert language between groups
  ]
};
```

## Success Metrics

### Technical Metrics

- Power flow data coverage: >90% of federal officials
- Coalition detection accuracy: >75% viable
- Topology calculation speed: <100ms
- Emotional analysis latency: <5 seconds
- Update freshness: Within 1 hour of source

### User Engagement Metrics

- Coalition formation rate: 5+ per day
- Bridge building attempts: 20+ per day
- Power path navigation: 40% of users
- Strategic recommendation adoption: 30%
- Return rate after using power tools: 60%

### Democratic Impact Metrics

- Successful coalitions launched: Track real-world impact
- Representation gaps filled: New candidates/movements
- Cross-partisan bridges built: Measured dialogues
- Policy influence: Track bill outcomes
- Civic engagement increase: Voting, organizing, activism

## Risk Mitigation

### Data Risks

- API rate limit management with fallbacks
- Data source redundancy (multiple providers)
- Graceful degradation if sources unavailable
- Clear data attribution and sourcing
- Regular accuracy audits

### Privacy Risks

- No personal data without consent
- Aggregate individual donors for privacy
- Allow opt-out for public figures
- Transparent data use policies
- GDPR/CCPA compliance

### Political Risks

- Balanced data sources across spectrum
- Transparent methodology documentation
- Community oversight board
- Regular bias audits
- Clear "this is descriptive, not prescriptive" messaging

## Testing Strategy

### Integration Testing

```javascript
describe('Power Mapping Integration', () => {
  test('Financial flows render correctly', async () => {
    const flows = await getFinancialFlows();
    const scene = renderPowerFlows(flows);
    expect(scene.children).toHaveLength(flows.length);
  });
  
  test('Coalition detection finds viable alliances', async () => {
    const entities = await getTestEntities();
    const coalitions = detectCoalitions(entities);
    expect(coalitions[0].viability).toBeGreaterThan(0.7);
  });
  
  test('Topology calculation is symmetric', () => {
    const topology_ab = calculateTopology(a, b);
    const topology_ba = calculateTopology(b, a);
    expect(topology_ab.bridgeability).toEqual(topology_ba.bridgeability);
  });
});
```

### User Testing Scenarios

1. Find and build a coalition around climate action
2. Navigate from position A to B using bridge paths
3. Identify representation gap in user's area
4. Track power flows to user's representative
5. Use emotional climate to time engagement

## Launch Sequence

### Soft Launch (Week 8)

- 100 beta users
- Financial flows only
- Basic coalition detection
- Monitor performance and accuracy

### Feature Rollout (Week 9-10)

- Add topology mapping
- Enable emotional climate
- Activate bridge building tools
- Expand to 1000 users

### Public Launch (Week 11-12)

- Full feature set active
- Marketing campaign: "See the Hidden Architecture of Democracy"
- Media partnerships for data visualization
- Academic partnerships for research

## Maintenance & Evolution

### Regular Updates

- Daily: Financial data, media coverage
- Weekly: Topology recalculation, coalition opportunities
- Monthly: Algorithm improvements, new data sources
- Quarterly: Major feature additions

### Community Feedback Loop

- User-reported coalition successes
- Crowd-sourced topology validation
- Community-contributed strategies
- Open-source analysis tools

## Conclusion

This integration plan transforms Union from a static map into a dynamic intelligence platform for democratic organizing. By combining power flow visualization, coalition detection, topology mapping, and emotional climate analysis, users gain unprecedented insight into the mechanics of democratic change and concrete tools for building political power.

The key is starting with financial flows (most concrete and impactful) then layering on increasingly sophisticated intelligence tools. Each phase builds on the previous, creating a compound effect that makes Union indispensable for serious democratic organizing.