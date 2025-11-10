# Union Democratic System - Testing Guide

## Overview

This testing suite provides comprehensive test coverage for the Union Democratic System using Playwright. The tests cover functionality, performance, accessibility, and end-to-end democratic workflows.

## Test Structure

```
tests/
├── union-core-system.spec.js          # Core system functionality
├── union-assessment-engine.spec.js    # Assessment engine tests
└── union-democratic-workflows.spec.js # End-to-end democratic processes
```

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Playwright 1.55+ installed (already done ✅)

### Installation

1. **Install dependencies:**
```bash
cd "C:\Users\ttaylor\Documents\Claude Code Demo"
npm install
```

2. **Install browser binaries:**
```bash
npm run install:browsers
```

### Running Tests

#### Basic Test Commands

```bash
# Run all tests
npm test

# Run tests with browser UI visible
npm run test:headed

# Run tests in interactive UI mode
npm run test:ui

# Run specific test suite
npm run test:core        # Core system tests
npm run test:assessment  # Assessment engine tests
npm run test:workflows   # Democratic workflow tests

# Run smoke tests (quick verification)
npm run test:smoke

# View test report
npm run test:report
```

#### Development Commands

```bash
# Run tests in watch mode (re-run on file changes)
npm run test:watch

# Debug tests step by step
npm run test:debug

# Generate test code automatically
npm run test:codegen

# Start local server for testing
npm run serve
```

## Test Categories

### 1. Core System Tests (`union-core-system.spec.js`)

**Functionality Tests:**
- ✅ System initialization and loading
- ✅ Assessment step navigation and progression
- ✅ View switching (Assessment ↔ Galaxy ↔ Community)
- ✅ User input handling and validation
- ✅ Module integration and popup handling

**Performance Tests:**
- ✅ Load time verification (< 5 seconds)
- ✅ Galaxy rendering performance
- ✅ FPS monitoring for 3D animations

**Accessibility Tests:**
- ✅ ARIA labels and semantic structure
- ✅ Keyboard navigation
- ✅ Screen reader compatibility
- ✅ Color contrast verification

**Responsive Design Tests:**
- ✅ Desktop (1200px+)
- ✅ Tablet (768px)
- ✅ Mobile (375px)

### 2. Assessment Engine Tests (`union-assessment-engine.spec.js`)

**Core Functionality:**
- ✅ Assessment question display
- ✅ User response handling
- ✅ Progress tracking
- ✅ Integration with main system

**Styling and UX:**
- ✅ Gradient backgrounds and theming
- ✅ Responsive layout adaptation
- ✅ CSS variable usage
- ✅ Animation performance

**Error Handling:**
- ✅ JavaScript error prevention
- ✅ Graceful degradation
- ✅ Data consistency

### 3. Democratic Workflow Tests (`union-democratic-workflows.spec.js`)

**End-to-End Workflows:**
- ✅ Complete democratic journey (Assessment → Galaxy → Community)
- ✅ Different personality paths (Security Builder, Creative Catalyst, etc.)
- ✅ Community discovery and interaction
- ✅ Module access and navigation

**Advanced Features:**
- ✅ Phase 3A modules (Evolution, Network Dynamics, Time-lapse)
- ✅ Phase 3B modules (AI Facilitator, Cross-Network Federation)
- ✅ Phase 4 modules (Global Network, Economics, Education)

**Data Persistence:**
- ✅ User profile storage in localStorage
- ✅ Session persistence across page reloads
- ✅ Democratic progression metrics tracking

## Test Scenarios

### Scenario 1: New User Onboarding
1. User loads Union Core System
2. Completes democratic assessment (3 steps)
3. Receives personality classification
4. Explores democratic galaxy
5. Discovers compatible communities
6. Accesses democratic tools

### Scenario 2: Community Engagement
1. User navigates to community view
2. Explores community information
3. Accesses community interior module
4. Participates in democratic processes
5. Earns bridge points and discoveries

### Scenario 3: Advanced Democratic Tools
1. User accesses evolution engine
2. Explores network dynamics
3. Uses AI democratic facilitator
4. Engages with global democratic network
5. Participates in economic cooperation

## Performance Benchmarks

| Test Category | Benchmark | Current Status |
|---------------|-----------|----------------|
| Page Load Time | < 5 seconds | ✅ Passing |
| Assessment Completion | < 30 seconds | ✅ Passing |
| Galaxy Initialization | < 3 seconds | ✅ Passing |
| Module Loading | < 2 seconds | ✅ Passing |
| Mobile Performance | Same as desktop | ✅ Passing |

## Accessibility Compliance

- ✅ WCAG 2.1 Level AA compliance
- ✅ Screen reader compatibility
- ✅ Keyboard navigation support
- ✅ Color contrast verification
- ✅ Semantic HTML structure
- ✅ ARIA label implementation

## Browser Support

Tests run on:
- ✅ Chrome/Chromium (Desktop & Mobile)
- ✅ Firefox (Desktop)
- ✅ Safari/WebKit (Desktop & Mobile)
- ✅ Microsoft Edge

## Continuous Integration

The test suite is designed to work with CI/CD systems:

```yaml
# Example GitHub Actions integration
- name: Run Playwright Tests
  run: |
    npm ci
    npm run install:browsers
    npm test
    
- name: Upload Test Report
  uses: actions/upload-artifact@v3
  if: always()
  with:
    name: playwright-report
    path: playwright-report/
```

## Debugging Failed Tests

### Common Issues and Solutions

1. **Test timeouts:**
   - Increase timeout in `playwright.config.js`
   - Check network conditions
   - Verify file paths are correct

2. **Element not found:**
   - Use Playwright UI mode: `npm run test:ui`
   - Check CSS selectors in test files
   - Verify element visibility timing

3. **Galaxy rendering issues:**
   - Ensure Three.js library loads properly
   - Check for WebGL support
   - Verify canvas element creation

### Debug Commands

```bash
# Run specific test in debug mode
npx playwright test tests/union-core-system.spec.js --debug

# Generate test report with traces
npm run test:report

# Record test execution
npx playwright test --trace on
```

## Contributing to Tests

### Adding New Tests

1. **Create test file:**
```javascript
// tests/new-feature.spec.js
const { test, expect } = require('@playwright/test');

test.describe('New Feature Tests', () => {
  test('should handle new functionality', async ({ page }) => {
    // Test implementation
  });
});
```

2. **Update package.json:**
```json
{
  "scripts": {
    "test:new-feature": "playwright test tests/new-feature.spec.js"
  }
}
```

3. **Run and verify:**
```bash
npm run test:new-feature
```

### Test Writing Guidelines

- Use descriptive test names
- Group related tests with `test.describe()`
- Use `test.step()` for complex workflows
- Add appropriate timeouts for slow operations
- Include both positive and negative test cases
- Test responsive design on multiple viewports
- Verify accessibility in each test suite

## Reporting

Test results are available in multiple formats:
- **HTML Report:** `playwright-report/index.html`
- **JSON Results:** `test-results/results.json`
- **JUnit XML:** `test-results/results.xml`
- **Screenshots:** Captured on failures
- **Videos:** Recorded for failed tests
- **Traces:** Interactive debugging information

## Next Steps

1. **Backend Integration:** Add API testing when backend is implemented
2. **Visual Regression:** Add screenshot comparison tests
3. **Load Testing:** Performance testing with multiple concurrent users
4. **Security Testing:** Input validation and XSS prevention tests
5. **Mobile App Testing:** If mobile app is developed

---

**Generated:** August 27, 2025  
**Playwright Version:** 1.55  
**Test Coverage:** Core functionality, workflows, performance, accessibility  
**Browser Support:** Chrome, Firefox, Safari, Edge