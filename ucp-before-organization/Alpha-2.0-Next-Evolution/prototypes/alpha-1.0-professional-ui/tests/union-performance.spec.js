// @ts-check
const { test, expect } = require('@playwright/test');
const { playAudit } = require('playwright-lighthouse');

test.describe('Union Democratic Platform - Performance Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
  });

  test('should meet performance standards for democratic engagement', async ({ page, context }) => {
    // Run Lighthouse audit on the main democratic interface
    const auditResults = await playAudit({
      page,
      thresholds: {
        performance: 80,        // Democratic tools should be fast and responsive
        accessibility: 90,      // Critical for inclusive democratic participation
        'best-practices': 80,
        seo: 70,
        pwa: 50
      },
      port: 9222
    });

    // Ensure democratic interface loads quickly for all users
    expect(auditResults.lhr.categories.performance.score * 100).toBeGreaterThanOrEqual(80);
    expect(auditResults.lhr.categories.accessibility.score * 100).toBeGreaterThanOrEqual(90);
  });

  test('should load democratic assessment quickly', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForSelector('.assessment-title', { timeout: 10000 });
    
    const loadTime = Date.now() - startTime;
    
    // Democratic participation tools should load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
    
    // Ensure interactive elements are responsive
    const assessmentStep = page.locator('#step-1');
    await expect(assessmentStep).toBeVisible({ timeout: 2000 });
  });

  test('should handle democratic galaxy visualization performance', async ({ page }) => {
    // Navigate to galaxy view and measure rendering performance
    await page.locator('.nav-item[data-view="galaxy"]').click();
    
    const startTime = Date.now();
    await page.waitForSelector('#galaxy-canvas', { timeout: 10000 });
    const renderTime = Date.now() - startTime;
    
    // Galaxy visualization should render within 5 seconds
    expect(renderTime).toBeLessThan(5000);
    
    // Check that the canvas is functional
    const canvas = page.locator('#galaxy-canvas');
    await expect(canvas).toBeVisible();
    
    // Test performance under interaction
    await canvas.click({ position: { x: 200, y: 200 } });
    await page.waitForTimeout(1000); // Allow for interaction response
  });

  test('should maintain performance during democratic workflow', async ({ page }) => {
    const performanceMetrics = [];
    
    // Measure performance through complete democratic assessment
    let startTime = Date.now();
    
    // Step 1: Complete first assessment step
    await page.locator('#step-1 .response-option').first().click();
    await page.locator('#step-1 .btn-primary').click();
    performanceMetrics.push({
      step: 1,
      time: Date.now() - startTime
    });
    
    // Step 2: Complete second assessment step
    startTime = Date.now();
    await page.waitForSelector('#step-2', { timeout: 5000 });
    await page.locator('#step-2 .response-option').first().click();
    await page.locator('#step-2 .btn-primary').click();
    performanceMetrics.push({
      step: 2,
      time: Date.now() - startTime
    });
    
    // Step 3: Complete third assessment step
    startTime = Date.now();
    await page.waitForSelector('#step-3', { timeout: 5000 });
    await page.locator('#step-3 .response-option').first().click();
    await page.locator('#step-3 .btn-primary').click();
    performanceMetrics.push({
      step: 3,
      time: Date.now() - startTime
    });
    
    // All steps should complete quickly for smooth democratic experience
    performanceMetrics.forEach((metric, index) => {
      expect(metric.time).toBeLessThan(2000); // Each step < 2 seconds
    });
    
    // Total workflow should complete within reasonable time
    const totalTime = performanceMetrics.reduce((sum, metric) => sum + metric.time, 0);
    expect(totalTime).toBeLessThan(8000); // Total < 8 seconds
  });

  test('should handle multiple concurrent democratic sessions', async ({ context }) => {
    // Simulate multiple users accessing democratic tools simultaneously
    const pages = [];
    const loadPromises = [];
    
    // Create 3 concurrent sessions
    for (let i = 0; i < 3; i++) {
      const page = await context.newPage();
      pages.push(page);
      
      loadPromises.push(
        page.goto('Union%20-%20Core%20System.html').then(() => 
          page.waitForLoadState('networkidle')
        )
      );
    }
    
    const startTime = Date.now();
    await Promise.all(loadPromises);
    const concurrentLoadTime = Date.now() - startTime;
    
    // Concurrent loading should not significantly impact performance
    expect(concurrentLoadTime).toBeLessThan(8000);
    
    // Verify all sessions loaded correctly
    for (const page of pages) {
      await expect(page.locator('.assessment-title')).toBeVisible();
      await page.close();
    }
  });

  test('should optimize resource loading for democratic tools', async ({ page }) => {
    // Track network requests to ensure efficient loading
    const requests = [];
    
    page.on('request', request => {
      requests.push({
        url: request.url(),
        method: request.method(),
        size: request.postDataBuffer()?.length || 0
      });
    });
    
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    
    // Analyze resource loading patterns
    const jsRequests = requests.filter(req => req.url.endsWith('.js'));
    const cssRequests = requests.filter(req => req.url.endsWith('.css'));
    const imageRequests = requests.filter(req => /\.(png|jpg|jpeg|gif|svg)$/.test(req.url));
    
    // Democratic tools should not load excessive resources
    expect(jsRequests.length).toBeLessThan(20);  // Reasonable JS file count
    expect(cssRequests.length).toBeLessThan(10); // Reasonable CSS file count
    
    console.log(`Resource loading summary:
    - JavaScript files: ${jsRequests.length}
    - CSS files: ${cssRequests.length}  
    - Images: ${imageRequests.length}
    - Total requests: ${requests.length}`);
  });
});

test.describe('Union Assessment Engine - Performance', () => {
  
  test('should ensure assessment engine loads efficiently', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('Union/Union%20Assessment%20Engine.html');
    await page.waitForLoadState('networkidle');
    
    const loadTime = Date.now() - startTime;
    
    // Assessment engine should load quickly for immediate democratic participation
    expect(loadTime).toBeLessThan(4000);
    
    // Ensure the assessment interface is immediately interactive
    const assessmentTitle = page.locator('.assessment-title');
    await expect(assessmentTitle).toBeVisible({ timeout: 2000 });
  });
});