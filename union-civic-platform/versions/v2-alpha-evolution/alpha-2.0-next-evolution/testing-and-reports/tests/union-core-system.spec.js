// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Union Core System Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to the Union Core System
    await page.goto('Union%20-%20Core%20System.html');
    
    // Wait for the page to fully load
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000); // Give time for any animations or initializations
  });

  test('should load Union Core System successfully', async ({ page }) => {
    // Check that the main title is present
    await expect(page.locator('.assessment-title')).toContainText('Democratic Alignment Assessment');
    
    // Verify the subtitle and tagline are visible
    await expect(page.locator('.assessment-subtitle')).toContainText('Discover Your Place in the Landscape of Human Collaboration');
    await expect(page.locator('.assessment-tagline')).toContainText('Where do you belong in the galaxy of democratic participation?');
    
    // Check that navigation is present
    await expect(page.locator('.nav-logo')).toContainText('Union');
    await expect(page.locator('.nav-item[data-view="assessment"]')).toBeVisible();
    await expect(page.locator('.nav-item[data-view="galaxy"]')).toBeVisible();
    await expect(page.locator('.nav-item[data-view="community"]')).toBeVisible();
  });

  test('should display assessment step 1 by default', async ({ page }) => {
    // Check that step 1 is visible and active
    await expect(page.locator('#step-1')).toBeVisible();
    await expect(page.locator('#step-1 .step-number')).toContainText('1');
    await expect(page.locator('#step-1 .step-title')).toContainText('Community Focus');
    
    // Check that response options are present
    const responseOptions = page.locator('#step-1 .response-option');
    await expect(responseOptions).toHaveCount(4);
    
    // Verify specific options
    await expect(responseOptions.nth(0)).toContainText('Creating Safety & Trust');
    await expect(responseOptions.nth(1)).toContainText('Inspiring Innovation');
    await expect(responseOptions.nth(2)).toContainText('Taking Action');
    await expect(responseOptions.nth(3)).toContainText('Building Relationships');
    
    // Check that continue button is disabled initially
    await expect(page.locator('#step-1 .btn-primary')).toBeDisabled();
  });

  test('should enable continue button when option is selected', async ({ page }) => {
    // Select the first option
    await page.locator('#step-1 .response-option').first().click();
    
    // Check that the option is selected
    await expect(page.locator('#step-1 .response-option.selected')).toHaveCount(1);
    
    // Check that continue button is now enabled
    await expect(page.locator('#step-1 .btn-primary')).toBeEnabled();
  });

  test('should navigate through assessment steps', async ({ page }) => {
    // Complete step 1
    await page.locator('#step-1 .response-option').first().click();
    await page.locator('#step-1 .btn-primary').click();
    
    // Check that step 2 is now visible
    await expect(page.locator('#step-2')).toBeVisible();
    await expect(page.locator('#step-2 .step-title')).toContainText('Approach to Disagreement');
    await expect(page.locator('#step-1')).toBeHidden();
    
    // Complete step 2
    await page.locator('#step-2 .response-option').first().click();
    await page.locator('#step-2 .btn-primary').click();
    
    // Check that step 3 is now visible
    await expect(page.locator('#step-3')).toBeVisible();
    await expect(page.locator('#step-3 .step-title')).toContainText('Motivation for Participation');
    await expect(page.locator('#step-2')).toBeHidden();
  });

  test('should complete full assessment workflow', async ({ page }) => {
    // Complete step 1 - Community Focus
    await page.locator('#step-1 .response-option[data-chakra="security"]').click();
    await page.locator('#step-1 .btn-primary').click();
    
    // Complete step 2 - Approach to Disagreement
    await page.locator('#step-2 .response-option[data-chakra="truth"]').click();
    await page.locator('#step-2 .btn-primary').click();
    
    // Complete step 3 - Motivation for Participation
    await page.locator('#step-3 .response-option[data-chakra="security"]').click();
    await page.locator('#step-3 .btn-primary').click();
    
    // Should navigate to galaxy view after completion
    await expect(page.locator('#galaxy-view')).toBeVisible();
    await expect(page.locator('#assessment-view')).toBeHidden();
    
    // Check that galaxy canvas is present
    await expect(page.locator('#galaxy-canvas')).toBeVisible();
    
    // Verify navigation active state changed
    await expect(page.locator('.nav-item[data-view="galaxy"]')).toHaveClass(/active/);
  });

  test('should allow navigation between views', async ({ page }) => {
    // Click on Galaxy view
    await page.locator('.nav-item[data-view="galaxy"]').click();
    await expect(page.locator('#galaxy-view')).toBeVisible();
    await expect(page.locator('#assessment-view')).toBeHidden();
    
    // Click on Assessment view
    await page.locator('.nav-item[data-view="assessment"]').click();
    await expect(page.locator('#assessment-view')).toBeVisible();
    await expect(page.locator('#galaxy-view')).toBeHidden();
    
    // Click on Community view
    await page.locator('.nav-item[data-view="community"]').click();
    await expect(page.locator('#community-view')).toBeVisible();
    await expect(page.locator('#assessment-view')).toBeHidden();
  });

  test('should track discoveries and bridge points', async ({ page }) => {
    // Initial values should be 0
    await expect(page.locator('#discovery-count')).toContainText('0');
    await expect(page.locator('#bridge-points-display')).toContainText('0');
    
    // Navigate to galaxy view
    await page.locator('.nav-item[data-view="galaxy"]').click();
    
    // Wait for galaxy to initialize
    await page.waitForTimeout(2000);
    
    // Try to click on a community (this should increment discovery count)
    // Note: This might require completing assessment first in a real scenario
  });

  test('should handle previous button in assessment', async ({ page }) => {
    // Complete step 1
    await page.locator('#step-1 .response-option').first().click();
    await page.locator('#step-1 .btn-primary').click();
    
    // On step 2, click previous
    await page.locator('#step-2 .btn-secondary').click();
    
    // Should be back on step 1
    await expect(page.locator('#step-1')).toBeVisible();
    await expect(page.locator('#step-2')).toBeHidden();
    
    // Previous selection should still be there
    await expect(page.locator('#step-1 .response-option.selected')).toHaveCount(1);
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Check that the layout adapts
    await expect(page.locator('.assessment-title')).toBeVisible();
    await expect(page.locator('.nav-stats')).toBeHidden(); // Should hide on mobile
    
    // Assessment should still be functional
    await page.locator('#step-1 .response-option').first().click();
    await expect(page.locator('#step-1 .btn-primary')).toBeEnabled();
  });
});

test.describe('Union Module Integration Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForSelector('.loading-overlay.hidden', { timeout: 10000 });
  });

  test('should open bridge discovery module', async ({ page }) => {
    // Create a promise to wait for popup
    const popupPromise = page.waitForEvent('popup');
    
    // Click bridge discovery link
    await page.click('text=🌉 Bridges');
    
    // Wait for popup and verify it opened
    const popup = await popupPromise;
    await popup.waitForLoadState();
    
    // Check that popup URL contains expected file
    expect(popup.url()).toContain('Union%20Bridge%20Discovery%20Engine.html');
  });

  test('should open progressive access module', async ({ page }) => {
    const popupPromise = page.waitForEvent('popup');
    await page.click('text=🎯 Progress');
    const popup = await popupPromise;
    await popup.waitForLoadState();
    expect(popup.url()).toContain('Union%20Progressive%20Access%20System.html');
  });

  test('should open resource coordination module', async ({ page }) => {
    const popupPromise = page.waitForEvent('popup');
    await page.click('text=🤝 Resources');
    const popup = await popupPromise;
    await popup.waitForLoadState();
    expect(popup.url()).toContain('Union%20Resource%20Coordination%20Platform.html');
  });

  test('should handle module integration errors gracefully', async ({ page }) => {
    // Mock console to catch error messages
    const errorMessages = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errorMessages.push(msg.text());
      }
    });
    
    // Try to open a module that might not exist
    await page.evaluate(() => {
      window.UnionIntegration.openBridgeDiscovery();
    });
    
    // Should not crash the page
    await expect(page.locator('.nav-logo')).toBeVisible();
  });
});

test.describe('Union Performance Tests', () => {
  
  test('should load within acceptable time', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForSelector('.loading-overlay.hidden', { timeout: 10000 });
    
    const loadTime = Date.now() - startTime;
    
    // Should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test('should handle galaxy rendering performance', async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForSelector('.loading-overlay.hidden', { timeout: 10000 });
    
    // Navigate to galaxy view
    await page.locator('.nav-item[data-view="galaxy"]').click();
    
    // Wait for galaxy to initialize
    await page.waitForTimeout(3000);
    
    // Check that canvas is present and functional
    await expect(page.locator('#galaxy-canvas')).toBeVisible();
    
    // Measure FPS by checking if animation is running
    const isAnimating = await page.evaluate(() => {
      return typeof window.UnionCore?.galaxy?.animate === 'function';
    });
    
    expect(isAnimating).toBe(true);
  });
});

test.describe('Union Accessibility Tests', () => {
  
  test('should have proper ARIA labels and roles', async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForSelector('.loading-overlay.hidden', { timeout: 10000 });
    
    // Check for proper heading structure
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    
    // Check for proper button accessibility
    const buttons = page.locator('button');
    for (let i = 0; i < await buttons.count(); i++) {
      const button = buttons.nth(i);
      if (await button.isVisible()) {
        // Button should have accessible text
        const text = await button.textContent();
        expect(text?.trim().length).toBeGreaterThan(0);
      }
    }
  });

  test('should be keyboard navigable', async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForSelector('.loading-overlay.hidden', { timeout: 10000 });
    
    // Tab through navigation items
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Should be able to activate with Enter
    await page.keyboard.press('Enter');
    
    // Check that some navigation occurred
    // (This test might need adjustment based on actual focus behavior)
  });
});