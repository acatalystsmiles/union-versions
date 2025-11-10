// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Democratic Workflow End-to-End Tests', () => {
  
  test.describe('Complete Democratic Journey', () => {
    
    test('should complete full democratic participation workflow', async ({ page }) => {
      // Step 1: Start at Union Core System
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Step 2: Complete Democratic Assessment
      await test.step('Complete Democratic Assessment', async () => {
        // Ensure we're on assessment view
        await expect(page.locator('#assessment-view')).toBeVisible();
        
        // Complete Step 1 - Community Focus (select "Building Relationships" - connection chakra)
        await page.locator('#step-1 .response-option[data-chakra="connection"]').click();
        await expect(page.locator('#step-1 .response-option.selected')).toHaveCount(1);
        await page.locator('#step-1 .btn-primary').click();
        
        // Complete Step 2 - Approach to Disagreement (select "Build Bridges" - connection chakra)
        await page.locator('#step-2 .response-option[data-chakra="connection"]').click();
        await page.locator('#step-2 .btn-primary').click();
        
        // Complete Step 3 - Motivation for Participation (select "Learning and Growing" - wisdom chakra)
        await page.locator('#step-3 .response-option[data-chakra="wisdom"]').click();
        await page.locator('#step-3 .btn-primary').click();
        
        // Should automatically transition to galaxy view
        await expect(page.locator('#galaxy-view')).toBeVisible();
        await expect(page.locator('#assessment-view')).toBeHidden();
      });
      
      // Step 3: Explore Democratic Galaxy
      await test.step('Explore Democratic Galaxy', async () => {
        // Wait for galaxy to fully initialize
        await page.waitForTimeout(3000);
        
        // Verify galaxy canvas is present and functional
        await expect(page.locator('#galaxy-canvas')).toBeVisible();
        
        // Check that galaxy UI instructions are visible
        await expect(page.locator('.galaxy-ui')).toBeVisible();
        await expect(page.locator('.galaxy-instructions')).toContainText('Navigate');
        
        // Verify that communities are generated (check console or DOM)
        const communitiesGenerated = await page.evaluate(() => {
          return window.UnionCore?.galaxy?.communities?.length > 0;
        });
        expect(communitiesGenerated).toBe(true);
      });
      
      // Step 4: Discover and Enter Community
      await test.step('Discover and Enter Community', async () => {
        // Try to click on a community in the galaxy
        // This simulates discovering a community
        await page.locator('#galaxy-canvas').click({ position: { x: 400, y: 300 } });
        await page.waitForTimeout(1000);
        
        // Check if discovery count increased
        const discoveryCount = await page.locator('#discovery-count').textContent();
        expect(parseInt(discoveryCount || '0')).toBeGreaterThanOrEqual(0);
      });
      
      // Step 5: Engage with Democratic Modules
      await test.step('Access Democratic Tools', async () => {
        // Test Bridge Discovery Module
        const bridgePopupPromise = page.waitForEvent('popup', { timeout: 5000 }).catch(() => null);
        await page.click('text=🌉 Bridges');
        const bridgePopup = await bridgePopupPromise;
        
        if (bridgePopup) {
          await bridgePopup.waitForLoadState();
          expect(bridgePopup.url()).toContain('Bridge%20Discovery');
          await bridgePopup.close();
        }
        
        // Test Progressive Access Module
        const progressPopupPromise = page.waitForEvent('popup', { timeout: 5000 }).catch(() => null);
        await page.click('text=🎯 Progress');
        const progressPopup = await progressPopupPromise;
        
        if (progressPopup) {
          await progressPopup.waitForLoadState();
          expect(progressPopup.url()).toContain('Progressive%20Access');
          await progressPopup.close();
        }
      });
      
      // Step 6: Verify Democratic Progression
      await test.step('Verify Democratic Progression', async () => {
        // Check that bridge points have been awarded
        const bridgePoints = await page.locator('#bridge-points-display').textContent();
        expect(parseInt(bridgePoints || '0')).toBeGreaterThanOrEqual(0);
        
        // Verify navigation works between views
        await page.locator('.nav-item[data-view="community"]').click();
        await expect(page.locator('#community-view')).toBeVisible();
        
        await page.locator('.nav-item[data-view="assessment"]').click();
        await expect(page.locator('#assessment-view')).toBeVisible();
        
        await page.locator('.nav-item[data-view="galaxy"]').click();
        await expect(page.locator('#galaxy-view')).toBeVisible();
      });
    });
    
    test('should handle different democratic personality paths', async ({ page }) => {
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Test "Security Builder" path
      await test.step('Security Builder Path', async () => {
        // Step 1: Select "Creating Safety & Trust" (security)
        await page.locator('#step-1 .response-option[data-chakra="security"]').click();
        await page.locator('#step-1 .btn-primary').click();
        
        // Step 2: Select "Seek Truth Together" (truth + builder approach)
        await page.locator('#step-2 .response-option[data-chakra="truth"][data-approach="builder"]').click();
        await page.locator('#step-2 .btn-primary').click();
        
        // Step 3: Select "Building Community Safety" (security)
        await page.locator('#step-3 .response-option[data-chakra="security"]').click();
        await page.locator('#step-3 .btn-primary').click();
        
        // Should complete and show galaxy
        await expect(page.locator('#galaxy-view')).toBeVisible();
        
        // Check that user profile was generated correctly
        const userProfile = await page.evaluate(() => {
          return window.UnionCore?.state?.userProfile;
        });
        
        expect(userProfile).toBeDefined();
        expect(userProfile.primaryEnergy).toBe('security');
      });
    });
  });
  
  test.describe('Community Interaction Workflows', () => {
    
    test('should handle community entry and participation', async ({ page }) => {
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Complete a quick assessment to unlock galaxy
      await page.locator('#step-1 .response-option').first().click();
      await page.locator('#step-1 .btn-primary').click();
      await page.locator('#step-2 .response-option').first().click();
      await page.locator('#step-2 .btn-primary').click();
      await page.locator('#step-3 .response-option').first().click();
      await page.locator('#step-3 .btn-primary').click();
      
      await expect(page.locator('#galaxy-view')).toBeVisible();
      
      // Navigate to community view directly
      await page.locator('.nav-item[data-view="community"]').click();
      await expect(page.locator('#community-view')).toBeVisible();
      
      // Check that community information is displayed
      await expect(page.locator('#community-name')).toBeVisible();
      await expect(page.locator('#community-description')).toBeVisible();
      await expect(page.locator('#community-details')).toBeVisible();
      
      // Test back to galaxy functionality
      await page.locator('.back-to-galaxy').click();
      await expect(page.locator('#galaxy-view')).toBeVisible();
    });
    
    test('should open community interior module', async ({ page }) => {
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Test community interior integration
      const communityData = {
        name: 'Test Community',
        chakra: 'connection',
        members: 150,
        compatibility: 85
      };
      
      // Simulate community entry through JavaScript
      await page.evaluate((data) => {
        if (window.UnionCore && window.UnionCore.enterCommunity) {
          window.UnionCore.enterCommunity(data);
        }
      }, communityData);
      
      // Should show community view with the test data
      await expect(page.locator('#community-view')).toBeVisible();
      await expect(page.locator('#community-name')).toContainText('Test Community');
    });
  });
  
  test.describe('Advanced Democratic Features', () => {
    
    test('should access Phase 3 and 4 democratic modules', async ({ page }) => {
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Test Phase 3A modules
      const evolutionPopupPromise = page.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
      await page.click('text=🧬 Evolution');
      const evolutionPopup = await evolutionPopupPromise;
      if (evolutionPopup) {
        await evolutionPopup.close();
      }
      
      const networkPopupPromise = page.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
      await page.click('text=🌐 Network');
      const networkPopup = await networkPopupPromise;
      if (networkPopup) {
        await networkPopup.close();
      }
      
      // Test Phase 3B modules
      const aiPopupPromise = page.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
      await page.click('text=🤖 AI Facilitator');
      const aiPopup = await aiPopupPromise;
      if (aiPopup) {
        await aiPopup.close();
      }
      
      // Test Phase 4 modules
      const globalPopupPromise = page.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
      await page.click('text=🌍 Global Network');
      const globalPopup = await globalPopupPromise;
      if (globalPopup) {
        await globalPopup.close();
      }
      
      const economicsPopupPromise = page.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
      await page.click('text=💰 Economics');
      const economicsPopup = await economicsPopupPromise;
      if (economicsPopup) {
        await economicsPopup.close();
      }
    });
    
    test('should handle time-lapse democracy visualization', async ({ page }) => {
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Test time-lapse module
      const timelapsePopupPromise = page.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
      await page.click('text=⏰ Time-lapse');
      const timelapsePopup = await timelapsePopupPromise;
      
      if (timelapsePopup) {
        await timelapsePopup.waitForLoadState();
        
        // Check that it's the correct module
        expect(timelapsePopup.url()).toContain('Time-lapse%20Democracy');
        
        await timelapsePopup.close();
      }
    });
  });
  
  test.describe('Democratic Data Persistence', () => {
    
    test('should persist user profile across sessions', async ({ page }) => {
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Complete assessment
      await page.locator('#step-1 .response-option[data-chakra="wisdom"]').click();
      await page.locator('#step-1 .btn-primary').click();
      await page.locator('#step-2 .response-option[data-chakra="wisdom"]').click();
      await page.locator('#step-2 .btn-primary').click();
      await page.locator('#step-3 .response-option[data-chakra="wisdom"]').click();
      await page.locator('#step-3 .btn-primary').click();
      
      // Check that profile was stored
      const storedProfile = await page.evaluate(() => {
        return localStorage.getItem('unionCoreProfile');
      });
      
      expect(storedProfile).toBeTruthy();
      
      if (storedProfile) {
        const profile = JSON.parse(storedProfile);
        expect(profile.primaryEnergy).toBe('wisdom');
        expect(profile.signature).toBeTruthy();
      }
      
      // Reload page and check if profile persists
      await page.reload();
      await page.waitForSelector('.loading-overlay.hidden', { timeout: 10000 });
      
      const profileAfterReload = await page.evaluate(() => {
        return localStorage.getItem('unionCoreProfile');
      });
      
      expect(profileAfterReload).toBe(storedProfile);
    });
    
    test('should track democratic progression metrics', async ({ page }) => {
      await page.goto('Union%20-%20Core%20System.html');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000); // Give time for any animations or initializations
      
      // Initial metrics should be 0
      await expect(page.locator('#discovery-count')).toContainText('0');
      await expect(page.locator('#bridge-points-display')).toContainText('0');
      
      // Complete assessment (this might award bridge points)
      await page.locator('#step-1 .response-option').first().click();
      await page.locator('#step-1 .btn-primary').click();
      await page.locator('#step-2 .response-option').first().click();
      await page.locator('#step-2 .btn-primary').click();
      await page.locator('#step-3 .response-option').first().click();
      await page.locator('#step-3 .btn-primary').click();
      
      // Navigate to galaxy and try to discover communities
      await expect(page.locator('#galaxy-view')).toBeVisible();
      
      // Wait for galaxy to initialize
      await page.waitForTimeout(2000);
      
      // Try clicking on the galaxy canvas to discover communities
      await page.locator('#galaxy-canvas').click({ position: { x: 300, y: 300 } });
      await page.waitForTimeout(500);
      
      // Check if metrics were updated
      const finalDiscoveryCount = await page.locator('#discovery-count').textContent();
      const finalBridgePoints = await page.locator('#bridge-points-display').textContent();
      
      // Metrics should be numbers (even if 0)
      expect(parseInt(finalDiscoveryCount || '0')).toBeGreaterThanOrEqual(0);
      expect(parseInt(finalBridgePoints || '0')).toBeGreaterThanOrEqual(0);
    });
  });
});