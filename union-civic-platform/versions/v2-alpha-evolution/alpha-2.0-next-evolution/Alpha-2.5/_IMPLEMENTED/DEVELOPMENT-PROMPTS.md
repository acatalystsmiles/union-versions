# Union Civic Platform - Development Prompts by Phase

## 🎯 **How to Use This Guide**

Each phase contains **specific prompts** you can copy-paste to Claude Code to continue development. These prompts assume you're continuing from the Alpha 2.0 state and build incrementally.

**Prerequisites**: Completed Alpha 2.0 prototype (see ALPHA-2.0-EXECUTION.md)

---

## 📊 **Phase 1: Data Foundation** [CRITICAL - 2-3 sessions]

**Goal**: Transform from prototype to functional platform with real congressional data.

### **Phase 1.1: Database Schema Setup**

**Prompt for Claude Code:**
```
I need to implement the complete database schema for Union Civic Platform. Looking at backend/src/config/schema.sql, please:

1. Run the complete schema.sql file to create all necessary tables (congress_members, voting_records, bills, committees, organizations, campaigns, etc.)
2. Verify the tables were created successfully
3. Test a few key endpoints to confirm they no longer return "relation does not exist" errors
4. Create a simple test script to verify the database structure

The current working prototype has users table working, but congressional data APIs are failing due to missing tables. Focus on stability - if any part fails, create a minimal working version first.
```

### **Phase 1.2: Basic Congressional Data Seed**

**Prompt for Claude Code:**
```
Now that the database schema is set up, I need to populate it with basic congressional data to make the platform functional. Please:

1. Create a data seeding script that adds sample congressional members (House & Senate) 
2. Include basic information like name, state, district, party, chamber
3. Add a few sample voting records for testing
4. Test the /api/congress/members endpoint to verify it returns real data
5. Update the 3D visualization to use this real data instead of fallback data

Focus on getting 20-50 sample members working rather than comprehensive data. We can expand later.
```

### **Phase 1.3: ProPublica API Integration**

**Prompt for Claude Code:**
```
I want to integrate live congressional data from the ProPublica API. Looking at the existing propublicaService.js, please:

1. Set up the ProPublica API key configuration in .env
2. Implement a data sync service that fetches current congressional members
3. Create database insertion/update logic for the fetched data
4. Add a sync endpoint to manually trigger data updates
5. Test with a small batch first to ensure the Unicode issues we fixed earlier don't resurface

The service layer structure exists, we just need to connect it to our database. Prioritize getting 10-20 real congress members synced successfully.
```

---

## 🔍 **Phase 2: Core Features** [HIGH PRIORITY - 3-4 sessions]

**Goal**: Make search, analytics, and member profiles fully functional.

### **Phase 2.1: Search Functionality**

**Prompt for Claude Code:**
```
The search functionality is currently failing because of missing data. Now that we have congressional data, please:

1. Implement full-text search across congress_members table
2. Add search suggestions and autocomplete
3. Create filtered search (by state, party, chamber)
4. Test the frontend search interface to ensure it works smoothly
5. Add search result highlighting and ranking

Focus on making the search bar in the frontend return real results when typing representative names or states.
```

### **Phase 2.2: Member Profiles & Voting Records**

**Prompt for Claude Code:**
```
I need detailed member profile pages with voting history. Please:

1. Enhance the GET /api/congress/members/:id endpoint to return complete member data
2. Add voting records to member profiles
3. Implement voting statistics and analysis
4. Create member comparison functionality
5. Update the 3D visualization to show member-specific data when clicked

The frontend structure exists, we need to populate it with real data and ensure navigation works.
```

### **Phase 2.3: Analytics Dashboard**

**Prompt for Claude Code:**
```
The analytics endpoints exist but return errors. Please:

1. Implement voting pattern analysis algorithms
2. Create congressional statistics calculations (party breakdowns, vote participation rates)
3. Build member relationship analysis based on voting similarities  
4. Add trending topics and recent vote analysis
5. Populate the analytics dashboard with real insights

Start with basic statistics and gradually add more sophisticated analysis.
```

---

## 📈 **Phase 3: Advanced Analytics** [MEDIUM PRIORITY - 4-5 sessions]

**Goal**: Add predictive models, advanced visualizations, and relationship mapping.

### **Phase 3.1: Predictive Voting Models**

**Prompt for Claude Code:**
```
I want to implement machine learning-style voting prediction. Please:

1. Analyze historical voting patterns to predict future votes
2. Implement member similarity scoring based on voting history
3. Create bill success probability predictions
4. Add "what-if" scenario analysis for proposed legislation
5. Build confidence scoring for predictions

Focus on statistical analysis rather than heavy ML - simple correlation and pattern matching.
```

### **Phase 3.2: Relationship Network Analysis**

**Prompt for Claude Code:**
```
I need to visualize political relationships and coalitions. Please:

1. Implement network analysis to find voting coalitions
2. Create committee collaboration analysis
3. Build sponsorship relationship mapping
4. Add influence scoring and centrality analysis
5. Update the 3D visualization to show relationship networks

This should reveal hidden political alliances and frequent collaboration patterns.
```

### **Phase 3.3: Advanced 3D Visualizations**

**Prompt for Claude Code:**
```
Enhance the 3D visualization with advanced features:

1. Interactive network graphs showing member relationships
2. Time-based voting pattern animations
3. Geographic voting pattern overlays
4. Interactive bill journey visualization
5. Performance optimization for large datasets

Make the 3D experience more engaging and informative, showcasing the relationships between members.
```

---

## 🌐 **Phase 4: External Integrations** [MEDIUM PRIORITY - 3-4 sessions]

**Goal**: Connect to more data sources and add campaign/organization tracking.

### **Phase 4.1: Campaign Finance Integration**

**Prompt for Claude Code:**
```
Add campaign finance and lobbying data integration:

1. Research available APIs for campaign finance data (OpenSecrets, FEC)
2. Create database schema for campaign contributions and lobbying
3. Implement data sync services for financial data
4. Add campaign finance analysis to member profiles
5. Create financial influence visualization tools

This will show the money flow behind political decisions.
```

### **Phase 4.2: Civic Engagement Tools**

**Prompt for Claude Code:**
```
Build tools for civic participation:

1. Implement campaign/petition creation and management
2. Add user engagement tracking (signatures, favorites)
3. Create notification systems for bill updates
4. Implement user-to-representative contact tools
5. Add civic action recommendations based on user interests

Transform from analysis tool to engagement platform.
```

### **Phase 4.3: Social Media Integration**

**Prompt for Claude Code:**
```
Add social media sentiment and engagement analysis:

1. Research Twitter/social media AP2Is for political sentiment
2. Implement sentiment analysis for political topics
3. Add social media mention tracking for representatives
4. Create public opinion analysis tools
5. Build social engagement metrics

This adds the public opinion dimension to our analysis.
```

---

## 🚀 **Phase 5: Production & Scale** [LOW PRIORITY - 2-3 sessions]

**Goal**: Performance, security, and deployment readiness.

### **Phase 5.1: Performance Optimization**

**Prompt for Claude Code:**
```
Optimize the platform for production performance:

1. Implement database query optimization and indexing
2. Add Redis caching layer for frequent queries
3. Optimize frontend bundle size and loading
4. Add database connection pooling
5. Implement API response caching strategies

Focus on sub-500ms API responses and smooth 60fps 3D visualization.
```

### **Phase 5.2: Production Deployment**

**Prompt for Claude Code:**
```
Prepare for production deployment:

1. Create Docker containerization for backend and database
2. Set up environment-based configuration management
3. Add production logging and monitoring
4. Implement backup and disaster recovery procedures
5. Create deployment automation scripts

Make it ready for cloud deployment (AWS, Azure, etc.).
```

### **Phase 5.3: Security & Compliance**

**Prompt for Claude Code:**
```
Enhance security for production use:

1. Implement advanced rate limiting and DDoS protection
2. Add API key management for external service access
3. Enhance data privacy and user consent management
4. Add security headers and CSP improvements
5. Implement audit logging for sensitive operations

Ensure the platform meets security standards for civic data.
```

---

## 🎯 **Quick Start Prompts**

### **"I want to get search working immediately"**
```
I need the search functionality working in Union Civic Platform. The search endpoints are failing with "relation does not exist" errors. Please quickly:

1. Create the minimal database tables needed for search (congress_members at minimum)
2. Add 10-20 sample congressional members to test with
3. Fix the search endpoints to return real results
4. Test the frontend search interface

Focus on getting something working quickly rather than comprehensive data.
```

### **"I want real congressional data now"**
```
I want to see real congressional members in my Union Civic Platform instead of fallback data. Please:

1. Set up the complete database schema from schema.sql
2. Use the ProPublica API to fetch current House and Senate members
3. Populate the database with this real data
4. Test that the 3D visualization now shows real representatives
5. Verify member profile pages work with real data

This should transform the platform from demo to functional tool.
```

### **"I want to add a specific feature"**
```
I want to add [SPECIFIC FEATURE] to Union Civic Platform. Looking at the current architecture and database schema, please:

1. Analyze what database changes are needed
2. Implement the necessary API endpoints
3. Update the frontend to use the new functionality
4. Test the complete feature end-to-end
5. Ensure it integrates smoothly with existing features

[Replace SPECIFIC FEATURE with: voting analysis, member comparison, bill tracking, etc.]
```

---

## 📋 **Session Planning Guide**

### **Recommended Session Flow**:

**Session 1**: Phase 1.1 + 1.2 (Database + Basic Data)
**Session 2**: Phase 1.3 (ProPublica Integration)  
**Session 3**: Phase 2.1 (Search Functionality)
**Session 4**: Phase 2.2 (Member Profiles)
**Session 5**: Phase 2.3 (Analytics Dashboard)

### **Each Session Should**:
1. Start with specific prompt from above
2. Test functionality after each major change
3. Commit working state before adding complexity
4. Focus on one complete feature rather than partial multiple features
5. End with clear next steps documented

---

## ⚡ **Emergency Fixes**

### **"Everything is broken"**
```
My Union Civic Platform seems to be having issues. Please:

1. Check if both frontend (port 8000) and backend (port 3001) servers are running
2. Test the health endpoint: http://localhost:3001/health
3. Verify database connection by testing user registration
4. Check for any error logs in the backend terminal
5. If needed, restart services in the correct order

Focus on getting back to a working state before adding new features.
```

### **"Database issues"**
```
I'm having database problems with Union Civic Platform. Please:

1. Verify PostgreSQL is running and accepting connections
2. Test basic database connectivity with a simple query
3. Check if the users table still exists and is working
4. If needed, recreate the basic working database state
5. Test user registration to confirm database is working

Get database stability first, then rebuild features.
```

---

**Last Updated**: August 29, 2025  
**Usage**: Copy specific prompts to continue development from Alpha 2.0 state  
**Note**: Each prompt assumes continuation from previous phase completions