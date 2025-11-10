# Union v2.9 - Phase Implementation Prompts

**Version**: 2.9.0
**Status**: Post-Testing - Ready for Feature Development
**Test Results**: 20/20 passing (100%)
**Created**: September 30, 2025

---

## 🎯 Quick Start Guide

This document contains ready-to-use prompts for implementing Union v2.9's next development phases. Each prompt is designed to be self-contained and can be used directly with Claude Code.

**How to Use:**
1. Copy the prompt for the phase you want to implement
2. Paste it into Claude Code
3. Claude will handle the implementation with context from existing codebase
4. Review changes and test before moving to next phase

---

## 📋 Phase Overview

### **Current Status**
✅ **Phase 0: Testing & QA** - COMPLETE
- 100% test pass rate (20/20 tests)
- ProPublica-compatible API
- Enterprise error handling
- Performance optimized

### **Ready to Implement**
- **Phase 1**: Social Media & External Links (6-8 hours)
- **Phase 2**: Complete Representative Database (8-10 hours)
- **Phase 3**: Enhanced Profile Pages (10-12 hours)
- **Phase 4**: Civic Engagement Tools (8-10 hours)

---

## 🚀 PHASE 1: Social Media & External Links Integration

**Estimated Time**: 6-8 hours
**Complexity**: Low-Medium
**Dependencies**: None (uses existing Geocodio data)

### **Prompt 1.1: Add Social Media Links**

```
Let's implement social media integration for Union v2.9. The Geocodio API already provides Twitter, Facebook, and YouTube handles for each representative in the API response.

Please update the frontend to:

1. **Display Social Media Icons**
   - Add social media section to each representative card
   - Show icons for Twitter/X, Facebook, and YouTube
   - Only display icons if the representative has that platform
   - Use Font Awesome or SVG icons (lightweight)

2. **Create Interactive Buttons**
   - "Follow on Twitter" style buttons
   - "Like on Facebook" button
   - "Subscribe on YouTube" button (when available)
   - Open links in new tab with rel="noopener noreferrer"

3. **Data Mapping**
   The API already returns:
   ```json
   {
     "twitter_id": "SenOssoff",
     "facebook_account": "SenOssoff",
     "youtube_account": null
   }
   ```

   Map these to full URLs:
   - Twitter: https://twitter.com/{twitter_id}
   - Facebook: https://facebook.com/{facebook_account}
   - YouTube: https://youtube.com/user/{youtube_account}

4. **Styling Requirements**
   - Match existing Union design system
   - Use brand colors for each platform
   - Hover effects for better UX
   - Responsive layout (stack on mobile)

Files to modify:
- Union 2.9/union-v2.9-enhanced.html (add social media section)
- Consider extracting CSS to separate file if needed

Success criteria:
- Social media links display on all representative cards
- Links open correctly in new tabs
- Icons only show when data is available
- Mobile-responsive layout
```

---

### **Prompt 1.2: Add External Resource Links**

```
Let's add external resource links to Union v2.9 representative cards. The Geocodio API provides IDs for OpenSecrets, GovTrack, Ballotpedia, and Wikipedia.

Please implement:

1. **Create "Learn More" Section**
   - Add new section below social media
   - Display 4-5 external resource links
   - Brief description of what each resource provides
   - Icons or labels for each resource

2. **External Resources to Add**

   **OpenSecrets** (Campaign Finance)
   - URL: https://www.opensecrets.org/members-of-congress/summary?cid={opensecrets_id}
   - Description: "View campaign finance data"
   - Data field: `opensecrets_id`

   **GovTrack** (Legislative Tracking)
   - URL: https://www.govtrack.us/congress/members/{govtrack_id}
   - Description: "Track voting record & bills"
   - Data field: `govtrack_id`

   **Ballotpedia** (Election Info)
   - URL: https://ballotpedia.org/{ballotpedia_id}
   - Description: "View election history"
   - Data field: `ballotpedia_id`

   **Wikipedia** (Biographical Info)
   - URL: https://en.wikipedia.org/wiki/{wikipedia_id}
   - Description: "Read full biography"
   - Data field: `wikipedia_id`

   **Official Website**
   - URL: {url} (provided by API)
   - Description: "Visit official website"
   - Data field: `url`

3. **UI/UX Requirements**
   - Clean, organized layout
   - Tooltips explaining what each resource provides
   - External link icon (↗) next to each link
   - Opens in new tab
   - Accessible (proper ARIA labels)

4. **Error Handling**
   - Only show links when IDs are available
   - Graceful fallback if some data missing
   - Don't break layout if all external IDs missing

Files to modify:
- Union 2.9/union-v2.9-enhanced.html

Success criteria:
- External links display correctly
- All links open to correct pages
- Tooltips provide helpful context
- Layout remains clean and organized
```

---

### **Prompt 1.3: Add Seniority Information**

```
Let's add seniority information for senators in Union v2.9. The Geocodio API provides seniority data that helps users understand which senator is senior vs junior.

Please implement:

1. **Display Seniority Badge**
   - Add visual badge for senators
   - Show "Senior Senator" or "Junior Senator"
   - Position next to senator's name/title
   - Different styling for senior vs junior

2. **Add Educational Tooltip**
   Content: "Seniority is determined by length of continuous service. The senior senator typically has more influence in committee assignments and legislation."

3. **Visual Design**
   - Use subtle color coding (e.g., gold for senior, silver for junior)
   - Small badge/pill design
   - Don't overwhelm the card design
   - Match Union design system

4. **Data Handling**
   - Only show for Senate members (not House)
   - Use `seniority` field from API
   - Compare seniority values for same state
   - Handle edge cases (equal seniority, new appointments)

Files to modify:
- Union 2.9/union-v2.9-enhanced.html

Success criteria:
- Seniority badge shows for senators only
- Tooltip provides educational context
- Visual distinction between senior/junior
- Doesn't apply to House representatives
```

---

### **Prompt 1.4: Add Congress Session Information**

```
Let's add current Congress session information to Union v2.9. The Geocodio API provides current congress number and years.

Please display:

1. **Congress Session Badge**
   - Current congress number (e.g., "119th Congress")
   - Session years (e.g., "2025-2027")
   - Subtle badge/label design

2. **Term Information**
   - Next election year (calculate from `next_election` field)
   - "Term ends: 2027" or similar
   - Visual timeline/progress indicator (optional)

3. **Educational Context**
   - Tooltip: "A Congress session lasts 2 years. House members serve 2-year terms, Senators serve 6-year terms."
   - Display term length for context

4. **Placement**
   - Position in card header or metadata section
   - Don't clutter the main content
   - Subtle, informative design

Files to modify:
- Union 2.9/union-v2.9-enhanced.html

Success criteria:
- Congress number displays correctly
- Next election year is accurate
- Educational tooltip provides context
- Clean, unobtrusive design
```

---

## 🗃️ PHASE 2: Complete Representative Database

**Estimated Time**: 8-10 hours
**Complexity**: Medium
**Dependencies**: Congress.gov API integration

### **Prompt 2.1: Fetch All 535 Members from Congress.gov**

```
Let's implement a complete congressional database for Union v2.9 using the Congress.gov API.

Currently, we only get representatives via ZIP code lookup. We need to fetch and cache all 535 current members (100 Senate + 435 House) for browsing and searching.

Please implement:

1. **Create New Backend Endpoint**
   File: `Union 2.8/backend/routes/api.js`

   Add endpoint: `GET /api/representatives/all`

   Should:
   - Fetch all current Senate members (100)
   - Fetch all current House members (435)
   - Combine into single response
   - Cache for 24 hours (data doesn't change frequently)
   - Use same ProPublica-compatible format as existing endpoint

2. **Implementation Strategy**

   Use Congress.gov API:
   - Endpoint: `https://api.congress.gov/v3/member`
   - Filter: `currentMember=true`
   - Chambers: Senate (117th+), House (117th+)

   API Call Structure:
   ```javascript
   // Fetch Senate
   GET /v3/member?chamber=senate&currentMember=true&limit=100

   // Fetch House
   GET /v3/member?chamber=house&currentMember=true&limit=435
   ```

3. **Data Transformation**
   Convert Congress.gov format to our ProPublica-compatible format:
   - Map field names (bioguideId → bio_guide, etc.)
   - Organize by chamber
   - Include all standard fields (name, party, state, district)
   - Add metadata (count, source, response time)

4. **Caching Strategy**
   - Cache complete dataset for 24 hours
   - Use existing cache service
   - Warm cache on server startup (optional)
   - Handle cache misses gracefully

5. **Error Handling**
   - Circuit breaker for API calls
   - Fallback to cached data if API fails
   - Rate limiting compliance
   - Comprehensive logging

Files to create/modify:
- `Union 2.8/backend/routes/api.js` (add new endpoint)
- `Union 2.8/backend/services/congress-gov-api.js` (may need updates)

Success criteria:
- Endpoint returns all 535 current members
- Response time < 2 seconds (first call)
- Response time < 200ms (cached)
- ProPublica-compatible format maintained
- Proper error handling and fallbacks
```

---

### **Prompt 2.2: Build Representative Search Interface**

```
Let's create a searchable directory of all representatives for Union v2.9.

We now have access to all 535 members via `/api/representatives/all`. Let's build a user interface for browsing and searching this data.

Please implement:

1. **Create New Page/Section**
   File: Create `Union 2.9/representative-directory.html`

   Or add section to existing page:
   File: `Union 2.9/union-v2.9-enhanced.html`

2. **Search Box**
   - Fuzzy name search (first name, last name, full name)
   - Search-as-you-type with debouncing (300ms)
   - Clear button
   - Search icon
   - Placeholder: "Search by name (e.g., Bernie Sanders)"

3. **Filter Dropdowns**

   **Chamber Filter**
   - Options: All / Senate / House
   - Default: All

   **State Filter**
   - Dropdown with all 50 states + DC
   - Alphabetically sorted
   - Default: All States

   **Party Filter**
   - Options: All / Democrat / Republican / Independent
   - Default: All

4. **Sort Options**
   - Alphabetical (A-Z, Z-A)
   - By State (grouped)
   - By Seniority (longest serving first)
   - Default: Alphabetical A-Z

5. **Results Display**
   - Grid layout (3-4 cards per row on desktop)
   - Use same representative card design as main page
   - Show total count: "Showing 28 of 535 representatives"
   - Pagination: 20 results per page
   - Page navigation controls

6. **Client-Side Implementation**
   - Load all data once from `/api/representatives/all`
   - Filter and sort client-side (fast, no API calls)
   - Update URL with filter params (deep linking)
   - Remember user's last filters (localStorage)

7. **Performance**
   - Lazy loading for images
   - Virtual scrolling (if >100 results)
   - Debounced search
   - Efficient filtering algorithms

Files to create:
- `Union 2.9/representative-directory.html` (new page)
- Or extend `Union 2.9/union-v2.9-enhanced.html`

Success criteria:
- Search works instantly
- Filters combine correctly
- Results display in clean grid
- Pagination works smoothly
- Mobile responsive
- Fast performance (< 100ms filter updates)
```

---

## 👤 PHASE 3: Enhanced Profile Pages

**Estimated Time**: 10-12 hours
**Complexity**: Medium-High
**Dependencies**: Congress.gov API (committees, bills)

### **Prompt 3.1: Create Detailed Profile Modal/Page**

```
Let's create rich, detailed profile views for each representative in Union v2.9.

Currently, we show basic info on cards. We need full profile pages with biographical info, committees, bills, and voting records.

Please implement:

1. **Profile Display Method**
   Choose one:
   - **Option A**: Modal overlay (faster, no page reload)
   - **Option B**: Dedicated page (better SEO, shareable URLs)

   Recommendation: Start with modal, add dedicated pages later

2. **Profile Layout Sections**

   **Header Section**
   - Large profile photo
   - Full name and title
   - Party and state
   - Contact information (phone, office)
   - Social media links
   - External resource links

   **Biography Section**
   - Full biographical text
   - Educational background
   - Career history
   - Family information (if available)
   - Source: Congress.gov `/member/{bioguideId}`

   **Committee Assignments**
   - All committee memberships
   - Subcommittee roles
   - Leadership positions (Chair, Ranking Member)
   - Committee descriptions
   - See Prompt 3.2 for detailed implementation

   **Recent Legislation**
   - Top 10 sponsored bills
   - Bill status indicators
   - Links to full bill text
   - See Prompt 3.3 for detailed implementation

   **Voting Record Summary**
   - Party loyalty percentage
   - Key votes
   - Voting trends
   - Future enhancement

3. **Modal Implementation (Option A)**

   Triggered by: "View Full Profile" button on card

   Features:
   - Smooth open/close animation
   - Dark overlay background
   - Close on ESC key or click outside
   - Scrollable content
   - Responsive (full screen on mobile)
   - Accessible (ARIA labels, focus management)

4. **Data Loading**
   - Load basic data immediately (from card)
   - Lazy load additional data (committees, bills) when modal opens
   - Show loading spinners for sections
   - Handle API errors gracefully

5. **URL Management**
   - Update URL with member ID: `#profile/{bioguideId}`
   - Support direct linking to profiles
   - Browser back button closes modal

Files to modify:
- `Union 2.9/union-v2.9-enhanced.html` (add modal structure)
- Add CSS for modal styling
- Add JavaScript for modal functionality

Success criteria:
- Modal opens smoothly
- All profile sections display correctly
- Loading states handle gracefully
- Keyboard and click navigation works
- Mobile responsive
- Accessible to screen readers
```

---

### **Prompt 3.2: Add Committee Information**

```
Let's add comprehensive committee information to Union v2.9 representative profiles.

The Congress.gov API provides detailed committee assignments. Let's display this information in a clear, educational way.

Please implement:

1. **Fetch Committee Data**

   API Endpoint:
   ```
   GET /v3/member/{bioguideId}/committee-assignments
   ```

   Response includes:
   - Committee names
   - Subcommittee memberships
   - Leadership roles (Chair, Ranking Member, Vice Chair)
   - Committee codes

2. **Display Committee Section in Profile**

   Layout:
   - "Committee Assignments" heading
   - List of committees (3-10 typically)
   - Expandable subcommittees
   - Leadership badges for chairs/ranking members

3. **Committee Information**

   For each committee, show:
   - Committee name (linked to congress.gov)
   - Committee description (what they oversee)
   - Member's role (Member, Chair, Ranking Member)
   - Subcommittee assignments (collapsible)

4. **Committee Descriptions**

   Add descriptions for major committees:
   - Agriculture: "Oversees farming, nutrition programs, and rural development"
   - Armed Services: "Handles military and national defense policy"
   - Budget: "Manages federal budget and spending priorities"
   - [Add all major committees]

   Store in: `Union 2.8/backend/data/committee-descriptions.js`

5. **Visual Design**
   - Grouped by committee type (Standing, Select, Joint)
   - Leadership roles highlighted (gold badge for Chair)
   - Subcommittees indented/nested
   - Tooltips for committee descriptions

6. **Educational Elements**
   - Explain what committees do
   - Why committee assignments matter
   - Tooltip: "Committees are where most legislative work happens. Committee members review bills, hold hearings, and make recommendations."

Files to create/modify:
- `Union 2.8/backend/routes/api.js` (add committee endpoint)
- `Union 2.8/backend/data/committee-descriptions.js` (new file)
- `Union 2.9/union-v2.9-enhanced.html` (add to profile modal)

Success criteria:
- Committee assignments display correctly
- Leadership roles clearly indicated
- Descriptions provide educational context
- Subcommittees show when expanded
- Links to congress.gov work correctly
```

---

### **Prompt 3.3: Add Legislative Activity**

```
Let's add recent legislative activity to Union v2.9 representative profiles.

Users should see what bills their representatives are sponsoring and cosponsoring.

Please implement:

1. **Fetch Bills Data**

   API Endpoint:
   ```
   GET /v3/member/{bioguideId}/sponsored-legislation
   ```

   Parameters:
   - `limit=10` (show 10 most recent)
   - `sort=updateDate:desc`
   - `currentCongress=true`

2. **Display Recent Bills Section**

   Show for each bill:
   - Bill number (e.g., "H.R. 1234" or "S. 567")
   - Bill title (truncated to 100 chars)
   - Bill status (Introduced / In Committee / Passed House / Passed Senate / Became Law)
   - Introduction date
   - Link to full bill text on congress.gov

3. **Bill Status Indicators**

   Visual status badges:
   - **Introduced**: Gray badge
   - **In Committee**: Yellow badge
   - **Passed House/Senate**: Blue badge
   - **Became Law**: Green badge
   - **Failed/Vetoed**: Red badge

4. **Bill Status Mapping**

   Create mapping file: `Union 2.8/backend/data/bill-status-mapping.js`

   Map Congress.gov statuses to user-friendly labels:
   ```javascript
   {
     'INTRODUCED': 'Introduced',
     'REFERRED': 'In Committee',
     'REPORTED': 'Reported from Committee',
     'PASSED_HOUSE': 'Passed House',
     'PASSED_SENATE': 'Passed Senate',
     'BECAME_LAW': 'Became Law',
     // etc.
   }
   ```

5. **Sponsored vs Cosponsored**

   Two tabs or sections:
   - **Sponsored** (primary author)
   - **Cosponsored** (supporter)
   - Default: Show sponsored bills
   - Count badge: "Sponsored (24) | Cosponsored (143)"

6. **Legislative Focus Analysis**

   Analyze bills to show focus areas:
   - Categorize by subject (Healthcare, Education, Defense, etc.)
   - Show top 3 focus areas
   - Example: "Primary focus: Healthcare (6 bills), Education (4 bills), Environment (3 bills)"

Files to create/modify:
- `Union 2.8/backend/routes/api.js` (add bills endpoint)
- `Union 2.8/backend/data/bill-status-mapping.js` (new file)
- `Union 2.9/union-v2.9-enhanced.html` (add to profile)

Success criteria:
- Recent bills display correctly
- Status badges are accurate and clear
- Links to congress.gov work
- Sponsored vs cosponsored is clear
- Focus area analysis provides insights
```

---

## 🤝 PHASE 4: Civic Engagement Tools

**Estimated Time**: 8-10 hours
**Complexity**: Medium
**Dependencies**: None (uses existing data)

### **Prompt 4.1: Direct Contact Tools**

```
Let's add direct contact tools to Union v2.9 to help citizens communicate with their representatives.

Please implement:

1. **Contact Action Panel**

   Add to representative cards and profile pages:
   - "Contact Your Representative" section
   - Multiple contact methods
   - Clear calls to action

2. **Email Template Tool**

   **Features:**
   - "Email Your Rep" button
   - Opens modal with email template
   - Template fields:
     * Issue category dropdown (Healthcare, Education, Environment, etc.)
     * Pre-filled representative address (if available)
     * Template text with placeholders
     * User can edit before sending

   **Template Example:**
   ```
   Dear [Representative/Senator] [Last Name],

   I am writing to you as your constituent from [City], [State] regarding [Issue].

   [User's message here]

   I urge you to [specific action].

   Thank you for your service.

   Sincerely,
   [User's name]
   ```

   **Implementation:**
   - Copy template to clipboard, OR
   - Open mailto: link with pre-filled content, OR
   - Submit through contact form (if rep provides API)

3. **Click-to-Call Phone Links**

   - Display office phone number
   - Format: `tel:+1-202-555-0100`
   - Works on mobile devices
   - Icon: Phone symbol
   - Label: "Call Washington Office"

4. **Office Visit Information**

   - "Visit Office" button
   - Shows office addresses (DC + district offices)
   - Link to Google Maps
   - Office hours (if available)
   - Appointment scheduling info

5. **Social Media Quick Actions**

   - "Tweet at Representative" button
   - Opens Twitter with pre-filled mention
   - "Message on Facebook" button
   - Quick, low-friction engagement

6. **Schedule Appointment Link**

   - "Schedule Meeting" button
   - Links to representative's scheduling system (if available)
   - Or provides contact instructions
   - Tooltip: "Many representatives offer constituent meetings by appointment"

Files to modify:
- `Union 2.9/union-v2.9-enhanced.html` (add contact panel)
- Create email template modal
- Add styling for contact buttons

Success criteria:
- All contact methods work correctly
- Email templates are helpful and editable
- Phone links work on mobile
- Maps links open correctly
- Social media links pre-fill correctly
```

---

### **Prompt 4.2: Educational Content**

```
Let's add educational content to Union v2.9 to help users understand how Congress works.

Many citizens don't understand the legislative process. Let's make it accessible and engaging.

Please implement:

1. **Create Education Section**

   Add new page or section: "How Congress Works"

   Navigation: Add to main menu

2. **Content Areas**

   **How Congress Works Explainer**
   - What is Congress?
   - Two chambers: Senate and House
   - How laws are made (simplified flowchart)
   - Checks and balances
   - Plain language, 8th grade reading level

   **Senate vs House Comparison**
   - Table comparing Senate and House
   - Members: 100 vs 435
   - Terms: 6 years vs 2 years
   - Representation: Equal by state vs by population
   - Special powers of each chamber

   **What Does My Representative Do?**
   - Represent constituents
   - Propose and vote on legislation
   - Serve on committees
   - Constituent services
   - Town halls and meetings

   **Glossary of Terms**
   - Bill
   - Amendment
   - Filibuster
   - Cloture
   - Markup
   - Conference Committee
   - [20-30 key terms]

   Tooltips throughout site linking to glossary

   **How to Be Heard - Civic Tips**
   - Contact your representatives regularly
   - Be specific about issues
   - Attend town halls
   - Join advocacy groups
   - Vote in every election
   - 5-10 actionable tips

3. **Interactive Elements**

   **Bill Journey Flowchart**
   - Visual flowchart of how a bill becomes law
   - Click through stages
   - Animated or interactive

   **Congress Quiz** (optional)
   - 5-10 questions about Congress
   - Educational and fun
   - Share results

4. **Design Principles**

   - Visually appealing (infographics, icons)
   - Mobile-friendly
   - Scannable (headers, bullets, short paragraphs)
   - Accessible to all reading levels
   - Non-partisan and factual

5. **Contextual Education**

   Throughout the site, add tooltips:
   - Hover over "Committee" → shows definition
   - Hover over "Seniority" → explains significance
   - Hover over bill status → shows what it means

Files to create:
- `Union 2.9/education.html` (new page)
- `Union 2.9/glossary.json` (terms and definitions)
- Update `Union 2.9/union-v2.9-enhanced.html` (add tooltips)

Success criteria:
- Educational content is clear and accurate
- Plain language (8th grade level)
- Visual aids enhance understanding
- Glossary terms are comprehensive
- Tooltips provide helpful context
- Non-partisan presentation
```

---

## 📊 Success Metrics

After completing all phases, Union v2.9 should meet these criteria:

### **Phase 1 Success Metrics**
- ✅ Social media links display on 100% of cards with data
- ✅ External resource links (5+ per rep) all functional
- ✅ Seniority badges show correctly for senators
- ✅ Congress session info displays accurately

### **Phase 2 Success Metrics**
- ✅ All 535 representatives in database
- ✅ Search returns results in < 100ms
- ✅ Filters combine correctly
- ✅ 20 results per page with pagination

### **Phase 3 Success Metrics**
- ✅ Profile pages/modals display rich information
- ✅ Committee assignments show with descriptions
- ✅ Recent bills (10+) display with status
- ✅ All data loads < 2 seconds

### **Phase 4 Success Metrics**
- ✅ Contact tools functional (email, phone, office)
- ✅ Educational content comprehensive (5+ sections)
- ✅ Glossary with 20+ terms
- ✅ Tooltips provide contextual help

### **Overall Platform Metrics**
- ✅ Lighthouse score: 90+ (desktop), 85+ (mobile)
- ✅ Accessibility: WCAG AA compliant
- ✅ Test coverage: 95%+ passing
- ✅ API response times: < 500ms (cached)
- ✅ Browser compatibility: Chrome, Firefox, Safari, Edge
- ✅ Mobile responsive: iOS and Android

---

## 🔧 Technical Notes

### **API Rate Limits**
- Congress.gov: 5,000 requests/hour
- Geocodio: 1,000 requests/day (current tier)
- Implement caching to stay within limits

### **Performance Optimization**
- Use Redis for production caching
- Lazy load images
- Code splitting for large features
- Service worker for offline capability

### **Error Handling**
- Circuit breakers on all API calls
- Graceful degradation when APIs unavailable
- User-friendly error messages
- Comprehensive logging

### **Security**
- Sanitize all user input
- XSS protection enabled
- CORS properly configured
- API keys secured in environment variables

### **Testing**
- Add tests for each new feature
- Maintain 100% test pass rate
- E2E tests for critical user flows

---

## 🚀 Deployment Checklist

Before deploying each phase to production:

1. ✅ All tests passing (100%)
2. ✅ Lighthouse score meets targets
3. ✅ Accessibility audit complete (WCAG AA)
4. ✅ Cross-browser testing complete
5. ✅ Mobile responsive verified
6. ✅ API rate limits respected
7. ✅ Error handling tested
8. ✅ Performance benchmarks met
9. ✅ Security audit complete
10. ✅ Documentation updated

---

## 📚 Additional Resources

### **API Documentation**
- Congress.gov API: https://api.congress.gov/
- Geocodio API: https://www.geocod.io/docs/

### **Design Resources**
- Union Design System: `Union 2.8/UNION-V2.8-DESIGN-SYSTEM.md`
- Pentagram Design Phase 2: `Union 2.8/PENTAGRAM_DESIGN_PHASE_2.md`

### **Development Guides**
- Testing Guide: `Union 2.8/TEST_REPORT.md`
- Deployment Guide: `Union 2.8/DEPLOYMENT_GUIDE.md`
- Rollback Procedures: `Union 2.8/ROLLBACK_PROCEDURES.md`

---

## 💡 Tips for Implementation

1. **Start Small**: Begin with Phase 1.1, complete it fully, then move to 1.2
2. **Test Incrementally**: Test each feature as you build it
3. **Commit Often**: Commit after each completed prompt
4. **Use Existing Patterns**: Follow existing code patterns in the codebase
5. **Ask for Help**: If stuck, refer to existing documentation or ask for clarification

---

**Ready to build? Start with Phase 1.1 and work your way through!** 🚀

Each prompt is designed to be comprehensive and self-contained. Copy, paste, and let Claude Code handle the implementation.

---

*Generated: September 30, 2025*
*Version: 2.9.0*
*Status: Ready for Phase Development*
