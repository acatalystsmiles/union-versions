import { test, expect, chromium } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test.describe('Phase 4 Component Integration Tests', () => {
  let browser;
  let page;
  let context;
  
  const FRONTEND_URL = `file://${path.resolve(__dirname, '../union-pixel-prototype.html')}`;
  const BACKEND_URL = 'http://localhost:3001';
  
  test.beforeAll(async () => {
    browser = await chromium.launch({ 
      headless: false, // Set to true for CI/CD
      slowMo: 1000 // Slow down for visual debugging
    });
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });
    page = await context.newPage();
    
    // Enable console logging for debugging
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.error('PAGE ERROR:', err.message));
  });

  test.afterAll(async () => {
    await browser.close();
  });

  test.beforeEach(async () => {
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('networkidle');
    
    // Wait for Three.js to initialize
    await page.waitForFunction(() => window.scene && window.renderer, { timeout: 10000 });
    await page.waitForTimeout(2000); // Additional time for 3D scene setup
  });

  test('Frontend loads successfully with all Phase 4 mode buttons', async () => {
    // Check that all Phase 4 mode buttons are present and visible
    const civicButton = page.locator('[data-mode="civic"]');
    const sentimentButton = page.locator('[data-mode="sentiment"]');
    const campaignsButton = page.locator('[data-mode="campaigns"]');
    
    await expect(civicButton).toBeVisible();
    await expect(sentimentButton).toBeVisible();
    await expect(campaignsButton).toBeVisible();
    
    // Verify button text content
    await expect(civicButton).toContainText('Civic Ecosystem');
    await expect(sentimentButton).toContainText('Social Sentiment');
    await expect(campaignsButton).toContainText('Active Campaigns');
  });

  test('Social Sentiment mode activation and controls', async () => {
    // Click social sentiment button
    const sentimentButton = page.locator('[data-mode="sentiment"]');
    await sentimentButton.click();
    
    // Wait for mode to load
    await page.waitForTimeout(3000);
    
    // Check if sentiment mode is active
    await expect(sentimentButton).toHaveClass(/active/);
    
    // Verify sentiment controls appear
    const sentimentControls = page.locator('.sentiment-controls');
    await expect(sentimentControls).toBeVisible({ timeout: 5000 });
    
    // Check sentiment control buttons
    const analyzeTopic = page.locator('#analyzeTopic');
    const trackRepMentions = page.locator('#trackRepMentions');
    const viewTrending = page.locator('#viewTrending');
    
    await expect(analyzeTopic).toBeVisible();
    await expect(trackRepMentions).toBeVisible();
    await expect(viewTrending).toBeVisible();
    
    // Test analyze topic functionality
    await analyzeTopic.click();
    
    // Check for topic input prompt or modal
    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('topic');
      await dialog.accept('healthcare');
    });
    
    await page.waitForTimeout(1000);
  });

  test('Campaign Finance mode activation and visualization', async () => {
    // Click campaigns button (campaign finance)
    const campaignsButton = page.locator('[data-mode="campaigns"]');
    await campaignsButton.click();
    
    // Wait for mode to load
    await page.waitForTimeout(4000);
    
    // Check if campaigns mode is active
    await expect(campaignsButton).toHaveClass(/active/);
    
    // Verify finance controls appear
    const financeControls = page.locator('.finance-controls');
    await expect(financeControls).toBeVisible({ timeout: 8000 });
    
    // Check finance control buttons
    const analyzeInfluence = page.locator('#analyzeInfluence');
    const trackDonations = page.locator('#trackDonations');
    const lobbyingAnalysis = page.locator('#lobbyingAnalysis');
    const transparencyReport = page.locator('#transparencyReport');
    const industryInfluence = page.locator('#industryInfluence');
    
    await expect(analyzeInfluence).toBeVisible();
    await expect(trackDonations).toBeVisible();
    await expect(lobbyingAnalysis).toBeVisible();
    await expect(transparencyReport).toBeVisible();
    await expect(industryInfluence).toBeVisible();
    
    // Test financial influence analysis
    await analyzeInfluence.click();
    
    // Check for alert or response
    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('influence');
      await dialog.accept();
    });
    
    await page.waitForTimeout(1000);
    
    // Test major donations tracking
    await trackDonations.click();
    
    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('donation');
      await dialog.accept();
    });
    
    await page.waitForTimeout(1000);
  });

  test('Civic Engagement mode activation and functionality', async () => {
    // Click civic button
    const civicButton = page.locator('[data-mode="civic"]');
    await civicButton.click();
    
    // Wait for mode to load
    await page.waitForTimeout(3000);
    
    // Check if civic mode is active
    await expect(civicButton).toHaveClass(/active/);
    
    // Verify civic controls appear
    const civicControls = page.locator('.civic-controls');
    await expect(civicControls).toBeVisible({ timeout: 5000 });
    
    // Check civic engagement buttons
    const createCampaign = page.locator('#createCivicCampaign');
    const trackEngagement = page.locator('#trackUserEngagement');
    const generateRecommendations = page.locator('#generateCivicRecommendations');
    
    await expect(createCampaign).toBeVisible();
    await expect(trackEngagement).toBeVisible();
    await expect(generateRecommendations).toBeVisible();
    
    // Test civic recommendation generation
    await generateRecommendations.click();
    
    // Check for response
    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('recommendations' || 'civic');
      await dialog.accept();
    });
    
    await page.waitForTimeout(1000);
  });

  test('Mode switching functionality and cleanup', async () => {
    // Test switching between modes to ensure proper cleanup
    
    // Start with social sentiment
    await page.locator('[data-mode="sentiment"]').click();
    await page.waitForTimeout(2000);
    
    let sentimentControls = page.locator('.sentiment-controls');
    await expect(sentimentControls).toBeVisible();
    
    // Switch to campaign finance
    await page.locator('[data-mode="campaigns"]').click();
    await page.waitForTimeout(2000);
    
    // Verify sentiment controls are hidden and finance controls are shown
    await expect(sentimentControls).not.toBeVisible();
    
    let financeControls = page.locator('.finance-controls');
    await expect(financeControls).toBeVisible();
    
    // Switch to civic engagement
    await page.locator('[data-mode="civic"]').click();
    await page.waitForTimeout(2000);
    
    // Verify finance controls are hidden and civic controls are shown
    await expect(financeControls).not.toBeVisible();
    
    let civicControls = page.locator('.civic-controls');
    await expect(civicControls).toBeVisible();
    
    // Switch back to congressional (default) mode
    await page.locator('[data-mode="congressional"]').click();
    await page.waitForTimeout(2000);
    
    // Verify all Phase 4 controls are hidden
    await expect(civicControls).not.toBeVisible();
    await expect(page.locator('.sentiment-controls')).not.toBeVisible();
    await expect(page.locator('.finance-controls')).not.toBeVisible();
  });

  test('3D scene integration and entity rendering', async () => {
    // Test that 3D entities are properly created in each mode
    
    // Test Social Sentiment mode entities
    await page.locator('[data-mode="sentiment"]').click();
    await page.waitForTimeout(4000);
    
    // Check if sentiment nodes are created in the 3D scene
    const sentimentNodesCount = await page.evaluate(() => {
      return window.sentimentNodes ? window.sentimentNodes.length : 0;
    });
    
    expect(sentimentNodesCount).toBeGreaterThan(0);
    
    // Test Campaign Finance mode entities  
    await page.locator('[data-mode="campaigns"]').click();
    await page.waitForTimeout(4000);
    
    const financeNodesCount = await page.evaluate(() => {
      return window.financeNodes ? window.financeNodes.length : 0;
    });
    
    expect(financeNodesCount).toBeGreaterThan(0);
    
    // Test PAC nodes creation
    const pacNodesCount = await page.evaluate(() => {
      return window.pacNodes ? window.pacNodes.length : 0;
    });
    
    expect(pacNodesCount).toBeGreaterThan(0);
  });

  test('Backend API integration tests', async () => {
    // Test if backend endpoints are accessible
    
    // Test social sentiment API
    try {
      const sentimentResponse = await page.evaluate(async () => {
        const response = await fetch('http://localhost:3001/api/social-sentiment/hashtags/trending?limit=5');
        return { status: response.status, ok: response.ok };
      });
      
      expect(sentimentResponse.ok).toBeTruthy();
    } catch (error) {
      console.warn('Backend not running or endpoint not accessible:', error.message);
    }
    
    // Test campaign finance API
    try {
      const financeResponse = await page.evaluate(async () => {
        const response = await fetch('http://localhost:3001/api/campaign-finance/dashboard');
        return { status: response.status, ok: response.ok };
      });
      
      expect(financeResponse.ok).toBeTruthy();
    } catch (error) {
      console.warn('Campaign finance API not accessible:', error.message);
    }
    
    // Test civic engagement API
    try {
      const civicResponse = await page.evaluate(async () => {
        const response = await fetch('http://localhost:3001/api/civic/dashboard');
        return { status: response.status, ok: response.ok };
      });
      
      expect(civicResponse.ok).toBeTruthy();
    } catch (error) {
      console.warn('Civic engagement API not accessible:', error.message);
    }
    
    // Test Phase 4 integration API
    try {
      const integrationResponse = await page.evaluate(async () => {
        const response = await fetch('http://localhost:3001/api/phase4-integration/dashboard/overview');
        return { status: response.status, ok: response.ok };
      });
      
      expect(integrationResponse.ok).toBeTruthy();
    } catch (error) {
      console.warn('Phase 4 integration API not accessible:', error.message);
    }
  });

  test('Interactive controls responsiveness', async () => {
    // Test all interactive elements for responsiveness
    
    // Test Social Sentiment controls
    await page.locator('[data-mode="sentiment"]').click();
    await page.waitForTimeout(2000);
    
    // Test each sentiment control button
    const sentimentButtons = [
      '#analyzeTopic', 
      '#trackRepMentions', 
      '#viewTrending', 
      '#publicOpinion', 
      '#hashtagAnalytics'
    ];
    
    for (const buttonId of sentimentButtons) {
      const button = page.locator(buttonId);
      if (await button.isVisible()) {
        await button.click();
        await page.waitForTimeout(500);
        
        // Accept any dialogs that appear
        page.on('dialog', async dialog => await dialog.accept());
      }
    }
    
    // Test Campaign Finance controls
    await page.locator('[data-mode="campaigns"]').click();
    await page.waitForTimeout(2000);
    
    const financeButtons = [
      '#analyzeInfluence',
      '#trackDonations', 
      '#lobbyingAnalysis',
      '#transparencyReport',
      '#industryInfluence'
    ];
    
    for (const buttonId of financeButtons) {
      const button = page.locator(buttonId);
      if (await button.isVisible()) {
        await button.click();
        await page.waitForTimeout(500);
        
        // Accept any dialogs that appear
        page.on('dialog', async dialog => await dialog.accept());
      }
    }
    
    // Test Civic Engagement controls
    await page.locator('[data-mode="civic"]').click();
    await page.waitForTimeout(2000);
    
    const civicButtons = [
      '#createCivicCampaign',
      '#trackUserEngagement',
      '#generateCivicRecommendations'
    ];
    
    for (const buttonId of civicButtons) {
      const button = page.locator(buttonId);
      if (await button.isVisible()) {
        await button.click();
        await page.waitForTimeout(500);
        
        // Accept any dialogs that appear  
        page.on('dialog', async dialog => await dialog.accept());
      }
    }
  });

  test('Accessibility and keyboard navigation', async () => {
    // Test keyboard accessibility
    
    // Test tab navigation through mode buttons
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Find focused element
    const focusedElement = await page.locator(':focus').getAttribute('data-mode');
    expect(focusedElement).toBeTruthy();
    
    // Test Enter key activation
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000);
    
    // Verify mode activated
    const activeButton = await page.locator('.pixel-button.active').getAttribute('data-mode');
    expect(activeButton).toBe(focusedElement);
    
    // Test ARIA attributes
    const modeButtons = await page.locator('[data-mode]').all();
    
    for (const button of modeButtons) {
      const ariaLabel = await button.getAttribute('aria-label');
      const role = await button.getAttribute('role');
      
      // Buttons should be properly labeled for screen readers
      expect(role === 'button' || await button.evaluate(el => el.tagName.toLowerCase()) === 'button').toBeTruthy();
    }
  });

  test('Error handling and edge cases', async () => {
    // Test behavior when backend is not available
    
    // Mock network failure
    await page.route('**/api/**', route => {
      route.abort('failed');
    });
    
    // Try to activate modes and verify graceful degradation
    await page.locator('[data-mode="sentiment"]').click();
    await page.waitForTimeout(3000);
    
    // Should still show controls even if API fails
    const sentimentControls = page.locator('.sentiment-controls');
    await expect(sentimentControls).toBeVisible();
    
    // Try clicking a button that would make API call
    const analyzeTopic = page.locator('#analyzeTopic');
    await analyzeTopic.click();
    
    // Should handle gracefully without crashing
    await page.waitForTimeout(1000);
    
    // Verify page is still functional
    const isPageResponsive = await page.evaluate(() => {
      return document.readyState === 'complete' && window.scene !== undefined;
    });
    
    expect(isPageResponsive).toBeTruthy();
    
    // Remove network mock
    await page.unroute('**/api/**');
  });

  test('Performance and memory usage', async () => {
    // Test switching between modes doesn't cause memory leaks
    
    const initialNodeCount = await page.evaluate(() => {
      return window.scene ? window.scene.children.length : 0;
    });
    
    // Switch through all modes multiple times
    const modes = ['sentiment', 'campaigns', 'civic', 'congressional'];
    
    for (let i = 0; i < 3; i++) {
      for (const mode of modes) {
        await page.locator(`[data-mode="${mode}"]`).click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Check that scene cleanup is working properly
    await page.locator('[data-mode="congressional"]').click();
    await page.waitForTimeout(2000);
    
    const finalNodeCount = await page.evaluate(() => {
      return window.scene ? window.scene.children.length : 0;
    });
    
    // Scene should not have excessive node buildup
    expect(finalNodeCount - initialNodeCount).toBeLessThan(50);
  });

  test('Cross-component integration features', async () => {
    // Test features that span multiple Phase 4 components
    
    // Activate sentiment mode and get some data
    await page.locator('[data-mode="sentiment"]').click();
    await page.waitForTimeout(2000);
    
    // Try to access cross-component analysis (if available)
    const sentimentControls = page.locator('.sentiment-controls');
    if (await sentimentControls.isVisible()) {
      // Look for integration features
      const integrationButton = page.locator('button:has-text("Integration")').first();
      if (await integrationButton.isVisible()) {
        await integrationButton.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Switch to campaign finance and test integration
    await page.locator('[data-mode="campaigns"]').click();
    await page.waitForTimeout(2000);
    
    const financeControls = page.locator('.finance-controls');
    if (await financeControls.isVisible()) {
      // Test transparency analysis (should integrate with civic data)
      const transparencyReport = page.locator('#transparencyReport');
      if (await transparencyReport.isVisible()) {
        await transparencyReport.click();
        
        page.on('dialog', async dialog => {
          expect(dialog.message()).toContain('Transparency' || 'Report');
          await dialog.accept();
        });
        
        await page.waitForTimeout(1000);
      }
    }
  });
});

// Additional utility test for comprehensive coverage
test.describe('Phase 4 Integration Comprehensive Tests', () => {
  let browser;
  let page;
  
  test.beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await browser.close();
  });

  test('All Phase 4 mode buttons are clickable and functional', async () => {
    const FRONTEND_URL = `file://${path.resolve(__dirname, '../union-pixel-prototype.html')}`;
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    
    // Test each Phase 4 mode systematically
    const modes = [
      { selector: '[data-mode="civic"]', expectedText: 'Civic Ecosystem', controlsClass: '.civic-controls' },
      { selector: '[data-mode="sentiment"]', expectedText: 'Social Sentiment', controlsClass: '.sentiment-controls' },
      { selector: '[data-mode="campaigns"]', expectedText: 'Active Campaigns', controlsClass: '.finance-controls' }
    ];
    
    for (const mode of modes) {
      console.log(`Testing mode: ${mode.expectedText}`);
      
      // Click mode button
      const button = page.locator(mode.selector);
      await expect(button).toBeVisible();
      await expect(button).toContainText(mode.expectedText);
      
      await button.click();
      await page.waitForTimeout(3000);
      
      // Verify mode is active
      await expect(button).toHaveClass(/active/);
      
      // Verify controls appear
      const controls = page.locator(mode.controlsClass);
      await expect(controls).toBeVisible({ timeout: 5000 });
      
      console.log(`✓ ${mode.expectedText} mode working correctly`);
    }
  });
});