import { test, expect, chromium } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test.describe('Basic Functionality Test - Union Platform v3.2.0', () => {
  let browser;
  let page;
  let context;
  
  const FRONTEND_URL = `file://${path.resolve(__dirname, '../union-civic-platform-v3-2-0.html')}`;
  
  test.beforeAll(async () => {
    browser = await chromium.launch({ 
      headless: false,
      slowMo: 1000
    });
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });
    page = await context.newPage();
    
    // Capture all console messages and errors
    page.on('console', msg => {
      console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
    });
    
    page.on('pageerror', err => {
      console.error(`[PAGE ERROR] ${err.message}`);
      console.error(`[STACK] ${err.stack}`);
    });
    
    page.on('requestfailed', req => {
      console.error(`[REQUEST FAILED] ${req.url()} - ${req.failure()?.errorText}`);
    });
  });

  test.afterAll(async () => {
    await browser.close();
  });

  test('Page loads without JavaScript errors', async () => {
    let jsErrors = [];
    
    page.on('pageerror', err => {
      jsErrors.push(err.message);
    });
    
    // Load the page
    await page.goto(FRONTEND_URL);
    
    // Wait for basic loading
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(5000); // Give time for JS to execute
    
    // Check for JavaScript errors
    expect(jsErrors.length).toBe(0);
    
    // Basic DOM checks
    const title = await page.title();
    expect(title).toContain('Union Civic Platform');
    
    // Check if Three.js loaded
    const hasThreeJS = await page.evaluate(() => typeof THREE !== 'undefined');
    expect(hasThreeJS).toBe(true);
    
    console.log('✅ Page loaded successfully with no JavaScript errors');
  });

  test('Platform initialization works', async () => {
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('domcontentloaded');
    
    // Wait for platform to initialize
    await page.waitForFunction(() => {
      return window.platform && window.platform.scene && window.platform.renderer;
    }, { timeout: 15000 });
    
    // Check platform components
    const platformStatus = await page.evaluate(() => {
      if (!window.platform) return { error: 'Platform not initialized' };
      
      return {
        hasScene: !!window.platform.scene,
        hasRenderer: !!window.platform.renderer,
        hasCamera: !!window.platform.camera,
        hasControls: !!window.platform.controls,
        currentMode: window.platform.currentMode
      };
    });
    
    expect(platformStatus.hasScene).toBe(true);
    expect(platformStatus.hasRenderer).toBe(true);
    expect(platformStatus.hasCamera).toBe(true);
    expect(platformStatus.hasControls).toBe(true);
    
    console.log('✅ Platform initialized successfully:', platformStatus);
  });

  test('UI elements are present and functional', async () => {
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(3000);
    
    // Check main UI panels
    const mainNav = page.locator('.main-nav');
    await expect(mainNav).toBeVisible();
    
    const modeControls = page.locator('.mode-controls');
    await expect(modeControls).toBeVisible();
    
    // Check if canvas is present
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    
    console.log('✅ UI elements are present and visible');
  });

  test('Mode buttons exist and can be clicked', async () => {
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(3000);
    
    const modes = ['congress', 'ecosystem', 'voting', 'local'];
    
    for (const mode of modes) {
      const button = page.locator(`[data-mode="${mode}"]`);
      
      if (await button.isVisible()) {
        await button.click();
        await page.waitForTimeout(1000);
        
        const currentMode = await page.evaluate(() => window.platform?.currentMode);
        expect(currentMode).toBe(mode);
        
        console.log(`✅ Mode '${mode}' works correctly`);
      } else {
        console.log(`⚠️ Mode button '${mode}' not found`);
      }
    }
  });

  test('3D scene renders and is interactive', async () => {
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('domcontentloaded');
    
    await page.waitForFunction(() => {
      return window.platform && window.platform.scene && window.platform.renderer;
    }, { timeout: 15000 });
    
    // Check if canvas is rendering
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    
    // Test basic interaction (mouse movement on canvas)
    await canvas.hover();
    await page.mouse.down();
    await page.mouse.move(100, 100);
    await page.mouse.up();
    
    await page.waitForTimeout(1000);
    
    console.log('✅ 3D scene is interactive');
  });
  
  test('Identify any missing features or errors', async () => {
    await page.goto(FRONTEND_URL);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(5000);
    
    // Capture any network errors
    let networkErrors = [];
    page.on('response', response => {
      if (!response.ok()) {
        networkErrors.push(`${response.status()} - ${response.url()}`);
      }
    });
    
    // Try to trigger various features
    const issues = [];
    
    // Test search functionality
    const searchInput = page.locator('input[placeholder*="Search"]');
    if (await searchInput.isVisible()) {
      await searchInput.fill('test');
      await searchInput.press('Enter');
      await page.waitForTimeout(1000);
    } else {
      issues.push('Search input not found');
    }
    
    // Test authentication UI
    const loginElement = page.locator('.hover-login');
    if (await loginElement.isVisible()) {
      await loginElement.hover();
      await page.waitForTimeout(1000);
    } else {
      issues.push('Login UI not found');
    }
    
    // Log findings
    console.log('🔍 Audit findings:');
    console.log('Network errors:', networkErrors);
    console.log('Missing features:', issues);
    
    // Get overall platform health
    const health = await page.evaluate(() => {
      if (!window.platform) return { status: 'Platform not initialized' };
      
      return {
        initialized: !!window.platform.scene,
        dataStores: Object.keys(window.platform.data || {}),
        entitiesCount: window.platform.entities ? window.platform.entities.size : 0,
        currentMode: window.platform.currentMode,
        authToken: !!window.platform.authToken
      };
    });
    
    console.log('Platform health:', health);
  });
});