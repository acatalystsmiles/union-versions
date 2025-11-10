# Union 2.7 - Implementation Prompts Guide
## Bite-Sized Development Tasks for Thorough Execution

---

## 🎯 **PROMPTING PHILOSOPHY**

**Goal**: Break down subjective design work into manageable, focused tasks
**Approach**: Each prompt tackles one specific aspect thoroughly
**Iteration**: Build → Review → Refine → Repeat
**Quality**: Prioritize thoughtful execution over speed

---

## 📋 **PHASE 1: TYPOGRAPHY FOUNDATION & GESTALT**

### **Prompt 1.1: Typography System Discovery**
```
Create a typography exploration for Union 2.7 focusing on serif/sans-serif gestalt:

1. Set up basic HTML page with multiple typography specimens
2. Test 3-4 serif/sans-serif font combinations that create character through their relationship
3. Show hierarchy examples: headings, subheadings, body text, interface elements
4. Include spacing and rhythm experiments between font families
5. Test readability at different sizes and weights
6. Document what feels harmonious vs. disconnected

Focus on how the fonts "communicate with each other" rather than individual font beauty.
Create examples showing: page titles, section headers, body paragraphs, buttons, captions.

Avoid: Defaulting to obvious combinations. Explore unexpected pairings that create character.
```

### **Prompt 1.2: Semantic HTML Foundation**
```
Build the foundational HTML structure for Union's landing experience:

1. Create semantic, accessible markup structure
2. Include proper heading hierarchy (h1-h6)
3. Set up main content areas: hero, description, zipcode entry, results placeholder
4. Add ARIA labels and accessibility attributes
5. Structure for progressive disclosure of representative information
6. Include basic responsive meta tags and setup

Focus on clean, meaningful markup that supports screen readers and keyboard navigation.
Prioritize semantic correctness over visual styling at this stage.

Create structure that can accommodate the "Scandinavian clean" → zipcode → results flow.
```

### **Prompt 1.3: CSS Typography System Implementation**
```
Implement the chosen typography system with CSS custom properties:

1. Define CSS custom properties for font families, sizes, weights, line heights
2. Create typography utility classes for different content types
3. Establish vertical rhythm and spacing scale
4. Implement responsive typography using clamp() for fluid scaling
5. Test typography hierarchy across mobile and desktop
6. Ensure color contrast meets accessibility requirements

Focus on creating a system that makes serif/sans-serif relationships feel intentional.
Show examples of how different content types will look with this system.

Document any typography decisions and reasoning in CSS comments.
```

---

## 📋 **PHASE 2: LANDING EXPERIENCE CORE**

### **Prompt 2.1: Scandinavian Clean Loading Experience**
```
Design and implement the initial loading/welcome experience:

1. Create minimal Union branding approach (consider typography-only logo)
2. Design the succinct description text with proper typography hierarchy
3. Implement clean, uncluttered layout with generous white space
4. Add subtle CSS transitions for element appearance
5. Test on mobile devices for touch-friendly interaction
6. Ensure fast loading and smooth rendering

Focus on creating immediate sense of calm and clarity.
The goal is "refreshing sense that consumerism is far off."

Test this experience with someone unfamiliar - do they feel welcomed and oriented?
```

### **Prompt 2.2: Zipcode Entry Interaction Design**
```
Create the primary "one action to play" zipcode entry experience:

1. Design prominent, accessible form input for zipcode
2. Implement real-time validation and helpful error messages
3. Create clear call-to-action styling and micro-interactions
4. Add subtle hover/focus states that feel inviting
5. Ensure keyboard navigation works perfectly
6. Test input experience across different devices and screen sizes

Focus on making this feel obvious and effortless - the single action that unlocks everything.
Consider placeholder text, button styling, and success/error feedback.

This interaction should feel more like starting a conversation than filling out a form.
```

### **Prompt 2.3: Progressive Disclosure Framework**
```
Build the system for revealing representative information after zipcode entry:

1. Create CSS and JavaScript framework for smooth content transitions
2. Design layout grid for displaying Federal → State → Local representatives
3. Implement smooth animation from zipcode entry to results display
4. Create responsive behavior that works on mobile and desktop
5. Add loading states and user feedback during data processing
6. Test the flow feels natural and not overwhelming

Focus on the "page opening up" feeling - content should expand gracefully.
Information should appear in logical order with appropriate timing.

The reveal should feel rewarding and make users want to explore deeper.
```

---

## 📋 **PHASE 3: REPRESENTATIVE DISPLAY SYSTEM**

### **Prompt 3.1: Information Card Architecture**
```
Design the card system for displaying representative information:

1. Create card layout that clearly distinguishes Federal/State/Local levels
2. Implement typography hierarchy within cards using established font system
3. Design progressive disclosure within each card (basic → detailed info)
4. Ensure cards work across different screen sizes
5. Add hover/focus states that preview additional information
6. Test card scanning and reading patterns

Focus on making it easy to understand "who represents you" at a glance.
Cards should feel substantial but not overwhelming.

Each card should invite exploration while providing essential information upfront.
```

### **Prompt 3.2: Responsive Grid and Layout System**
```
Implement the responsive layout system for representative display:

1. Create CSS Grid system that works from mobile to desktop
2. Implement card spacing and alignment that feels balanced
3. Ensure content hierarchy remains clear across breakpoints
4. Add responsive typography scaling for different screen sizes
5. Test layout with different numbers of representatives
6. Optimize for tablet experience (museum testing requirement)

Focus on maintaining visual rhythm and readability across all devices.
The layout should feel organized and scannable, never cramped or scattered.

Test with actual representative data to ensure real-world usability.
```

### **Prompt 3.3: Deep Dive Information Architecture**
```
Create the system for accessing detailed representative information:

1. Design expanded card states or modal overlays for detailed info
2. Implement smooth transitions between overview and detail views
3. Create clear navigation back to overview level
4. Design layout for voting records, contact info, and values display
5. Ensure "investigative tools" feel accessible but not overwhelming
6. Test the flow between different levels of information depth

Focus on "intelligently nested" information - advanced features feel available but not intrusive.
Users should feel they can go as deep as they want without getting lost.

The detailed views should maintain the clean, civic-appropriate aesthetic.
```

---

## 📋 **PHASE 4: VISUAL POLISH & CHARACTER**

### **Prompt 4.1: Selective Color Implementation**
```
Add tactical color accents where they clearly enhance function:

1. Identify 3-5 obvious opportunities where color adds clarity or function
2. Implement sparing color palette focused on user guidance
3. Ensure all color choices meet accessibility contrast requirements
4. Test color effectiveness by temporarily removing it - is it still usable?
5. Document reasoning for each color choice
6. Avoid color-coding everything - maintain restraint

Focus on enhancing existing hierarchy rather than creating new visual complexity.
Color should feel purposeful and supportive, never decorative.

Test with users who may have color vision differences.
```

### **Prompt 4.2: Micro-Interactions and Animation**
```
Add purposeful micro-interactions that enhance the civic experience:

1. Implement subtle hover states and button feedback
2. Create smooth transitions between interface states
3. Add gentle loading animations that feel appropriate for civic context
4. Design micro-interactions that provide helpful feedback
5. Ensure animations don't interfere with accessibility (respect prefers-reduced-motion)
6. Test interaction timing - should feel responsive but not rushed

Focus on interactions that make the platform feel responsive and alive.
Animations should enhance understanding, not entertain.

All motion should feel dignified and appropriate for democratic participation.
```

### **Prompt 4.3: Cross-Device Optimization**
```
Optimize the experience across mobile, tablet, and desktop:

1. Fine-tune touch targets for mobile usability (minimum 44px)
2. Optimize tablet experience for museum kiosk testing
3. Enhance desktop with additional features that don't compromise mobile
4. Test performance across different device capabilities
5. Ensure text remains readable and interactive elements remain accessible
6. Verify consistent experience across major browsers

Focus on the core experience working excellently everywhere.
Additional features on larger screens should feel like enhancements, not requirements.

Test with actual devices, not just browser responsive modes.
```

---

## 📋 **PHASE 5: TESTING & ITERATION**

### **Prompt 5.1: Accessibility and Performance Audit**
```
Conduct comprehensive accessibility and performance review:

1. Run automated accessibility testing (axe, WAVE, Lighthouse)
2. Test keyboard navigation throughout entire experience
3. Verify screen reader compatibility and clear focus indicators
4. Check color contrast ratios and text scaling capabilities
5. Optimize load times and rendering performance
6. Test on slower devices and connections

Focus on ensuring Union is truly usable by citizens with different capabilities.
Performance should feel fast and responsive on typical citizen devices.

Document any accessibility insights that could improve the design.
```

### **Prompt 5.2: Museum Testing Preparation**
```
Prepare tablet-optimized version for Science Museum testing:

1. Create tablet-specific interface optimizations
2. Design 2-5 minute engagement flow with clear completion
3. Add basic analytics to track user behavior and completion rates
4. Create simple feedback collection mechanism
5. Test with sample users representing different ages and tech familiarity
6. Prepare documentation for museum staff

Focus on the "Wow! That was so easy and clarifying!" target response.
The experience should feel complete and satisfying within the time limit.

Design for the test success: helping citizens feel empowered and connected.
```

### **Prompt 5.3: Iteration Documentation and Planning**
```
Document learnings and plan next iteration cycle:

1. Compile user feedback and testing insights
2. Identify specific areas needing refinement
3. Prioritize improvements based on impact and effort
4. Document design decisions and their effectiveness
5. Plan next development sprint based on validation results
6. Create recommendations for scaling and future features

Focus on learning what works well and what needs improvement.
Use real user feedback to guide design decisions rather than assumptions.

Prepare actionable next steps that build on successful elements.
```

---

## 🎯 **PROMPT EXECUTION GUIDELINES**

### **For Each Prompt Session:**
1. **Read the full prompt** before starting any work
2. **Focus on one specific aspect** - resist expanding scope
3. **Test thoroughly** within the prompt's focus area
4. **Document decisions** and reasoning as you work
5. **Share progress** with screenshots or examples
6. **Note what needs iteration** for future refinement

### **Quality Checkpoints:**
- **Does it feel like Union?** Civic, dignified, empowering
- **Is it accessible?** Usable by diverse audiences
- **Does it invite exploration?** Progressive disclosure working
- **Is the typography harmonious?** Serif/sans-serif relationship effective

### **Iteration Approach:**
- **Small improvements** rather than major overhauls
- **Test one change at a time** to understand impact
- **Keep successful elements** while refining problematic areas
- **Document what works** to avoid losing good solutions

---

*These prompts are designed to maintain focus while allowing for the subjective refinement that quality civic design requires. Each prompt tackles a specific aspect thoroughly rather than trying to accomplish everything at once.*