/**
 * Union v2.8 - Playwright Configuration
 *
 * End-to-end testing configuration for Union platform
 */

const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests/e2e',
    timeout: 30000,
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: [
        ['html'],
        ['json', { outputFile: 'test-results/e2e-results.json' }],
        ['junit', { outputFile: 'test-results/e2e-results.xml' }]
    ],
    outputDir: 'test-results/',

    use: {
        baseURL: process.env.BASE_URL || 'http://localhost:3000',
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        headless: !!process.env.CI,
        actionTimeout: 10000,
        navigationTimeout: 15000
    },

    projects: [
        // Desktop browsers
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
        {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] },
        },
        {
            name: 'webkit',
            use: { ...devices['Desktop Safari'] },
        },

        // Mobile browsers
        {
            name: 'Mobile Chrome',
            use: { ...devices['Pixel 5'] },
        },
        {
            name: 'Mobile Safari',
            use: { ...devices['iPhone 12'] },
        }
    ],

    // Web server configuration for local development
    webServer: process.env.CI ? undefined : {
        command: 'npm start',
        port: 3000,
        reuseExistingServer: !process.env.CI,
        timeout: 30000,
        env: {
            NODE_ENV: 'test'
        }
    },

    // Global setup and teardown
    globalSetup: require.resolve('./tests/e2e/global-setup.js'),
    globalTeardown: require.resolve('./tests/e2e/global-teardown.js'),

    // Test matching patterns
    testMatch: [
        'tests/e2e/**/*.spec.js',
        'tests/e2e/**/*.test.js'
    ],

    // Ignore patterns
    testIgnore: [
        'tests/e2e/helpers/**',
        'tests/e2e/fixtures/**'
    ],

    // Expect configuration
    expect: {
        timeout: 10000,
        toHaveScreenshot: {
            mode: 'css',
            animations: 'disabled'
        }
    }
});