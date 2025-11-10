// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Union Democratic Platform - Visual Regression Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000); // Allow for animations to complete
  });

  test('should maintain consistent democratic interface design', async ({ page }) => {
    // Capture full page screenshot of main democratic interface
    await expect(page).toHaveScreenshot('union-core-system-main.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('should maintain consistent assessment step design', async ({ page }) => {
    // Capture assessment step 1 interface
    const assessmentStep = page.locator('#step-1');
    await expect(assessmentStep).toBeVisible();
    
    await expect(assessmentStep).toHaveScreenshot('assessment-step-1.png', {
      animations: 'disabled'
    });
  });

  test('should maintain consistent navigation design', async ({ page }) => {
    // Capture navigation bar
    const navigation = page.locator('.nav-container, nav, .navigation');
    if (await navigation.count() > 0) {
      await expect(navigation.first()).toHaveScreenshot('democratic-navigation.png', {
        animations: 'disabled'
      });
    }
  });

  test('should maintain consistent response option design', async ({ page }) => {
    // Capture response options for democratic participation
    const responseOptions = page.locator('.response-options, #step-1');
    await expect(responseOptions.first()).toHaveScreenshot('response-options.png', {
      animations: 'disabled'
    });
  });

  test('should maintain galaxy visualization design', async ({ page }) => {
    // Navigate to galaxy view
    const galaxyNavItem = page.locator('.nav-item[data-view="galaxy"]');
    if (await galaxyNavItem.count() > 0) {
      await galaxyNavItem.click();
      await page.waitForTimeout(3000); // Allow galaxy to render
      
      const galaxyView = page.locator('#galaxy-view');
      await expect(galaxyView).toHaveScreenshot('democratic-galaxy-view.png', {
        animations: 'disabled'
      });
    }
  });

  test('should maintain consistent button states', async ({ page }) => {
    // Test different button states in democratic interface
    const firstOption = page.locator('#step-1 .response-option').first();
    
    // Capture unselected state
    await expect(firstOption).toHaveScreenshot('button-unselected.png', {
      animations: 'disabled'
    });
    
    // Capture selected state
    await firstOption.click();
    await page.waitForTimeout(500);
    await expect(firstOption).toHaveScreenshot('button-selected.png', {
      animations: 'disabled'
    });
    
    // Capture continue button enabled state
    const continueButton = page.locator('#step-1 .btn-primary');
    if (await continueButton.count() > 0) {
      await expect(continueButton).toHaveScreenshot('continue-button-enabled.png', {
        animations: 'disabled'
      });
    }
  });

  test('should maintain mobile responsive design', async ({ page }) => {
    // Test mobile viewport for democratic accessibility
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(1000);
    
    await expect(page).toHaveScreenshot('union-mobile-view.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('should maintain tablet responsive design', async ({ page }) => {
    // Test tablet viewport for democratic accessibility
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(1000);
    
    await expect(page).toHaveScreenshot('union-tablet-view.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('should handle dark mode consistency if available', async ({ page }) => {
    // Check if dark mode toggle exists and test visual consistency
    const darkModeToggle = page.locator('[data-theme="dark"], .dark-mode-toggle, .theme-toggle');
    
    if (await darkModeToggle.count() > 0) {
      // Enable dark mode
      await darkModeToggle.click();
      await page.waitForTimeout(1000);
      
      await expect(page).toHaveScreenshot('union-dark-mode.png', {
        fullPage: true,
        animations: 'disabled'
      });
    }
  });
});

test.describe('Union Assessment Engine - Visual Regression', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union/Union%20Assessment%20Engine.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
  });

  test('should maintain assessment engine visual consistency', async ({ page }) => {
    // Capture assessment engine interface
    await expect(page).toHaveScreenshot('union-assessment-engine.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('should maintain assessment question styling', async ({ page }) => {
    // Capture assessment question elements
    const questionContainer = page.locator('.assessment-question, .question-container, main');
    await expect(questionContainer.first()).toHaveScreenshot('assessment-question.png', {
      animations: 'disabled'
    });
  });
});

test.describe('Union Democratic Workflows - Visual Regression', () => {
  
  test('should maintain visual consistency across democratic workflow', async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Capture initial state
    await expect(page).toHaveScreenshot('democratic-workflow-start.png', {
      fullPage: true,
      animations: 'disabled'
    });
    
    // Complete step 1 and capture
    const step1Option = page.locator('#step-1 .response-option').first();
    if (await step1Option.count() > 0) {
      await step1Option.click();
      await page.locator('#step-1 .btn-primary').click();
      await page.waitForTimeout(1000);
      
      await expect(page).toHaveScreenshot('democratic-workflow-step2.png', {
        fullPage: true,
        animations: 'disabled'
      });
    }
  });

  test('should maintain community view visual consistency', async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Navigate to community view if available
    const communityNavItem = page.locator('.nav-item[data-view="community"]');
    if (await communityNavItem.count() > 0) {
      await communityNavItem.click();
      await page.waitForTimeout(2000);
      
      const communityView = page.locator('#community-view');
      await expect(communityView).toHaveScreenshot('democratic-community-view.png', {
        animations: 'disabled'
      });
    }
  });
});