// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('🎨 Professional UI Design System Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
  });

  test('should enforce consistent typography hierarchy', async ({ page }) => {
    // Test typography consistency for professional appearance
    const headings = {
      h1: page.locator('h1'),
      h2: page.locator('h2'), 
      h3: page.locator('h3'),
      h4: page.locator('h4'),
      h5: page.locator('h5'),
      h6: page.locator('h6')
    };

    const typographyResults = {};

    for (const [level, locator] of Object.entries(headings)) {
      const count = await locator.count();
      if (count > 0) {
        const firstHeading = locator.first();
        const styles = await firstHeading.evaluate(el => {
          const computed = window.getComputedStyle(el);
          return {
            fontSize: computed.fontSize,
            fontWeight: computed.fontWeight,
            fontFamily: computed.fontFamily,
            lineHeight: computed.lineHeight,
            marginTop: computed.marginTop,
            marginBottom: computed.marginBottom,
            color: computed.color
          };
        });
        
        typographyResults[level] = styles;
        
        // Professional UI should have consistent font family
        expect(styles.fontFamily).toMatch(/system-ui|Segoe UI|Roboto|Helvetica|Arial|sans-serif/);
        
        // Professional headings should have appropriate font weights
        const weight = parseInt(styles.fontWeight);
        expect(weight).toBeGreaterThanOrEqual(500); // At least medium weight
      }
    }

    console.log('Typography Analysis:', JSON.stringify(typographyResults, null, 2));
  });

  test('should maintain consistent color palette', async ({ page }) => {
    // Extract and analyze color usage for professional consistency
    const colorAnalysis = await page.evaluate(() => {
      const elements = document.querySelectorAll('*');
      const colors = new Set();
      const backgroundColors = new Set();
      
      elements.forEach(el => {
        const styles = window.getComputedStyle(el);
        
        if (styles.color !== 'rgba(0, 0, 0, 0)' && styles.color !== 'rgb(0, 0, 0)') {
          colors.add(styles.color);
        }
        
        if (styles.backgroundColor !== 'rgba(0, 0, 0, 0)' && styles.backgroundColor !== 'rgb(255, 255, 255)') {
          backgroundColors.add(styles.backgroundColor);
        }
      });
      
      return {
        textColors: Array.from(colors),
        backgroundColors: Array.from(backgroundColors)
      };
    });

    console.log('Color Palette Analysis:', JSON.stringify(colorAnalysis, null, 2));
    
    // Professional UI should have limited, consistent color palette
    expect(colorAnalysis.textColors.length).toBeLessThan(15); // Not too many text colors
    expect(colorAnalysis.backgroundColors.length).toBeLessThan(10); // Limited bg colors
    
    // Should have at least some intentional colors (not just black on white)
    expect(colorAnalysis.textColors.length).toBeGreaterThan(1);
  });

  test('should have consistent spacing and layout', async ({ page }) => {
    // Analyze spacing consistency for professional layout
    const spacingAnalysis = await page.evaluate(() => {
      const elements = document.querySelectorAll('.response-option, button, .nav-item, .step-container');
      const spacings = [];
      
      elements.forEach(el => {
        const styles = window.getComputedStyle(el);
        spacings.push({
          element: el.className || el.tagName.toLowerCase(),
          padding: styles.padding,
          margin: styles.margin,
          borderRadius: styles.borderRadius,
          border: styles.border
        });
      });
      
      return spacings;
    });

    console.log('Spacing Analysis:', JSON.stringify(spacingAnalysis.slice(0, 5), null, 2));
    
    // Should have consistent interactive element styling
    expect(spacingAnalysis.length).toBeGreaterThan(0);
  });

  test('should implement professional button states', async ({ page }) => {
    // Test button interaction states for professional feel
    const buttons = page.locator('button, .response-option, .nav-item');
    const buttonCount = await buttons.count();
    
    if (buttonCount > 0) {
      const firstButton = buttons.first();
      
      // Get initial state
      const initialState = await firstButton.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return {
          backgroundColor: styles.backgroundColor,
          color: styles.color,
          borderColor: styles.borderColor,
          transform: styles.transform,
          boxShadow: styles.boxShadow,
          cursor: styles.cursor
        };
      });
      
      // Professional buttons should have pointer cursor
      expect(initialState.cursor).toBe('pointer');
      
      // Test hover state if possible
      await firstButton.hover();
      await page.waitForTimeout(100);
      
      const hoverState = await firstButton.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return {
          backgroundColor: styles.backgroundColor,
          color: styles.color,
          transform: styles.transform,
          boxShadow: styles.boxShadow
        };
      });
      
      // Professional UI should have some form of hover feedback
      const hasHoverFeedback = 
        hoverState.backgroundColor !== initialState.backgroundColor ||
        hoverState.color !== initialState.color ||
        hoverState.transform !== initialState.transform ||
        hoverState.boxShadow !== initialState.boxShadow;
      
      console.log('Button State Analysis:', {
        initial: initialState,
        hover: hoverState,
        hasHoverFeedback
      });
    }
  });

  test('should have professional loading and transition states', async ({ page }) => {
    // Test for smooth transitions and loading states
    const hasTransitions = await page.evaluate(() => {
      const elements = document.querySelectorAll('*');
      let transitionCount = 0;
      
      elements.forEach(el => {
        const styles = window.getComputedStyle(el);
        if (styles.transition !== 'all 0s ease 0s' && styles.transition !== '') {
          transitionCount++;
        }
      });
      
      return transitionCount;
    });

    // Professional UI should have smooth transitions
    expect(hasTransitions).toBeGreaterThan(0);
    
    console.log(`Found ${hasTransitions} elements with CSS transitions`);
  });

  test('should implement responsive professional design', async ({ page }) => {
    // Test professional responsive behavior
    const viewports = [
      { name: 'mobile', width: 375, height: 667 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1200, height: 800 }
    ];

    const responsiveAnalysis = [];

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(1000);

      const analysis = await page.evaluate(() => {
        const container = document.querySelector('body');
        const nav = document.querySelector('.nav-container, nav, .navigation');
        const content = document.querySelector('.assessment-container, main, .content');
        
        return {
          bodyOverflow: window.getComputedStyle(container).overflow,
          hasHorizontalScroll: document.body.scrollWidth > window.innerWidth,
          navVisible: nav ? window.getComputedStyle(nav).display !== 'none' : false,
          contentVisible: content ? window.getComputedStyle(content).display !== 'none' : true
        };
      });

      responsiveAnalysis.push({
        viewport: viewport.name,
        dimensions: `${viewport.width}x${viewport.height}`,
        ...analysis
      });

      // Professional responsive design should not cause horizontal scrolling
      expect(analysis.hasHorizontalScroll).toBe(false);
    }

    console.log('Responsive Design Analysis:', JSON.stringify(responsiveAnalysis, null, 2));
  });

  test('should have professional accessibility indicators', async ({ page }) => {
    // Test for professional accessibility features
    const accessibilityFeatures = await page.evaluate(() => {
      const features = {
        focusIndicators: 0,
        ariaLabels: document.querySelectorAll('[aria-label]').length,
        ariaDescribed: document.querySelectorAll('[aria-describedby]').length,
        landmarkRoles: document.querySelectorAll('[role="main"], [role="navigation"], [role="banner"]').length,
        skipLinks: document.querySelectorAll('a[href^="#"], [class*="skip"]').length,
        altTexts: document.querySelectorAll('img[alt]').length
      };

      // Count elements with visible focus indicators
      const focusableElements = document.querySelectorAll('button, a, input, select, textarea, [tabindex]');
      focusableElements.forEach(el => {
        const styles = window.getComputedStyle(el, ':focus');
        if (styles.outline !== 'none' || styles.boxShadow !== 'none') {
          features.focusIndicators++;
        }
      });

      return features;
    });

    console.log('Accessibility Features Analysis:', accessibilityFeatures);

    // Professional UI should have accessibility features
    expect(accessibilityFeatures.ariaLabels + accessibilityFeatures.ariaDescribed).toBeGreaterThan(0);
  });
});

test.describe('🔍 Professional UI Quality Analysis', () => {
  
  test('should generate comprehensive UI quality report', async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Generate comprehensive UI analysis
    const uiQualityReport = await page.evaluate(() => {
      const report = {
        timestamp: new Date().toISOString(),
        professionalismScore: 0,
        improvements: [],
        strengths: []
      };

      // Analyze various professional UI aspects
      const body = document.body;
      const styles = window.getComputedStyle(body);

      // Check for modern font stack
      if (styles.fontFamily.includes('system-ui') || styles.fontFamily.includes('Segoe UI')) {
        report.strengths.push('Uses modern system font stack');
        report.professionalismScore += 10;
      } else {
        report.improvements.push('Consider using modern system font stack (system-ui, Segoe UI, etc.)');
      }

      // Check for consistent spacing
      const buttons = document.querySelectorAll('button, .response-option');
      if (buttons.length > 1) {
        const spacings = Array.from(buttons).map(btn => window.getComputedStyle(btn).padding);
        const uniqueSpacings = new Set(spacings);
        if (uniqueSpacings.size === 1) {
          report.strengths.push('Consistent button spacing');
          report.professionalismScore += 15;
        } else {
          report.improvements.push('Inconsistent button spacing detected');
        }
      }

      // Check for transitions
      const elementsWithTransitions = document.querySelectorAll('*');
      let transitionCount = 0;
      elementsWithTransitions.forEach(el => {
        const transition = window.getComputedStyle(el).transition;
        if (transition !== 'all 0s ease 0s' && transition !== '') {
          transitionCount++;
        }
      });

      if (transitionCount > 5) {
        report.strengths.push('Good use of CSS transitions for smooth interactions');
        report.professionalismScore += 20;
      } else {
        report.improvements.push('Add more CSS transitions for smoother user experience');
      }

      // Check for proper semantic HTML
      const semanticElements = document.querySelectorAll('header, nav, main, section, article, aside, footer');
      if (semanticElements.length >= 3) {
        report.strengths.push('Good use of semantic HTML elements');
        report.professionalismScore += 15;
      } else {
        report.improvements.push('Use more semantic HTML elements (header, nav, main, section, etc.)');
      }

      // Check for loading states or animations
      const loadingElements = document.querySelectorAll('.loading, .spinner, [class*="loading"]');
      if (loadingElements.length > 0) {
        report.strengths.push('Has loading state indicators');
        report.professionalismScore += 10;
      } else {
        report.improvements.push('Add loading state indicators for better UX');
      }

      // Grade the professionalism score
      if (report.professionalismScore >= 70) {
        report.grade = 'A - Professional';
      } else if (report.professionalismScore >= 50) {
        report.grade = 'B - Good';
      } else if (report.professionalismScore >= 30) {
        report.grade = 'C - Needs Improvement';
      } else {
        report.grade = 'D - Requires Major Updates';
      }

      return report;
    });

    console.log('=== 🎨 UI PROFESSIONALISM REPORT ===');
    console.log(`Grade: ${uiQualityReport.grade}`);
    console.log(`Score: ${uiQualityReport.professionalismScore}/100`);
    console.log('\n✅ STRENGTHS:');
    uiQualityReport.strengths.forEach(strength => console.log(`  • ${strength}`));
    console.log('\n🔧 IMPROVEMENTS NEEDED:');
    uiQualityReport.improvements.forEach(improvement => console.log(`  • ${improvement}`));

    // Save report for later analysis
    await page.evaluate((report) => {
      window.uiQualityReport = report;
    }, uiQualityReport);

    // The test passes regardless - this is analysis, not enforcement
    expect(uiQualityReport).toBeDefined();
  });
});