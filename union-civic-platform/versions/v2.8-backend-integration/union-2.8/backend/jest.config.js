/**
 * Union v2.8 - Jest Configuration
 *
 * Testing configuration for Union platform backend
 */

module.exports = {
    // Test environment
    testEnvironment: 'node',

    // Test directories
    testMatch: [
        '<rootDir>/tests/unit/**/*.test.js',
        '<rootDir>/tests/integration/**/*.test.js'
    ],

    // Setup files
    setupFilesAfterEnv: [
        '<rootDir>/tests/jest.setup.js'
    ],

    // Coverage configuration
    collectCoverage: true,
    coverageDirectory: 'coverage',
    coverageReporters: [
        'text',
        'lcov',
        'html',
        'json-summary'
    ],

    // Coverage thresholds
    coverageThreshold: {
        global: {
            branches: 75,
            functions: 80,
            lines: 80,
            statements: 80
        }
    },

    // Files to collect coverage from
    collectCoverageFrom: [
        'middleware/**/*.js',
        'routes/**/*.js',
        'services/**/*.js',
        '!**/node_modules/**',
        '!**/tests/**',
        '!**/coverage/**'
    ],

    // Module paths
    moduleDirectories: [
        'node_modules',
        '<rootDir>'
    ],

    // Test timeout
    testTimeout: 10000,

    // Verbose output
    verbose: true,

    // Clear mocks between tests
    clearMocks: true,

    // Restore mocks after each test
    restoreMocks: true,

    // Transform files
    transform: {},

    // Module file extensions
    moduleFileExtensions: [
        'js',
        'json',
        'node'
    ],

    // Ignore patterns
    testPathIgnorePatterns: [
        '/node_modules/',
        '/coverage/',
        '/tests/e2e/',
        '/tests/load/'
    ],

    // Global setup and teardown
    globalSetup: '<rootDir>/tests/global-setup.js',
    globalTeardown: '<rootDir>/tests/global-teardown.js',

    // Test environment options
    testEnvironmentOptions: {
        NODE_ENV: 'test'
    },

    // Reporters
    reporters: [
        'default',
        [
            'jest-junit',
            {
                outputDirectory: 'test-results',
                outputName: 'junit.xml',
                classNameTemplate: '{classname}',
                titleTemplate: '{title}',
                ancestorSeparator: ' › ',
                usePathForSuiteName: true
            }
        ]
    ],

    // Error handling
    errorOnDeprecated: true,

    // Force exit after tests complete
    forceExit: true,

    // Detect open handles
    detectOpenHandles: true
};