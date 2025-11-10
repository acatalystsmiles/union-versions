import { test, expect } from '@playwright/test';

// Visual regression tests for UI components
test.describe('Visual Regression Tests', () => {
    test.describe.configure({ mode: 'parallel' });

    // Core platform visual tests
    test.describe('Union Civic Platform Core Components', () => {
        test('main platform interface visual consistency', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            
            // Wait for platform initialization
            await page.waitForTimeout(3000);
            
            // Wait for 3D scene to load
            await page.waitForFunction(() => {
                return window.platform && window.platform.scene && window.renderer;
            }, { timeout: 10000 });
            
            // Take full page screenshot
            await expect(page).toHaveScreenshot(`platform-main-${browserName}.png`, {
                fullPage: true,
                threshold: 0.3,
                maxDiffPixels: 1000
            });
        });

        test('authentication modal visual state', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Click login to open modal
            const loginBtn = page.locator('.nav-btn:has-text("Login")').first();
            if (await loginBtn.count() > 0) {
                await loginBtn.click();
                await page.waitForTimeout(1000);
                
                // Screenshot of login modal
                await expect(page.locator('.modal')).toHaveScreenshot(`auth-modal-${browserName}.png`, {
                    threshold: 0.2
                });
            }
        });

        test('navigation menu visual states', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Screenshot of main navigation
            const nav = page.locator('.main-nav').first();
            if (await nav.count() > 0) {
                await expect(nav).toHaveScreenshot(`main-nav-${browserName}.png`, {
                    threshold: 0.2
                });
            }
            
            // Test hover states for nav buttons
            const navBtns = page.locator('.nav-btn');
            const count = await navBtns.count();
            if (count > 0) {
                await navBtns.first().hover();
                await page.waitForTimeout(500);
                await expect(navBtns.first()).toHaveScreenshot(`nav-btn-hover-${browserName}.png`, {
                    threshold: 0.2
                });
            }
        });
    });

    // Advanced interactive components
    test.describe('Advanced Interactive Components', () => {
        test('advanced interactive platform layout', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-advanced-interactive.html');
            await page.waitForTimeout(3000);
            
            await expect(page).toHaveScreenshot(`advanced-interactive-${browserName}.png`, {
                fullPage: true,
                threshold: 0.3,
                maxDiffPixels: 1500
            });
        });

        test('interactive controls visual state', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-advanced-interactive.html');
            await page.waitForTimeout(2000);
            
            // Test control panels
            const controlPanel = page.locator('.control-panel').first();
            if (await controlPanel.count() > 0) {
                await expect(controlPanel).toHaveScreenshot(`control-panel-${browserName}.png`, {
                    threshold: 0.2
                });
            }
        });
    });

    // Mobile accessibility visual tests
    test.describe('Mobile Accessibility Components', () => {
        test('mobile interface layout', async ({ page, browserName }) => {
            // Set mobile viewport
            await page.setViewportSize({ width: 375, height: 812 });
            await page.goto('file://' + process.cwd() + '/union-civic-platform-mobile-accessible.html');
            await page.waitForTimeout(3000);
            
            await expect(page).toHaveScreenshot(`mobile-layout-${browserName}.png`, {
                fullPage: true,
                threshold: 0.3,
                maxDiffPixels: 1000
            });
        });

        test('mobile navigation menu', async ({ page, browserName }) => {
            await page.setViewportSize({ width: 375, height: 812 });
            await page.goto('file://' + process.cwd() + '/union-civic-platform-mobile-accessible.html');
            await page.waitForTimeout(2000);
            
            // Test mobile menu
            const mobileMenu = page.locator('.mobile-nav, .hamburger-menu').first();
            if (await mobileMenu.count() > 0) {
                await expect(mobileMenu).toHaveScreenshot(`mobile-nav-${browserName}.png`, {
                    threshold: 0.2
                });
            }
        });
    });

    // Campaign Finance Dashboard
    test.describe('Campaign Finance Dashboard', () => {
        test('campaign finance layout', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-campaign-finance.html');
            await page.waitForTimeout(3000);
            
            await expect(page).toHaveScreenshot(`campaign-finance-${browserName}.png`, {
                fullPage: true,
                threshold: 0.3,
                maxDiffPixels: 1500
            });
        });

        test('financial data visualizations', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-campaign-finance.html');
            await page.waitForTimeout(3000);
            
            // Test chart containers
            const chartContainer = page.locator('.chart-container, .visualization').first();
            if (await chartContainer.count() > 0) {
                await expect(chartContainer).toHaveScreenshot(`finance-charts-${browserName}.png`, {
                    threshold: 0.3
                });
            }
        });
    });

    // Social Sentiment Dashboard
    test.describe('Social Sentiment Dashboard', () => {
        test('sentiment dashboard layout', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-social-sentiment-dashboard.html');
            await page.waitForTimeout(3000);
            
            await expect(page).toHaveScreenshot(`sentiment-dashboard-${browserName}.png`, {
                fullPage: true,
                threshold: 0.3,
                maxDiffPixels: 1500
            });
        });

        test('sentiment metrics display', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-social-sentiment-dashboard.html');
            await page.waitForTimeout(2000);
            
            // Test metrics panels
            const metricsPanel = page.locator('.metrics-panel, .sentiment-card').first();
            if (await metricsPanel.count() > 0) {
                await expect(metricsPanel).toHaveScreenshot(`sentiment-metrics-${browserName}.png`, {
                    threshold: 0.2
                });
            }
        });
    });

    // Performance Dashboard
    test.describe('Performance Optimization Dashboard', () => {
        test('performance dashboard layout', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-performance-optimization-dashboard.html');
            await page.waitForTimeout(3000);
            
            await expect(page).toHaveScreenshot(`performance-dashboard-${browserName}.png`, {
                fullPage: true,
                threshold: 0.3,
                maxDiffPixels: 1500
            });
        });

        test('performance metrics visualization', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-performance-optimization-dashboard.html');
            await page.waitForTimeout(2000);
            
            // Test performance charts
            const perfChart = page.locator('.performance-chart, .metrics-container').first();
            if (await perfChart.count() > 0) {
                await expect(perfChart).toHaveScreenshot(`performance-charts-${browserName}.png`, {
                    threshold: 0.3
                });
            }
        });
    });

    // 3D Visualization Components
    test.describe('3D Visualization Components', () => {
        test('3D congress visualization', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-congress-3d.html');
            await page.waitForTimeout(5000); // 3D needs more load time
            
            // Wait for WebGL context
            await page.waitForFunction(() => {
                const canvas = document.querySelector('canvas');
                return canvas && canvas.getContext && canvas.getContext('webgl');
            }, { timeout: 10000 });
            
            await expect(page).toHaveScreenshot(`3d-congress-${browserName}.png`, {
                fullPage: true,
                threshold: 0.4,
                maxDiffPixels: 2000
            });
        });

        test('3D community formation visualization', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-community-formation.html');
            await page.waitForTimeout(5000);
            
            await page.waitForFunction(() => {
                const canvas = document.querySelector('canvas');
                return canvas && canvas.getContext && canvas.getContext('webgl');
            }, { timeout: 10000 });
            
            await expect(page).toHaveScreenshot(`3d-community-${browserName}.png`, {
                fullPage: true,
                threshold: 0.4,
                maxDiffPixels: 2000
            });
        });

        test('3D voting analysis visualization', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-voting-analysis-3d.html');
            await page.waitForTimeout(5000);
            
            await page.waitForFunction(() => {
                const canvas = document.querySelector('canvas');
                return canvas && canvas.getContext && canvas.getContext('webgl');
            }, { timeout: 10000 });
            
            await expect(page).toHaveScreenshot(`3d-voting-${browserName}.png`, {
                fullPage: true,
                threshold: 0.4,
                maxDiffPixels: 2000
            });
        });
    });

    // Component-specific visual regression tests
    test.describe('Component Visual States', () => {
        test('button component states', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            const buttons = page.locator('button, .btn');
            const count = await buttons.count();
            
            if (count > 0) {
                // Normal state
                await expect(buttons.first()).toHaveScreenshot(`btn-normal-${browserName}.png`, {
                    threshold: 0.1
                });
                
                // Hover state
                await buttons.first().hover();
                await page.waitForTimeout(300);
                await expect(buttons.first()).toHaveScreenshot(`btn-hover-${browserName}.png`, {
                    threshold: 0.1
                });
                
                // Focus state
                await buttons.first().focus();
                await page.waitForTimeout(300);
                await expect(buttons.first()).toHaveScreenshot(`btn-focus-${browserName}.png`, {
                    threshold: 0.1
                });
            }
        });

        test('form component states', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Try to find and open a form (like login)
            const loginBtn = page.locator('.nav-btn:has-text("Login")').first();
            if (await loginBtn.count() > 0) {
                await loginBtn.click();
                await page.waitForTimeout(1000);
                
                const form = page.locator('form').first();
                if (await form.count() > 0) {
                    await expect(form).toHaveScreenshot(`form-component-${browserName}.png`, {
                        threshold: 0.2
                    });
                    
                    // Test input field states
                    const inputs = page.locator('input[type="email"], input[type="password"]');
                    const inputCount = await inputs.count();
                    if (inputCount > 0) {
                        // Focus on first input
                        await inputs.first().focus();
                        await page.waitForTimeout(300);
                        await expect(inputs.first()).toHaveScreenshot(`input-focus-${browserName}.png`, {
                            threshold: 0.1
                        });
                    }
                }
            }
        });

        test('modal component visual states', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Try to trigger a modal
            const loginBtn = page.locator('.nav-btn:has-text("Login")').first();
            if (await loginBtn.count() > 0) {
                await loginBtn.click();
                await page.waitForTimeout(1000);
                
                const modal = page.locator('.modal, .dialog').first();
                if (await modal.count() > 0 && await modal.isVisible()) {
                    await expect(modal).toHaveScreenshot(`modal-component-${browserName}.png`, {
                        threshold: 0.2
                    });
                    
                    // Test modal backdrop
                    const backdrop = page.locator('.modal-backdrop, .overlay').first();
                    if (await backdrop.count() > 0) {
                        await expect(page).toHaveScreenshot(`modal-with-backdrop-${browserName}.png`, {
                            fullPage: true,
                            threshold: 0.3
                        });
                    }
                }
            }
        });
    });

    // Cross-browser consistency tests
    test.describe('Cross-Browser Visual Consistency', () => {
        test('typography consistency across platforms', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Test heading styles
            const headings = page.locator('h1, h2, h3');
            const headingCount = await headings.count();
            if (headingCount > 0) {
                await expect(headings.first()).toHaveScreenshot(`typography-h1-${browserName}.png`, {
                    threshold: 0.1
                });
            }
            
            // Test paragraph styles
            const paragraphs = page.locator('p');
            const pCount = await paragraphs.count();
            if (pCount > 0) {
                await expect(paragraphs.first()).toHaveScreenshot(`typography-p-${browserName}.png`, {
                    threshold: 0.1
                });
            }
        });

        test('color scheme consistency', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Test color palette elements
            const coloredElements = page.locator('[class*="primary"], [class*="secondary"], [class*="accent"]');
            const colorCount = await coloredElements.count();
            if (colorCount > 0) {
                await expect(coloredElements.first()).toHaveScreenshot(`color-primary-${browserName}.png`, {
                    threshold: 0.1
                });
            }
        });
    });

    // Responsive design visual tests
    test.describe('Responsive Design Visual Tests', () => {
        const viewports = [
            { name: 'mobile', width: 375, height: 812 },
            { name: 'tablet', width: 768, height: 1024 },
            { name: 'desktop', width: 1920, height: 1080 },
            { name: 'large', width: 2560, height: 1440 }
        ];

        viewports.forEach(viewport => {
            test(`responsive layout at ${viewport.name} (${viewport.width}x${viewport.height})`, async ({ page, browserName }) => {
                await page.setViewportSize({ width: viewport.width, height: viewport.height });
                await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
                await page.waitForTimeout(3000);
                
                await expect(page).toHaveScreenshot(`responsive-${viewport.name}-${browserName}.png`, {
                    fullPage: true,
                    threshold: 0.3,
                    maxDiffPixels: 1500
                });
            });
        });
    });

    // Dark mode visual tests (if supported)
    test.describe('Theme Visual Tests', () => {
        test('dark mode visual consistency', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Try to enable dark mode if available
            const darkModeToggle = page.locator('[data-theme="dark"], .dark-mode-toggle, .theme-toggle').first();
            if (await darkModeToggle.count() > 0) {
                await darkModeToggle.click();
                await page.waitForTimeout(1000);
                
                await expect(page).toHaveScreenshot(`dark-mode-${browserName}.png`, {
                    fullPage: true,
                    threshold: 0.3,
                    maxDiffPixels: 2000
                });
            }
        });

        test('high contrast mode visual accessibility', async ({ page, browserName }) => {
            await page.goto('file://' + process.cwd() + '/union-civic-platform-v3-2-0.html');
            await page.waitForTimeout(2000);
            
            // Try to enable high contrast if available
            const contrastToggle = page.locator('.high-contrast, [aria-label*="contrast"]').first();
            if (await contrastToggle.count() > 0) {
                await contrastToggle.click();
                await page.waitForTimeout(1000);
                
                await expect(page).toHaveScreenshot(`high-contrast-${browserName}.png`, {
                    fullPage: true,
                    threshold: 0.3,
                    maxDiffPixels: 2000
                });
            }
        });
    });
});