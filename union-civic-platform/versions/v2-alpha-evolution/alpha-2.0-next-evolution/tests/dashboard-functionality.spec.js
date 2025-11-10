import { test, expect } from '@playwright/test';

test.describe('Dashboard Functionality Assessment', () => {
    test.describe.configure({ mode: 'parallel' });

    test('Campaign Finance Dashboard - Data Integration Test', async ({ page }) => {
        await page.goto('file://' + process.cwd() + '/union-civic-platform-campaign-finance.html');
        await page.waitForTimeout(5000);

        // Check for loading indicators
        const loadingElements = page.locator('.loading, .spinner, [data-loading]');
        await expect(loadingElements).toHaveCount(0, { timeout: 10000 });

        // Test data integration points
        const dataElements = await page.locator('[data-politician], [data-donor], [data-amount]').count();
        console.log(`Campaign Finance: Found ${dataElements} data elements`);

        // Check for key campaign finance components
        await expect(page.locator('.finance-overview, .money-flow, .donor-network')).toHaveCount(1, { timeout: 5000 });
        
        // Test interactive elements
        const interactiveElements = page.locator('button, .clickable, [onclick]');
        const interactiveCount = await interactiveElements.count();
        console.log(`Campaign Finance: Found ${interactiveCount} interactive elements`);

        // Test API integration
        page.on('response', response => {
            if (response.url().includes('/api/campaign') || response.url().includes('/api/finance')) {
                console.log(`API Call: ${response.url()} - Status: ${response.status()}`);
            }
        });

        // Check for charts and visualizations
        const chartElements = page.locator('canvas, svg, .chart, .visualization');
        const chartCount = await chartElements.count();
        console.log(`Campaign Finance: Found ${chartCount} visualization elements`);

        // Test search functionality if present
        const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], .search-input');
        if (await searchInput.count() > 0) {
            await searchInput.first().fill('Bernie Sanders');
            await page.waitForTimeout(1000);
        }
    });

    test('Social Sentiment Dashboard - Data Integration Test', async ({ page }) => {
        await page.goto('file://' + process.cwd() + '/union-social-sentiment-dashboard.html');
        await page.waitForTimeout(5000);

        // Check for sentiment-specific elements
        const sentimentElements = page.locator('.sentiment-score, .trend-indicator, .social-metric');
        const sentimentCount = await sentimentElements.count();
        console.log(`Social Sentiment: Found ${sentimentCount} sentiment elements`);

        // Test real-time data features
        const realtimeElements = page.locator('[data-realtime], .live-update, .stream');
        const realtimeCount = await realtimeElements.count();
        console.log(`Social Sentiment: Found ${realtimeCount} real-time elements`);

        // Check for social media integration points
        const socialElements = page.locator('.twitter, .social-media, .mention, .hashtag');
        const socialCount = await socialElements.count();
        console.log(`Social Sentiment: Found ${socialCount} social media elements`);

        // Test sentiment analysis display
        const analysisElements = page.locator('.analysis, .sentiment-analysis, .opinion-metric');
        const analysisCount = await analysisElements.count();
        console.log(`Social Sentiment: Found ${analysisCount} analysis elements`);
    });

    test('Performance Dashboard - System Metrics Test', async ({ page }) => {
        await page.goto('file://' + process.cwd() + '/union-performance-optimization-dashboard.html');
        await page.waitForTimeout(5000);

        // Check for performance metrics
        const performanceElements = page.locator('.metric, .performance-stat, .system-status');
        const performanceCount = await performanceElements.count();
        console.log(`Performance: Found ${performanceCount} performance elements`);

        // Test monitoring features
        const monitorElements = page.locator('.monitor, .gauge, .status-indicator');
        const monitorCount = await monitorElements.count();
        console.log(`Performance: Found ${monitorCount} monitoring elements`);

        // Check for optimization recommendations
        const optimizationElements = page.locator('.recommendation, .optimization, .suggestion');
        const optimizationCount = await optimizationElements.count();
        console.log(`Performance: Found ${optimizationCount} optimization elements`);
    });

    test('Main Platform Congressional Data Integration', async ({ page }) => {
        await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
        await page.waitForTimeout(3000);

        // Wait for platform initialization
        await page.waitForFunction(() => {
            return window.platform && window.platform.scene && window.renderer;
        }, { timeout: 10000 });

        // Test congressional data loading
        const congressElements = page.locator('[data-member-id], .congress-member, .representative');
        const congressCount = await congressElements.count();
        console.log(`Main Platform: Found ${congressCount} congressional elements`);

        // Test search with real congressional data
        const searchInput = page.locator('#searchInput');
        if (await searchInput.count() > 0) {
            await searchInput.fill('Senator');
            await page.waitForTimeout(2000);
            
            const searchResults = page.locator('#searchResults .search-result-item');
            const resultCount = await searchResults.count();
            console.log(`Search Results: Found ${resultCount} results for "Senator"`);
        }

        // Test API connectivity
        page.on('response', response => {
            if (response.url().includes('/api/congress') || response.url().includes('/api/search')) {
                console.log(`API Call: ${response.url()} - Status: ${response.status()}`);
            }
        });

        // Test mode switching functionality
        const modeButtons = page.locator('.nav-button[data-mode]');
        const modeCount = await modeButtons.count();
        console.log(`Navigation: Found ${modeCount} mode buttons`);

        if (modeCount > 0) {
            // Test switching to voting analysis mode
            const votingButton = page.locator('.nav-button[data-mode="voting"]');
            if (await votingButton.count() > 0) {
                await votingButton.click();
                await page.waitForTimeout(2000);
                console.log('Switched to voting analysis mode');
            }
        }

        // Test favorites functionality
        const favoritesBtn = page.locator('#favoritesBtn');
        if (await favoritesBtn.count() > 0) {
            await favoritesBtn.click();
            await page.waitForTimeout(1000);
            
            const favoritesList = page.locator('#favoritesList');
            const isVisible = await favoritesList.isVisible();
            console.log(`Favorites panel visible: ${isVisible}`);
        }
    });

    test('API Integration Assessment', async ({ page }) => {
        // Test API endpoints directly
        const apiTests = [
            'http://localhost:3001/api/health',
            'http://localhost:3001/api/congress/members',
            'http://localhost:3001/api/search?q=california',
            'http://localhost:3001/api/analytics/overview'
        ];

        for (const apiUrl of apiTests) {
            try {
                const response = await page.goto(apiUrl);
                console.log(`API Test: ${apiUrl} - Status: ${response.status()}`);
                
                if (response.status() === 200) {
                    const contentType = response.headers()['content-type'];
                    if (contentType && contentType.includes('application/json')) {
                        const data = await response.json();
                        console.log(`API Data Preview: ${JSON.stringify(data).substring(0, 200)}...`);
                    }
                }
            } catch (error) {
                console.log(`API Test Failed: ${apiUrl} - Error: ${error.message}`);
            }
        }
    });

    test('Data Loading Performance Assessment', async ({ page }) => {
        // Test main platform loading with timing
        const startTime = Date.now();
        
        await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
        
        // Wait for platform to be fully loaded
        await page.waitForFunction(() => {
            return window.platform && 
                   window.platform.scene && 
                   window.renderer &&
                   document.querySelector('.main-nav') &&
                   document.querySelector('#searchInput');
        }, { timeout: 15000 });

        const loadTime = Date.now() - startTime;
        console.log(`Platform Load Time: ${loadTime}ms`);

        // Test search performance
        const searchStartTime = Date.now();
        const searchInput = page.locator('#searchInput');
        await searchInput.fill('Democrat');
        await page.waitForTimeout(1000);
        const searchTime = Date.now() - searchStartTime;
        console.log(`Search Response Time: ${searchTime}ms`);

        // Test mode switching performance
        const modeStartTime = Date.now();
        const ecosystemBtn = page.locator('.nav-button[data-mode="ecosystem"]');
        if (await ecosystemBtn.count() > 0) {
            await ecosystemBtn.click();
            await page.waitForTimeout(1000);
        }
        const modeTime = Date.now() - modeStartTime;
        console.log(`Mode Switch Time: ${modeTime}ms`);
    });

    test('Interactive Features Assessment', async ({ page }) => {
        await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
        await page.waitForTimeout(3000);

        // Wait for platform initialization
        await page.waitForFunction(() => {
            return window.platform && window.platform.scene;
        }, { timeout: 10000 });

        // Test all navigation modes
        const modes = ['congress', 'ecosystem', 'voting', 'discourse', 'local', 'campaigns', 'federation', 'dashboard', 'education', 'telescope'];
        
        for (const mode of modes) {
            const modeButton = page.locator(`.nav-button[data-mode="${mode}"]`);
            if (await modeButton.count() > 0) {
                await modeButton.click();
                await page.waitForTimeout(1500);
                
                // Check if mode-specific content loads
                const modeContent = page.locator(`[data-mode-content="${mode}"], .${mode}-content, .mode-${mode}`);
                const hasContent = await modeContent.count() > 0;
                console.log(`Mode ${mode}: Content loaded = ${hasContent}`);
            }
        }

        // Test 3D scene interaction
        const canvasContainer = page.locator('#canvasContainer');
        if (await canvasContainer.count() > 0) {
            // Simulate mouse interaction with 3D scene
            await canvasContainer.hover();
            await page.mouse.move(400, 300);
            await page.mouse.down();
            await page.mouse.move(450, 350);
            await page.mouse.up();
            console.log('3D Scene: Mouse interaction tested');
        }

        // Test search functionality with various terms
        const searchTerms = ['California', 'Republican', 'Senate', 'Healthcare', 'Biden'];
        const searchInput = page.locator('#searchInput');
        
        for (const term of searchTerms) {
            await searchInput.fill(term);
            await page.waitForTimeout(1000);
            
            const results = page.locator('#searchResults .search-result-item');
            const resultCount = await results.count();
            console.log(`Search "${term}": ${resultCount} results`);
            
            await searchInput.clear();
        }
    });
});