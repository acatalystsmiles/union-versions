# Claude Code Execution Prompts - Union Civic Platform

## 📋 Overview

These prompts are designed for Claude Code to execute the Union Civic Platform development in three phases:
1. **Quick Wins** - Add interactivity to current prototype
2. **Backend Infrastructure** - Build Node.js + PostgreSQL backend
3. **ProPublica Integration** - Connect real Congressional data

**Base Files**: All work builds from `union-civic-platform-v3-2-0.html`
**Reference**: Use `IMPLEMENTATION_REFERENCE.md` for technical details

---

## 🚀 PHASE 1: QUICK WINS - Interactive Features

### Prompt 1.1: Fix Entity Click Detection
```markdown
I need you to fix the entity click detection in the Union Civic Platform. Currently, users can't click on the 3D entities to select them.

**Task**: 
- Fix the `onEntityClick()` method in `union-civic-platform-v3-2-0.html`
- Make entities respond to mouse clicks with visual selection
- Update the info panel with detailed entity information when clicked
- Add entity highlighting (emissive glow) for selected entities

**Requirements**:
- Use Three.js raycasting for accurate click detection
- Clear previous selections when clicking new entities
- Display different info formats for Congressional members vs organizations vs campaigns
- Add console logging for debugging

**Expected Result**: Clicking on any 3D entity should visually select it and show its details in the bottom info panel.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 1.1 for specific code patterns.
```

### Prompt 1.2: Add Working Hover Tooltips
```markdown
Enhance the Union Civic Platform with functional hover tooltips for 3D entities.

**Task**:
- Fix the `onEntityHover()` method in `union-civic-platform-v3-2-0.html` 
- Show informative tooltips when hovering over entities
- Change cursor to pointer when hovering over clickable entities
- Hide tooltip when mouse leaves entities

**Requirements**:
- Tooltip should show: Name, Party/Type, State/Members/Signatures
- Position tooltip near mouse cursor but avoid screen edges
- Different tooltip formats for different entity types (Congressional, Organizations, Campaigns)
- Smooth show/hide transitions

**Expected Result**: Hovering over any entity displays a tooltip with key information, mouse cursor indicates clickability.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 1.2 for tooltip content generation.
```

### Prompt 1.3: Implement Working Filters
```markdown
Make the filter controls functional in the Union Civic Platform. Currently, the dropdown filters don't actually filter the entities.

**Task**:
- Fix the `filterEntities()` method in `union-civic-platform-v3-2-0.html`
- Make the "View Options" dropdown actually filter entities by party/type
- Add connection threshold slider functionality
- Update entity and connection visibility based on filters

**Requirements**:
- Filter by: All, Democratic, Republican, Independent/Other
- Hide/show entities and their connections based on filter selection
- Update connection visibility when entities are filtered out
- Add visual feedback when filters are applied
- Preserve filter state when switching modes

**Expected Result**: The filter dropdown controls actually filter the visible entities in the 3D visualization.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 1.3 for filtering logic.
```

### Prompt 1.4: Create Functional Search System
```markdown
Build a working search system for the Union Civic Platform. The search input currently doesn't produce results.

**Task**:
- Fix the `performSearch()` method in `union-civic-platform-v3-2-0.html`
- Implement client-side search through entity names, parties, states, and committees
- Display search results in the info panel with clickable results
- Add search result highlighting and camera focusing

**Requirements**:
- Search across: Names, Parties, States, Types, Committees
- Rank results by relevance (name matches score higher)
- Display max 10 results with entity details
- Make results clickable to focus camera on entity
- Auto-switch modes if entity is in different mode
- Add search history to localStorage

**Expected Result**: Typing in the search box produces relevant results that can be clicked to focus on specific entities.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 1.4 for search implementation.
```

### Prompt 1.5: Add Local Preference Storage
```markdown
Implement local preference storage for the Union Civic Platform using localStorage.

**Task**:
- Add user preference system using localStorage
- Save favorite entities, hidden types, default mode, and search history
- Load preferences on platform initialization
- Add preference management UI

**Requirements**:
- Store: favoriteEntities[], hiddenTypes[], defaultMode, alignmentValues, searchHistory[]
- Add "Add to Favorites" functionality for entities
- Load saved preferences on startup
- Add basic preference reset option
- Handle localStorage errors gracefully

**Expected Result**: User preferences persist between browser sessions.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 1.5 for preference structure.
```

### Prompt 1.6: Integration Test - Quick Wins Complete
```markdown
Test and integrate all the Quick Wins features in the Union Civic Platform.

**Task**:
- Verify all interactive features work together
- Test entity clicking, hover, search, filters, and preferences
- Fix any conflicts between features
- Add comprehensive console logging for debugging
- Create a summary of working vs non-working features

**Requirements**:
- All entities should be clickable with tooltips
- Search should find and focus on entities
- Filters should hide/show entities properly
- Preferences should persist across sessions
- No JavaScript errors in console
- Smooth performance with all features active

**Expected Result**: A fully interactive Union Civic Platform prototype with working search, filters, tooltips, clicking, and preferences.
```

---

## 🏗️ PHASE 2: BACKEND INFRASTRUCTURE

### Prompt 2.1: Initialize Node.js Backend
```markdown
Create a Node.js backend for the Union Civic Platform.

**Task**:
- Initialize a new Node.js project with Express framework
- Set up project structure with controllers, services, models, middleware
- Configure PostgreSQL database connection
- Add basic authentication middleware
- Create initial API routes structure

**Requirements**:
- Use Express.js framework
- Set up environment variables for database and secrets
- Create basic error handling middleware
- Add CORS for frontend connection
- Use modern ES6+ syntax
- Add basic logging system

**File Structure**:
```
backend/
├── src/
│   ├── controllers/
│   ├── services/
│   ├── models/
│   ├── middleware/
│   └── config/
├── package.json
└── .env.example
```

**Expected Result**: Running Node.js server with basic API endpoints and database connection.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 2.2-2.3 for project structure and API endpoints.
```

### Prompt 2.2: Setup PostgreSQL Database
```markdown
Set up PostgreSQL database for the Union Civic Platform with proper schema and seed data.

**Task**:
- Create PostgreSQL database schema for users, congress_members, organizations, campaigns
- Add migration files for database versioning
- Create seed data with mock Congressional and organization data
- Set up database connection and query utilities

**Requirements**:
- Tables: users, congress_members, organizations, campaigns, user_favorites, user_searches
- Use UUID for primary keys where appropriate
- Add proper foreign key constraints
- Create indexes for search performance
- Add realistic seed data for testing

**Expected Result**: Fully configured PostgreSQL database with tables, relationships, and test data.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 2.4 for complete database schema.
```

### Prompt 2.3: Implement User Authentication
```markdown
Build user authentication system for the Union Civic Platform backend.

**Task**:
- Implement user registration and login endpoints
- Add JWT token authentication
- Create password hashing with bcrypt
- Add authentication middleware for protected routes
- Create user session management

**Requirements**:
- Endpoints: POST /api/auth/register, POST /api/auth/login, GET /api/auth/user
- Validate email format and password strength
- Return JWT tokens for authenticated sessions
- Protect user-specific endpoints
- Hash passwords before storing
- Add refresh token functionality

**Expected Result**: Working authentication system with secure user registration and login.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 2.3 for authentication patterns.
```

### Prompt 2.4: Create Core API Endpoints
```markdown
Build the core API endpoints for the Union Civic Platform backend.

**Task**:
- Create Congressional data endpoints (GET members, member details, votes)
- Add user preference endpoints (GET/PUT preferences, alignment)
- Implement search endpoints with filtering
- Add user favorites management endpoints
- Create organization and campaign data endpoints

**Requirements**:
- RESTful API design
- Proper HTTP status codes
- Request validation middleware
- Error handling and logging
- Pagination for large datasets
- Query parameter filtering

**Endpoints**:
- GET /api/congress/members
- GET /api/user/preferences
- GET /api/search
- POST /api/user/favorites
- GET /api/organizations

**Expected Result**: Complete API backend supporting all frontend functionality.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 2.3 for endpoint specifications.
```

### Prompt 2.5: Connect Frontend to Backend
```markdown
Update the Union Civic Platform frontend to connect to the Node.js backend.

**Task**:
- Replace mock data with API calls
- Add user authentication to frontend
- Implement proper state management for API data
- Add loading states and error handling
- Update entity creation to use real database data

**Requirements**:
- Replace hardcoded data with fetch() calls to backend
- Add login/register UI components
- Handle authentication tokens in localStorage
- Show loading spinners during API calls
- Display error messages for failed requests
- Update entity positioning based on real data

**Expected Result**: Frontend now loads real data from backend API with user authentication.
```

---

## 🎯 PHASE 3: PROPUBLICA API INTEGRATION

### Prompt 3.1: Set Up ProPublica API Service
```markdown
Create a ProPublica Congress API integration service for the Union Civic Platform backend.

**Task**:
- Create ProPublica API service class
- Implement member fetching and vote retrieval
- Add rate limiting to respect API limits
- Create data transformation utilities
- Add error handling and retry logic

**Requirements**:
- Register for ProPublica API key (free tier: 5000 requests/day)
- Fetch all current Congress members
- Get voting records for position calculation
- Transform API data to match database schema
- Implement exponential backoff for rate limiting
- Cache API responses to minimize requests

**API Endpoints Used**:
- GET /congress/v1/117/both/members.json
- GET /congress/v1/members/{id}/votes.json
- GET /congress/v1/members/{id}.json

**Expected Result**: Service that can fetch real Congressional data from ProPublica API.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 3.2-3.3 for API details and processing.
```

### Prompt 3.2: Build Position Calculation Engine
```markdown
Create a political position calculation engine that converts voting records into 3D coordinates.

**Task**:
- Analyze voting records to determine political positions
- Create bill categorization system (Economic, Social, Institutional)
- Calculate 3D coordinates based on voting patterns
- Implement position validation and normalization
- Add position history tracking

**Requirements**:
- 3-axis system: Economic (left/right), Social (authoritarian/libertarian), Institutional (reform/traditional)
- Weight votes by importance and recency
- Handle missing votes and abstentions
- Normalize positions to -1 to +1 scale
- Compare against known political positions for validation
- Update positions as new votes come in

**Expected Result**: Algorithm that accurately positions politicians in 3D space based on their voting records.

**Reference**: Check IMPLEMENTATION_REFERENCE.md section 3.3 for position calculation logic.
```

### Prompt 3.3: Implement Real-Time Data Updates
```markdown
Add real-time data synchronization for the Union Civic Platform.

**Task**:
- Create scheduled jobs to sync ProPublica data
- Update Congressional positions when new votes occur
- Add WebSocket support for live frontend updates
- Implement data change detection and notification system
- Add manual sync endpoints for administrators

**Requirements**:
- Daily sync of new votes and member changes
- WebSocket push for position updates
- Efficient change detection (only update what changed)
- Frontend receives live updates without refresh
- Admin panel to trigger manual syncs
- Logging of all sync operations

**Expected Result**: Platform automatically stays current with latest Congressional activity.
```

### Prompt 3.4: Integrate Campaign and Organization Data
```markdown
Expand the platform to include real campaign and organization data from multiple sources.

**Task**:
- Research and integrate Change.org API for petition data
- Add organization position analysis from public statements
- Create campaign momentum tracking
- Implement organization influence scoring
- Add data source attribution and credibility scoring

**Requirements**:
- Daily updates from campaign platforms
- NLP analysis of organization positions from websites/press releases
- Track petition signature growth over time
- Calculate organization influence based on membership, funding, media mentions
- Proper attribution for all data sources
- Handle rate limits and API restrictions

**Expected Result**: Comprehensive platform showing real Congressional, campaign, and organization data with live updates.
```

### Prompt 3.5: Final Integration & Testing
```markdown
Complete the Union Civic Platform by integrating all systems and conducting comprehensive testing.

**Task**:
- Integrate all Phase 1, 2, and 3 components
- Perform end-to-end testing of all functionality
- Optimize performance for production deployment
- Add monitoring and analytics
- Create deployment documentation
- Test with real users

**Requirements**:
- All features work together seamlessly
- Handle 1000+ concurrent users
- Database queries optimized
- Frontend loads quickly with large datasets
- Comprehensive error logging
- User analytics for platform improvement
- Production deployment guide

**Expected Result**: Fully functional Union Civic Platform ready for public use with real data, user accounts, and live updates.
```

---

## 🔧 General Development Guidelines

### Code Quality Standards
- Write clean, commented code
- Follow consistent naming conventions
- Add error handling for all external calls
- Include console logging for debugging
- Use modern JavaScript (ES6+)
- Implement responsive design principles

### Testing Requirements
- Test all API endpoints with sample data
- Verify frontend-backend integration
- Check error handling edge cases
- Validate data accuracy against known sources
- Performance test with large datasets
- Cross-browser compatibility testing

### Security Considerations
- Validate all user inputs
- Sanitize data before database storage
- Use HTTPS for all API communications
- Implement proper authentication checks
- Rate limit API endpoints
- Never expose API keys in frontend code

### Documentation Needs
- Comment complex algorithms
- Document API endpoint usage
- Explain data transformation logic
- Provide setup and deployment instructions
- Create user guides for platform features

---

## 📊 Success Metrics

### Phase 1 Success
- All entities clickable with tooltips
- Search returns relevant results
- Filters work properly
- Preferences persist across sessions
- No JavaScript console errors

### Phase 2 Success
- Backend API serves all required data
- User authentication works securely
- Frontend connects to backend successfully
- Database queries perform efficiently
- All API endpoints return proper data

### Phase 3 Success
- Real Congressional data displays accurately
- Position calculations match known alignments
- Live updates work without issues
- Campaign and organization data integrates properly
- Platform handles production-scale usage

---

## 🔗 Reference Files

**Always refer to these files during implementation:**
- `IMPLEMENTATION_REFERENCE.md` - Technical specifications
- `ACTION_PLAN.md` - Overall strategy and architecture
- `platform-audit-results.json` - Current missing functionality
- `union-civic-platform-v3-2-0.html` - Base working file

**Use these prompts in order for systematic development of the Union Civic Platform from prototype to production system.**