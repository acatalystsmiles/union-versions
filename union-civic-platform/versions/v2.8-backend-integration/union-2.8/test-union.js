/**
 * Union v2.8 - Comprehensive Playwright Test Suite
 * Tests frontend functionality and form submission behavior
 */

const { chromium } = require('playwright');

async function runUnionTests() {
    console.log('🧪 Starting Union v2.8 Comprehensive Test Suite...\n');

    const browser = await chromium.launch({
        headless: false, // Show browser for debugging
        slowMo: 1000 // Slow down actions for visibility
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    let testResults = {
        passed: 0,
        failed: 0,
        tests: []
    };

    // Helper function to log test results
    function logTest(testName, passed, details = '') {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`${status} ${testName}`);
        if (details) console.log(`   ${details}`);

        testResults.tests.push({ name: testName, passed, details });
        if (passed) testResults.passed++;
        else testResults.failed++;
    }

    try {
        // Test 1: Page loads without errors
        console.log('\n📋 Test 1: Page Load Verification');
        await page.goto('http://localhost:3000');
        await page.waitForLoadState('domcontentloaded');

        const title = await page.title();
        const hasTitle = title.includes('Union');
        logTest('Page loads and has Union title', hasTitle, `Title: "${title}"`);

        // Test 2: Form elements are present
        console.log('\n📋 Test 2: Form Elements Verification');
        const zipInput = await page.locator('#zipCode');
        const searchBtn = await page.locator('#searchBtn');
        const form = await page.locator('#searchForm');

        const inputExists = await zipInput.count() > 0;
        const buttonExists = await searchBtn.count() > 0;
        const formExists = await form.count() > 0;

        logTest('ZIP input field exists', inputExists);
        logTest('Search button exists', buttonExists);
        logTest('Form element exists', formExists);

        // Test 3: JavaScript loaded and title changed
        console.log('\n📋 Test 3: JavaScript Functionality');
        await page.waitForTimeout(2000); // Wait for JS to execute

        const updatedTitle = await page.title();
        const jsActive = updatedTitle.includes('ACTIVE JavaScript');
        logTest('JavaScript executes and changes title', jsActive, `Updated title: "${updatedTitle}"`);

        // Test 4: ZIP code input validation
        console.log('\n📋 Test 4: Input Validation');
        await zipInput.fill('abc');
        const inputValue = await zipInput.inputValue();
        const onlyNumbers = inputValue === ''; // Should filter out letters
        logTest('Input filters non-numeric characters', onlyNumbers, `Input value after "abc": "${inputValue}"`);

        // Test 5: Valid ZIP code input
        console.log('\n📋 Test 5: Valid ZIP Code Input');
        await zipInput.fill('10001');
        const validInput = await zipInput.inputValue();
        logTest('Accepts valid ZIP code', validInput === '10001', `ZIP input value: "${validInput}"`);

        // Test 6: Form submission behavior (CRITICAL TEST)
        console.log('\n📋 Test 6: Form Submission Behavior (CRITICAL)');

        // Listen for navigation events (page reloads)
        let navigationOccurred = false;
        page.on('framenavigated', () => {
            navigationOccurred = true;
            console.log('   ⚠️  Page navigation detected (this indicates a page reload)');
        });

        // Monitor console logs for our debug messages
        const consoleLogs = [];
        page.on('console', msg => {
            consoleLogs.push(msg.text());
            console.log(`   Console: ${msg.text()}`);
        });

        // Clear input and enter test ZIP
        await zipInput.fill('');
        await zipInput.fill('10001');

        // Click the search button
        console.log('   Clicking search button...');
        await searchBtn.click();

        // Wait a moment to see what happens
        await page.waitForTimeout(3000);

        // Check if page reloaded (navigation occurred)
        const formWorking = !navigationOccurred;
        logTest('Form submission does NOT cause page reload', formWorking,
                navigationOccurred ? 'Page reloaded - AJAX not working' : 'No page reload detected - AJAX working');

        // Test 7: API Response Display
        console.log('\n📋 Test 7: API Response Display');

        // Check if results section appeared
        const resultsSection = await page.locator('#resultsSection');
        const resultsVisible = await resultsSection.isVisible();
        logTest('Results section becomes visible', resultsVisible);

        if (resultsVisible) {
            // Check for representative data
            const results = await page.locator('#results');
            const resultsText = await results.textContent();
            const hasRepData = resultsText.includes('Schumer') || resultsText.includes('representatives');
            logTest('Representative data displays', hasRepData,
                    hasRepData ? 'Found representative data' : 'No representative data found');
        }

        // Test 8: Error handling
        console.log('\n📋 Test 8: Error Handling');
        await zipInput.fill('00000'); // Invalid ZIP
        await searchBtn.click();
        await page.waitForTimeout(2000);

        const errorVisible = await page.locator('.error').count() > 0;
        logTest('Error handling for invalid ZIP', errorVisible,
                errorVisible ? 'Error message displayed' : 'No error handling detected');

        // Test 9: Console error check
        console.log('\n📋 Test 9: JavaScript Error Check');
        const hasJSErrors = consoleLogs.some(log =>
            log.toLowerCase().includes('error') ||
            log.toLowerCase().includes('uncaught') ||
            log.toLowerCase().includes('failed')
        );
        logTest('No JavaScript errors in console', !hasJSErrors,
                hasJSErrors ? 'JavaScript errors detected' : 'No JavaScript errors');

    } catch (error) {
        console.error('❌ Test suite error:', error);
        logTest('Test suite execution', false, `Error: ${error.message}`);
    } finally {
        await browser.close();
    }

    // Final results
    console.log('\n📊 TEST RESULTS SUMMARY');
    console.log('========================');
    console.log(`✅ Passed: ${testResults.passed}`);
    console.log(`❌ Failed: ${testResults.failed}`);
    console.log(`📋 Total:  ${testResults.tests.length}`);

    const successRate = Math.round((testResults.passed / testResults.tests.length) * 100);
    console.log(`📈 Success Rate: ${successRate}%`);

    if (testResults.failed > 0) {
        console.log('\n❌ FAILED TESTS:');
        testResults.tests
            .filter(test => !test.passed)
            .forEach(test => {
                console.log(`   • ${test.name}: ${test.details}`);
            });
    }

    // Critical issue detection
    const criticalIssues = testResults.tests
        .filter(test => !test.passed && (
            test.name.includes('page reload') ||
            test.name.includes('JavaScript') ||
            test.name.includes('Form submission')
        ));

    if (criticalIssues.length > 0) {
        console.log('\n🚨 CRITICAL ISSUES DETECTED:');
        criticalIssues.forEach(issue => {
            console.log(`   🔥 ${issue.name}: ${issue.details}`);
        });
        console.log('\n   These issues prevent core functionality and must be fixed immediately.');
    }

    return testResults;
}

// Install Playwright if needed, then run tests
async function main() {
    try {
        await runUnionTests();
    } catch (error) {
        if (error.message.includes('playwright')) {
            console.log('📦 Installing Playwright...');
            console.log('Run: npm install playwright');
            console.log('Then: npx playwright install');
        } else {
            console.error('Test execution failed:', error);
        }
    }
}

main();