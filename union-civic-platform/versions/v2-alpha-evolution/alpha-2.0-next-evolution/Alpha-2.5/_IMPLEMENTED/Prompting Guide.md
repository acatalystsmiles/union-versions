# Union Civic Platform: Comprehensive Prompting Guide

## **🎯 Overview & Context**

This guide provides thorough prompting strategies for working with Claude Code on the Union Civic Platform - a sophisticated 3D visualization tool for civic engagement and congressional data analysis.

## **📋 Project Context & Architecture**

### **Project Structure**
```
Union Civic Platform/
├── Frontend: Interactive 3D visualization (Three.js + WebGL)
├── Backend: Node.js API with PostgreSQL database  
├── Data Sources: ProPublica Congress API, campaign finance, voting records
├── Specialized Dashboards: Campaign finance, social sentiment, performance
├── Testing: Comprehensive Playwright test suite
└── Documentation: Technical specs, scaling plans, UX strategy
```

### **Key Technologies**
- **3D Engine**: Three.js with WebGL for congressional relationship visualization
- **Backend**: Node.js/Express with PostgreSQL database
- **APIs**: ProPublica Congress API, custom search/analytics endpoints
- **Testing**: Playwright for cross-browser functionality testing
- **Data**: Real congressional members, voting records, committee data

## **🎨 Effective Prompting Strategies**

### **1. Technical Implementation Prompts**

#### **Feature Development Pattern**
```
Structure: Context + Specific Goal + Technical Constraints + Success Criteria

Example:
"The Union platform currently displays congressional members in 3D space using Three.js. 
I need to implement meaningful spatial positioning where:
- X-axis represents economic ideology (left/right)
- Y-axis represents social positions (conservative/progressive)  
- Z-axis represents federalism stance (states rights/federal power)

Technical constraints:
- Must work with existing Three.js scene setup
- Should use real congressional voting data from our API
- Performance target: 60fps with 500+ members visible

Success criteria:
- Positions reflect actual political relationships
- Users can immediately understand spatial meaning
- Smooth transitions between different layout modes"
```

#### **API Integration Pattern**
```
Structure: Current State + Integration Goal + Data Format + Error Handling

Example:
"Our dashboard currently uses mock data for sentiment analysis. I need to integrate 
with our congressional API at http://localhost:3001/api/congress/members.

Current state: Static sentiment data in dashboard
Integration goal: Real-time sentiment based on actual congressional members
Data format: API returns {success: boolean, members: [{id, name, party, state}]}
Error handling: Graceful fallback to demo data if API unavailable

Please update the loadCongressionalData() function to fetch real data and generate 
realistic sentiment profiles based on member characteristics."
```

### **2. User Experience Enhancement Prompts**

#### **UX Improvement Pattern**
```
Structure: User Problem + Current Experience + Desired Experience + Implementation Approach

Example:
"Users report feeling lost when first opening the 3D visualization.

Current experience:
- User sees abstract 3D dots floating in space
- No guidance on navigation or meaning
- Overwhelming amount of information at once

Desired experience:
- Clear onboarding with 2-minute guided tour
- Preset views like 'Political Spectrum' and 'Power Networks'
- Progressive information disclosure (basic → detailed → expert)

Implementation approach: Add onboarding flow with Three.js camera animations 
and contextual help tooltips. Please create the guided tour system."
```

#### **Accessibility Enhancement Pattern**
```
Structure: Accessibility Gap + User Needs + WCAG Requirements + Technical Solution

Example:
"The 3D interface needs to be accessible to users with visual impairments.

Accessibility gap: No keyboard navigation or screen reader support
User needs: Full functionality without mouse/visual interaction
WCAG requirements: AA compliance, keyboard navigation, alternative text

Technical solution needed:
- Keyboard shortcuts for navigation (Tab, Enter, Arrow keys)
- Screen reader announcements for selections
- Alternative data table view for non-3D access
- High contrast mode with pattern alternatives to color

Please implement the keyboard navigation system first."
```

### **3. Data Analysis & Visualization Prompts**

#### **Pattern Detection Pattern**
```
Structure: Data Context + Analysis Goal + Algorithm Approach + Visualization Output

Example:
"We have congressional voting data with member ideology scores and voting patterns.

Data context: 535 members, voting records, committee memberships, campaign finance
Analysis goal: Detect unusual bipartisan cooperation patterns
Algorithm approach: Find Republicans and Democrats who vote together >30% on key issues

Visualization output:
- Highlight unexpected alliances with bright connection lines
- Group members by cooperation clusters
- Show issue-specific cooperation (healthcare, infrastructure, etc.)

Please create the pattern detection algorithm and visual highlighting system."
```

#### **Performance Optimization Pattern**
```
Structure: Performance Issue + Current Metrics + Target Metrics + Optimization Strategy

Example:
"The 3D scene slows down when displaying 500+ congressional members with connections.

Current metrics: 30fps with 500 members, 15fps with connections visible
Target metrics: 60fps with 1000+ members, smooth interaction at all zoom levels
Performance bottlenecks: Too many draw calls, inefficient connection rendering

Optimization strategy needed:
- Level-of-detail (LOD) system for distant objects
- Instanced rendering for similar geometries
- Frustum culling for off-screen objects
- Connection simplification at distance

Please implement the LOD system for member representations first."
```

### **4. Testing & Quality Assurance Prompts**

#### **Test Implementation Pattern**
```
Structure: Feature to Test + Test Scenarios + Success Criteria + Automation Requirements

Example:
"Need comprehensive tests for the dashboard functionality we just enhanced.

Feature to test: Campaign Finance Dashboard with real congressional data integration
Test scenarios:
- Data loads from API successfully
- Member cards display real names and data attributes
- Search functionality works with actual member names
- Error handling when API is unavailable

Success criteria:
- All data elements populate from real API
- Search returns actual results for congressional names
- Loading states appear and disappear appropriately
- Graceful fallback to demo mode if API fails

Automation requirements: Playwright test suite, cross-browser compatibility
Please create the test file with these scenarios."
```

#### **Bug Investigation Pattern**
```
Structure: Bug Description + Reproduction Steps + Expected Behavior + Debug Strategy

Example:
"Users report that search results show '0 results for Senator' in the main platform.

Reproduction steps:
1. Open union-civic-platform-v3-2-0.html  
2. Wait for data loading
3. Search for 'Senator' in search input
4. Observe results count

Expected behavior: Should find senators in loaded congressional data
Current behavior: Returns 0 results consistently

Debug strategy needed:
- Check if API data is loading properly
- Verify search function is processing loaded data  
- Ensure search algorithm matches partial names/titles
- Test with different search terms

Please investigate the search functionality and fix the data integration."
```

### **5. Architecture & Scaling Prompts**

#### **System Design Pattern**
```
Structure: Current Architecture + Scale Requirements + Constraints + Architecture Evolution

Example:
"Union currently handles 500 congressional members. We need to scale to 500,000+ officials at all government levels.

Current architecture: Single PostgreSQL database, Node.js API, client-side 3D rendering
Scale requirements: Federal + State + Local officials with real-time updates
Constraints: Budget considerations, performance requirements, data accuracy

Architecture evolution needed:
- Microservices for different government levels
- Distributed database with geographic sharding  
- Caching layers for frequently accessed data
- CDN for static assets and API responses

Please design the microservices architecture for state-level government data."
```

#### **Data Strategy Pattern**
```
Structure: Data Scope + Sources + Integration Challenges + Solution Approach

Example:
"We want to integrate all 50 state legislatures into Union.

Data scope: ~7,400 state legislators with voting records, committee data
Sources: 50 different state APIs with varying formats and access methods
Integration challenges: No unified standard, different update frequencies, legal restrictions

Solution approach needed:
- State-by-state integration strategy
- Data normalization pipeline
- Automated validation systems
- Legal compliance framework

Please create a detailed implementation plan starting with California and Texas."
```

## **📊 Prompting Best Practices**

### **Do's ✅**

1. **Provide Specific Context**
   ```
   Good: "The Three.js scene in union-civic-platform-v3-2-0.html currently positions congressional members randomly"
   Bad: "The 3D thing doesn't work right"
   ```

2. **Include Technical Constraints**
   ```
   Good: "Must maintain 60fps performance with 500+ objects and work with existing OrbitControls"
   Bad: "Make it faster"
   ```

3. **Specify Success Criteria**
   ```
   Good: "Users should understand spatial meaning within 30 seconds, with <5% error rate"
   Bad: "Make it more user-friendly"
   ```

4. **Reference Existing Files**
   ```
   Good: "Update the performSearch() function in union-civic-platform-v3-2-0.html line 5674"
   Bad: "Fix the search"
   ```

5. **Provide Data Context**
   ```
   Good: "API returns {success: boolean, members: [{id, name, party, state}]} format"
   Bad: "Use the API data"
   ```

### **Don'ts ❌**

1. **Avoid Vague Requests**
   ```
   Bad: "Make the visualization better"
   Good: "Position representatives by ideology on X-axis and influence on Y-axis"
   ```

2. **Don't Skip Error Handling**
   ```
   Bad: "Connect to the API"
   Good: "Connect to API with fallback to demo data if connection fails"
   ```

3. **Don't Ignore Performance**
   ```
   Bad: "Add all the features"
   Good: "Add features while maintaining 60fps performance target"
   ```

4. **Don't Forget Accessibility**
   ```
   Bad: "Make it look cool"
   Good: "Make it visually appealing and keyboard navigable"
   ```

## **🔧 Advanced Prompting Techniques**

### **1. Iterative Refinement**
```
Initial: "Create a better search function"

Refined: "Enhance the performSearch() function in the main platform to:
- Search across member names, parties, states, and committees
- Provide autocomplete suggestions
- Highlight matching results in 3D space
- Show search result count and context"

Further Refined: "The search function should use fuzzy matching for typos, 
return results ranked by relevance, and update the 3D camera position 
to frame the matching representatives optimally."
```

### **2. Multi-Step Problem Solving**
```
Step 1: "Analyze the current dashboard functionality test results"
Step 2: "Based on the analysis, identify which dashboards need real data integration"  
Step 3: "For each dashboard, implement API connections with proper error handling"
Step 4: "Add testable attributes for Playwright verification"
Step 5: "Run tests to verify improvements and document success metrics"
```

### **3. Context Building**
```
"I'm working on Union Civic Platform, a 3D visualization tool for congressional data.
Previous work includes:
- Basic 3D scene with Three.js displaying congressional members
- Backend API serving real congressional data from ProPublica
- Specialized dashboards for campaign finance, sentiment, and performance
- Comprehensive Playwright testing suite

Current challenge: Users find the 3D interface confusing and hard to navigate.
Goal: Transform it into an intuitive civic intelligence platform.
Next steps: Implement meaningful spatial positioning and guided exploration."
```

## **🎯 Domain-Specific Prompting**

### **Civic Data & Politics**
```
When working with political data, specify:
- Partisan neutrality requirements
- Data accuracy and source verification needs
- Bias prevention measures
- Civic engagement goals

Example: "Create visualizations that show both parties fairly, 
use verified government data sources, and help users understand 
rather than judge political relationships."
```

### **3D Visualization & WebGL**
```
When working with 3D graphics, include:
- Performance requirements (60fps)
- Browser compatibility needs
- Mobile device considerations
- Accessibility alternatives

Example: "Implement Three.js solution that works on mobile devices, 
maintains 60fps with 1000+ objects, and provides keyboard navigation 
for accessibility compliance."
```

### **API Integration & Data**
```
When working with APIs, specify:
- Rate limiting considerations
- Error handling strategies
- Data freshness requirements
- Caching strategies

Example: "Integrate ProPublica API with respect for rate limits,
implement exponential backoff for failures, cache responses for 1 hour,
and provide real-time data freshness indicators to users."
```

## **🚀 Sample Prompt Templates**

### **Feature Request Template**
```
# Feature: [Feature Name]

## Context
Current state: [Describe existing functionality]
User need: [Why this feature is needed]
Technical environment: [Relevant technologies/constraints]

## Requirements
Functional: [What it should do]
Technical: [How it should work]
Performance: [Speed/resource requirements]
Accessibility: [A11y requirements]

## Success Criteria
User experience: [How users will benefit]
Technical metrics: [Measurable outcomes]
Testing: [How to verify success]

## Implementation Notes
Dependencies: [What needs to exist first]
Risks: [Potential challenges]
Timeline: [Expected effort/priority]
```

### **Bug Report Template**
```
# Bug: [Bug Title]

## Reproduction
Steps: [Exact steps to reproduce]
Environment: [Browser, device, conditions]
Frequency: [How often it occurs]

## Expected vs Actual
Expected: [What should happen]
Actual: [What actually happens]
Impact: [How it affects users]

## Investigation
Suspected cause: [Initial hypothesis]
Related code: [Relevant files/functions]
Debug strategy: [How to investigate]

## Fix Requirements
Must preserve: [Existing functionality to maintain]
Testing: [How to verify fix works]
Regression: [What else to check]
```

## **📈 Measuring Prompt Effectiveness**

### **Good Prompts Result In:**
- ✅ Specific, implementable solutions
- ✅ Code that works on first try
- ✅ Clear follow-up questions when needed
- ✅ Solutions that address edge cases
- ✅ Appropriate error handling
- ✅ Performance considerations included

### **Poor Prompts Result In:**
- ❌ Generic or vague responses
- ❌ Code that needs significant debugging
- ❌ Solutions that miss the core problem
- ❌ Incomplete implementations
- ❌ Missing error handling
- ❌ Performance problems

## **🎯 Union-Specific Prompting Tips**

1. **Always mention the specific HTML file** (union-civic-platform-v3-2-0.html, etc.)
2. **Reference the backend API structure** (localhost:3001/api/...)
3. **Include performance considerations** (60fps, 500+ objects)
4. **Specify civic data context** (congressional members, voting records, etc.)
5. **Consider mobile and accessibility** from the start
6. **Reference existing test files** for validation

## **🌟 Advanced Integration Prompts**

### **Cross-Component Integration**
```
"I need to integrate the enhanced Campaign Finance Dashboard with the main 3D platform.

Integration requirements:
- Share congressional member data between components
- Maintain visual consistency in member representation
- Enable navigation from dashboard back to 3D view
- Sync filtering and selection states

Technical approach:
- Use shared data store for member information
- Implement consistent visual styling variables
- Add deep-linking for navigation between views
- Create shared state management for filters

Please implement the shared data store and navigation system."
```

### **Real-Time Data Synchronization**
```
"The platform needs real-time updates when congressional data changes.

Current state: Static data loaded on page refresh
Target state: Live updates for voting records, committee changes, etc.
Data sources: ProPublica API updates, election results, committee assignments

Technical requirements:
- WebSocket connection for real-time updates
- Efficient diff algorithm for changed data
- Smooth animations for data transitions in 3D space
- Graceful handling of connection interruptions

Please implement the WebSocket system for real-time congressional data updates."
```

This comprehensive prompting guide ensures effective communication with Claude Code for all aspects of Union Civic Platform development! 🏛️✨