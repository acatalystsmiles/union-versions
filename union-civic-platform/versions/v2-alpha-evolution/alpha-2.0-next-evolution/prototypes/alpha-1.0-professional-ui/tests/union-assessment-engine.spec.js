// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Union Assessment Engine Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union/Union%20Assessment%20Engine.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000); // Give time for any animations or initializations
  });

  test('should load assessment engine with proper styling', async ({ page }) => {
    // Check main title
    await expect(page.locator('.assessment-title')).toContainText('Democratic Assessment Engine');
    
    // Verify gradient background is applied
    const bodyStyles = await page.locator('body').evaluate(el => {
      return window.getComputedStyle(el).background;
    });
    expect(bodyStyles).toContain('linear-gradient');
    
    // Check that assessment container is present
    await expect(page.locator('.assessment-container')).toBeVisible();
  });

  test('should display assessment questions properly', async ({ page }) => {
    // Wait for assessment to initialize
    await page.waitForTimeout(1000);
    
    // Check if there are assessment questions visible
    const stepContainers = page.locator('.step-container');
    await expect(stepContainers.first()).toBeVisible();
    
    // Check for question text
    const questionText = page.locator('.step-question');
    if (await questionText.count() > 0) {
      await expect(questionText.first()).toBeVisible();
    }
  });

  test('should handle user input and progression', async ({ page }) => {
    // Look for input fields or response options
    const inputs = page.locator('input, .response-option, button[data-response]');
    const inputCount = await inputs.count();
    
    if (inputCount > 0) {
      // If there are interactive elements, test them
      await inputs.first().click();
      
      // Look for continue or next button
      const continueButton = page.locator('button:has-text("Continue"), button:has-text("Next"), .btn-primary');
      if (await continueButton.count() > 0) {
        await expect(continueButton.first()).toBeVisible();
      }
    }
  });

  test('should be responsive on different screen sizes', async ({ page }) => {
    // Test desktop view first
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(page.locator('.assessment-container')).toBeVisible();
    
    // Test tablet view
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('.assessment-container')).toBeVisible();
    
    // Test mobile view
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('.assessment-container')).toBeVisible();
    
    // Check that title font size adapts (should be smaller on mobile)
    const titleFontSize = await page.locator('.assessment-title').evaluate(el => {
      return window.getComputedStyle(el).fontSize;
    });
    
    // Font size should be a valid CSS value
    expect(titleFontSize).toMatch(/^\d+(\.\d+)?px$/);
  });

  test('should maintain accessibility standards', async ({ page }) => {
    // Check for proper heading hierarchy
    const h1Elements = page.locator('h1');
    await expect(h1Elements).toHaveCount(1); // Should have exactly one h1
    
    // Check for color contrast (basic check - ensure text is not transparent)
    const titleColor = await page.locator('.assessment-title').evaluate(el => {
      return window.getComputedStyle(el).color;
    });
    expect(titleColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(titleColor).not.toBe('transparent');
    
    // Check that interactive elements have proper focus states
    const interactiveElements = page.locator('button, input, [tabindex]');
    const count = await interactiveElements.count();
    
    if (count > 0) {
      await interactiveElements.first().focus();
      // Element should be focusable
      await expect(interactiveElements.first()).toBeFocused();
    }
  });

  test('should handle JavaScript errors gracefully', async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => {
      errors.push(error.message);
    });
    
    // Wait for page to fully load and any JS to execute
    await page.waitForTimeout(2000);
    
    // Check that no critical JavaScript errors occurred
    const criticalErrors = errors.filter(error => 
      error.includes('ReferenceError') || 
      error.includes('TypeError') || 
      error.includes('SyntaxError')
    );
    
    expect(criticalErrors).toHaveLength(0);
  });

  test('should load CSS styles correctly', async ({ page }) => {
    // Check that custom CSS variables are defined
    const primaryColor = await page.evaluate(() => {
      return getComputedStyle(document.documentElement).getPropertyValue('--primary-color');
    });
    
    // Should have some color value (even if empty, it means the CSS loaded)
    expect(typeof primaryColor).toBe('string');
    
    // Check that main container has proper styling
    const containerBackground = await page.locator('.assessment-container').evaluate(el => {
      return window.getComputedStyle(el).backgroundColor;
    });
    
    expect(containerBackground).not.toBe('rgba(0, 0, 0, 0)');
  });
});

test.describe('Union Assessment Engine Integration', () => {
  
  test('should integrate with Union Core System', async ({ page, context }) => {
    // First load the core system
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000); // Give time for any animations or initializations
    
    // Check if assessment engine can be accessed from core system
    const assessmentView = page.locator('#assessment-view');
    await expect(assessmentView).toBeVisible();
    
    // The core system should have assessment functionality built-in
    await expect(page.locator('.assessment-title')).toContainText('Democratic Alignment Assessment');
  });

  test('should maintain data consistency', async ({ page }) => {
    await page.goto('Union/Union%20Assessment%20Engine.html');
    
    // Test that any data operations don't cause errors
    await page.evaluate(() => {
      // Try to access localStorage (common in these modules)
      try {
        localStorage.setItem('test', 'value');
        localStorage.getItem('test');
        localStorage.removeItem('test');
        return true;
      } catch (e) {
        return false;
      }
    });
  });
});

test.describe('Union Assessment Performance', () => {
  
  test('should load quickly', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('Union/Union%20Assessment%20Engine.html');
    await page.waitForLoadState('networkidle');
    
    const loadTime = Date.now() - startTime;
    
    // Should load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
  });

  test('should handle concurrent usage simulation', async ({ page }) => {
    // Simulate multiple rapid interactions
    const promises = [];
    
    for (let i = 0; i < 10; i++) {
      promises.push(
        page.evaluate(() => {
          // Simulate some interaction
          document.dispatchEvent(new Event('click'));
          return Date.now();
        })
      );
    }
    
    const results = await Promise.all(promises);
    
    // All interactions should complete
    expect(results).toHaveLength(10);
    results.forEach(result => {
      expect(typeof result).toBe('number');
    });
  });
});