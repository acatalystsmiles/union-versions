# Union v2.8 Campaign Finance Visualization - Accessibility Guide

## Overview

Union's campaign finance visualization system is designed with accessibility as a core principle, ensuring that complex political data is understandable and usable by all citizens, including those with disabilities. This document outlines the comprehensive accessibility features implemented in the system.

## WCAG 2.1 AA Compliance

### Color and Contrast
- **High Contrast Ratios**: All text meets WCAG 2.1 AA standards (4.5:1 minimum)
- **Color Independence**: Information is never conveyed through color alone
- **Color-Blind Friendly Palette**: Sophisticated earth tones avoid problematic red/green combinations
- **High Contrast Mode Support**: Automatic detection and enhanced contrast for users with vision impairments

### Typography and Readability
- **Scalable Fonts**: All text scales properly up to 200% without loss of functionality
- **Clear Font Choices**: IBM Plex Sans for interface clarity, Lora for reading content
- **Appropriate Font Sizes**: Minimum 14px for body text, larger for mobile
- **Optimal Line Spacing**: 1.5+ line height for comfortable reading
- **Responsive Typography**: Fluid scaling across all device sizes

## Screen Reader Support

### Semantic HTML Structure
```html
<!-- Example: Properly structured chart -->
<section aria-labelledby="industry-chart-title" role="img" aria-describedby="chart-description">
    <h3 id="industry-chart-title">Industry Contribution Breakdown</h3>
    <div id="chart-description" class="sr-only">
        Donut chart showing Technology 32%, Healthcare 22%, Finance 18%, Energy 12%, Other 16%
    </div>
    <!-- Chart visualization -->
</section>
```

### ARIA Labels and Descriptions
- **Dynamic Content**: Live regions announce changes to screen readers
- **Chart Elements**: Each data point has descriptive ARIA labels
- **Interactive Elements**: Clear role and state information
- **Complex Graphics**: Alternative text descriptions for all visualizations

### Screen Reader Announcements
```javascript
// Example: Dynamic announcements
announceToScreenReader(message) {
    const announcer = document.getElementById('sr-announcer');
    announcer.textContent = message;
    // Announces: "Industry breakdown updated - Technology leads with 32% of contributions"
}
```

## Keyboard Navigation

### Focus Management
- **Logical Tab Order**: Sequential navigation through all interactive elements
- **Visible Focus Indicators**: 3px solid outline with 2px offset
- **Focus Trapping**: Modals and overlays contain focus appropriately
- **Skip Links**: Direct navigation to main content

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `Tab` | Move to next focusable element |
| `Shift + Tab` | Move to previous focusable element |
| `Enter` / `Space` | Activate buttons and interactive elements |
| `Arrow Keys` | Navigate within chart elements |
| `Escape` | Close modals and tooltips |

### Chart Navigation
```javascript
// Example: Arrow key navigation through chart segments
handleArrowNavigation(event) {
    const focusedElement = document.activeElement;
    const chartContainer = focusedElement.closest('.visualization-container');
    const navigableElements = chartContainer.querySelectorAll('[role="button"]');

    // Navigate through chart elements with arrow keys
    if (event.key === 'ArrowRight') {
        focusNextElement(navigableElements);
    }
}
```

## Alternative Data Representations

### Text Alternatives for Charts
Every visualization includes multiple ways to access the data:

#### 1. Structured Data Tables
```html
<table class="chart-data-table sr-only">
    <caption>Industry Contribution Data</caption>
    <thead>
        <tr>
            <th scope="col">Industry</th>
            <th scope="col">Amount</th>
            <th scope="col">Percentage</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <th scope="row">Technology</th>
            <td>$1,024,000</td>
            <td>32%</td>
        </tr>
        <!-- Additional rows -->
    </tbody>
</table>
```

#### 2. Descriptive Text Summaries
```html
<div class="chart-summary" id="industry-summary">
    <h4>Industry Contribution Summary</h4>
    <p>Senator Smith's largest contribution source is the Technology industry at $1.02 million,
       representing 32% of total campaign funding. Healthcare follows with $704,000 (22%),
       then Finance with $576,000 (18%), Energy with $384,000 (12%), and other industries
       contributing $512,000 (16%).</p>
</div>
```

#### 3. Interactive Data Exploration
- **Keyboard-accessible chart elements** with spoken descriptions
- **Progressive disclosure** that works with assistive technology
- **Audio cues** for state changes (optional)

## Mobile Accessibility

### Touch Target Optimization
- **Minimum 44px touch targets** on all interactive elements
- **Appropriate spacing** between interactive elements
- **Gesture alternatives** for complex interactions

### Mobile Screen Reader Support
```css
/* Mobile-optimized focus indicators */
@media (max-width: 768px) {
    .focusable:focus {
        outline: 4px solid var(--color-civic-blue);
        outline-offset: 4px;
    }
}
```

### Responsive Voice Announcements
- **Context-aware descriptions** that adapt to screen size
- **Simplified language** for small screen experiences
- **Progressive disclosure** announcements

## Cognitive Accessibility

### Clear Information Architecture
- **Logical content structure** with clear headings
- **Progressive disclosure** prevents information overload
- **Consistent navigation patterns** throughout the interface

### Educational Support System
```html
<!-- Example: Contextual help -->
<span class="tooltip-trigger" data-tooltip="campaign-contributions">
    campaign contributions
    <div class="tooltip" role="tooltip">
        <h4>Campaign Contributions</h4>
        <p>Money given directly to a candidate's campaign committee.
           Individual contributions are limited to $2,900 per election cycle.</p>
        <div class="tooltip-source">Source: Federal Election Commission</div>
    </div>
</span>
```

### Error Prevention and Recovery
- **Clear error messages** in plain language
- **Undo functionality** for accidental actions
- **Confirmation dialogs** for destructive actions

## Motion and Animation Accessibility

### Respect User Preferences
```css
/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
    * {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
    }

    .chart-element:hover {
        transform: none !important;
    }
}
```

### Alternative Static Views
- **Optional animations** that can be disabled
- **Static fallbacks** for all animated content
- **Pause controls** for continuous animations

## Data Transparency and AI Explanation

### Algorithm Transparency
```html
<div class="ai-explanation" role="region" aria-labelledby="ai-explanation-title">
    <h4 id="ai-explanation-title">How We Calculate Predictions</h4>
    <ol>
        <li>Analyze contribution patterns from similar representatives</li>
        <li>Compare voting records on related policy areas</li>
        <li>Calculate statistical correlations with 95% confidence intervals</li>
        <li>Account for district demographics and party affiliation</li>
    </ol>
    <p><strong>Confidence Level:</strong> This prediction has 78% confidence based on
       data completeness and pattern strength.</p>
</div>
```

### Data Source Attribution
- **Clear source citations** for all financial data
- **Update timestamps** with human-readable formats
- **Data quality indicators** with plain language explanations

## Testing and Validation

### Automated Testing
- **axe-core integration** for continuous accessibility monitoring
- **Color contrast validation** in CI/CD pipeline
- **Keyboard navigation testing** with automated tools

### Manual Testing Protocol
1. **Screen reader testing** with NVDA, JAWS, and VoiceOver
2. **Keyboard-only navigation** verification
3. **Color vision testing** with color blindness simulators
4. **Cognitive load assessment** with diverse user groups

### User Testing with Disabilities
- **Regular testing sessions** with users who have disabilities
- **Feedback integration** into development cycles
- **Accessibility consultant reviews** for major releases

## Implementation Examples

### Accessible Chart Component
```html
<div class="industry-chart" role="img" aria-labelledby="chart-title" aria-describedby="chart-desc">
    <h3 id="chart-title">Campaign Contributions by Industry</h3>
    <div id="chart-desc" class="sr-only">
        Interactive donut chart showing five industry categories.
        Use arrow keys to navigate between segments.
        Press Enter for detailed information about each industry.
    </div>

    <!-- Chart segments with proper ARIA -->
    <button class="chart-segment"
            role="button"
            tabindex="0"
            aria-label="Technology industry: $1.02 million, 32% of total contributions"
            data-industry="Technology">
        <!-- SVG chart segment -->
    </button>
</div>
```

### Accessible Tooltip System
```javascript
class AccessibleTooltip {
    constructor(trigger, content) {
        this.trigger = trigger;
        this.content = content;
        this.tooltip = this.createTooltip();
        this.bindEvents();
    }

    createTooltip() {
        const tooltip = document.createElement('div');
        tooltip.role = 'tooltip';
        tooltip.id = `tooltip-${Date.now()}`;
        tooltip.setAttribute('aria-hidden', 'true');
        this.trigger.setAttribute('aria-describedby', tooltip.id);
        return tooltip;
    }

    show() {
        this.tooltip.setAttribute('aria-hidden', 'false');
        // Announce to screen readers
        this.announceContent();
    }
}
```

## Future Enhancements

### Voice Navigation
- **Voice command support** for hands-free interaction
- **Speech output** for chart data reading
- **Audio descriptions** for complex visualizations

### Personalization Features
- **User preference storage** for accessibility settings
- **Custom contrast themes** beyond high contrast mode
- **Adjustable animation speeds** and interaction timing

### Advanced AI Features
- **Natural language explanations** of complex data patterns
- **Simplified summaries** based on user comprehension level
- **Multilingual support** for diverse communities

## Conclusion

Union's campaign finance visualization system demonstrates that complex data can be made accessible without sacrificing sophistication or functionality. By implementing comprehensive accessibility features from the ground up, we ensure that all citizens can engage with important political information, supporting the democratic principle that informed participation should be available to everyone.

The accessibility features outlined in this guide work together to create an inclusive experience that meets diverse user needs while maintaining the visual elegance and analytical power that makes Union's platform effective for civic engagement.