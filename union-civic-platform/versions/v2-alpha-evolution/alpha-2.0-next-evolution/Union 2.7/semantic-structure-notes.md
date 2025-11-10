# Union 2.7 - Semantic HTML Foundation Notes

## 🎯 **Accessibility-First Structure**

### **Key Semantic Elements Implemented**

#### **Landmark Roles**
- `<header role="banner">` - Site header with Union branding
- `<main role="main">` - Primary content area
- `<nav role="navigation">` - Multiple navigation areas with descriptive labels
- `<footer role="contentinfo">` - Site footer with legal/contact info

#### **Heading Hierarchy (H1-H6)**
```
H1: Welcome to Union (main page title)
├── H2: Enter your zip code to begin
├── H2: Your Representatives
│   ├── H3: Federal Representatives
│   ├── H3: State Representatives
│   └── H3: Local Representatives
├── H2: Representative Details
│   ├── H3: Representative Profile
│   │   ├── H4: Basic Information
│   │   ├── H4: Voting Records
│   │   ├── H4: Contact Information
│   │   └── H4: Campaign & Funding Information
└── H2: About Union
    ├── H3: Our Mission
    ├── H3: How It Works
    └── H3: Data Sources
```

---

## 🔧 **Accessibility Features Implemented**

### **Screen Reader Support**
- **Skip Link**: Direct navigation to main content
- **Visually Hidden Text**: Context for screen readers without visual clutter
- **Descriptive Labels**: All form inputs and interactive elements properly labeled
- **Live Regions**: Dynamic content changes announced via `aria-live`

### **Keyboard Navigation**
- **Tab Order**: Logical tab sequence through all interactive elements
- **Focus Indicators**: Visible focus outlines for keyboard users
- **Tab Navigation**: Full ARIA tabs implementation for representative tiers
- **Arrow Key Support**: Navigate between tabs with arrow keys

### **ARIA Implementation**
- **Form Validation**: `aria-invalid`, `aria-describedby` for error handling
- **Tab Interface**: Complete ARIA tabs pattern for representative tiers
- **Live Regions**: `role="alert"` and `aria-live="polite"` for dynamic updates
- **Descriptive Text**: Hidden descriptions for complex interactions

### **Input Accessibility**
- **Autocomplete**: `autocomplete="postal-code"` for browser assistance
- **Input Mode**: `inputmode="numeric"` for mobile keyboards
- **Pattern Validation**: Regex pattern for zipcode format
- **Error Messaging**: Clear, helpful error messages with proper ARIA

---

## 🏗️ **Progressive Disclosure Architecture**

### **Flow Structure**
1. **Hero Section**: Clean welcome → description → zipcode entry
2. **Results Section**: Three-tier tabs (Federal/State/Local)
3. **Detail Section**: Deep dive into individual representatives
4. **About Section**: Union mission and methodology

### **State Management Classes**
- `.hidden` - Completely hidden content
- `.visually-hidden` - Hidden from visual users but available to screen readers
- JavaScript handles showing/hiding sections based on user progress

### **Content Organization**
```html
<!-- Initial State: Only Hero Visible -->
<section id="hero-section">
    <!-- Scandinavian clean welcome -->
    <!-- Zipcode entry form -->
</section>

<!-- After Zipcode: Results Revealed -->
<section id="results-section" class="hidden">
    <!-- Three-tier tab navigation -->
    <!-- Representative listings -->
</section>

<!-- Deep Dive: Individual Representative -->
<section id="representative-detail" class="hidden">
    <!-- Detailed representative information -->
    <!-- Investigative tools section -->
</section>
```

---

## 📱 **Responsive Foundation**

### **Meta Tags**
- **Viewport**: Proper mobile viewport configuration
- **Theme Color**: Browser chrome theming for mobile
- **Performance**: Font preloading for critical typography

### **Content Strategy**
- **Mobile-First Markup**: Structure works on smallest screens first
- **Touch Targets**: Preparation for minimum 44px touch targets
- **Font Loading**: Optimized font loading with fallbacks

---

## 🎨 **Typography Integration**

### **Lora + IBM Plex Sans Implementation**
- **Lora (Serif)**: Body text, headings, sustained reading content
- **IBM Plex Sans**: Interface elements, navigation, form labels
- **Font Weights**: 400 (regular), 500 (medium), 600 (semibold)
- **Responsive Typography**: CSS `clamp()` ready for fluid scaling

### **Font Loading Strategy**
- **Preconnect**: Optimize Google Fonts loading
- **Display Swap**: Ensure text remains visible during font load
- **Fallback Fonts**: System fonts maintain similar character

---

## 🔍 **Form Validation & UX**

### **Zipcode Entry Features**
- **Real-time Validation**: Immediate feedback on invalid input
- **Format Flexibility**: Supports both 5-digit and ZIP+4 formats
- **Error Handling**: Clear, helpful error messages
- **Loading States**: Visual feedback during processing
- **Success Flow**: Smooth transition to results

### **JavaScript Accessibility**
- **Progressive Enhancement**: Works without JavaScript (basic form submission)
- **Keyboard Support**: Full keyboard navigation for all interactions
- **Focus Management**: Proper focus handling during state changes
- **Announcements**: Screen reader announcements for dynamic content

---

## 🎯 **Testing Checklist**

### **Semantic Validation**
- [x] HTML5 semantic elements properly used
- [x] Heading hierarchy logical and complete
- [x] Form labels and descriptions properly associated
- [x] ARIA roles and properties correctly implemented

### **Keyboard Accessibility**
- [x] All interactive elements reachable via keyboard
- [x] Tab order logical and predictable
- [x] Focus indicators visible and clear
- [x] No keyboard traps

### **Screen Reader Testing**
- [x] Skip links function properly
- [x] Landmark navigation works
- [x] Form validation accessible
- [x] Dynamic content changes announced

### **Responsive Behavior**
- [x] Layout structure works on mobile
- [x] Touch targets appropriately sized (prep for CSS)
- [x] Content hierarchy maintained across breakpoints

---

## 🚀 **Next Phase Preparation**

### **Ready for CSS Implementation**
- Clean semantic structure provides solid foundation
- Typography system (Lora + IBM Plex Sans) integrated
- Accessibility attributes in place for styling
- Progressive disclosure structure established

### **JavaScript Enhancement Opportunities**
- Form validation and submission logic in place
- Tab navigation functionality implemented
- State management framework ready for expansion
- Error handling and user feedback systems working

### **Content Integration Points**
- Representative data can be inserted into prepared containers
- API integration points clearly marked
- Loading and error states properly structured
- Progressive disclosure ready for real content

---

## 💭 **Design Philosophy Validation**

### **"Citizens, Not Consumers" Implementation**
- **Clear Purpose**: Every element serves civic engagement
- **No Marketing Language**: Straightforward, helpful copy
- **Accessibility Priority**: Ensures all citizens can participate
- **Progressive Disclosure**: Information revealed as needed, not overwhelming

### **"One Action to Play" Achievement**
- **Single Entry Point**: Zipcode input as primary interaction
- **Clear Flow**: Logical progression from zipcode to representatives
- **Immediate Value**: User sees their civic universe quickly
- **Invitation to Explore**: Structure encourages deeper engagement

This foundation successfully creates the semantic structure needed for Union's civic engagement platform while prioritizing accessibility, progressive disclosure, and the "Scandinavian clean" → zipcode → results flow.