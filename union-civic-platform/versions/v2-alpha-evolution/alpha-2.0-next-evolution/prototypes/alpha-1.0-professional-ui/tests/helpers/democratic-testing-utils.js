// @ts-check

/**
 * Democratic Testing Utilities
 * Helper functions for testing democratic interfaces and workflows
 */

const { expect } = require('@playwright/test');

class DemocraticTestUtils {
  constructor(page) {
    this.page = page;
  }

  /**
   * Wait for democratic interface to be ready for interaction
   */
  async waitForDemocraticInterface() {
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2000);
    
    // Check for common democratic interface elements
    const commonSelectors = [
      '.assessment-title',
      '.nav-item',
      '#assessment-view',
      '.response-option'
    ];
    
    // Wait for at least one key element to be visible
    for (const selector of commonSelectors) {
      try {
        await this.page.waitForSelector(selector, { timeout: 2000 });
        break;
      } catch (e) {
        // Continue checking other selectors
      }
    }
  }

  /**
   * Complete a democratic assessment step
   */
  async completeDemocraticStep(stepNumber, optionIndex = 0) {
    const stepSelector = `#step-${stepNumber}`;
    const optionSelector = `${stepSelector} .response-option`;
    const continueSelector = `${stepSelector} .btn-primary`;
    
    // Wait for step to be visible
    await this.page.waitForSelector(stepSelector, { timeout: 5000 });
    
    // Select option
    const options = this.page.locator(optionSelector);
    const optionCount = await options.count();
    
    if (optionCount > optionIndex) {
      await options.nth(optionIndex).click();
      await this.page.waitForTimeout(500);
      
      // Click continue button
      const continueButton = this.page.locator(continueSelector);
      if (await continueButton.count() > 0) {
        await continueButton.click();
        await this.page.waitForTimeout(1000);
      }
    }
  }

  /**
   * Navigate between democratic views
   */
  async navigateToDemocraticView(viewName) {
    const viewSelector = `.nav-item[data-view="${viewName}"]`;
    const viewElement = this.page.locator(viewSelector);
    
    if (await viewElement.count() > 0) {
      await viewElement.click();
      await this.page.waitForTimeout(2000);
      
      // Wait for view to be active
      const activeViewSelector = `#${viewName}-view`;
      await this.page.waitForSelector(activeViewSelector, { timeout: 5000 });
    }
  }

  /**
   * Verify democratic accessibility standards
   */
  async verifyDemocraticAccessibility() {
    // Check for essential accessibility features
    const checks = [];
    
    // Check for proper heading structure
    const headings = await this.page.locator('h1, h2, h3, h4, h5, h6').count();
    checks.push({ name: 'headings', passed: headings > 0 });
    
    // Check for proper button labels
    const buttons = this.page.locator('button');
    const buttonCount = await buttons.count();
    let labeledButtons = 0;
    
    for (let i = 0; i < buttonCount; i++) {
      const button = buttons.nth(i);
      const text = await button.textContent();
      const ariaLabel = await button.getAttribute('aria-label');
      
      if ((text && text.trim()) || (ariaLabel && ariaLabel.trim())) {
        labeledButtons++;
      }
    }
    
    checks.push({ 
      name: 'button-labels', 
      passed: buttonCount === 0 || labeledButtons === buttonCount 
    });
    
    // Check for proper form labels if forms exist
    const formInputs = await this.page.locator('input, select, textarea').count();
    const labels = await this.page.locator('label').count();
    const ariaLabeled = await this.page.locator('[aria-label], [aria-labelledby]').count();
    
    checks.push({ 
      name: 'form-labels', 
      passed: formInputs === 0 || labels >= formInputs || ariaLabeled >= formInputs 
    });
    
    return checks;
  }

  /**
   * Measure democratic workflow performance
   */
  async measureDemocraticWorkflowPerformance() {
    const performanceMetrics = {
      pageLoad: 0,
      firstInteraction: 0,
      workflowCompletion: 0
    };
    
    // Measure page load time
    const loadStart = Date.now();
    await this.waitForDemocraticInterface();
    performanceMetrics.pageLoad = Date.now() - loadStart;
    
    // Measure first interaction
    const interactionStart = Date.now();
    const firstButton = this.page.locator('button, .response-option').first();
    if (await firstButton.count() > 0) {
      await firstButton.click();
      performanceMetrics.firstInteraction = Date.now() - interactionStart;
    }
    
    return performanceMetrics;
  }

  /**
   * Verify democratic content integrity
   */
  async verifyDemocraticContent() {
    const contentChecks = [];
    
    // Check for democratic terminology and concepts
    const democraticTerms = [
      'democratic', 'assessment', 'community', 'participation', 
      'collaboration', 'consensus', 'agreement', 'union'
    ];
    
    const pageText = await this.page.textContent('body');
    const foundTerms = democraticTerms.filter(term => 
      pageText.toLowerCase().includes(term.toLowerCase())
    );
    
    contentChecks.push({
      name: 'democratic-terminology',
      passed: foundTerms.length >= 3,
      details: `Found ${foundTerms.length} democratic terms: ${foundTerms.join(', ')}`
    });
    
    // Check for interactive elements
    const interactiveElements = await this.page.locator(
      'button, .response-option, .nav-item, [role="button"]'
    ).count();
    
    contentChecks.push({
      name: 'interactive-elements',
      passed: interactiveElements > 0,
      details: `Found ${interactiveElements} interactive elements`
    });
    
    return contentChecks;
  }

  /**
   * Test democratic workflow completion
   */
  async completeDemocraticWorkflow(steps = 3) {
    const workflowResults = {
      completed: false,
      stepsCompleted: 0,
      totalTime: 0,
      errors: []
    };
    
    const startTime = Date.now();
    
    try {
      for (let i = 1; i <= steps; i++) {
        await this.completeDemocraticStep(i);
        workflowResults.stepsCompleted = i;
        await this.page.waitForTimeout(500);
      }
      
      workflowResults.completed = true;
      workflowResults.totalTime = Date.now() - startTime;
      
    } catch (error) {
      workflowResults.errors.push(error.message);
      workflowResults.totalTime = Date.now() - startTime;
    }
    
    return workflowResults;
  }

  /**
   * Capture democratic interface screenshot with metadata
   */
  async captureDemocraticScreenshot(name, options = {}) {
    const defaultOptions = {
      animations: 'disabled',
      fullPage: false,
      ...options
    };
    
    // Add timestamp to filename
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `${name}-${timestamp}.png`;
    
    await expect(this.page).toHaveScreenshot(filename, defaultOptions);
    
    return filename;
  }

  /**
   * Validate democratic UI responsiveness
   */
  async testDemocraticResponsiveness() {
    const viewports = [
      { name: 'mobile', width: 375, height: 667 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1200, height: 800 }
    ];
    
    const responsivenessResults = [];
    
    for (const viewport of viewports) {
      await this.page.setViewportSize({ width: viewport.width, height: viewport.height });
      await this.page.waitForTimeout(1000);
      
      // Check if key elements are visible and accessible
      const assessmentTitle = this.page.locator('.assessment-title');
      const navigation = this.page.locator('.nav-item, nav');
      const responseOptions = this.page.locator('.response-option');
      
      const result = {
        viewport: viewport.name,
        dimensions: `${viewport.width}x${viewport.height}`,
        titleVisible: await assessmentTitle.isVisible().catch(() => false),
        navigationVisible: await navigation.count() > 0 && await navigation.first().isVisible().catch(() => false),
        interactiveElements: await responseOptions.count()
      };
      
      responsivenessResults.push(result);
    }
    
    return responsivenessResults;
  }
}

/**
 * Helper function to create democratic test utilities
 */
function createDemocraticTestUtils(page) {
  return new DemocraticTestUtils(page);
}

/**
 * Common democratic test expectations
 */
const democraticExpectations = {
  async expectDemocraticInterface(page) {
    // Should have democratic terminology
    await expect(page.locator('body')).toContainText(/democratic|union|community|assessment/i);
    
    // Should have interactive elements
    const interactiveCount = await page.locator('button, .response-option, .nav-item').count();
    expect(interactiveCount).toBeGreaterThan(0);
  },

  async expectAccessibleDemocraticElement(element) {
    // Should be visible
    await expect(element).toBeVisible();
    
    // Should have text content or aria-label
    const text = await element.textContent();
    const ariaLabel = await element.getAttribute('aria-label');
    
    expect(text?.trim() || ariaLabel?.trim()).toBeTruthy();
  },

  async expectDemocraticWorkflowStep(page, stepNumber) {
    const stepSelector = `#step-${stepNumber}`;
    await expect(page.locator(stepSelector)).toBeVisible();
    
    // Should have response options
    const options = page.locator(`${stepSelector} .response-option`);
    expect(await options.count()).toBeGreaterThan(0);
    
    // Should have continue button (may be disabled initially)
    const continueButton = page.locator(`${stepSelector} .btn-primary`);
    await expect(continueButton).toBeVisible();
  }
};

module.exports = {
  DemocraticTestUtils,
  createDemocraticTestUtils,
  democraticExpectations
};