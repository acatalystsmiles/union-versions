/**
 * Union v2.8 - Playwright Global Teardown
 *
 * Global teardown configuration for E2E tests
 */

async function globalTeardown(config) {
    console.log('\n=====================================');
    console.log('🧹 Union v2.8 E2E Test Suite Cleanup');

    // Clean up test environment variables
    delete process.env.E2E_TEST_SESSION;
    delete process.env.E2E_BASE_URL;

    // Log test session summary
    const sessionId = process.env.E2E_TEST_SESSION;
    if (sessionId) {
        const sessionDuration = Date.now() - parseInt(sessionId);
        console.log(`⏱️  Test session duration: ${Math.round(sessionDuration / 1000)}s`);
    }

    console.log('✅ E2E test cleanup completed');
    console.log('=====================================');
}

module.exports = globalTeardown;