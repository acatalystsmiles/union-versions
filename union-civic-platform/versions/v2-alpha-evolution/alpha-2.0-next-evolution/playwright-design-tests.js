/**
 * Playwright Design System Validation Tests
 * Tests the sophisticated white/gray aesthetic and typography
 */

import { test, expect } from '@playwright/test';

// Test the design system implementation
test.describe('Union Civic Platform - Design System Validation', () => {
    test.beforeEach(async ({ page }) => {
        // Navigate to the updated community platform interface
        await page.goto('file:///C:/Users/ttaylor/Documents/Claude Code Demo/Alpha-2.0-Next-Evolution/community-platform-ui.html');
        await page.waitForLoadState('domcontentloaded');
    });

    test('should use sophisticated typography fonts', async ({ page }) => {
        // Check that Inter font is loaded for primary text
        const bodyFontFamily = await page.locator('body').evaluate(el =>
            window.getComputedStyle(el).fontFamily
        );
        expect(bodyFontFamily).toContain('Inter');

        // Check that headings use serif font
        const headerFont = await page.locator('.header h1').evaluate(el =>
            window.getComputedStyle(el).fontFamily
        );
        expect(headerFont).toContain('Source Serif Pro');
    });

    test('should use white and gray color palette instead of purple', async ({ page }) => {
        // Check background uses gray gradient instead of purple
        const bodyBackground = await page.locator('body').evaluate(el =>
            window.getComputedStyle(el).background
        );
        expect(bodyBackground).not.toContain('667eea'); // old purple color
        expect(bodyBackground).not.toContain('764ba2'); // old purple color

        // Check that cards use white background
        const cardBackground = await page.locator('.card').first().evaluate(el =>
            window.getComputedStyle(el).backgroundColor
        );
        expect(cardBackground).toBe('rgb(255, 255, 255)'); // white

        // Check that navigation uses sophisticated grays
        const activeTabBackground = await page.locator('.nav-tab.active').evaluate(el =>
            window.getComputedStyle(el).backgroundColor
        );
        expect(activeTabBackground).not.toContain('linear-gradient'); // no purple gradients
    });

    test('should have proper spacing using design tokens', async ({ page }) => {
        // Check that cards use design system spacing
        const cardPadding = await page.locator('.card').first().evaluate(el =>
            window.getComputedStyle(el).padding
        );
        expect(cardPadding).toBe('24px'); // --space-6 = 1.5rem = 24px

        // Check header margin
        const headerMargin = await page.locator('.header').evaluate(el =>
            window.getComputedStyle(el).marginBottom
        );
        expect(headerMargin).toBe('32px'); // --space-8 = 2rem = 32px
    });

    test('should have subtle shadows instead of heavy ones', async ({ page }) => {
        // Check that cards use subtle shadows
        const cardShadow = await page.locator('.card').first().evaluate(el =>
            window.getComputedStyle(el).boxShadow
        );
        expect(cardShadow).toContain('rgba(0, 0, 0, 0.1)'); // subtle shadow
        expect(cardShadow).not.toContain('rgba(0, 0, 0, 0.3)'); // heavy shadow
    });

    test('should use consistent border radius from design system', async ({ page }) => {
        // Check card border radius
        const cardBorderRadius = await page.locator('.card').first().evaluate(el =>
            window.getComputedStyle(el).borderRadius
        );
        expect(cardBorderRadius).toBe('16px'); // --radius-2xl = 1rem = 16px

        // Check button border radius
        const buttonBorderRadius = await page.locator('.platform-btn').first().evaluate(el =>
            window.getComputedStyle(el).borderRadius
        );
        expect(buttonBorderRadius).toBe('8px'); // --radius-lg = 0.5rem = 8px
    });

    test('should have professional button styling', async ({ page }) => {
        // Check primary button colors
        const primaryButton = page.locator('.platform-btn.btn-primary').first();
        const buttonBg = await primaryButton.evaluate(el =>
            window.getComputedStyle(el).backgroundColor
        );
        expect(buttonBg).toBe('rgb(23, 23, 23)'); // --gray-900

        const buttonColor = await primaryButton.evaluate(el =>
            window.getComputedStyle(el).color
        );
        expect(buttonColor).toBe('rgb(255, 255, 255)'); // white text
    });

    test('should have accessible text contrast', async ({ page }) => {
        // Check primary text color for readability
        const primaryText = await page.locator('.header h1').evaluate(el =>
            window.getComputedStyle(el).color
        );
        expect(primaryText).toBe('rgb(23, 23, 23)'); // dark gray for good contrast

        // Check secondary text is readable but lighter
        const secondaryText = await page.locator('.header p').evaluate(el =>
            window.getComputedStyle(el).color
        );
        expect(secondaryText).toBe('rgb(82, 82, 82)'); // --gray-600
    });

    test('should be responsive and mobile-friendly', async ({ page }) => {
        // Test mobile viewport
        await page.setViewportSize({ width: 375, height: 667 });

        // Check that container adapts
        const containerPadding = await page.locator('.container').evaluate(el =>
            window.getComputedStyle(el).paddingLeft
        );
        expect(parseInt(containerPadding)).toBeGreaterThan(0);

        // Check that cards are still readable
        const cardWidth = await page.locator('.card').first().boundingBox();
        expect(cardWidth.width).toBeLessThan(400); // fits on mobile
    });

    test('should have smooth transitions and interactions', async ({ page }) => {
        // Check button hover effects
        const button = page.locator('.platform-btn.btn-primary').first();
        await button.hover();

        // Check for transform on hover
        const transform = await button.evaluate(el =>
            window.getComputedStyle(el).transform
        );
        expect(transform).toContain('translateY'); // hover lift effect
    });

    test('should load design system CSS correctly', async ({ page }) => {
        // Check that design system CSS is loaded
        const hasDesignSystemLink = await page.locator('link[href="union-design-system.css"]').count();
        expect(hasDesignSystemLink).toBe(1);

        // Check that CSS custom properties are available
        const rootStyles = await page.evaluate(() => {
            const styles = window.getComputedStyle(document.documentElement);
            return styles.getPropertyValue('--font-primary');
        });
        expect(rootStyles).toContain('Inter');
    });

    test('should have professional form styling', async ({ page }) => {
        // Check form input styling
        const formInput = page.locator('.platform-form .form-input').first();
        const inputBorder = await formInput.evaluate(el =>
            window.getComputedStyle(el).borderColor
        );
        expect(inputBorder).toBe('rgb(212, 212, 212)'); // --gray-300

        // Check focus state
        await formInput.focus();
        const focusBorder = await formInput.evaluate(el =>
            window.getComputedStyle(el).borderColor
        );
        expect(focusBorder).toBe('rgb(59, 130, 246)'); // --color-info
    });

    test('should have consistent visual hierarchy', async ({ page }) => {
        // Check that h1 is larger than h2
        const h1Size = await page.locator('.header h1').evaluate(el =>
            parseInt(window.getComputedStyle(el).fontSize)
        );
        const h2Size = await page.locator('.card h2').first().evaluate(el =>
            parseInt(window.getComputedStyle(el).fontSize)
        );
        expect(h1Size).toBeGreaterThan(h2Size);

        // Check that h2 is larger than h3
        const h3Size = await page.locator('.card h3').first().evaluate(el =>
            parseInt(window.getComputedStyle(el).fontSize)
        );
        expect(h2Size).toBeGreaterThan(h3Size);
    });
});

// Test specific components for design compliance
test.describe('Component-Specific Design Tests', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('file:///C:/Users/ttaylor/Documents/Claude Code Demo/Alpha-2.0-Next-Evolution/community-platform-ui.html');
        await page.waitForLoadState('domcontentloaded');
    });

    test('user profile section should use new styling', async ({ page }) => {
        const userProfile = page.locator('.user-profile');

        // Check background is accent color, not purple gradient
        const background = await userProfile.evaluate(el =>
            window.getComputedStyle(el).background
        );
        expect(background).not.toContain('linear-gradient(45deg, #4299e1, #667eea)');

        // Check for subtle styling
        const borderRadius = await userProfile.evaluate(el =>
            window.getComputedStyle(el).borderRadius
        );
        expect(borderRadius).toBe('12px'); // --radius-xl
    });

    test('navigation tabs should be professional', async ({ page }) => {
        const navTabs = page.locator('.nav-tabs');

        // Check for subtle background
        const background = await navTabs.evaluate(el =>
            window.getComputedStyle(el).backgroundColor
        );
        expect(background).toBe('rgb(255, 255, 255)'); // white background

        // Check for subtle border
        const border = await navTabs.evaluate(el =>
            window.getComputedStyle(el).border
        );
        expect(border).toContain('rgb(229, 229, 229)'); // --border-light
    });

    test('validation buttons should use semantic colors', async ({ page }) => {
        // Check success button
        const successBtn = page.locator('.platform-btn.btn-success').first();
        if (await successBtn.count() > 0) {
            const successColor = await successBtn.evaluate(el =>
                window.getComputedStyle(el).backgroundColor
            );
            expect(successColor).toBe('rgb(16, 185, 129)'); // --color-success
        }

        // Check warning button
        const warningBtn = page.locator('.platform-btn.btn-warning').first();
        if (await warningBtn.count() > 0) {
            const warningColor = await warningBtn.evaluate(el =>
                window.getComputedStyle(el).backgroundColor
            );
            expect(warningColor).toBe('rgb(245, 158, 11)'); // --color-warning
        }
    });

    test('should handle different screen sizes gracefully', async ({ page }) => {
        // Test tablet size
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(500);

        const navTabs = page.locator('.nav-tabs');
        const isOverflowing = await navTabs.evaluate(el =>
            el.scrollWidth > el.clientWidth
        );

        if (isOverflowing) {
            // Should have horizontal scroll for overflow
            const overflowX = await navTabs.evaluate(el =>
                window.getComputedStyle(el).overflowX
            );
            expect(overflowX).toBe('auto');
        }
    });
});