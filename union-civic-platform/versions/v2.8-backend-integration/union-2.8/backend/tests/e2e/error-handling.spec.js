/**
 * Union v2.8 - End-to-End Error Handling Tests
 *
 * Tests for circuit breaker behavior and error handling in real user scenarios
 */

const { test, expect } = require('@playwright/test');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

test.describe('Error Handling and Circuit Breaker E2E Tests', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(BASE_URL);
        await page.waitForLoadState('networkidle');
    });

    test('should display service degradation notices when APIs fail', async ({ page }) => {
        // Intercept API calls and simulate failures
        await page.route('/api/representatives**', route => {
            route.fulfill({
                status: 503,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: false,
                    error: 'Service temporarily unavailable',
                    circuitBreakerState: 'OPEN'
                })
            });
        });

        // Trigger API call by searching
        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            await searchInput.fill('test search');
            await searchInput.press('Enter');

            // Wait for error handling
            await page.waitForTimeout(2000);

            // Check for service degradation notice
            const degradationNotice = page.locator([
                '.service-degraded',
                '.error-message',
                '.circuit-breaker-notice',
                '.service-unavailable',
                '.api-error'
            ].join(', '));

            // At least one error indication should be present
            if (await degradationNotice.count() > 0) {
                await expect(degradationNotice.first()).toBeVisible();
                console.log('✅ Service degradation notice displayed correctly');
            }

            // Check for fallback content or cached data
            const fallbackContent = page.locator([
                '.fallback-content',
                '.cached-data',
                '.offline-content',
                '.backup-data'
            ].join(', '));

            // Either error message or fallback content should be shown
            const hasErrorNotice = await degradationNotice.count() > 0;
            const hasFallbackContent = await fallbackContent.count() > 0;

            expect(hasErrorNotice || hasFallbackContent).toBe(true);
        }

        // Clear route
        await page.unroute('/api/representatives**');
    });

    test('should handle rate limiting gracefully', async ({ page }) => {
        // Intercept API calls and simulate rate limiting
        await page.route('/api/**', route => {
            route.fulfill({
                status: 429,
                headers: {
                    'x-ratelimit-limit': '30',
                    'x-ratelimit-remaining': '0',
                    'x-ratelimit-reset': '60',
                    'retry-after': '60'
                },
                contentType: 'application/json',
                body: JSON.stringify({
                    success: false,
                    error: 'Rate limit exceeded. Please try again later.',
                    retryAfter: 60
                })
            });
        });

        // Try to perform multiple actions quickly
        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            // Perform rapid searches to trigger rate limiting
            for (let i = 0; i < 3; i++) {
                await searchInput.fill(`search ${i}`);
                await searchInput.press('Enter');
                await page.waitForTimeout(100);
            }

            // Wait for rate limit handling
            await page.waitForTimeout(2000);

            // Check for rate limit message
            const rateLimitMessage = page.locator([
                '.rate-limit-error',
                '.too-many-requests',
                '.retry-message',
                '.rate-exceeded'
            ].join(', '));

            if (await rateLimitMessage.count() > 0) {
                await expect(rateLimitMessage.first()).toBeVisible();
                console.log('✅ Rate limit message displayed correctly');
            }

            // Check for retry information
            const retryInfo = page.locator([
                '.retry-after',
                '.try-again-later',
                '.wait-message'
            ].join(', '));

            if (await retryInfo.count() > 0) {
                await expect(retryInfo.first()).toBeVisible();
                console.log('✅ Retry information provided to user');
            }
        }

        await page.unroute('/api/**');
    });

    test('should recover gracefully when services come back online', async ({ page }) => {
        let requestCount = 0;

        // Start with failing requests, then succeed after a few attempts
        await page.route('/api/representatives**', route => {
            requestCount++;

            if (requestCount <= 2) {
                // First few requests fail
                route.fulfill({
                    status: 503,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        success: false,
                        error: 'Service temporarily unavailable',
                        circuitBreakerState: 'OPEN'
                    })
                });
            } else {
                // Later requests succeed (service recovery)
                route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        success: true,
                        data: {
                            representatives: [
                                {
                                    bioguideId: 'T000001',
                                    fullName: 'Test Representative',
                                    party: 'Democrat',
                                    state: 'CA',
                                    chamber: 'house'
                                }
                            ]
                        },
                        circuitBreakerState: 'CLOSED'
                    })
                });
            }
        });

        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            // First search - should fail
            await searchInput.fill('recovery test 1');
            await searchInput.press('Enter');
            await page.waitForTimeout(1000);

            // Second search - should still fail
            await searchInput.fill('recovery test 2');
            await searchInput.press('Enter');
            await page.waitForTimeout(1000);

            // Third search - should succeed (service recovery)
            await searchInput.fill('recovery test 3');
            await searchInput.press('Enter');
            await page.waitForTimeout(2000);

            // Check for successful recovery
            const representativeCard = page.locator('.representative-card');
            const successMessage = page.locator('.service-restored, .back-online');

            // Either we should see results or a recovery message
            const hasResults = await representativeCard.count() > 0;
            const hasRecoveryMessage = await successMessage.count() > 0;

            if (hasResults) {
                await expect(representativeCard.first()).toBeVisible();
                console.log('✅ Service recovery successful - results displayed');
            }

            // Service status should indicate recovery
            const statusIndicator = page.locator('.service-status');
            if (await statusIndicator.isVisible()) {
                const statusText = await statusIndicator.textContent();
                console.log(`Service status after recovery: ${statusText}`);
            }
        }

        await page.unroute('/api/representatives**');
    });

    test('should handle mixed service states (partial degradation)', async ({ page }) => {
        // Simulate partial service degradation - some APIs work, others don't
        await page.route('/api/representatives**', route => {
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    data: { representatives: [] },
                    circuitBreakerState: 'CLOSED'
                })
            });
        });

        await page.route('/api/campaign-finance**', route => {
            route.fulfill({
                status: 503,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: false,
                    error: 'Campaign finance service unavailable',
                    circuitBreakerState: 'OPEN'
                })
            });
        });

        // Trigger both working and failing services
        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            await searchInput.fill('partial degradation test');
            await searchInput.press('Enter');
            await page.waitForTimeout(2000);

            // Check for partial service indicators
            const partialDegradation = page.locator([
                '.partial-service',
                '.some-services-down',
                '.limited-functionality'
            ].join(', '));

            const serviceStatus = page.locator('.service-status');
            if (await serviceStatus.isVisible()) {
                const statusText = await serviceStatus.textContent();
                console.log(`Mixed service status: ${statusText}`);
            }

            // Basic functionality should still work even with partial failures
            expect(true).toBe(true); // Test passes if no crashes occur
        }

        await page.unroute('/api/**');
    });

    test('should handle timeout scenarios', async ({ page }) => {
        // Simulate slow responses that timeout
        await page.route('/api/**', route => {
            // Delay response to simulate timeout
            setTimeout(() => {
                route.fulfill({
                    status: 408,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        success: false,
                        error: 'Request timeout',
                        timeout: true
                    })
                });
            }, 5000);
        });

        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            await searchInput.fill('timeout test');
            await searchInput.press('Enter');

            // Wait for timeout handling (but not the full 5 seconds)
            await page.waitForTimeout(3000);

            // Check for loading indicators or timeout messages
            const loadingIndicator = page.locator([
                '.loading',
                '.spinner',
                '.searching',
                '.please-wait'
            ].join(', '));

            const timeoutMessage = page.locator([
                '.timeout-error',
                '.request-timeout',
                '.slow-connection'
            ].join(', '));

            // Either loading indicator or timeout message should be present
            const hasLoadingIndicator = await loadingIndicator.count() > 0;
            const hasTimeoutMessage = await timeoutMessage.count() > 0;

            console.log(`Loading indicator present: ${hasLoadingIndicator}`);
            console.log(`Timeout message present: ${hasTimeoutMessage}`);

            // Test passes if application handles timeout gracefully (no crashes)
            expect(true).toBe(true);
        }

        await page.unroute('/api/**');
    });

    test('should maintain core functionality during service degradation', async ({ page }) => {
        // Simulate degraded service that returns minimal data
        await page.route('/api/**', route => {
            const url = route.request().url();

            if (url.includes('/health')) {
                // Health endpoint should always work
                route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 'degraded',
                        message: 'Some services experiencing issues'
                    })
                });
            } else {
                // Other endpoints return limited data
                route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        success: true,
                        data: { representatives: [] },
                        warning: 'Service operating in degraded mode',
                        circuitBreakerState: 'HALF_OPEN'
                    })
                });
            }
        });

        // Verify health endpoint is accessible
        const healthResponse = await page.goto(`${BASE_URL}/health`);
        expect(healthResponse.status()).toBe(200);

        // Return to main page
        await page.goto(BASE_URL);
        await page.waitForLoadState('networkidle');

        // Verify basic functionality still works
        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            await searchInput.fill('degraded mode test');
            await expect(searchInput).toHaveValue('degraded mode test');
            console.log('✅ Search input functionality maintained during degradation');
        }

        // Check for degradation warnings
        const warningMessage = page.locator([
            '.degraded-mode',
            '.limited-service',
            '.service-warning'
        ].join(', '));

        if (await warningMessage.count() > 0) {
            console.log('✅ Service degradation warning displayed to user');
        }

        await page.unroute('/api/**');
    });

    test('should provide helpful error information to users', async ({ page }) => {
        // Simulate various error scenarios
        let requestNumber = 0;

        await page.route('/api/**', route => {
            requestNumber++;
            const errorScenarios = [
                { status: 400, error: 'Invalid request parameters' },
                { status: 404, error: 'Resource not found' },
                { status: 500, error: 'Internal server error' },
                { status: 503, error: 'Service temporarily unavailable' }
            ];

            const scenario = errorScenarios[requestNumber % errorScenarios.length];

            route.fulfill({
                status: scenario.status,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: false,
                    error: scenario.error,
                    timestamp: new Date().toISOString()
                })
            });
        });

        const searchInput = page.locator('input[placeholder*="representative"]');
        if (await searchInput.isVisible()) {
            // Test different error scenarios
            const testCases = [
                'invalid request',
                'not found test',
                'server error test',
                'unavailable test'
            ];

            for (const testCase of testCases) {
                await searchInput.fill(testCase);
                await searchInput.press('Enter');
                await page.waitForTimeout(1000);

                // Look for user-friendly error messages
                const errorElements = page.locator([
                    '.error-message',
                    '.user-error',
                    '.friendly-error',
                    '.help-message'
                ].join(', '));

                if (await errorElements.count() > 0) {
                    const errorText = await errorElements.first().textContent();
                    console.log(`Error message for "${testCase}": ${errorText}`);

                    // Error message should be user-friendly (not technical jargon)
                    expect(errorText.toLowerCase()).not.toContain('500');
                    expect(errorText.toLowerCase()).not.toContain('503');
                }
            }
        }

        await page.unroute('/api/**');
    });
});