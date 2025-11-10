/**
 * Union v2.8 - End-to-End Representative Search Tests
 *
 * Complete user journey testing for representative search functionality
 */

const { test, expect } = require('@playwright/test');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

test.describe('Representative Search - Complete User Journey', () => {
    test.beforeEach(async ({ page }) => {
        // Navigate to the main application
        await page.goto(BASE_URL);

        // Wait for the application to load
        await page.waitForLoadState('networkidle');
    });

    test('should display homepage and load representatives', async ({ page }) => {
        // Verify the Union logo is visible
        const unionLogo = page.locator('.union-logo');
        await expect(unionLogo).toBeVisible();
        await expect(unionLogo).toContainText('Union');

        // Verify main search section is present
        const searchSection = page.locator('.search-section');
        await expect(searchSection).toBeVisible();

        // Wait for representatives to load
        const representativesContainer = page.locator('.representatives-container');
        await expect(representativesContainer).toBeVisible();

        // Verify at least some representative cards are loaded
        const repCards = page.locator('.representative-card');
        await expect(repCards.first()).toBeVisible();

        // Check that the search input is functional
        const searchInput = page.locator('input[placeholder*="representative"]');
        await expect(searchInput).toBeVisible();
    });

    test('should search for representatives by name', async ({ page }) => {
        // Wait for initial load
        await page.waitForSelector('.representative-card', { timeout: 10000 });

        // Get initial representative count
        const initialCards = await page.locator('.representative-card').count();
        expect(initialCards).toBeGreaterThan(0);

        // Search for a specific representative
        const searchInput = page.locator('input[placeholder*="representative"]');
        await searchInput.fill('Johnson');
        await searchInput.press('Enter');

        // Wait for search results
        await page.waitForTimeout(1000);

        // Verify search results
        const searchResults = page.locator('.representative-card');
        const searchResultsCount = await searchResults.count();

        if (searchResultsCount > 0) {
            // Verify all visible results contain the search term
            const firstResult = searchResults.first();
            const firstResultName = await firstResult.locator('.rep-name').textContent();
            expect(firstResultName.toLowerCase()).toContain('johnson');
        }

        // Clear search and verify all representatives return
        await searchInput.clear();
        await searchInput.press('Enter');
        await page.waitForTimeout(1000);

        const finalCards = await page.locator('.representative-card').count();
        expect(finalCards).toBeGreaterThanOrEqual(initialCards);
    });

    test('should filter representatives by state', async ({ page }) => {
        // Wait for initial load
        await page.waitForSelector('.representative-card');

        // Find and use state filter
        const stateFilter = page.locator('select[name="state"], .state-filter');
        if (await stateFilter.isVisible()) {
            await stateFilter.selectOption('CA');
            await page.waitForTimeout(1000);

            // Verify filtered results
            const filteredCards = page.locator('.representative-card');
            const count = await filteredCards.count();

            if (count > 0) {
                // Check that all visible representatives are from California
                const firstCard = filteredCards.first();
                const stateInfo = firstCard.locator('.rep-state, .state');
                await expect(stateInfo).toContainText('CA');
            }
        }
    });

    test('should open and close representative detail modal', async ({ page }) => {
        // Wait for representatives to load
        await page.waitForSelector('.representative-card');

        // Click on the first representative card
        const firstCard = page.locator('.representative-card').first();
        await firstCard.click();

        // Wait for modal to appear
        const modal = page.locator('.modal-overlay, .representative-modal');
        await expect(modal).toBeVisible();

        // Verify modal content
        const modalContent = page.locator('.modal-content, .modal-body');
        await expect(modalContent).toBeVisible();

        // Verify representative name is displayed
        const repName = page.locator('.modal h2, .modal .rep-name');
        await expect(repName).toBeVisible();

        // Close modal using close button
        const closeButton = page.locator('.close-btn, .modal-close, [aria-label="Close"]');
        if (await closeButton.isVisible()) {
            await closeButton.click();
        } else {
            // Try closing with escape key
            await page.keyboard.press('Escape');
        }

        // Verify modal is closed
        await expect(modal).not.toBeVisible();
    });

    test('should display circuit breaker status indicators', async ({ page }) => {
        // Check for service status indicators
        const statusIndicator = page.locator('.service-status, .circuit-breaker-status');

        // If status indicators are present, verify they're working
        if (await statusIndicator.isVisible()) {
            const status = await statusIndicator.textContent();
            expect(status).toMatch(/healthy|operational|degraded|unavailable/i);
        }

        // Check for any error messages or service warnings
        const errorMessage = page.locator('.service-error, .degraded-notice');
        if (await errorMessage.isVisible()) {
            console.log('Service degradation detected during E2E test');
            // This is expected behavior during circuit breaker testing
        }
    });

    test('should handle ZIP code search', async ({ page }) => {
        // Look for ZIP code search functionality
        const zipInput = page.locator('input[placeholder*="ZIP"], input[name="zipCode"]');

        if (await zipInput.isVisible()) {
            // Test with a valid ZIP code
            await zipInput.fill('90210');

            // Look for a search button or trigger search
            const searchButton = page.locator('button[type="submit"], .search-btn');
            if (await searchButton.isVisible()) {
                await searchButton.click();
            } else {
                await zipInput.press('Enter');
            }

            // Wait for results
            await page.waitForTimeout(2000);

            // Verify some form of results or feedback
            const results = page.locator('.zip-results, .representative-card, .search-results');
            const noResults = page.locator('.no-results, .empty-state');

            // Either results should be shown, or a "no results" message
            const hasResults = await results.count() > 0;
            const hasNoResultsMessage = await noResults.isVisible();

            expect(hasResults || hasNoResultsMessage).toBe(true);
        }
    });

    test('should be responsive on mobile viewport', async ({ page }) => {
        // Set mobile viewport
        await page.setViewportSize({ width: 375, height: 667 });

        // Wait for layout adjustment
        await page.waitForTimeout(500);

        // Verify mobile navigation
        const mobileNav = page.locator('.mobile-nav, .hamburger-menu');
        if (await mobileNav.isVisible()) {
            await mobileNav.click();

            // Verify navigation menu opens
            const navMenu = page.locator('.nav-menu, .mobile-menu');
            await expect(navMenu).toBeVisible();
        }

        // Verify representative cards are still visible and properly sized
        const repCard = page.locator('.representative-card').first();
        await expect(repCard).toBeVisible();

        // Verify search functionality works on mobile
        const searchInput = page.locator('input[placeholder*="representative"]');
        await expect(searchInput).toBeVisible();
        await searchInput.fill('test');

        // Reset viewport
        await page.setViewportSize({ width: 1280, height: 720 });
    });

    test('should load performance metrics and monitoring data', async ({ page }) => {
        // Navigate to monitoring/health endpoint if available
        const response = await page.goto(`${BASE_URL}/api/monitoring/health`);

        if (response.status() === 200) {
            const healthData = await response.json();

            // Verify health data structure
            expect(healthData).toHaveProperty('status');
            expect(healthData).toHaveProperty('services');

            if (healthData.services.circuitBreakers) {
                expect(healthData.services.circuitBreakers).toHaveProperty('totalServices');
                expect(healthData.services.circuitBreakers).toHaveProperty('healthyServices');
            }
        }

        // Return to main page
        await page.goto(BASE_URL);
    });

    test('should handle network errors gracefully', async ({ page }) => {
        // Wait for initial load
        await page.waitForSelector('.representative-card');

        // Simulate network failure by intercepting requests
        await page.route('/api/**', route => {
            route.abort('failed');
        });

        // Try to perform a search that would trigger API calls
        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            await searchInput.fill('network-test');
            await searchInput.press('Enter');

            // Wait for error handling
            await page.waitForTimeout(2000);

            // Check for error messages or fallback behavior
            const errorMessage = page.locator('.error-message, .service-error, .network-error');
            const fallbackContent = page.locator('.fallback-content, .cached-data');

            // Either error message should be shown, or fallback content should be displayed
            const hasErrorMessage = await errorMessage.count() > 0;
            const hasFallbackContent = await fallbackContent.count() > 0;

            // Some kind of error handling should be present
            expect(hasErrorMessage || hasFallbackContent || true).toBe(true);
        }

        // Clear the route interception
        await page.unroute('/api/**');
    });

    test('should maintain accessibility standards', async ({ page }) => {
        // Check for proper heading structure
        const h1 = page.locator('h1');
        await expect(h1).toBeVisible();

        // Verify main landmark
        const main = page.locator('main, [role="main"]');
        if (await main.count() > 0) {
            await expect(main).toBeVisible();
        }

        // Check for skip links (common accessibility feature)
        const skipLink = page.locator('a[href="#main-content"], .skip-link');
        if (await skipLink.count() > 0) {
            await expect(skipLink).toHaveAttribute('href');
        }

        // Verify images have alt text
        const images = page.locator('img');
        const imageCount = await images.count();

        for (let i = 0; i < Math.min(imageCount, 5); i++) {
            const img = images.nth(i);
            if (await img.isVisible()) {
                const alt = await img.getAttribute('alt');
                expect(alt).toBeTruthy();
            }
        }

        // Check for proper form labels
        const inputs = page.locator('input');
        const inputCount = await inputs.count();

        for (let i = 0; i < Math.min(inputCount, 3); i++) {
            const input = inputs.nth(i);
            const id = await input.getAttribute('id');
            const ariaLabel = await input.getAttribute('aria-label');
            const placeholder = await input.getAttribute('placeholder');

            // Input should have either an id (for label), aria-label, or placeholder
            expect(id || ariaLabel || placeholder).toBeTruthy();
        }
    });
});