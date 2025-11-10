// Simple API test to verify server is responding
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001';

async function testAPI() {
    console.log('🧪 Testing API endpoints...\n');

    const tests = [
        {
            name: 'Health Check',
            endpoint: '/api/health',
            method: 'GET'
        },
        {
            name: 'Congress Members',
            endpoint: '/api/congress',
            method: 'GET'
        },
        {
            name: 'User Registration (should fail without data)',
            endpoint: '/api/auth/register',
            method: 'POST',
            body: {}
        }
    ];

    for (const test of tests) {
        try {
            console.log(`Testing: ${test.name}`);
            
            const options = {
                method: test.method,
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'API-Test-Script/1.0'
                }
            };
            
            if (test.body) {
                options.body = JSON.stringify(test.body);
            }
            
            const response = await fetch(`${BASE_URL}${test.endpoint}`, options);
            
            console.log(`  Status: ${response.status} ${response.statusText}`);
            
            if (response.status < 500) {
                console.log('  ✅ Server responded successfully');
            } else {
                console.log('  ❌ Server error');
            }
            
        } catch (error) {
            console.log(`  ❌ Connection failed: ${error.message}`);
        }
        
        console.log('');
    }
}

// Wait for server to be ready
console.log('Waiting 3 seconds for server to start...');
setTimeout(testAPI, 3000);