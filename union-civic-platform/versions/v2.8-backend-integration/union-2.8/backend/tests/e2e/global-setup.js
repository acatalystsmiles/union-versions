/**
 * Union v2.8 - Playwright Global Setup
 *
 * Global setup configuration for E2E tests
 */

const { chromium } = require('@playwright/test');

async function globalSetup(config) {
    console.log('🚀 Starting Union v2.8 E2E Test Suite...');

    const baseURL = config.projects[0].use.baseURL || 'http://localhost:3000';
    console.log(`📍 Target URL: ${baseURL}`);

    // Launch a browser to verify the application is running
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        console.log('🔍 Verifying application availability...');

        // Check if the main application is accessible
        const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 30000 });

        if (!response.ok()) {
            throw new Error(`Application not accessible: ${response.status()}`);
        }

        console.log('✅ Application is accessible');

        // Check health endpoint
        try {
            const healthResponse = await page.goto(`${baseURL}/health`);
            if (healthResponse.ok()) {
                const healthData = await healthResponse.json();
                console.log(`💚 Health check passed: ${healthData.status || 'OK'}`);
            }
        } catch (error) {
            console.log('⚠️  Health endpoint not available (this is okay for E2E tests)');
        }

        // Wait for essential elements to ensure app is fully loaded
        try {
            await page.waitForSelector('body', { timeout: 5000 });
            await page.waitForSelector('.union-logo, h1, .app-container', { timeout: 5000 });
            console.log('✅ Essential UI elements detected');
        } catch (error) {
            console.log('⚠️  Some UI elements not detected, but continuing with tests');
        }

        // Check for any critical JavaScript errors
        const jsErrors = [];
        page.on('console', msg => {
            if (msg.type() === 'error') {
                jsErrors.push(msg.text());
            }
        });

        await page.waitForTimeout(2000);

        if (jsErrors.length > 0) {
            console.log('⚠️  JavaScript errors detected:');
            jsErrors.slice(0, 3).forEach(error => console.log(`   - ${error}`));
        } else {
            console.log('✅ No critical JavaScript errors detected');
        }

        console.log('🎯 Global setup completed successfully');

    } catch (error) {
        console.error('❌ Global setup failed:', error.message);
        throw error;
    } finally {
        await browser.close();
    }

    // Set up test environment variables
    process.env.E2E_TEST_SESSION = Date.now().toString();
    process.env.E2E_BASE_URL = baseURL;

    console.log('📊 Test environment prepared');
    console.log('=====================================\n');
}

module.exports = globalSetup;