// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('🎯 Visual Design Iteration & Enhancement', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('Union%20-%20Core%20System.html');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
  });

  test('should capture baseline professional UI screenshots', async ({ page }) => {
    // Capture current state for visual iteration comparison
    
    // Full page baseline
    await expect(page).toHaveScreenshot('baseline-full-page.png', {
      fullPage: true,
      animations: 'disabled'
    });

    // Individual component baselines
    const components = [
      { name: 'header', selector: 'header, .header, .nav-container' },
      { name: 'navigation', selector: 'nav, .navigation, .nav-items' },
      { name: 'main-content', selector: 'main, .main-content, .assessment-container' },
      { name: 'assessment-step', selector: '#step-1, .assessment-step' },
      { name: 'response-options', selector: '.response-options, .response-option' },
      { name: 'buttons', selector: '.btn-primary, .continue-button' }
    ];

    for (const component of components) {
      const element = page.locator(component.selector).first();
      const exists = await element.count() > 0;
      
      if (exists) {
        await expect(element).toHaveScreenshot(`baseline-${component.name}.png`, {
          animations: 'disabled'
        });
      }
    }
  });

  test('should apply and test professional CSS enhancements', async ({ page }) => {
    // Apply professional styling improvements via JavaScript
    await page.addStyleTag({
      content: `
        /* Professional Typography */
        * {
          box-sizing: border-box;
        }

        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 
                       'Oxygen', 'Ubuntu', 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.6;
          color: #2c3e50;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          margin: 0;
          padding: 20px;
        }

        /* Professional Container */
        .assessment-container, .main-content, main {
          max-width: 1200px;
          margin: 0 auto;
          background: rgba(255, 255, 255, 0.95);
          border-radius: 16px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
          padding: 40px;
          backdrop-filter: blur(10px);
        }

        /* Enhanced Typography */
        h1, .assessment-title {
          font-size: 2.5rem;
          font-weight: 700;
          color: #2c3e50;
          margin-bottom: 0.5rem;
          text-align: center;
        }

        h2 {
          font-size: 1.75rem;
          font-weight: 600;
          color: #34495e;
          margin-bottom: 1rem;
        }

        .assessment-subtitle {
          font-size: 1.125rem;
          color: #7f8c8d;
          text-align: center;
          margin-bottom: 2rem;
        }

        /* Professional Buttons */
        button, .response-option {
          background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
          border: none;
          border-radius: 12px;
          padding: 16px 24px;
          color: white;
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
          margin: 8px;
          min-height: 56px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        button:hover, .response-option:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(52, 152, 219, 0.4);
          background: linear-gradient(135deg, #5dade2 0%, #3498db 100%);
        }

        button:active, .response-option:active {
          transform: translateY(0);
          box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
        }

        .response-option.selected {
          background: linear-gradient(135deg, #27ae60 0%, #229954 100%);
          box-shadow: 0 4px 12px rgba(39, 174, 96, 0.3);
        }

        /* Professional Navigation */
        nav, .navigation {
          display: flex;
          justify-content: center;
          align-items: center;
          margin-bottom: 2rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          backdrop-filter: blur(10px);
        }

        .nav-item {
          padding: 12px 20px;
          margin: 0 8px;
          border-radius: 8px;
          color: #2c3e50;
          text-decoration: none;
          font-weight: 500;
          transition: all 0.3s ease;
          background: rgba(255, 255, 255, 0.7);
        }

        .nav-item:hover {
          background: rgba(255, 255, 255, 0.9);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .nav-item.active {
          background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
          color: white;
          box-shadow: 0 4px 12px rgba(231, 76, 60, 0.3);
        }

        /* Professional Form Elements */
        .step-container {
          background: rgba(255, 255, 255, 0.5);
          border-radius: 16px;
          padding: 32px;
          margin: 24px 0;
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .step-title {
          font-size: 1.5rem;
          font-weight: 600;
          color: #2c3e50;
          margin-bottom: 1.5rem;
          text-align: center;
        }

        /* Professional Loading States */
        .loading-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(255, 255, 255, 0.95);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          backdrop-filter: blur(5px);
        }

        .loading-spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #ecf0f1;
          border-top: 4px solid #3498db;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        /* Professional Focus States */
        button:focus, .response-option:focus, .nav-item:focus {
          outline: 3px solid #3498db;
          outline-offset: 2px;
        }

        /* Responsive Professional Design */
        @media (max-width: 768px) {
          .assessment-container, .main-content, main {
            padding: 24px;
            margin: 10px;
            border-radius: 12px;
          }

          h1, .assessment-title {
            font-size: 2rem;
          }

          button, .response-option {
            width: 100%;
            margin: 8px 0;
          }

          nav, .navigation {
            flex-direction: column;
            gap: 8px;
          }

          .nav-item {
            width: 100%;
            text-align: center;
          }
        }

        /* Professional Animations */
        * {
          scroll-behavior: smooth;
        }

        .fade-in {
          animation: fadeIn 0.6s cubic-bezier(0.4, 0, 0.2, 1);
        }

        @keyframes fadeIn {
          from { 
            opacity: 0;
            transform: translateY(20px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
      `
    });

    // Apply fade-in animation to main elements
    await page.evaluate(() => {
      const elements = document.querySelectorAll('.assessment-title, .step-container, button, .nav-item');
      elements.forEach(el => el.classList.add('fade-in'));
    });

    await page.waitForTimeout(1000); // Let animations complete

    // Capture enhanced UI
    await expect(page).toHaveScreenshot('enhanced-full-page.png', {
      fullPage: true,
      animations: 'disabled'
    });

    // Test enhanced interactive states
    const firstButton = page.locator('button, .response-option').first();
    if (await firstButton.count() > 0) {
      await firstButton.hover();
      await expect(firstButton).toHaveScreenshot('enhanced-button-hover.png');
    }
  });

  test('should test mobile-first responsive enhancements', async ({ page }) => {
    // Test professional mobile design
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Apply mobile-optimized professional styling
    await page.addStyleTag({
      content: `
        /* Mobile-First Professional Design */
        body {
          padding: 16px;
          font-size: 16px; /* Prevent zoom on iOS */
        }

        .assessment-container, .main-content, main {
          padding: 24px;
          margin: 0;
          border-radius: 20px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
        }

        /* Touch-Friendly Buttons */
        button, .response-option {
          min-height: 48px; /* WCAG touch target minimum */
          padding: 16px;
          margin: 12px 0;
          font-size: 16px;
          border-radius: 12px;
          width: 100%;
          box-shadow: 0 2px 8px rgba(52, 152, 219, 0.25);
        }

        button:hover, .response-option:hover {
          /* Reduce hover effects on touch devices */
          transform: none;
          box-shadow: 0 2px 8px rgba(52, 152, 219, 0.25);
        }

        button:active, .response-option:active {
          transform: scale(0.98);
          background: linear-gradient(135deg, #2980b9 0%, #1f5f8b 100%);
        }

        /* Mobile Navigation */
        nav, .navigation {
          flex-direction: column;
          gap: 12px;
          padding: 16px;
        }

        .nav-item {
          width: 100%;
          text-align: center;
          padding: 16px;
          border-radius: 12px;
          min-height: 48px;
        }

        /* Mobile Typography */
        h1, .assessment-title {
          font-size: 1.75rem;
          line-height: 1.2;
        }

        h2 {
          font-size: 1.5rem;
        }

        .step-title {
          font-size: 1.25rem;
        }

        /* Mobile Spacing */
        .step-container {
          padding: 24px;
          margin: 16px 0;
        }

        /* Safe Area Support for iOS */
        body {
          padding-left: env(safe-area-inset-left);
          padding-right: env(safe-area-inset-right);
          padding-bottom: env(safe-area-inset-bottom);
        }
      `
    });

    await page.waitForTimeout(500);

    // Capture mobile professional design
    await expect(page).toHaveScreenshot('mobile-professional.png', {
      fullPage: true,
      animations: 'disabled'
    });

    // Test tablet design
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('tablet-professional.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('should implement dark mode professional theme', async ({ page }) => {
    // Apply professional dark mode
    await page.addStyleTag({
      content: `
        /* Professional Dark Mode */
        body {
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          color: #e8e8e8;
        }

        .assessment-container, .main-content, main {
          background: rgba(26, 26, 46, 0.95);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: #e8e8e8;
        }

        h1, .assessment-title, h2, .step-title {
          color: #ffffff;
        }

        .assessment-subtitle {
          color: #b8bcc8;
        }

        /* Dark Mode Buttons */
        button, .response-option {
          background: linear-gradient(135deg, #4a6cf7 0%, #3b5ae6 100%);
          color: white;
          box-shadow: 0 4px 12px rgba(74, 108, 247, 0.3);
        }

        button:hover, .response-option:hover {
          background: linear-gradient(135deg, #667eea 0%, #4a6cf7 100%);
          box-shadow: 0 8px 24px rgba(74, 108, 247, 0.4);
        }

        .response-option.selected {
          background: linear-gradient(135deg, #06d6a0 0%, #05c195 100%);
          box-shadow: 0 4px 12px rgba(6, 214, 160, 0.3);
        }

        /* Dark Mode Navigation */
        nav, .navigation {
          background: rgba(26, 26, 46, 0.8);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .nav-item {
          background: rgba(255, 255, 255, 0.05);
          color: #e8e8e8;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .nav-item:hover {
          background: rgba(255, 255, 255, 0.1);
        }

        .nav-item.active {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          color: white;
        }

        /* Dark Mode Form Elements */
        .step-container {
          background: rgba(26, 26, 46, 0.6);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        /* Dark Mode Focus States */
        button:focus, .response-option:focus, .nav-item:focus {
          outline: 3px solid #4a6cf7;
        }
      `
    });

    await page.waitForTimeout(500);

    // Capture dark mode professional design
    await expect(page).toHaveScreenshot('dark-mode-professional.png', {
      fullPage: true,
      animations: 'disabled'
    });

    // Test dark mode interactions
    const firstButton = page.locator('button, .response-option').first();
    if (await firstButton.count() > 0) {
      await firstButton.hover();
      await expect(firstButton).toHaveScreenshot('dark-mode-button-hover.png');
    }
  });

  test('should demonstrate micro-interactions and animations', async ({ page }) => {
    // Add sophisticated micro-interactions
    await page.addStyleTag({
      content: `
        /* Professional Micro-interactions */
        
        /* Smooth page entry */
        body {
          animation: pageEntry 0.8s cubic-bezier(0.4, 0, 0.2, 1);
        }

        @keyframes pageEntry {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Staggered element animations */
        .assessment-title {
          animation: slideInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s both;
        }

        .assessment-subtitle {
          animation: slideInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.2s both;
        }

        .step-container {
          animation: slideInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.3s both;
        }

        button, .response-option {
          animation: slideInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.4s both;
        }

        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(40px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Button press animation */
        button:active, .response-option:active {
          animation: buttonPress 0.15s ease-out;
        }

        @keyframes buttonPress {
          0% {
            transform: scale(1);
          }
          50% {
            transform: scale(0.95);
          }
          100% {
            transform: scale(1);
          }
        }

        /* Loading state animation */
        .loading {
          position: relative;
          overflow: hidden;
        }

        .loading::after {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, 
            transparent, 
            rgba(255, 255, 255, 0.3), 
            transparent);
          animation: shimmer 2s infinite;
        }

        @keyframes shimmer {
          0% { left: -100%; }
          100% { left: 100%; }
        }

        /* Hover glow effect */
        button:hover, .response-option:hover {
          position: relative;
          overflow: hidden;
        }

        button:hover::before, .response-option:hover::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, 
            transparent, 
            rgba(255, 255, 255, 0.2), 
            transparent);
          animation: glow 0.6s ease-out;
        }

        @keyframes glow {
          0% { left: -100%; }
          100% { left: 100%; }
        }

        /* Professional transitions */
        * {
          transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
        }

        button, .response-option, .nav-item {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
      `
    });

    // Apply animations to elements
    await page.evaluate(() => {
      // Add staggered animations to buttons
      const buttons = document.querySelectorAll('button, .response-option');
      buttons.forEach((button, index) => {
        button.style.animationDelay = `${0.4 + (index * 0.1)}s`;
      });
    });

    await page.waitForTimeout(2000); // Let animations complete

    // Capture animated professional design
    await expect(page).toHaveScreenshot('animated-professional.png', {
      fullPage: true,
      animations: 'allow' // Allow animations for this capture
    });
  });
});