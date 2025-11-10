/**
 * Union v2.8 - Jest Global Setup
 *
 * Global setup for all test suites
 */

module.exports = async () => {
    console.log('🚀 Setting up Union v2.8 test environment...');

    // Set global test environment variables
    process.env.NODE_ENV = 'test';
    process.env.LOG_LEVEL = 'error';
    process.env.DISABLE_ANALYTICS = 'true';

    // Initialize test database or mock services if needed
    console.log('✅ Test environment setup completed');
};