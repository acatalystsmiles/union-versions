// @ts-check
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

test.describe('Union Democratic Platform - Accessibility Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
  });

  test('should not have accessibility violations on main democratic interface', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should ensure democratic assessment is accessible', async ({ page }) => {
    // Focus on the assessment area specifically
    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('#assessment-view')
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should ensure navigation is keyboard accessible', async ({ page }) => {
    // Test keyboard navigation through democratic interface
    await page.keyboard.press('Tab');
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedElement).toBeTruthy();

    // Check for proper focus indicators
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withRules(['focus-order-semantics', 'tabindex'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should ensure democratic voting elements are accessible', async ({ page }) => {
    // Navigate to assessment step with voting-like interface
    const responseOptions = page.locator('.response-option');
    const optionCount = await responseOptions.count();

    if (optionCount > 0) {
      // Check that voting options are accessible
      const accessibilityScanResults = await new AxeBuilder({ page })
        .include('.response-option')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);

      // Ensure each option has proper labels
      for (let i = 0; i < optionCount; i++) {
        const option = responseOptions.nth(i);
        const text = await option.textContent();
        expect(text?.trim().length).toBeGreaterThan(0);
      }
    }
  });

  test('should ensure galaxy visualization is accessible', async ({ page }) => {
    // Navigate to galaxy view
    await page.locator('.nav-item[data-view="galaxy"]').click();
    await page.waitForTimeout(2000);

    // Check accessibility of interactive democratic visualization
    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('#galaxy-view')
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast']) // Canvas elements may have dynamic contrast
      .analyze();

    // Allow some canvas-related violations but ensure basic accessibility
    const criticalViolations = accessibilityScanResults.violations.filter(
      violation => violation.impact === 'critical' || violation.impact === 'serious'
    );
    
    expect(criticalViolations).toEqual([]);
  });

  test('should provide accessible alternative for democratic participation', async ({ page }) => {
    // Ensure there are text-based alternatives to visual democratic elements
    const textAlternatives = await page.locator('[aria-label], [alt], [title]').count();
    expect(textAlternatives).toBeGreaterThan(0);

    // Check for screen reader friendly content
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').count();
    expect(headings).toBeGreaterThan(0);

    // Ensure democratic actions have clear descriptions
    const buttons = page.locator('button');
    const buttonCount = await buttons.count();
    
    for (let i = 0; i < Math.min(buttonCount, 5); i++) {
      const button = buttons.nth(i);
      const isVisible = await button.isVisible();
      if (isVisible) {
        const text = await button.textContent();
        const ariaLabel = await button.getAttribute('aria-label');
        const hasDescription = (text && text.trim().length > 0) || (ariaLabel && ariaLabel.length > 0);
        expect(hasDescription).toBe(true);
      }
    }
  });
});

test.describe('Union Assessment Engine - Accessibility', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union/Union%20Assessment%20Engine.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
  });

  test('should ensure assessment engine meets accessibility standards', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    // Filter out minor violations, focus on critical democratic access issues
    const criticalViolations = accessibilityScanResults.violations.filter(
      violation => ['critical', 'serious'].includes(violation.impact)
    );

    expect(criticalViolations).toEqual([]);
  });

  test('should ensure democratic questions are screen reader friendly', async ({ page }) => {
    // Check for proper heading structure in democratic assessment
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withRules(['heading-order', 'landmark-one-main', 'page-has-heading-one'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});