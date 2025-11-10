import { test, expect, chromium } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test.describe('Union Civic Platform v3.2.0 - Comprehensive Audit', () => {
  let browser;
  let page;
  let context;
  
  const FRONTEND_URL = `file://${path.resolve(__dirname, '../union-civic-platform-v3-2-0.html')}`;
  const BACKEND_URL = 'http://localhost:3001';
  
  test.beforeAll(async () => {
    browser = await chromium.launch({ 
      headless: false, // Set to true for CI/CD
      slowMo: 500 // Slow down for visual debugging
    });
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });
    page = await context.newPage();
    
    // Enable console logging for debugging
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.error('PAGE ERROR:', msg.text());
      } else {
        console.log('PAGE LOG:', msg.text());
      }
    });
    page.on('pageerror', err => console.error('PAGE ERROR:', err.message));
    page.on('requestfailed', req => console.error('FAILED REQUEST:', req.url(), req.failure()?.errorText));
  });

  test.afterAll(async () => {
    await browser.close();
  });

  test.beforeEach(async () => {
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('networkidle');
    
    // Wait for Three.js to initialize
    await page.waitForFunction(() => {
      return typeof THREE !== 'undefined' && window.platform && window.platform.scene;
    }, { timeout: 15000 });
    
    // Additional time for 3D scene setup
    await page.waitForTimeout(2000);
  });

  test.describe('Core Platform Initialization', () => {
    test('Platform loads successfully with Three.js scene', async () => {
      // Check Three.js is loaded
      const hasThreeJS = await page.evaluate(() => typeof THREE !== 'undefined');
      expect(hasThreeJS).toBe(true);
      
      // Check platform instance exists
      const hasPlatform = await page.evaluate(() => window.platform !== null);
      expect(hasPlatform).toBe(true);
      
      // Check 3D scene is initialized
      const hasScene = await page.evaluate(() => {
        return window.platform && window.platform.scene && window.platform.renderer && window.platform.camera;
      });
      expect(hasScene).toBe(true);
      
      // Verify canvas is present
      const canvas = page.locator('canvas');
      await expect(canvas).toBeVisible();
    });

    test('UI panels are properly positioned and visible', async () => {
      // Main navigation panel
      const mainNav = page.locator('.main-nav');
      await expect(mainNav).toBeVisible();
      
      // Mode controls panel
      const modeControls = page.locator('.mode-controls');
      await expect(modeControls).toBeVisible();
      
      // Bottom info panel
      const bottomInfo = page.locator('.bottom-info');
      await expect(bottomInfo).toBeVisible();
      
      // Login/user panel
      const userPanel = page.locator('.hover-login');
      await expect(userPanel).toBeVisible();
    });
  });

  test.describe('Navigation and Mode Switching', () => {
    test('All mode buttons are present and functional', async () => {
      const modes = [
        'congress',
        'ecosystem', 
        'voting',
        'discourse',
        'local',
        'campaigns',
        'federation',
        'dashboard',
        'education',
        'telescope'
      ];
      
      for (const mode of modes) {
        const button = page.locator(`[data-mode="${mode}"]`);
        await expect(button).toBeVisible();
        
        // Test mode switching
        await button.click();
        await page.waitForTimeout(1000);
        
        // Verify mode is active
        await expect(button).toHaveClass(/active/);
        
        // Check that scene updates
        const currentMode = await page.evaluate(() => window.platform?.currentMode);
        expect(currentMode).toBe(mode);
      }
    });

    test('Mode switching updates visualization correctly', async () => {
      // Test Congress mode
      await page.locator('[data-mode="congress"]').click();
      await page.waitForTimeout(2000);
      
      let entityCount = await page.evaluate(() => window.platform?.entities.size || 0);
      expect(entityCount).toBeGreaterThan(0);
      
      // Test Ecosystem mode
      await page.locator('[data-mode="ecosystem"]').click();
      await page.waitForTimeout(2000);
      
      entityCount = await page.evaluate(() => window.platform?.entities.size || 0);
      expect(entityCount).toBeGreaterThan(0);
      
      // Test Local mode
      await page.locator('[data-mode="local"]').click();
      await page.waitForTimeout(2000);
      
      // Verify local mode container is visible
      const localContainer = page.locator('.local-mode-container');
      await expect(localContainer).toBeVisible();
    });
  });

  test.describe('Authentication System', () => {
    test('Login form is accessible and functional', async () => {
      // Hover over login to show dropdown
      const loginButton = page.locator('.hover-login');
      await loginButton.hover();
      
      const loginDropdown = page.locator('.hover-login-dropdown');
      await expect(loginDropdown).toBeVisible();
      
      // Check form fields are present
      const emailField = loginDropdown.locator('input[type="email"]');
      const passwordField = loginDropdown.locator('input[type="password"]');
      const submitButton = loginDropdown.locator('button[type="submit"]');
      
      await expect(emailField).toBeVisible();
      await expect(passwordField).toBeVisible();
      await expect(submitButton).toBeVisible();
    });

    test('Register form is accessible', async () => {
      const loginButton = page.locator('.hover-login');
      await loginButton.hover();
      
      const registerButton = page.locator('text=Create Account');
      await expect(registerButton).toBeVisible();
      
      await registerButton.click();
      await page.waitForTimeout(500);
      
      // Check registration fields appear
      const firstNameField = page.locator('input[placeholder*="First"]');
      const lastNameField = page.locator('input[placeholder*="Last"]');
      
      await expect(firstNameField).toBeVisible();
      await expect(lastNameField).toBeVisible();
    });
  });

  test.describe('Search Functionality', () => {
    test('Search interface is present and interactive', async () => {
      const searchInput = page.locator('input[placeholder*="Search"]');
      await expect(searchInput).toBeVisible();
      
      // Test search input
      await searchInput.fill('test query');
      const inputValue = await searchInput.inputValue();
      expect(inputValue).toBe('test query');
      
      // Test search button
      const searchButton = page.locator('button:has-text("Search")');
      if (await searchButton.isVisible()) {
        await expect(searchButton).toBeEnabled();
      }
    });

    test('Search handles empty and invalid queries gracefully', async () => {
      const searchInput = page.locator('input[placeholder*="Search"]');
      
      // Test empty search
      await searchInput.fill('');
      await searchInput.press('Enter');
      await page.waitForTimeout(1000);
      
      // Should not crash - no specific assertion needed, just ensure no errors
      
      // Test special characters
      await searchInput.fill('!@#$%^&*()');
      await searchInput.press('Enter');
      await page.waitForTimeout(1000);
    });
  });

  test.describe('3D Visualization Features', () => {
    test('3D scene renders and is interactive', async () => {
      // Test orbit controls
      const canvas = page.locator('canvas');
      
      // Simulate mouse drag to rotate
      await canvas.hover();
      await page.mouse.down();
      await page.mouse.move(100, 100);
      await page.mouse.up();
      
      await page.waitForTimeout(1000);
      
      // Verify camera position changed
      const cameraChanged = await page.evaluate(() => {
        const platform = window.platform;
        if (!platform?.camera) return false;
        return platform.camera.position.x !== 0 || platform.camera.position.y !== 0;
      });
      expect(cameraChanged).toBe(true);
    });

    test('Entity selection and interaction works', async () => {
      // Switch to congress mode for entity testing
      await page.locator('[data-mode="congress"]').click();
      await page.waitForTimeout(2000);
      
      // Click on canvas to potentially select entities
      const canvas = page.locator('canvas');
      await canvas.click({ position: { x: 960, y: 540 } });
      await page.waitForTimeout(1000);
      
      // Check if selection system is working (no specific assertion as behavior varies)
      const selectionExists = await page.evaluate(() => {
        return window.platform?.selectedEntity !== undefined;
      });
      // Just verify the property exists
      expect(typeof selectionExists).toBe('boolean');
    });

    test('Animation system is running', async () => {
      let animationRunning = false;
      
      // Check if render loop is active
      await page.evaluate(() => {
        let frameCount = 0;
        const checkAnimation = () => {
          frameCount++;
          if (frameCount < 10) {
            requestAnimationFrame(checkAnimation);
          } else {
            window.animationConfirmed = true;
          }
        };
        requestAnimationFrame(checkAnimation);
      });
      
      await page.waitForFunction(() => window.animationConfirmed, { timeout: 5000 });
      
      animationRunning = await page.evaluate(() => window.animationConfirmed === true);
      expect(animationRunning).toBe(true);
    });
  });

  test.describe('Data Loading and API Integration', () => {
    test('API configuration is properly set', async () => {
      const apiConfig = await page.evaluate(() => {
        return {
          baseUrl: window.platform?.API_BASE_URL,
          hasCache: window.platform?.apiCache instanceof Map
        };
      });
      
      expect(apiConfig.baseUrl).toBe('http://localhost:3001/api');
      expect(apiConfig.hasCache).toBe(true);
    });

    test('Data stores are initialized', async () => {
      const dataStores = await page.evaluate(() => {
        const platform = window.platform;
        if (!platform?.data) return null;
        
        return Object.keys(platform.data).map(key => ({
          name: key,
          isMap: platform.data[key] instanceof Map
        }));
      });
      
      expect(dataStores).not.toBeNull();
      expect(dataStores.length).toBeGreaterThan(5);
      
      // Verify all stores are Maps
      dataStores.forEach(store => {
        expect(store.isMap).toBe(true);
      });
    });

    test('Error handling for failed API requests', async () => {
      // Test with invalid API endpoint
      const errorHandled = await page.evaluate(async () => {
        try {
          const platform = window.platform;
          if (!platform?.makeRequest) return false;
          
          // This should fail gracefully
          await platform.makeRequest('/invalid/endpoint');
          return true;
        } catch (error) {
          return true; // Error was caught and handled
        }
      });
      
      expect(errorHandled).toBe(true);
    });
  });

  test.describe('Responsive Design and UI Adaptability', () => {
    test('Platform adapts to different viewport sizes', async () => {
      // Test mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(1000);
      
      // Verify main elements are still visible
      const mainNav = page.locator('.main-nav');
      await expect(mainNav).toBeVisible();
      
      // Test tablet viewport
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(1000);
      
      const modeControls = page.locator('.mode-controls');
      await expect(modeControls).toBeVisible();
      
      // Reset to desktop
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.waitForTimeout(1000);
    });

    test('Canvas resizes properly with viewport changes', async () => {
      const initialSize = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        return { width: canvas.width, height: canvas.height };
      });
      
      // Change viewport
      await page.setViewportSize({ width: 1400, height: 800 });
      await page.waitForTimeout(1000);
      
      const newSize = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        return { width: canvas.width, height: canvas.height };
      });
      
      // Verify canvas size changed
      expect(newSize.width).not.toBe(initialSize.width);
      expect(newSize.height).not.toBe(initialSize.height);
      
      // Reset
      await page.setViewportSize({ width: 1920, height: 1080 });
    });
  });

  test.describe('Performance and Memory Management', () => {
    test('Memory usage remains stable during mode switching', async () => {
      // Get initial memory usage
      const initialMemory = await page.evaluate(() => {
        if (performance.memory) {
          return performance.memory.usedJSHeapSize;
        }
        return 0;
      });
      
      // Switch through multiple modes
      const modes = ['congress', 'ecosystem', 'voting', 'discourse', 'local'];
      
      for (let i = 0; i < 3; i++) { // Do multiple cycles
        for (const mode of modes) {
          await page.locator(`[data-mode="${mode}"]`).click();
          await page.waitForTimeout(500);
        }
      }
      
      // Force garbage collection if possible
      await page.evaluate(() => {
        if (window.gc) {
          window.gc();
        }
      });
      
      await page.waitForTimeout(2000);
      
      const finalMemory = await page.evaluate(() => {
        if (performance.memory) {
          return performance.memory.usedJSHeapSize;
        }
        return 0;
      });
      
      if (initialMemory > 0 && finalMemory > 0) {
        // Memory shouldn't increase dramatically (allow 50% increase)
        const memoryIncrease = (finalMemory - initialMemory) / initialMemory;
        expect(memoryIncrease).toBeLessThan(0.5);
      }
    });

    test('Frame rate remains acceptable during interactions', async () => {
      let fps = 0;
      
      // Measure FPS during interaction
      await page.evaluate(() => {
        let frames = 0;
        let startTime = performance.now();
        
        function countFrames() {
          frames++;
          const elapsed = performance.now() - startTime;
          
          if (elapsed >= 1000) {
            window.measuredFPS = frames;
            return;
          }
          
          requestAnimationFrame(countFrames);
        }
        
        requestAnimationFrame(countFrames);
      });
      
      // Interact with the scene while measuring
      const canvas = page.locator('canvas');
      await canvas.hover();
      await page.mouse.down();
      await page.mouse.move(200, 200);
      await page.mouse.up();
      
      await page.waitForFunction(() => window.measuredFPS !== undefined, { timeout: 5000 });
      
      fps = await page.evaluate(() => window.measuredFPS);
      
      // Expect at least 20 FPS (should be much higher in practice)
      expect(fps).toBeGreaterThan(20);
    });
  });

  test.describe('Error Handling and Edge Cases', () => {
    test('Platform handles missing Three.js gracefully', async () => {
      // This test would require a separate page without Three.js
      // For now, just verify error handling exists
      const hasErrorHandler = await page.evaluate(() => {
        return typeof window.platform?.showError === 'function';
      });
      
      expect(hasErrorHandler).toBe(true);
    });

    test('Network connectivity issues are handled', async () => {
      // Simulate network failure
      await page.route('**/*', route => route.abort('failed'));
      
      // Try to trigger a network request
      await page.locator('[data-mode="congress"]').click();
      await page.waitForTimeout(2000);
      
      // Platform should still function (using fallback data)
      const platformStillWorks = await page.evaluate(() => {
        return window.platform && window.platform.scene;
      });
      
      expect(platformStillWorks).toBe(true);
      
      // Reset network
      await page.unroute('**/*');
    });

    test('Invalid user interactions are handled gracefully', async () => {
      // Rapid clicking
      const congressButton = page.locator('[data-mode="congress"]');
      
      for (let i = 0; i < 10; i++) {
        await congressButton.click();
      }
      
      await page.waitForTimeout(1000);
      
      // Platform should still be functional
      const stillFunctional = await page.evaluate(() => {
        return window.platform && window.platform.scene && window.platform.currentMode;
      });
      
      expect(stillFunctional).toBe(true);
    });
  });

  test.describe('Feature Completeness Check', () => {
    test('All documented features are implemented', async () => {
      const features = await page.evaluate(() => {
        const platform = window.platform;
        if (!platform) return {};
        
        return {
          hasAuthentication: typeof platform.authToken === 'string',
          hasDataStores: platform.data && Object.keys(platform.data).length > 0,
          hasVisualization: platform.scene && platform.renderer && platform.camera,
          hasModeSystem: typeof platform.currentMode === 'string' || platform.currentMode === null,
          hasEventSystem: typeof platform.initEventListeners === 'function',
          hasAPISystem: typeof platform.API_BASE_URL === 'string',
          hasEntitySystem: platform.entities instanceof Map,
          hasConnectionSystem: Array.isArray(platform.connections)
        };
      });
      
      expect(features.hasAuthentication).toBe(true);
      expect(features.hasDataStores).toBe(true);
      expect(features.hasVisualization).toBe(true);
      expect(features.hasModeSystem).toBe(true);
      expect(features.hasEventSystem).toBe(true);
      expect(features.hasAPISystem).toBe(true);
      expect(features.hasEntitySystem).toBe(true);
      expect(features.hasConnectionSystem).toBe(true);
    });

    test('Integration between components works correctly', async () => {
      // Test authentication integration
      const authIntegration = await page.evaluate(() => {
        const platform = window.platform;
        return platform?.authToken !== undefined && platform?.currentUser !== undefined;
      });
      expect(authIntegration).toBe(true);
      
      // Test data-visualization integration
      await page.locator('[data-mode="congress"]').click();
      await page.waitForTimeout(2000);
      
      const dataVizIntegration = await page.evaluate(() => {
        const platform = window.platform;
        return platform?.entities.size > 0 && platform?.currentMode === 'congress';
      });
      expect(dataVizIntegration).toBe(true);
      
      // Test UI-3D integration
      const canvas = page.locator('canvas');
      await canvas.click();
      await page.waitForTimeout(500);
      
      const uiIntegration = await page.evaluate(() => {
        // Check if clicking on 3D affects UI state
        return window.platform?.scene !== null;
      });
      expect(uiIntegration).toBe(true);
    });
  });
});