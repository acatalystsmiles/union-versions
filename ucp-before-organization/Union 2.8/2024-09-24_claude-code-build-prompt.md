---
created: 2024-09-24
version: v2.8-build-prompt
status: active-development
builds-on: [[2024-09-24_strategic-alignment-questions]]
integrates-with: [[2024-09-23_scandinavian-clean-landing-v2.7]], [[2024-08-28_congressional-data-scraping-strategy]]
tags: [#v2.8-unified-platform, #build-prompt, #federal-representatives, #data-integration]
---

# Union v2.8 Federal Integration - Claude Code Build Prompt

*Systematic integration of v2.7 visual excellence with v2.0 data infrastructure for federal representatives*

---

## 🎯 **Build Mission Statement**

Create Union v2.8 by enhancing the proven v2.7 Scandinavian Clean visual design with live federal congressional data, focusing on mobile-friendly navigation of 3 federal representatives per zip code with "baseball card" level detail.

**Success Criteria:**
- Beautiful, calm v2.7 aesthetic preserved
- Real congressional data (names, photos, parties, contact info)
- Mobile-optimized 3-card navigation (stack/swipe)
- Visual distinction between senators and house representatives
- Progressive disclosure educational elements
- WCAG AA accessibility maintained
- Performance optimized for real data loading

---

## 📁 **File Organization Protocol**

### **Primary Working Directory**
```
Union 2.8/
├── 2024-09-24_union-v2.8-federal-integration.html    # Main build file
├── 2024-09-24_data-integration-layer.js              # Congressional API connection
├── 2024-09-24_mobile-card-navigation.js              # 3-card stack/swipe system
├── 2024-09-24_build-progress-log.md                  # Development tracking
└── 2024-09-24_api-testing-results.md                 # Data pipeline validation
```

### **Reference Files to Consult**
- **Visual Foundation**: `CORE-PLATFORM/current/union-v2.7-scandinavian-clean/2024-09-23_scandinavian-clean-landing-v2.7.html`
- **Data Infrastructure**: `BACKEND-INFRASTRUCTURE/data-integration/2024-08-28_congressional-data-scraping-strategy.md`
- **Strategic Alignment**: `Union 2.8/2024-09-24_strategic-alignment-questions.md`

### **Integration Documentation**
- **Progress Tracking**: `ITERATION-TRACKING/version-logs/`
- **Technical Decisions**: `ANALYSIS-DOCUMENTATION/architectural-decisions/`
- **Testing Results**: `TESTING-VALIDATION/user-testing/`

---

## 🏗️ **Development Phases**

### **Phase 1: Data Pipeline Audit & Integration**
*Priority: Data accuracy and API connectivity*

#### **Tasks:**
1. **Audit existing v2.0 congressional API infrastructure**
   - Review `BACKEND-INFRASTRUCTURE/data-integration/2024-08-28_congressional-data-scraping-strategy.md`
   - Test ProPublica Congress API connectivity and rate limits
   - Validate data schema and available fields
   - Create clean data integration layer

2. **Map API data to "baseball card" requirements**
   - Name, role (Senator/Representative), state/district
   - Party affiliation, official photo URLs
   - Primary contact information (phone, email, office)
   - Committee assignments (if available)
   - Current term information

3. **Build data integration layer**
   - Create `2024-09-24_data-integration-layer.js`
   - Clean API response handling with error states
   - Data validation and fallback mechanisms
   - Rate limiting and caching for performance

#### **Deliverables:**
- Working congressional data pipeline
- Validated API connectivity
- Clean data structure for UI integration
- Documentation of available vs. planned data fields

### **Phase 2: Enhanced v2.7 Federal Experience**
*Priority: Beautiful, functional interface*

#### **Tasks:**
1. **Strip v2.7 to federal-only focus**
   - Remove state/local representative sections
   - Simplify to 3 federal representatives per zip code
   - Maintain v2.7's visual design systems and accessibility

2. **Design mobile-friendly 3-card navigation**
   - Implement card stack with preview edges
   - Swipe/tap navigation with position indicators
   - Smooth animations maintaining v2.7's progressive disclosure feel
   - Create `2024-09-24_mobile-card-navigation.js`

3. **Visual distinction for representative types**
   - Senate icons/styling vs House icons/styling
   - Clear labeling: "Senator" vs "Representative"
   - State-wide vs district-specific indicators
   - Maintain v2.7's color palette and typography

4. **Progressive disclosure educational elements**
   - Hover/tap explanations for roles and terms
   - "Learn more" links to external civic education
   - Contextual help without overwhelming the interface

#### **Deliverables:**
- Federal-focused v2.7 interface
- Mobile-optimized 3-card navigation system
- Real congressional data integration
- Educational hover/tap elements

### **Phase 3: Core Feature Validation**
*Priority: Polish and performance*

#### **Tasks:**
1. **Data accuracy and completeness testing**
   - Validate representative information across multiple zip codes
   - Test edge cases (new districts, vacant seats)
   - Ensure graceful handling of missing data
   - Performance testing with real API calls

2. **Mobile user experience validation**
   - Cross-device testing (iOS, Android, tablets)
   - Touch interaction optimization
   - Loading states and error handling
   - Accessibility compliance with real data

3. **Performance optimization**
   - API response caching strategies
   - Image loading optimization
   - Progressive loading for 3-card system
   - Core Web Vitals maintenance

#### **Deliverables:**
- Polished, tested federal representative experience
- Performance-optimized data loading
- Cross-device validated mobile experience
- Ready for demonstration and user feedback

---

## 💻 **Technical Specifications**

### **Data Integration Requirements**

#### **API Sources**
- **Primary**: ProPublica Congress API for current member data
- **Backup**: Congress.gov data integration
- **Images**: Official congressional photo sources

#### **Data Schema (Per Representative)**
```javascript
{
  // Required "baseball card" fields
  name: "Elizabeth Warren",
  role: "Senator", // "Senator" or "Representative"
  state: "MA",
  district: null, // null for senators, number for reps
  party: "Democrat",
  photo_url: "https://...",

  // Contact information (when available)
  contact: {
    phone: "202-224-4543",
    email: "senator@warren.senate.gov",
    office: "309 Hart Senate Office Building"
  },

  // Term information
  term: {
    start: "2019-01-03",
    end: "2025-01-03",
    length: 6 // years
  },

  // Committee info (when available)
  committees: [
    {
      name: "Banking, Housing, and Urban Affairs",
      role: "Member" // or "Chair", "Ranking Member"
    }
  ],

  // Data source attribution
  data_source: "ProPublica Congress API",
  last_updated: "2024-09-24T10:30:00Z"
}
```

### **Mobile Navigation Specifications**

#### **Card Stack System**
- **Desktop**: Side-by-side cards with hover states
- **Mobile**: Stacked cards with swipe/tap navigation
- **Tablet**: Horizontal scrollable card row
- **Indicators**: Clear "1 of 3" or dot navigation
- **Animation**: Smooth transitions maintaining v2.7 feel

#### **Progressive Disclosure**
- **Level 1**: Name, role, party, photo (always visible)
- **Level 2**: Contact info, term details (on hover/tap)
- **Level 3**: Committee info, educational context (progressive reveal)
- **Level 4**: External links for deeper learning

### **Visual Design Specifications**

#### **Preserve v2.7 Elements**
- **Color palette**: Federal blue primary, clean whites, subtle grays
- **Typography**: Lora/IBM Plex Sans hierarchy maintained
- **Spacing**: Generous white space, calm aesthetic
- **Animations**: Subtle, purposeful, non-distracting
- **Accessibility**: WCAG AA compliance throughout

#### **New Federal-Specific Elements**
- **Senate indicator**: Capitol dome icon or "State-wide" label
- **House indicator**: Building icon or "District X" label
- **Party indication**: Subtle color coding or text label
- **Term information**: "6-year term" vs "2-year term" context

---

## 🧪 **Testing & Validation**

### **Data Pipeline Testing**
- **API connectivity**: Verify ProPublica API access and rate limits
- **Data completeness**: Test multiple zip codes for data coverage
- **Error handling**: Graceful degradation for API failures
- **Performance**: Response times and caching effectiveness

### **User Experience Testing**
- **Mobile navigation**: Swipe/tap interactions across devices
- **Progressive disclosure**: Hover states and educational elements
- **Accessibility**: Screen reader, keyboard navigation, touch targets
- **Visual hierarchy**: Information scanning and comprehension

### **Performance Testing**
- **Core Web Vitals**: Maintain 85+ performance scores
- **Loading states**: Smooth data fetching with appropriate feedback
- **Image optimization**: Congressional photos loading efficiently
- **Caching**: Appropriate API response caching

---

## 📋 **Development Checklist**

### **Phase 1: Data Integration**
- [ ] Review existing v2.0 congressional data infrastructure
- [ ] Test ProPublica Congress API connectivity
- [ ] Map available data fields to UI requirements
- [ ] Build clean data integration layer
- [ ] Create error handling and fallback mechanisms
- [ ] Document data coverage and limitations

### **Phase 2: Interface Development**
- [ ] Strip v2.7 to federal-only representatives
- [ ] Design and implement 3-card stack navigation
- [ ] Add visual distinction between senators and representatives
- [ ] Integrate real congressional data with UI
- [ ] Implement progressive disclosure educational elements
- [ ] Test mobile interactions and responsiveness

### **Phase 3: Polish & Validation**
- [ ] Cross-device testing and optimization
- [ ] Performance optimization with real data
- [ ] Accessibility validation with screen readers
- [ ] Data accuracy testing across multiple zip codes
- [ ] Visual polish and animation refinement
- [ ] Documentation and deployment preparation

---

## 🎯 **Success Metrics**

### **Technical Success**
- **API Integration**: 95%+ successful data retrieval
- **Performance**: Core Web Vitals scores 85+
- **Accessibility**: WCAG AA compliance maintained
- **Mobile Experience**: Smooth navigation across all devices

### **User Experience Success**
- **Visual Consistency**: v2.7 aesthetic preserved
- **Information Clarity**: "Baseball card" data clearly presented
- **Educational Value**: Users understand representative roles
- **Functional Utility**: Contact information accessible and accurate

### **Demonstration Success**
- **Data Accuracy**: Real, current congressional information
- **Visual Polish**: Beautiful, calm, professional appearance
- **Mobile Optimization**: Perfect experience on phones and tablets
- **Civic Empowerment**: Clear path to contacting representatives

---

## 🚀 **Build Instructions**

### **Starting Point**
1. **Read the strategic alignment document**: `Union 2.8/2024-09-24_strategic-alignment-questions.md`
2. **Review v2.7 visual foundation**: `CORE-PLATFORM/current/union-v2.7-scandinavian-clean/2024-09-23_scandinavian-clean-landing-v2.7.html`
3. **Examine data infrastructure**: `BACKEND-INFRASTRUCTURE/data-integration/2024-08-28_congressional-data-scraping-strategy.md`

### **Development Process**
1. **Start with Phase 1**: Data pipeline audit and integration
2. **Document progress**: Create `2024-09-24_build-progress-log.md` tracking decisions and challenges
3. **Test iteratively**: Validate each component before moving to next phase
4. **Maintain organization**: Follow file naming conventions and cross-reference documentation

### **Quality Gates**
- Each phase must be complete and validated before proceeding
- Maintain v2.7's accessibility and performance standards throughout
- Document any data limitations or API challenges discovered
- Ensure mobile experience is polished and intuitive

---

## 🔗 **Integration with File Organization System**

### **Documentation Protocol**
- **Progress logs**: `ITERATION-TRACKING/version-logs/2024-09-24_v2.8-build-progress.md`
- **Technical decisions**: `ANALYSIS-DOCUMENTATION/architectural-decisions/2024-09-24_federal-integration-architecture.md`
- **Testing results**: `TESTING-VALIDATION/automated-testing/2024-09-24_v2.8-validation-results.md`

### **Cross-Reference Links**
- Update `README.md` with v2.8 development status
- Link related documents using `[[filename]]` syntax
- Tag files appropriately: `#v2.8-unified-platform`, `#federal-representatives`, `#data-integration`

### **Version Control**
- Major milestones: Commit with `🚀 [MILESTONE]` format
- Technical updates: Commit with `⚙️ [INFRA]` format
- UX improvements: Commit with `🎨 [UX]` format
- Follow branch strategy: `development/v2.8-federal-integration`

---

## ✨ **Ready to Build**

This prompt provides the complete foundation for creating Union v2.8. The approach honors the strategic alignment we've established while maintaining the sophisticated organizational system we've built.

**Key Principles:**
- **Visual excellence first**: Preserve v2.7's beautiful, calm aesthetic
- **Data accuracy priority**: Ensure congressional information is current and correct
- **Mobile optimization**: Perfect experience across all devices
- **Progressive complexity**: Build foundation for future sophisticated features
- **Documentation rigor**: Maintain professional development standards

**The foundation is set. The vision is clear. Let's build Union v2.8! 💙**

---

*This build prompt integrates seamlessly with our new file organization system while providing clear, actionable guidance for creating the Union experience we've strategically aligned on building.*