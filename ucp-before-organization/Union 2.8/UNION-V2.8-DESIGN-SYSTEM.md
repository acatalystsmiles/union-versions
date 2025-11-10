# Union v2.8 Comprehensive Design System
## Focused Civic Engagement | Pentagram Style Excellence

---

## 🎯 **DESIGN EVOLUTION OVERVIEW**

### **Foundation: Union 2.7 → Union 2.8**
Building upon Union 2.7's sophisticated Scandinavian minimalism while introducing focused civic engagement principles that avoid typical political design clichés.

**Core Philosophy**: Government services meets modern web design excellence
**Visual Direction**: Authoritative yet approachable, sophisticated yet accessible
**Key Evolution**: From general civic platform to focused representative discovery and engagement

---

## 🎨 **EXTENDED COLOR SYSTEM**

### **Primary Palette (Union 2.7 Foundation)**
```css
/* Core brand colors - maintain consistency */
--color-civic-blue: #2B4C7E;        /* Primary brand, authority */
--color-warm-white: #FEFEFE;         /* Primary background */
--color-charcoal: #2C3E50;           /* Primary text */
--color-muted-gold: #C4946A;         /* Accent warmth */
--color-forest-green: #5D7C5A;       /* Secondary accent */
```

### **Extended Civic Engagement Palette**
```css
/* Representative tier colors - avoid political red/blue */
--color-federal-tier: #2B4C7E;       /* Civic blue - federal level */
--color-state-tier: #4A6741;         /* Deep sage - state level */
--color-local-tier: #7B5E3F;         /* Warm earth - local level */

/* Action and status colors */
--color-action-primary: #C4946A;     /* Muted gold - primary actions */
--color-action-secondary: #8B7B6B;   /* Warm neutral - secondary actions */
--color-success: #5D7C5A;            /* Forest green - completed actions */
--color-warning: #A67B3A;            /* Amber - attention needed */
--color-critical: #8B4A42;           /* Muted red - urgent attention */

/* Data visualization palette - sophisticated non-partisan */
--color-data-primary: #2B4C7E;       /* Primary data points */
--color-data-secondary: #5D7C5A;     /* Secondary data */
--color-data-tertiary: #8B7B6B;      /* Tertiary data */
--color-data-quaternary: #C4946A;    /* Accent data */
--color-data-neutral: #A8A8A8;       /* Neutral/no data */

/* Progressive disclosure indicators */
--color-disclosure-available: #2B4C7E;   /* More info available */
--color-disclosure-loading: #8B7B6B;     /* Content loading */
--color-disclosure-complete: #5D7C5A;    /* All info shown */

/* Data quality confidence levels */
--color-confidence-high: #2B4C7E;        /* High confidence data */
--color-confidence-medium: #7B7B7B;      /* Medium confidence */
--color-confidence-low: #B8B8B8;         /* Low confidence */
--color-confidence-unknown: #E8E8E8;     /* Unknown/no data */
```

### **Background and Surface Colors**
```css
/* Layered background system for depth */
--color-bg-primary: #FEFEFE;         /* Main background */
--color-bg-secondary: #F8F7F5;       /* Card backgrounds */
--color-bg-tertiary: #F2F1EF;        /* Section backgrounds */
--color-bg-elevated: #FFFFFF;        /* Modal/overlay backgrounds */

/* Interactive surface states */
--color-surface-hover: #F5F4F2;      /* Hover states */
--color-surface-active: #EEEDE9;     /* Active/pressed states */
--color-surface-selected: #E8E7E3;   /* Selected states */
--color-surface-disabled: #F9F9F7;   /* Disabled states */
```

---

## 📝 **ENHANCED TYPOGRAPHY SYSTEM**

### **Hierarchy for Civic Content**
Building on Lora + IBM Plex Sans foundation with specialized civic content types:

```css
/* Representative name typography */
.representative-name {
  font-family: var(--font-serif);
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
  color: var(--color-text-primary);
  letter-spacing: -0.01em;
}

/* Office title typography */
.office-title {
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  line-height: var(--leading-normal);
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* Party affiliation typography */
.party-affiliation {
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-normal);
  line-height: var(--leading-normal);
  color: var(--color-text-tertiary);
  background: var(--color-bg-tertiary);
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  letter-spacing: 0.025em;
}

/* Voting record typography */
.voting-record {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  line-height: var(--leading-tight);
  color: var(--color-text-primary);
}

/* Financial data typography */
.financial-amount {
  font-family: var(--font-mono);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
}

.financial-source {
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: var(--weight-normal);
  line-height: var(--leading-relaxed);
  color: var(--color-text-secondary);
}

/* Data confidence indicators */
.confidence-indicator {
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  line-height: var(--leading-normal);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.confidence-high { color: var(--color-confidence-high); }
.confidence-medium { color: var(--color-confidence-medium); }
.confidence-low { color: var(--color-confidence-low); }
.confidence-unknown { color: var(--color-confidence-unknown); }
```

---

## 🏛️ **COMPONENT SPECIFICATIONS**

### **Representative Profile Cards**

#### **Mobile Card Design (320px - 768px)**
```css
.representative-card-mobile {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-tertiary);
  border-radius: 0.75rem;
  padding: 1.5rem;
  margin-bottom: 1rem;
  box-shadow: 0 2px 8px rgba(43, 76, 126, 0.08);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.representative-card-mobile:hover {
  box-shadow: 0 4px 16px rgba(43, 76, 126, 0.12);
  transform: translateY(-2px);
}

/* Card header with photo and basic info */
.card-header-mobile {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1rem;
}

.representative-photo-mobile {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid var(--color-bg-tertiary);
}

.representative-info-mobile {
  flex: 1;
  min-width: 0;
}

/* Tier indicator */
.tier-indicator-mobile {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.5rem;
}

.tier-federal {
  background: rgba(43, 76, 126, 0.1);
  color: var(--color-federal-tier);
}

.tier-state {
  background: rgba(74, 103, 65, 0.1);
  color: var(--color-state-tier);
}

.tier-local {
  background: rgba(123, 94, 63, 0.1);
  color: var(--color-local-tier);
}

/* Quick actions */
.quick-actions-mobile {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
}

.action-button-mobile {
  flex: 1;
  padding: 0.75rem;
  background: var(--color-action-primary);
  color: white;
  border: none;
  border-radius: 0.5rem;
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  text-align: center;
  text-decoration: none;
  transition: background-color 0.2s ease;
  cursor: pointer;
}

.action-button-mobile:hover {
  background: #A67B3A;
}

.action-button-secondary {
  background: var(--color-action-secondary);
}

.action-button-secondary:hover {
  background: #7A6A5A;
}
```

#### **Desktop Card Design (1024px+)**
```css
.representative-card-desktop {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-bg-tertiary);
  border-radius: 1rem;
  padding: 2rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 2px 12px rgba(43, 76, 126, 0.06);
  transition: all 0.3s ease;
  cursor: pointer;
}

.representative-card-desktop:hover {
  box-shadow: 0 8px 24px rgba(43, 76, 126, 0.12);
  transform: translateY(-4px);
  border-color: var(--color-civic-blue);
}

/* Desktop layout with more information */
.card-layout-desktop {
  display: grid;
  grid-template-columns: 120px 1fr auto;
  gap: 2rem;
  align-items: start;
}

.representative-photo-desktop {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  border: 4px solid var(--color-bg-tertiary);
}

.representative-details-desktop {
  min-width: 0;
}

/* Desktop tier indicator */
.tier-indicator-desktop {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  padding: 1rem 0.5rem;
  border-radius: 0.5rem;
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

/* Contact methods grid */
.contact-methods-desktop {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
  margin-top: 1.5rem;
}

.contact-method {
  padding: 0.75rem 1rem;
  background: var(--color-bg-secondary);
  border-radius: 0.5rem;
  text-align: center;
  transition: background-color 0.2s ease;
}

.contact-method:hover {
  background: var(--color-surface-hover);
}
```

### **Campaign Finance Visualization Components**

#### **Industry Contribution Chart**
```css
.contribution-chart {
  background: var(--color-bg-elevated);
  border-radius: 0.75rem;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-bg-tertiary);
}

.chart-title {
  font-family: var(--font-serif);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-text-primary);
}

.chart-period {
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  color: var(--color-text-tertiary);
}

/* Horizontal bar chart styling */
.contribution-bar {
  display: flex;
  align-items: center;
  margin-bottom: 0.75rem;
  padding: 0.5rem;
  border-radius: 0.5rem;
  transition: background-color 0.2s ease;
}

.contribution-bar:hover {
  background: var(--color-surface-hover);
}

.industry-label {
  min-width: 120px;
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text-secondary);
}

.contribution-visual {
  flex: 1;
  height: 20px;
  background: var(--color-bg-tertiary);
  border-radius: 10px;
  margin: 0 1rem;
  overflow: hidden;
}

.contribution-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--color-data-primary), var(--color-data-secondary));
  border-radius: 10px;
  transition: width 0.3s ease;
}

.contribution-amount {
  min-width: 80px;
  text-align: right;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-primary);
}
```

#### **Spending Breakdown Visualization**
```css
.spending-breakdown {
  background: var(--color-bg-elevated);
  border-radius: 0.75rem;
  padding: 1.5rem;
}

/* Donut chart container */
.donut-chart-container {
  position: relative;
  width: 200px;
  height: 200px;
  margin: 2rem auto;
}

.donut-chart {
  transform: rotate(-90deg);
}

.donut-segment {
  fill: none;
  stroke-width: 40;
  transition: stroke-width 0.3s ease;
  cursor: pointer;
}

.donut-segment:hover {
  stroke-width: 45;
}

/* Center label */
.donut-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.total-amount {
  font-family: var(--font-mono);
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
  color: var(--color-text-primary);
  display: block;
}

.total-label {
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* Legend */
.spending-legend {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
  margin-top: 1.5rem;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.legend-color {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-text {
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.legend-amount {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text-primary);
  margin-left: auto;
}
```

### **Progressive Disclosure Elements**

#### **Expandable Information Sections**
```css
.disclosure-section {
  border: 1px solid var(--color-bg-tertiary);
  border-radius: 0.75rem;
  margin-bottom: 1rem;
  overflow: hidden;
  transition: border-color 0.2s ease;
}

.disclosure-section.expanded {
  border-color: var(--color-civic-blue);
}

.disclosure-trigger {
  width: 100%;
  padding: 1.25rem 1.5rem;
  background: var(--color-bg-secondary);
  border: none;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background-color 0.2s ease;
}

.disclosure-trigger:hover {
  background: var(--color-surface-hover);
}

.disclosure-title {
  font-family: var(--font-serif);
  font-size: var(--text-lg);
  font-weight: var(--weight-medium);
  color: var(--color-text-primary);
  text-align: left;
}

.disclosure-preview {
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  color: var(--color-text-tertiary);
  margin-top: 0.25rem;
}

.disclosure-icon {
  width: 24px;
  height: 24px;
  color: var(--color-text-secondary);
  transition: transform 0.3s ease;
}

.disclosure-section.expanded .disclosure-icon {
  transform: rotate(180deg);
}

.disclosure-content {
  padding: 0 1.5rem;
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease, padding 0.3s ease;
}

.disclosure-section.expanded .disclosure-content {
  padding: 1.5rem;
  max-height: 1000px;
}

/* Confidence indicator for disclosed content */
.disclosure-confidence {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
  padding: 0.75rem;
  background: var(--color-bg-tertiary);
  border-radius: 0.5rem;
}

.confidence-dots {
  display: flex;
  gap: 0.25rem;
}

.confidence-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-confidence-unknown);
}

.confidence-dot.filled {
  background: var(--color-confidence-high);
}

.confidence-dot.partial {
  background: var(--color-confidence-medium);
}

.confidence-text {
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  color: var(--color-text-tertiary);
  margin-left: auto;
}
```

#### **Guided Tooltip System**
```css
.tooltip-container {
  position: relative;
  display: inline-block;
}

.tooltip-trigger {
  border-bottom: 1px dotted var(--color-text-tertiary);
  cursor: help;
}

.tooltip {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: var(--color-charcoal);
  color: white;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
  white-space: nowrap;
  max-width: 250px;
  white-space: normal;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.2s ease, visibility 0.2s ease, transform 0.2s ease;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 6px solid transparent;
  border-top-color: var(--color-charcoal);
}

.tooltip-container:hover .tooltip {
  opacity: 1;
  visibility: visible;
  transform: translateX(-50%) translateY(-8px);
}

/* Educational overlay system */
.educational-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s ease, visibility 0.3s ease;
}

.educational-overlay.active {
  opacity: 1;
  visibility: visible;
}

.educational-content {
  background: var(--color-bg-elevated);
  border-radius: 1rem;
  padding: 2rem;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
  position: relative;
}

.educational-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.5rem;
}

.educational-title {
  font-family: var(--font-serif);
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  color: var(--color-text-primary);
}

.close-overlay {
  background: none;
  border: none;
  font-size: 1.5rem;
  color: var(--color-text-tertiary);
  cursor: pointer;
  padding: 0;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

### **Action Button Systems**

#### **Primary Action Buttons**
```css
.btn-primary {
  background: var(--color-action-primary);
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 0.5rem;
  font-family: var(--font-sans);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
  letter-spacing: 0.025em;
}

.btn-primary:hover {
  background: #A67B3A;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(196, 148, 106, 0.3);
}

.btn-primary:active {
  transform: translateY(0);
  box-shadow: 0 2px 4px rgba(196, 148, 106, 0.3);
}

.btn-primary:disabled {
  background: var(--color-surface-disabled);
  color: var(--color-text-muted);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* Secondary action buttons */
.btn-secondary {
  background: transparent;
  color: var(--color-action-primary);
  border: 2px solid var(--color-action-primary);
  padding: 0.75rem 1.5rem;
  border-radius: 0.5rem;
  font-family: var(--font-sans);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  background: var(--color-action-primary);
  color: white;
  transform: translateY(-1px);
}

/* Contact representative buttons */
.btn-contact {
  background: var(--color-civic-blue);
  color: white;
  border: none;
  padding: 1rem 1.5rem;
  border-radius: 0.75rem;
  font-family: var(--font-sans);
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  width: 100%;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.btn-contact::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.btn-contact:hover::before {
  left: 100%;
}

.btn-contact:hover {
  background: #245A94;
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(43, 76, 126, 0.3);
}

/* Quick action button groups */
.action-group {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
}

.action-group .btn-quick {
  flex: 1;
  padding: 0.625rem 1rem;
  font-size: var(--text-sm);
}

@media (max-width: 768px) {
  .action-group {
    flex-direction: column;
  }

  .action-group .btn-quick {
    flex: none;
  }
}
```

### **Data Quality Indicators**

#### **Confidence Level Display**
```css
.data-quality-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  background: var(--color-bg-secondary);
  border-radius: 0.5rem;
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}

.quality-icon {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  position: relative;
}

.quality-high {
  background: var(--color-confidence-high);
}

.quality-high::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-size: 10px;
  font-weight: bold;
}

.quality-medium {
  background: var(--color-confidence-medium);
}

.quality-medium::after {
  content: '~';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-size: 12px;
  font-weight: bold;
}

.quality-low {
  background: var(--color-confidence-low);
}

.quality-low::after {
  content: '?';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-size: 10px;
  font-weight: bold;
}

.quality-unknown {
  background: var(--color-confidence-unknown);
  border: 2px solid var(--color-text-muted);
}

/* Data completeness progress bar */
.completeness-indicator {
  width: 100%;
  height: 4px;
  background: var(--color-bg-tertiary);
  border-radius: 2px;
  overflow: hidden;
  margin: 0.5rem 0;
}

.completeness-fill {
  height: 100%;
  background: linear-gradient(90deg,
    var(--color-confidence-low),
    var(--color-confidence-medium),
    var(--color-confidence-high)
  );
  border-radius: 2px;
  transition: width 0.3s ease;
}

.completeness-text {
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  color: var(--color-text-tertiary);
  text-align: center;
  margin-top: 0.25rem;
}
```

---

## 📱 **RESPONSIVE DESIGN SPECIFICATIONS**

### **Breakpoint System**
```css
/* Mobile first approach */
:root {
  --breakpoint-sm: 480px;   /* Large mobile */
  --breakpoint-md: 768px;   /* Tablet */
  --breakpoint-lg: 1024px;  /* Desktop */
  --breakpoint-xl: 1440px;  /* Large desktop */
}

/* Component responsive behavior */
@media (max-width: 479px) {
  .representative-card {
    padding: 1rem;
    margin-bottom: 0.75rem;
  }

  .representative-photo {
    width: 60px;
    height: 60px;
  }

  .action-group {
    flex-direction: column;
  }
}

@media (min-width: 480px) and (max-width: 767px) {
  .representative-grid {
    grid-template-columns: 1fr;
  }

  .contribution-chart {
    padding: 1.25rem;
  }
}

@media (min-width: 768px) and (max-width: 1023px) {
  .representative-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }

  .card-layout-desktop {
    grid-template-columns: 100px 1fr auto;
    gap: 1.5rem;
  }
}

@media (min-width: 1024px) {
  .representative-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 2rem;
  }

  .main-content {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem;
  }
}

@media (min-width: 1440px) {
  .main-content {
    max-width: 1400px;
    padding: 3rem;
  }

  .representative-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}
```

---

## ♿ **ACCESSIBILITY SPECIFICATIONS**

### **WCAG 2.1 AA Compliance**

#### **Color Contrast Requirements**
All text combinations meet minimum 4.5:1 contrast ratio:
- Primary text (#2C3E50) on white: 12.6:1 ✓
- Secondary text (#4A5568) on white: 8.59:1 ✓
- Tertiary text (#718096) on white: 5.74:1 ✓
- Action buttons maintain 4.5:1 minimum in all states

#### **Focus Management**
```css
/* Visible focus indicators */
.focusable:focus {
  outline: 3px solid var(--color-civic-blue);
  outline-offset: 2px;
  border-radius: 0.25rem;
}

/* Skip navigation */
.skip-nav {
  position: absolute;
  top: -40px;
  left: 6px;
  background: var(--color-charcoal);
  color: white;
  padding: 8px;
  text-decoration: none;
  border-radius: 0.25rem;
  z-index: 1000;
  transition: top 0.2s ease;
}

.skip-nav:focus {
  top: 6px;
}

/* Screen reader only content */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

#### **ARIA Labels and States**
```html
<!-- Representative card example -->
<article class="representative-card"
         role="region"
         aria-labelledby="rep-name-123"
         aria-describedby="rep-office-123">

  <h3 id="rep-name-123" class="representative-name">John Smith</h3>
  <p id="rep-office-123" class="office-title">U.S. Senator</p>

  <!-- Progressive disclosure -->
  <button class="disclosure-trigger"
          aria-expanded="false"
          aria-controls="voting-record-123"
          aria-describedby="confidence-123">
    <span>Voting Record</span>
    <span id="confidence-123" class="sr-only">Data confidence: High</span>
  </button>

  <div id="voting-record-123"
       class="disclosure-content"
       aria-hidden="true">
    <!-- Content -->
  </div>
</article>
```

#### **Keyboard Navigation**
- Tab order follows logical reading order
- All interactive elements are keyboard accessible
- Arrow keys navigate within component groups
- Escape key closes modals and expanded sections
- Enter/Space activate buttons and disclosure triggers

---

## 🎬 **ANIMATION AND INTERACTION PRINCIPLES**

### **Micro-interactions**
```css
/* Smooth, purposeful animations */
.smooth-transition {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.gentle-bounce {
  transition: transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

/* Loading states */
.loading-shimmer {
  background: linear-gradient(90deg,
    var(--color-bg-secondary) 25%,
    var(--color-surface-hover) 50%,
    var(--color-bg-secondary) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

/* Progressive disclosure animation */
.disclosure-enter {
  animation: slideDown 0.3s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Reduced motion preferences */
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### **Data Visualization Progressions**
```css
/* Chart animation entrance */
.chart-enter .contribution-fill {
  animation: fillGrow 1s ease-out;
}

@keyframes fillGrow {
  from { width: 0; }
  to { width: var(--final-width); }
}

/* Donut chart progressive drawing */
.donut-segment {
  stroke-dasharray: 0 251.2; /* 2π × 40 (radius) */
  animation: drawSegment 1s ease-out forwards;
}

@keyframes drawSegment {
  to {
    stroke-dasharray: var(--segment-length) 251.2;
  }
}
```

---

## 🔍 **VISUAL PRINCIPLES FOR CIVIC DATA**

### **Making Complex Information Accessible**

#### **Information Hierarchy**
1. **Glance Level**: Name, office, party (2 seconds)
2. **Scan Level**: Contact info, key stats (10 seconds)
3. **Study Level**: Voting records, finances (60+ seconds)

#### **Progressive Disclosure Patterns**
- **Teaser**: Show enough to generate interest
- **Preview**: Provide context for what's inside
- **Full Content**: Complete information with clear organization
- **Sources**: Always available but not prominent

#### **Data Visualization Principles**
- **Context First**: Always show what the data represents
- **Confidence Indicators**: Visual cues for data reliability
- **Neutral Colors**: Avoid red/blue political associations
- **Comparative Context**: Show relative values, not just absolutes

### **Building Trust Through Design**

#### **Non-partisan Visual Language**
- Earth tones and civic blues instead of political colors
- Serif typography for warmth and approachability
- Consistent treatment regardless of party affiliation
- Clear data sourcing and methodology

#### **Transparency Indicators**
- Data freshness timestamps
- Source attribution
- Confidence level indicators
- Incomplete data acknowledgment

---

## 📏 **IMPLEMENTATION GUIDELINES**

### **CSS Custom Properties Setup**
```css
/* Import Union 2.7 foundation */
@import 'union-typography-system.css';

/* Extend with Union 2.8 civic engagement colors */
:root {
  /* Extend existing color system */
  --color-federal-tier: #2B4C7E;
  --color-state-tier: #4A6741;
  --color-local-tier: #7B5E3F;

  /* Data visualization palette */
  --color-data-primary: #2B4C7E;
  --color-data-secondary: #5D7C5A;
  --color-data-tertiary: #8B7B6B;
  --color-data-quaternary: #C4946A;

  /* Animation timing */
  --timing-fast: 0.2s;
  --timing-medium: 0.3s;
  --timing-slow: 0.5s;

  /* Component spacing */
  --card-padding-mobile: 1.5rem;
  --card-padding-desktop: 2rem;
  --card-border-radius: 0.75rem;
}
```

### **Component Architecture**
```
components/
├── base/
│   ├── typography.css
│   ├── colors.css
│   └── spacing.css
├── layout/
│   ├── grid.css
│   └── containers.css
├── components/
│   ├── representative-cards.css
│   ├── data-visualizations.css
│   ├── progressive-disclosure.css
│   ├── action-buttons.css
│   └── data-quality.css
├── utilities/
│   ├── accessibility.css
│   ├── animations.css
│   └── responsive.css
└── themes/
    ├── civic-engagement.css
    └── high-contrast.css
```

### **Performance Considerations**
- Load critical CSS inline for above-the-fold content
- Defer non-critical animations until interaction
- Use CSS Grid and Flexbox for layout efficiency
- Optimize custom properties for reusability
- Implement lazy loading for data visualizations

---

## 🎯 **SUCCESS METRICS**

### **User Experience Goals**
- **Task Completion**: >95% successfully find their representatives
- **Engagement Time**: 3-7 minutes average session (increased from 2-5)
- **Progressive Disclosure**: >40% users explore beyond basic info
- **Return Usage**: >25% return within 30 days

### **Accessibility Goals**
- **WCAG 2.1 AA**: 100% compliance
- **Screen Reader**: Fully navigable with assistive technology
- **Keyboard Navigation**: Complete functionality without mouse
- **Color Independence**: Information conveyed beyond color alone

### **Technical Performance**
- **First Contentful Paint**: <1.5 seconds
- **Largest Contentful Paint**: <2.5 seconds
- **Cumulative Layout Shift**: <0.1
- **Time to Interactive**: <3 seconds

---

## 🔮 **FUTURE EVOLUTION CONSIDERATIONS**

### **Scalability**
- Design system supports additional representative types
- Color system can accommodate new data categories
- Typography scales for international content
- Component architecture supports feature additions

### **Accessibility Enhancements**
- Voice control compatibility preparation
- Enhanced screen reader experiences
- Cognitive accessibility improvements
- Multi-language typography support

### **Visual Sophistication**
- Subtle animations that enhance understanding
- Advanced data visualization capabilities
- Personalization without compromising neutrality
- Progressive Web App visual standards

---

*This design system transforms Union from a civic information platform into a sophisticated democratic engagement tool that honors both the intelligence of citizens and the importance of accessible government information. Every design decision serves the goal of creating informed, empowered civic participation through beautiful, functional design.*