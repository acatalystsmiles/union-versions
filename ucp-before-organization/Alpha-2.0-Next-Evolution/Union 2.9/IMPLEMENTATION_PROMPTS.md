# Union v2.9 Implementation Guide

**Version**: 2.9.0
**Status**: ✅ Phase 1 Complete | 🔄 Phase 2 Ready
**Current Progress**: Social media, resources, seniority, Congress info ✓ | Database & search complete ✓

---

## 📍 **Where You Are Now**

```
✅ Phase 1: Quick Enhancements (COMPLETE)
   ✅ 1.1 Social Media Integration
   ✅ 1.2 External Resource Links
   ✅ 1.3 Seniority & Congress Info

✅ Phase 2: Complete Database (COMPLETE)
   ✅ 2.1 All 538 Members Fetched
   ✅ 2.2 Search Interface Built

→ Phase 3: Enhanced Profiles (READY TO START)
   ⬜ 3.1 Committee Information
   ⬜ 3.2 Recent Bills & Legislation
   ⬜ 3.3 Voting Record

→ Phase 4: Civic Engagement
→ Phase 5: Production Ready
```

---

## 🎯 **How to Use This Guide**

1. Find your current phase below
2. Copy the **entire prompt** for that milestone
3. Paste it into Claude Code
4. I'll implement it step-by-step
5. Test the results
6. Move to next milestone

**Pro tip**: Each prompt is self-contained. You can skip around if you want different features first!

---

# ✅ PHASE 1: COMPLETE

You've finished Phase 1! Your representative cards now include:
- ✅ Social media links (Twitter, Facebook, YouTube)
- ✅ External resources (OpenSecrets, GovTrack, Ballotpedia, Wikipedia)
- ✅ Senator seniority badges
- ✅ Congress session info with next election dates

---

# ✅ PHASE 2: COMPLETE

You've finished Phase 2! You now have:
- ✅ Complete database of all 538 congressional members
- ✅ API endpoint: `/api/representatives/all`
- ✅ Searchable directory with real-time filtering
- ✅ Filters for chamber, state, and party
- ✅ Pagination (20 per page)

**Try it**: Click "Browse All 538 Representatives" and search for your favorite legislator!

---

# 📊 PHASE 3: ENHANCED PROFILES

## What You'll Build

Rich, detailed profile pages for every representative including:
- Committee assignments with descriptions
- Recent sponsored bills with status tracking
- Voting record summaries
- Legislative effectiveness scores
- Full biographical information

**Estimated Time**: 15-18 hours (2-3 days)

---

## **Milestone 3.1: Committee Information**

### What This Does
Shows which committees each representative serves on, their role (Chair, Ranking Member, etc.), and what those committees do.

### Copy This Prompt:

```
Add committee assignment information to representative profiles using Congress.gov API.

CONTEXT:
- Congress.gov provides committee data for each member
- API endpoint available: /member/{bioguideId}/committee-assignments
- Need to display committees, subcommittees, and leadership roles

TASK OVERVIEW:
Build a new "Committees" section that shows:
1. All committee assignments
2. Subcommittee memberships
3. Leadership positions (Chair, Ranking Member, Vice Chair)
4. Brief descriptions of what each committee does
5. Links to official committee websites

TECHNICAL REQUIREMENTS:

1. Backend Service (congressional-service.js):
   - Add function: getCommitteeAssignments(bioguideId)
   - Fetch from: https://api.congress.gov/v3/member/{bioguideId}/committee-assignments
   - Extract: committee name, type (standing/joint/select), role, subcommittees
   - Cache with 7-day TTL (committees don't change often)

2. Committee Descriptions (create lookup object):
   Add these major committees:
   - Armed Services: "Oversees military and defense policy"
   - Appropriations: "Controls federal spending and budget"
   - Finance/Ways and Means: "Tax policy and revenue"
   - Foreign Relations/Foreign Affairs: "International relations and treaties"
   - Judiciary: "Courts, law, and constitutional amendments"
   - [Include ~30 major committees]

3. API Route (routes/api.js):
   - Endpoint: GET /api/representatives/{bioguideId}/committees
   - Returns: Committee list with descriptions and roles
   - Include in enhanced profile: ?enhanced=true already calls this

4. Frontend (union-v2.9-enhanced.html):
   - Add "Committees" expandable section to representative cards
   - Show committee name as header
   - Display role (Member, Chair, Ranking Member) with visual badge
   - Show brief description
   - List subcommittees if any
   - Make section collapsible/expandable
   - Style with Union 2.7 aesthetic

DESIGN REQUIREMENTS:
- Leadership roles (Chair, Ranking) in bold or highlighted
- Committee descriptions in smaller, gray text
- Subcommittees indented or nested
- Collapsible section (expand/collapse arrow)
- Link to official committee page if available
- Responsive on mobile

DELIVERABLE:
- Committee data fetching from Congress.gov
- New committees endpoint
- Committees section on cards
- ~30 committee descriptions
- Clean, organized display

TEST WITH:
- bioguideId: W000817 (Elizabeth Warren - Banking, Armed Services, etc.)
- bioguideId: O000174 (Jon Ossoff - Judiciary, Homeland Security)
- Should show multiple committees with leadership roles

Execute this and show me the committees section on a test representative.
```

---

## **Milestone 3.2: Recent Bills & Legislative Activity**

### What This Does
Displays the most recent bills each representative has sponsored, their current status, and links to read the full text.

### Copy This Prompt:

```
Add recent bills and legislative activity to representative profiles.

CONTEXT:
- Congress.gov Bills API provides sponsored/cosponsored legislation
- Need to show recent activity to understand representative's priorities
- Include bill status tracking (Introduced, Passed House, Became Law, etc.)

TASK OVERVIEW:
Build a "Recent Bills" section showing:
1. Top 10 sponsored bills (most recent)
2. Bill number, title, and introduction date
3. Current status with color coding
4. Link to full bill text on congress.gov
5. Summary statistics (total bills sponsored this congress)

TECHNICAL REQUIREMENTS:

1. Backend Service (congressional-service.js):
   - Add function: getSponsoredLegislation(bioguideId, limit = 10)
   - Endpoint: https://api.congress.gov/v3/member/{bioguideId}/sponsored-legislation?limit=10&congress=119
   - Extract: bill number, title, introducedDate, latestAction, url
   - Add function: getCosponsoredLegislation(bioguideId, limit = 5)
   - Cache with 24-hour TTL

2. Bill Status Mapping (create mapping):
   Map latestAction.text to status:
   - "Introduced" → Gray badge, "Introduced in {chamber}"
   - "Referred to Committee" → Yellow, "In Committee Review"
   - "Passed House" or "Passed Senate" → Blue, "Passed One Chamber"
   - "Presented to President" → Purple, "Awaiting Signature"
   - "Became Law" or "Became Public Law" → Green, "Enacted"
   - "Failed" or "Vetoed" → Red, "Did Not Pass"

3. API Route (routes/api.js):
   - GET /api/representatives/{bioguideId}/legislation
   - Query params: type (sponsored|cosponsored|all), limit (default 10)
   - Returns: Bills with status, URLs, dates

4. Frontend (union-v2.9-enhanced.html):
   - Add "Legislative Activity" section after committees
   - Show summary: "Sponsored X bills | Cosponsored Y bills in 119th Congress"
   - List bills with:
     * Bill number as header (H.R. 1234, S. 567)
     * Short title (truncate if > 80 chars)
     * Status badge with color
     * Introduction date
     * "Read Bill" link → congress.gov
   - Make section expandable (show 5, expand for 10)
   - Style with Union 2.7 aesthetic

STATUS BADGE DESIGN:
- Small pill shape
- Color-coded background
- White or dark text for contrast
- Icon optional (✓ for passed, ⏱ for pending)

DESIGN REQUIREMENTS:
- Clean list layout
- Status immediately visible
- Truncated titles with "..." and expand option
- Links clearly marked
- Hover effects on bill items
- Mobile-friendly

DELIVERABLE:
- Bill fetching functions
- Status mapping logic
- New legislation endpoint
- Bills section on profiles
- Color-coded status badges
- Links to congress.gov

TEST WITH:
- Elizabeth Warren (prolific sponsor)
- Any House member from CA or TX
- Check for variety of bill statuses

Execute this and show me the bills section with different status types.
```

---

## **Milestone 3.3: Voting Record Summary**

### What This Does
Shows how often representatives vote, their participation rate, and links to detailed voting history.

### Copy This Prompt:

```
Add voting record summary to representative profiles.

CONTEXT:
- Congress.gov provides voting record data
- Show participation rate and key vote information
- Help users understand representative's engagement

TASK OVERVIEW:
Create a "Voting Record" section with:
1. Participation rate (% of votes attended)
2. Number of votes this congress
3. Link to full voting history on GovTrack or Congress.gov
4. Optional: Party line voting percentage

TECHNICAL REQUIREMENTS:

1. Backend Service (congressional-service.js):
   - Add function: getVotingRecord(bioguideId, congress = 119)
   - Endpoint: https://api.congress.gov/v3/member/{bioguideId}/votes?congress=119
   - Calculate:
     * Total votes available
     * Votes where member voted (Yea/Nay/Present)
     * Participation rate = (votes cast / total votes) × 100
   - Cache with 24-hour TTL

2. API Route:
   - GET /api/representatives/{bioguideId}/voting-record
   - Returns: participation rate, vote counts, congress number

3. Frontend (union-v2.9-enhanced.html):
   - Add "Voting Record" section after bills
   - Display:
     * Participation rate with progress bar
     * "X votes in 119th Congress"
     * Color code: >95% green, 80-95% yellow, <80% orange
   - Link to external voting history:
     * GovTrack: https://www.govtrack.us/congress/members/{govtrack_id}
     * Or Congress.gov voting page
   - Keep it simple - full analysis can be external

DESIGN REQUIREMENTS:
- Clean, at-a-glance information
- Progress bar or percentage display
- Link to detailed external analysis
- Don't editorialize - just show data
- Match Union 2.7 aesthetic

DELIVERABLE:
- Voting record fetching
- Participation rate calculation
- Voting record section
- Progress bar visualization
- Links to detailed history

TEST WITH:
- Active senators and representatives
- Check participation rates
- Verify calculations

Execute this and show me the voting record section.
```

---

# 🎨 PHASE 4: CIVIC ENGAGEMENT

## What You'll Build

Tools that help citizens actually engage with their representatives:
- Direct contact methods (call, email, visit)
- Email template generator
- Educational content about how Congress works
- Glossary of congressional terms

**Estimated Time**: 10-12 hours (1-2 days)

---

## **Milestone 4.1: Contact & Action Tools**

### Copy This Prompt:

```
Create "Take Action" contact tools to help users reach their representatives.

TASK:
Build a prominent "Contact" section with:
1. Call Office button (tel: link)
2. Email/Contact Form button
3. Visit Office (address with Google Maps link)
4. Social media quick links (already done in Phase 1)
5. Email template generator

FEATURES:

1. Click-to-Call:
   - Format: tel: link with phone number
   - Display office hours if available
   - Add note: "Calling is most effective for urgent issues"

2. Email Template Generator:
   - Topic dropdown: General | Healthcare | Environment | Economy | Education | Other
   - Auto-generate template with:
     * Proper salutation: "Dear Senator/Representative [Name]"
     * Subject line based on topic
     * Template body with [YOUR MESSAGE HERE] placeholder
     * Respectful closing
   - "Copy to Clipboard" button
   - "Open in Email Client" button (mailto: link)

3. Office Address:
   - Display full address
   - "Get Directions" button → Google Maps link
   - Office hours if available

4. Best Practices Tip Box:
   - "Be specific and personal"
   - "Mention you're a constituent"
   - "One issue per message"
   - "Be respectful"

DESIGN:
- Prominent placement on card
- Action buttons in civic blue
- Template generator as modal or expandable section
- Clean, encouraging design
- Mobile-friendly

DELIVERABLE:
- Click-to-call buttons
- Email template generator with 5+ topics
- Copy to clipboard functionality
- Google Maps integration
- Engagement tips

TEST BY:
- Generating template for healthcare topic
- Copying to clipboard
- Opening Maps link

Execute this.
```

---

## **Milestone 4.2: Educational Content**

### Copy This Prompt:

```
Add educational content to help users understand how Congress works.

TASK:
Create an "About Congress" or "Learn" section with:

1. Explainer Pages (create new HTML pages or modals):
   - "How Congress Works" (bicameral system, checks/balances)
   - "Senate vs. House: Key Differences" (terms, powers, structure)
   - "How a Bill Becomes Law" (introduction → law flowchart)
   - "Understanding Committees" (types, roles, importance)
   - "How to Contact Your Representative Effectively"

2. Contextual Tooltips Throughout UI:
   - Hover "Committee Chair" → "Leads committee, sets agenda, decides which bills get hearings"
   - Hover "Ranking Member" → "Senior minority party member on committee"
   - Hover "Seniority" → "Length of continuous service in the Senate"
   - Hover "Cosponsor" → "Supports bill but didn't introduce it"
   - Hover "Quorum" → "Minimum members needed to conduct business"
   - Add 20+ tooltips for congressional terms

3. Glossary Page:
   - Alphabetical list of congressional terms
   - Simple, nonpartisan definitions
   - Link from any tooltip "Learn more →"

4. Writing Guidelines:
   - 8th grade reading level maximum
   - Short paragraphs (3-4 sentences)
   - Use examples
   - Nonpartisan language
   - Link to official .gov resources

DESIGN:
- Clean, readable typography
- Visual aids (icons, simple diagrams)
- Accessible from main menu
- Tooltips with ? icon or dotted underline
- Mobile-friendly

DELIVERABLE:
- 5 explainer pages/sections
- 20+ contextual tooltips
- Glossary with 30+ terms
- All at 8th grade reading level
- Links to official resources

Show me sample explainer content and tooltips.
```

---

# ⚡ PHASE 5: PRODUCTION READY

## What You'll Build

Optimize performance, deploy to production, and ensure everything is rock-solid:
- Redis caching for speed
- Performance optimization (Lighthouse 95+)
- Production deployment
- Comprehensive testing
- Monitoring and analytics

**Estimated Time**: 16-20 hours (2-3 days)

---

## **Milestone 5.1: Performance Optimization**

### Copy This Prompt:

```
Optimize Union 2.9 for production performance.

GOALS:
- API responses < 200ms (cached)
- Page load < 1 second
- Lighthouse score 95+
- Handle 1000+ concurrent users

TASKS:

1. Upgrade to Redis Caching:
   - Install Redis locally or use cloud Redis
   - Replace in-memory cache with Redis
   - Benefits: Persistent, shared across instances, faster
   - Update cache.js to use Redis client
   - Keep same TTL structure (24 hours for members, 7 days for committees)

2. Optimize Images:
   - Lazy load representative photos
   - Use progressive JPEGs
   - Add loading="lazy" to img tags
   - Consider CDN for photos (optional)

3. Code Optimization:
   - Minify CSS and JavaScript
   - Enable gzip compression on server
   - Bundle and compress assets
   - Remove unused CSS

4. Implement Service Worker (optional but recommended):
   - Cache API responses
   - Offline fallback page
   - Background sync for failed requests

5. Database Query Optimization:
   - Add indexes if using database
   - Optimize slow queries
   - Use connection pooling

6. Run Performance Audit:
   - Lighthouse audit (target 95+ score)
   - Measure API response times
   - Check Time to First Byte (TTFB)
   - Verify caching works

DELIVERABLE:
- Redis caching operational
- Images optimized and lazy-loaded
- Minified assets
- Service worker (optional)
- Lighthouse score report
- Performance comparison (before/after)

Show me Lighthouse results and response time improvements.
```

---

## **Milestone 5.2: Production Deployment**

### Copy This Prompt:

```
Deploy Union 2.9 to production hosting.

DEPLOYMENT OPTION: [Choose one: AWS, Heroku, DigitalOcean, Vercel, Netlify, Railway]

TASKS:

1. Prepare for Production:
   - Set NODE_ENV=production
   - Update environment variables
   - Remove development logging
   - Set secure session secrets
   - Enable CORS for production domain only

2. Choose Hosting & Deploy:

   OPTION A - Heroku (easiest, free tier):
   - Create Heroku app
   - Add Heroku Redis addon
   - Set environment variables
   - Deploy: git push heroku main

   OPTION B - DigitalOcean (more control):
   - Create Droplet (Ubuntu 22.04)
   - Install Node.js, Redis, Nginx
   - Set up PM2 for process management
   - Configure Nginx reverse proxy

   OPTION C - AWS EC2:
   - Launch t3.small instance
   - Configure security groups
   - Install dependencies
   - Set up CloudWatch monitoring

3. Configure Domain & SSL:
   - Point domain to server IP
   - Install Let's Encrypt SSL certificate
   - Configure auto-renewal
   - Set up redirects (HTTP → HTTPS, www → non-www)

4. Set Up Monitoring:
   - UptimeRobot for uptime monitoring
   - Sentry for error tracking
   - Google Analytics (optional)
   - Server logs to file or cloud

5. Create Deployment Process:
   - Document deployment steps
   - Create rollback procedure
   - Set up automated backups
   - CI/CD with GitHub Actions (optional)

6. Smoke Test:
   - Test all critical user flows
   - Verify API endpoints work
   - Check error handling
   - Test on mobile devices
   - Verify SSL certificate

DELIVERABLE:
- Live production URL
- SSL certificate active
- Monitoring configured
- Deployment documentation
- Smoke test results
- Rollback procedure documented

Show me the live URL and deployment confirmation.
```

---

## **Milestone 5.3: Final Testing & Quality Assurance**

### Copy This Prompt:

```
Comprehensive testing and QA before public launch.

TESTING CHECKLIST:

1. Functional Testing:
   - [ ] ZIP code lookup works for all 50 states
   - [ ] Browse all representatives loads 538 members
   - [ ] Search filters work (name, chamber, state, party)
   - [ ] Pagination works correctly
   - [ ] Representative cards display all data
   - [ ] Social media links work
   - [ ] External resource links work
   - [ ] Committees load and display
   - [ ] Bills load with correct status
   - [ ] Voting records display
   - [ ] Contact tools work (tel:, mailto:, maps)
   - [ ] Email templates generate correctly
   - [ ] Back buttons navigate correctly
   - [ ] Error handling works (bad ZIP, network errors)

2. Cross-Browser Testing:
   Test in:
   - [ ] Chrome (desktop & mobile)
   - [ ] Firefox (desktop & mobile)
   - [ ] Safari (desktop & mobile)
   - [ ] Edge (desktop)

   Check:
   - Layout renders correctly
   - All features work
   - No JavaScript errors in console

3. Accessibility Testing:
   - [ ] Run WAVE accessibility checker
   - [ ] Test with screen reader (NVDA or VoiceOver)
   - [ ] Keyboard navigation works (Tab, Enter, Esc)
   - [ ] Color contrast meets WCAG AA (4.5:1)
   - [ ] All images have alt text
   - [ ] All buttons have aria-labels
   - [ ] Focus indicators visible
   - [ ] No flashing content

4. Performance Testing:
   - [ ] Lighthouse score 95+ on desktop
   - [ ] Lighthouse score 90+ on mobile
   - [ ] API responses < 500ms (first load)
   - [ ] API responses < 100ms (cached)
   - [ ] Page loads < 2 seconds on 3G
   - [ ] Images lazy load correctly

5. Security Testing:
   - [ ] API keys not exposed in frontend
   - [ ] Input validation on all forms
   - [ ] XSS prevention (no <script> injection)
   - [ ] HTTPS enforced
   - [ ] Security headers set (helmet.js)
   - [ ] Rate limiting works

6. Mobile Testing:
   Test on real devices if possible:
   - [ ] iPhone (Safari)
   - [ ] Android (Chrome)
   - [ ] Responsive design works
   - [ ] Touch targets large enough (44x44px)
   - [ ] No horizontal scrolling

DELIVERABLE:
Create test report with:
- ✅ All functional tests passed
- Browser compatibility matrix
- Accessibility score (WAVE and manual)
- Lighthouse scores (desktop & mobile)
- Performance benchmarks
- Security audit results
- Mobile device testing results
- Screenshot of any issues found
- Priority of any bugs to fix

Show me the comprehensive test report.
```

---

# 🎉 CONGRATULATIONS!

If you've completed all phases, you now have:

✅ Complete congressional database (538 members)
✅ Beautiful, accessible interface
✅ Real-time search and filtering
✅ Detailed profiles (committees, bills, voting)
✅ Social media and external resources
✅ Civic engagement tools
✅ Educational content
✅ Production-ready deployment
✅ Comprehensive testing

**Union 2.9 is ready to help citizens engage with their representatives!** 🇺🇸

---

## 📊 Quick Reference

### Your API Keys
```bash
✅ Congress.gov: WIJZnN0KjIWu2OGcCAfJy6vkKuOylktIHLMRXslF
✅ Geocodio: 88d8678b7d6b7077db668ddd8d7707d67d78660
⚠️ Google Civic: Deprecated (not needed)
❌ ProPublica: Discontinued (not available)
```

### Key Endpoints
```
GET  /api/representatives/zip/:zipCode
GET  /api/representatives/all
GET  /api/representatives/:bioguideId
GET  /api/representatives/:bioguideId/committees
GET  /api/representatives/:bioguideId/legislation
GET  /api/representatives/:bioguideId/voting-record
GET  /api/health
GET  /api/status
```

### Project Structure
```
Union 2.8/backend/          Backend API server
  ├── server.js             Express server
  ├── routes/api.js         API routes
  ├── services/             Service layer
  └── config/               Configuration

Union 2.9/                  Frontend
  ├── union-v2.9-enhanced.html    Main interface
  ├── ROADMAP.md                  Development plan
  └── IMPLEMENTATION_PROMPTS.md   This file!
```

---

## 💡 Pro Tips

1. **Test incrementally** - Don't wait until the end
2. **Commit often** - Save your progress with git
3. **Take screenshots** - Document your journey
4. **Start simple** - You can always add more later
5. **Ask questions** - I'm here to help!

---

## 📞 Need Help?

If a prompt isn't working:
1. Check that the backend server is running (localhost:3000)
2. Verify API keys in .env file
3. Check browser console for errors
4. Ask me: "Claude, what's wrong with [specific feature]?"

---

**Ready to continue? Copy the prompt for your next milestone above!** 🚀
