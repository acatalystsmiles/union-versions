/**
 * Union v2.8 - Jest Setup Configuration
 *
 * Global test setup for Union platform
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';  // Use different port for tests
process.env.LOG_LEVEL = 'error';  // Reduce log noise during tests

// Increase test timeout for integration tests
jest.setTimeout(30000);

// Mock external APIs by default
const nock = require('nock');

beforeAll(() => {
    // Prevent real HTTP requests during tests
    nock.disableNetConnect();
    nock.enableNetConnect('127.0.0.1');
    nock.enableNetConnect('localhost');
});

afterAll(() => {
    // Clean up nock
    nock.cleanAll();
    nock.enableNetConnect();
});

// Global test utilities
global.testUtils = {
    // Mock representative data
    mockRepresentative: {
        bioguideId: 'T000001',
        fullName: 'Test Representative',
        party: 'Democrat',
        state: 'CA',
        chamber: 'house',
        district: 1
    },

    // Mock campaign finance data
    mockCampaignFinance: {
        candidate: {
            name: 'Test Representative',
            party: 'D',
            total_receipts: 1000000,
            total_disbursements: 750000,
            cash_on_hand: 250000
        },
        cycle: '2024'
    },

    // Mock ZIP code data
    mockZipData: {
        zipCode: '90210',
        state: 'CA',
        district: 30,
        representatives: [
            {
                bioguideId: 'T000001',
                fullName: 'Test Representative',
                party: 'Democrat',
                chamber: 'house'
            }
        ]
    },

    // Wait utility for async tests
    wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

    // Create mock circuit breaker
    createMockCircuitBreaker: () => ({
        state: 'CLOSED',
        failureCount: 0,
        successCount: 0,
        execute: jest.fn().mockResolvedValue('mock success'),
        getStatus: jest.fn().mockReturnValue({
            serviceName: 'test-service',
            state: 'CLOSED',
            isHealthy: true,
            failureCount: 0,
            stats: {
                totalRequests: 0,
                totalSuccesses: 0,
                totalFailures: 0
            }
        }),
        reset: jest.fn()
    })
};

// Suppress console.log during tests (but allow errors)
const originalConsole = global.console;
global.console = {
    ...originalConsole,
    log: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
};

// Restore console for specific tests if needed
global.restoreConsole = () => {
    global.console = originalConsole;
};

// Clean up after each test
afterEach(() => {
    // Clean up nock after each test
    nock.cleanAll();

    // Clear all jest mocks
    jest.clearAllMocks();

    // Reset any timers
    jest.clearAllTimers();
});