# Union Platform - Claude Code Implementation Guide

## Project Overview

Union is a values-based community platform that helps users discover alignment, form groups, and engage in meaningful dialogue across differences. Think of it as "democratic astrology" - spatial positioning based on values rather than geography.

## Core Concept

Users string together values → See agreement percentages with others → Join existing groups or create new ones when their combination is novel → Engage in dialogue across difference while maintaining distinct perspectives.

## Phase 1: MVP Components (Implement in Order)

### 1. Values Assessment Engine

**Purpose:** Let users select and combine values to create their unique "value signature"

**Key Features:**

- Start with broad values (e.g., "justice" - 70% agreement)
- Add refinements to see agreement narrow (e.g., "+ restorative" - 45%)
- Real-time percentage feedback showing alignment with existing users
- Visual feedback as agreement "footprint" expands/contracts

**Technical Requirements:**

```javascript
// Data structure for values
{
  values: [
    { id: 'justice', label: 'Justice', baseAgreement: 0.70 },
    { id: 'sustainability', label: 'Sustainability', baseAgreement: 0.65 },
    // ... more base values
  ],
  refinements: [
    { id: 'restorative', appliesTo: ['justice'], impact: -0.25 },
    { id: 'punitive', appliesTo: ['justice'], impact: -0.30 },
    // ... more refinements
  ]
}
```

**UI Requirements:**

- Clickable value cards/tags
- Progressive disclosure (broad → specific)
- Live percentage counter
- Visual indicator of agreement radius

### 2. Agreement Calculator

**Purpose:** Calculate compatibility between users based on their value selections

**Core Algorithm:**

```javascript
function calculateAgreement(userA, userB) {
  // Compare value sets
  // Weight by priority/intensity
  // Consider refinements
  // Return percentage (0-100)
}
```

**Spatial Positioning:**

- X-axis: Primary value dimension
- Y-axis: Implementation approach
- Z-axis: Specificity level
- Color: Value category

### 3. Living Map Visualization

**Purpose:** Show users their position in the civic landscape

**Visualization Options:**

1. **Constellation View** (Recommended)
    
    - Nodes = users/groups
    - Distance = disagreement
    - Line brightness = co-occurrence
    - Node size = activity level
2. **Heat Map View**
    
    - Density of agreement
    - Color gradients for value territories
    - User as moving point

**Interaction Requirements:**

- Zoom/pan navigation
- Hover for details
- Click to explore groups
- Filter by value categories

### 4. Community Formation

**Purpose:** Enable groups to form around value combinations

**Formation Logic:**

```javascript
if (agreementWithExisting < 5%) {
  // Novel combination detected
  showOption("Create New Group");
} else if (agreementWithExisting > 70%) {
  showOption("Join Existing Group");
} else {
  showOption("Bridge These Communities");
}
```

**Group States:**

- Embryonic (needs 3+ founders)
- Active (ratified and operating)
- Federated (temporary alliance)
- Merged (became one)

### 5. Dialogue System

**Purpose:** Enable productive conversation across difference

**Courting Mechanism:**

- No direct "debate me" requests
- Both groups must signal openness
- When mutual interest aligns → dialogue opens

**Dialogue Outcomes:**

1. **Insoluble** - Differences mapped and understood
2. **Union** - Synthesis achieved
3. **Federation** - Temporary collaboration on shared values

## Implementation Strategy

### Week 1: Core Assessment

```
Day 1-2: Values selection UI with categories
Day 3-4: Real-time percentage calculation
Day 5-7: User position calculation and storage
```

### Week 2: Visualization

```
Day 8-9: Basic map rendering (start 2D, move to 3D later)
Day 10-11: User placement and navigation
Day 12-14: Group discovery interface
```

### Week 3: Social Features

```
Day 15-16: Group formation flow
Day 17-18: Basic member lists and profiles
Day 19-21: Simple discussion threads
```

### Week 4: Dialogue Mechanics

```
Day 22-23: Courting system
Day 24-25: Dialogue states
Day 26-28: Federation proposals
```

## Data Structure

### User Object

```javascript
{
  id: 'unique_id',
  values: {
    primary: ['justice', 'sustainability'],
    refinements: ['restorative', 'local'],
    intensity: { justice: 0.8, sustainability: 0.6 }
  },
  position: { x: 0.23, y: -0.45, z: 0.67 },
  agreementScores: {}, // cached calculations with other users
  groups: ['group_id_1', 'group_id_2'],
  bridgePoints: 0,
  engagementMode: 'representative' // or 'endorser'
}
```

### Group Object

```javascript
{
  id: 'unique_id',
  name: 'Restorative Justice Advocates',
  values: ['justice', 'restorative', 'community-led'],
  members: {
    representatives: ['user_id_1'],
    endorsers: ['user_id_2', 'user_id_3']
  },
  agreementThreshold: 0.65,
  dialogueStatus: {
    openTo: ['group_id_x'],
    activeWith: ['group_id_y']
  }
}
```

## Critical Success Factors

### For Initial Testing

1. **Make assessment feel like self-discovery, not a quiz**
2. **Show immediate value through map placement**
3. **Enable one meaningful connection in first session**
4. **Keep initial options limited (7-10 base values)**

### For Scaling

1. **Efficient agreement caching (don't recalculate everything)**
2. **Progressive data loading (nearby nodes first)**
3. **Optimistic UI updates (show action before server confirms)**
4. **Clear visual hierarchy (what's clickable/interactive)**

## Pre-Population Strategy

### Seed Data Sources

- Public voting records (officials' positions)
- Organization mission statements
- Petition signatures (anonymous/aggregated)
- Academic papers on policy positions
- Think tank publications

### Initial Content

```javascript
// Pre-populate with 100-200 synthetic users
// Place real organizations (Sierra Club, ACLU, etc.)
// Add local officials' voting positions
// Include major policy positions as reference points
```

## Key Interactions to Nail

### The "Aha" Moment

When user adds a specific refinement and watches their agreement percentage drop from 70% to 15%, suddenly understanding they've found their unique position

### The Bridge Moment

When user realizes they can gain influence by facilitating dialogue between two 40% agreement groups rather than just staying in their 90% agreement echo chamber

### The Federation Moment

When two groups with only 20% overlap successfully coordinate on that crucial shared value for real impact

## Technical Shortcuts for MVP

### Start Simple

- Use localStorage instead of database
- Use simple distance calculation instead of ML clustering
- Use static data instead of real-time updates
- Use 2D visualization before attempting 3D

### Progressive Enhancement

```javascript
// Version 1: Static positions
// Version 2: Animated transitions
// Version 3: Real-time updates
// Version 4: ML-powered suggestions
```

## File Structure

```
union/
├── index.html           # Main app
├── css/
│   └── styles.css      # Keep it simple initially
├── js/
│   ├── assessment.js   # Value selection logic
│   ├── calculator.js   # Agreement math
│   ├── visualizer.js   # Map rendering
│   ├── communities.js  # Group logic
│   └── dialogue.js     # Communication features
├── data/
│   ├── values.json     # Value definitions
│   ├── users.json      # Seed user data
│   └── groups.json     # Initial communities
└── assets/
    └── images/         # Icons, backgrounds
```

## Testing Checklist

### Core Flow

- [ ] User can select values and see percentages change
- [ ] User gets placed on map after assessment
- [ ] User can see nearby groups and users
- [ ] User can join high-agreement groups
- [ ] User can create group if combination is novel

### Engagement

- [ ] Toggle between endorser/representative works
- [ ] Notifications feel exciting, not burdensome
- [ ] Bridge building grants meaningful rewards
- [ ] Dialogue outcomes are clearly tracked

### Performance

- [ ] Map loads with 500+ nodes
- [ ] Agreement calculation under 100ms
- [ ] Smooth navigation at 60fps
- [ ] Works on mobile devices

## Remember

The goal is to make democracy feel like exploration and discovery, not bureaucracy and obligation. Every interaction should spark curiosity about where others stand and why.