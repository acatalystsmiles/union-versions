/**
 * Union v2.8 - Jest Global Teardown
 *
 * Global teardown for all test suites
 */

module.exports = async () => {
    console.log('🧹 Cleaning up Union v2.8 test environment...');

    // Clean up any global test resources
    // Close database connections, stop test servers, etc.

    console.log('✅ Test environment cleanup completed');
};