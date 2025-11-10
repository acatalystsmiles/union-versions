// Simple integration test runner that bypasses configuration issues
import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:3001';
let testResults = {
    passed: 0,
    failed: 0,
    tests: []
};

// Helper function to make API requests
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
        headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Integration-Test/1.0',
            ...options.headers
        },
        ...options
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(url, config);
        let data;
        try {
            data = await response.json();
        } catch (error) {
            data = null;
        }

        return {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
            data
        };
    } catch (error) {
        throw new Error(`Request failed: ${error.message}`);
    }
}

// Test assertion helper
function assert(condition, message, testName) {
    if (condition) {
        console.log(`✅ PASS: ${testName} - ${message}`);
        testResults.passed++;
        testResults.tests.push({ name: testName, status: 'PASS', message });
    } else {
        console.log(`❌ FAIL: ${testName} - ${message}`);
        testResults.failed++;
        testResults.tests.push({ name: testName, status: 'FAIL', message });
    }
}

// Integration tests
async function runIntegrationTests() {
    console.log('🧪 Starting API Integration Tests...\n');
    
    // Wait for server to be ready
    console.log('⏳ Checking if server is ready...');
    let retries = 10;
    while (retries > 0) {
        try {
            const response = await apiRequest('/api/health');
            if (response.status === 200) {
                console.log('✅ Backend server is ready for testing\n');
                break;
            }
        } catch (error) {
            console.log(`⏳ Waiting for server... (${retries} retries left)`);
            await new Promise(resolve => setTimeout(resolve, 2000));
            retries--;
        }
    }
    
    if (retries === 0) {
        console.log('❌ Backend server not responding after timeout');
        return;
    }

    console.log('📋 Running API Integration Tests...\n');

    // Test 1: Health Check
    try {
        const response = await apiRequest('/api/health');
        assert(response.status === 200, 'Health endpoint returns 200', 'Health Check');
        assert(response.data !== null, 'Health endpoint returns data', 'Health Data');
    } catch (error) {
        assert(false, `Health check failed: ${error.message}`, 'Health Check');
    }

    // Test 2: Detailed Health Check
    try {
        const response = await apiRequest('/health');
        assert(response.status === 200, 'Detailed health endpoint returns 200', 'Detailed Health');
    } catch (error) {
        assert(false, `Detailed health check failed: ${error.message}`, 'Detailed Health');
    }

    // Test 3: Authentication - Missing Data
    try {
        const response = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: {}
        });
        assert(response.status === 400, 'Registration rejects empty data', 'Auth Validation');
        assert(response.data && response.data.error, 'Returns error message', 'Auth Error Message');
    } catch (error) {
        assert(false, `Auth validation test failed: ${error.message}`, 'Auth Validation');
    }

    // Test 4: Authentication - Login Missing Credentials
    try {
        const response = await apiRequest('/api/auth/login', {
            method: 'POST',
            body: {}
        });
        assert(response.status === 400, 'Login rejects empty credentials', 'Login Validation');
    } catch (error) {
        assert(false, `Login validation test failed: ${error.message}`, 'Login Validation');
    }

    // Test 5: Invalid Email Format
    try {
        const response = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: {
                email: 'invalid-email',
                password: 'validpassword123',
                firstName: 'Test',
                lastName: 'User'
            }
        });
        assert([400, 422].includes(response.status), 'Rejects invalid email format', 'Email Validation');
    } catch (error) {
        assert(false, `Email validation test failed: ${error.message}`, 'Email Validation');
    }

    // Test 6: Weak Password
    try {
        const response = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: {
                email: 'test@example.com',
                password: '123',
                firstName: 'Test',
                lastName: 'User'
            }
        });
        assert([400, 422].includes(response.status), 'Rejects weak passwords', 'Password Validation');
    } catch (error) {
        assert(false, `Password validation test failed: ${error.message}`, 'Password Validation');
    }

    // Test 7: Congress Endpoint
    try {
        const response = await apiRequest('/api/congress');
        assert([200, 404].includes(response.status), 'Congress endpoint responds properly', 'Congress Endpoint');
    } catch (error) {
        assert(false, `Congress endpoint test failed: ${error.message}`, 'Congress Endpoint');
    }

    // Test 8: Search Endpoint
    try {
        const response = await apiRequest('/api/search?q=test');
        assert([200, 404].includes(response.status), 'Search endpoint responds properly', 'Search Endpoint');
    } catch (error) {
        assert(false, `Search endpoint test failed: ${error.message}`, 'Search Endpoint');
    }

    // Test 9: Organizations Endpoint
    try {
        const response = await apiRequest('/api/organizations');
        assert([200, 404].includes(response.status), 'Organizations endpoint responds properly', 'Organizations Endpoint');
    } catch (error) {
        assert(false, `Organizations endpoint test failed: ${error.message}`, 'Organizations Endpoint');
    }

    // Test 10: Security Headers
    try {
        const response = await apiRequest('/api/health');
        assert(response.status === 200, 'Health endpoint returns 200 for headers test', 'Security Headers Setup');
        
        const headers = response.headers;
        assert(headers.has('x-content-type-options'), 'Has x-content-type-options header', 'Content Type Options Header');
        assert(headers.has('x-frame-options'), 'Has x-frame-options header', 'Frame Options Header');
        assert(headers.has('x-xss-protection'), 'Has x-xss-protection header', 'XSS Protection Header');
    } catch (error) {
        assert(false, `Security headers test failed: ${error.message}`, 'Security Headers');
    }

    // Test 11: CORS Headers
    try {
        const response = await apiRequest('/api/health', {
            headers: {
                'Origin': 'http://localhost:3000'
            }
        });
        assert(response.status === 200, 'CORS request returns 200', 'CORS Response');
        assert(response.headers.has('access-control-allow-origin'), 'Has CORS header', 'CORS Headers');
    } catch (error) {
        assert(false, `CORS test failed: ${error.message}`, 'CORS Support');
    }

    // Test 12: Non-existent Endpoint
    try {
        const response = await apiRequest('/api/non-existent-endpoint');
        assert(response.status === 404, '404 for non-existent endpoints', '404 Handling');
    } catch (error) {
        assert(false, `404 handling test failed: ${error.message}`, '404 Handling');
    }

    // Test 13: Performance Test
    try {
        const startTime = Date.now();
        const response = await apiRequest('/api/health');
        const responseTime = Date.now() - startTime;
        
        assert(response.status === 200, 'Performance test returns 200', 'Performance Response');
        assert(responseTime < 5000, `Response time under 5s (${responseTime}ms)`, 'Performance Time');
    } catch (error) {
        assert(false, `Performance test failed: ${error.message}`, 'Performance');
    }

    // Test 14: Rate Limiting
    try {
        console.log('🔄 Testing rate limiting (this may take a moment)...');
        
        const promises = [];
        for (let i = 0; i < 15; i++) {
            promises.push(
                apiRequest('/api/auth/login', {
                    method: 'POST',
                    body: { email: 'test@test.com', password: 'test' }
                })
            );
        }
        
        const responses = await Promise.all(promises);
        const rateLimited = responses.filter(r => r.status === 429).length;
        
        assert(rateLimited > 0, `Rate limiting active (${rateLimited}/15 requests limited)`, 'Rate Limiting');
    } catch (error) {
        assert(false, `Rate limiting test failed: ${error.message}`, 'Rate Limiting');
    }

    // Print results
    console.log('\n📊 Integration Test Results:');
    console.log('═'.repeat(50));
    console.log(`✅ Passed: ${testResults.passed}`);
    console.log(`❌ Failed: ${testResults.failed}`);
    console.log(`📋 Total:  ${testResults.passed + testResults.failed}`);
    
    if (testResults.failed === 0) {
        console.log('\n🎉 All integration tests passed!');
    } else {
        console.log('\n⚠️  Some integration tests failed. See details above.');
    }
    
    // List failing tests
    const failedTests = testResults.tests.filter(t => t.status === 'FAIL');
    if (failedTests.length > 0) {
        console.log('\n❌ Failed Tests:');
        failedTests.forEach(test => {
            console.log(`   • ${test.name}: ${test.message}`);
        });
    }
    
    console.log('\n✨ Integration testing complete!');
}

// Run the tests
runIntegrationTests().catch(error => {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
});