#!/usr/bin/env node

/**
 * Authentication API Endpoints Test Script
 * Tests actual HTTP endpoints for registration, login, token refresh, etc.
 * Requires the backend server to be running
 */

import fetch from 'node-fetch';
import readline from 'readline';

const API_BASE_URL = 'http://localhost:3001/api';
const HEALTH_URL = 'http://localhost:3001/health';

// Test configuration
const testUser = {
    email: 'test-auth@example.com',
    password: 'TestPassword123!@#',
    firstName: 'Test',
    lastName: 'User'
};

// Store tokens between tests
let authTokens = {
    accessToken: null,
    refreshToken: null
};

console.log('🌐 Union Civic Platform - API Authentication Test');
console.log('================================================\n');

// Helper function to make HTTP requests
async function makeRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    const requestOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    try {
        console.log(`   📡 ${requestOptions.method || 'GET'} ${url}`);
        const response = await fetch(url, requestOptions);
        const data = await response.json();
        
        return {
            status: response.status,
            statusText: response.statusText,
            data: data,
            headers: response.headers
        };
    } catch (error) {
        return {
            error: error.message,
            status: 0
        };
    }
}

// Test 1: Health Check
async function testHealthCheck() {
    console.log('1️⃣ Testing Server Health...');
    
    try {
        const response = await fetch(HEALTH_URL);
        const data = await response.json();
        
        if (response.status === 200 && data.status === 'healthy') {
            console.log('   ✅ Server is healthy and running');
            console.log(`   📊 Uptime: ${data.uptime}s`);
            console.log(`   💾 Memory usage: ${Math.round(data.memory.used / 1024 / 1024)}MB`);
            return true;
        } else {
            console.log('   ❌ Server health check failed');
            return false;
        }
    } catch (error) {
        console.log('   ❌ Cannot connect to server:', error.message);
        return false;
    }
}

// Test 2: User Registration
async function testUserRegistration() {
    console.log('\n2️⃣ Testing User Registration...');
    
    const result = await makeRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(testUser)
    });
    
    if (result.error) {
        console.log('   ❌ Registration request failed:', result.error);
        return false;
    }
    
    console.log(`   📊 Status: ${result.status} ${result.statusText}`);
    
    if (result.status === 201 && result.data.success) {
        console.log('   ✅ User registered successfully');
        console.log(`   👤 User ID: ${result.data.data.user.id}`);
        console.log(`   📧 Email: ${result.data.data.user.email}`);
        
        // Store tokens for later tests
        authTokens.accessToken = result.data.data.token;
        authTokens.refreshToken = result.data.data.refreshToken;
        
        console.log('   🎫 Access token received and stored');
        console.log('   🔄 Refresh token received and stored');
        
        return true;
    } else if (result.status === 409) {
        console.log('   ⚠️ User already exists - this is expected for repeated tests');
        return true; // This is actually OK for testing
    } else {
        console.log('   ❌ Registration failed');
        if (result.data.errors) {
            result.data.errors.forEach(error => {
                console.log(`      - ${error.msg} (${error.param})`);
            });
        }
        return false;
    }
}

// Test 3: User Login
async function testUserLogin() {
    console.log('\n3️⃣ Testing User Login...');
    
    const result = await makeRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
            email: testUser.email,
            password: testUser.password
        })
    });
    
    if (result.error) {
        console.log('   ❌ Login request failed:', result.error);
        return false;
    }
    
    console.log(`   📊 Status: ${result.status} ${result.statusText}`);
    
    if (result.status === 200 && result.data.success) {
        console.log('   ✅ User logged in successfully');
        console.log(`   👤 User: ${result.data.data.user.firstName} ${result.data.data.user.lastName}`);
        
        // Update tokens
        authTokens.accessToken = result.data.data.token;
        authTokens.refreshToken = result.data.data.refreshToken;
        
        console.log('   🎫 New access token received');
        return true;
    } else {
        console.log('   ❌ Login failed');
        return false;
    }
}

// Test 4: Invalid Login
async function testInvalidLogin() {
    console.log('\n4️⃣ Testing Invalid Login...');
    
    const result = await makeRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
            email: testUser.email,
            password: 'WrongPassword123!'
        })
    });
    
    console.log(`   📊 Status: ${result.status} ${result.statusText}`);
    
    if (result.status === 401) {
        console.log('   ✅ Invalid login correctly rejected');
        return true;
    } else {
        console.log('   ❌ Invalid login should have been rejected');
        return false;
    }
}

// Test 5: Get Current User (Protected Route)
async function testGetCurrentUser() {
    console.log('\n5️⃣ Testing Protected Route (Get Current User)...');
    
    if (!authTokens.accessToken) {
        console.log('   ⏭️ Skipping - no access token available');
        return false;
    }
    
    const result = await makeRequest('/auth/user', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${authTokens.accessToken}`
        }
    });
    
    console.log(`   📊 Status: ${result.status} ${result.statusText}`);
    
    if (result.status === 200 && result.data.success) {
        console.log('   ✅ Protected route accessed successfully');
        console.log(`   👤 User: ${result.data.data.user.email}`);
        console.log(`   📅 Created: ${result.data.data.user.createdAt}`);
        return true;
    } else {
        console.log('   ❌ Protected route access failed');
        return false;
    }
}

// Test 6: Protected Route Without Token
async function testProtectedRouteNoToken() {
    console.log('\n6️⃣ Testing Protected Route Without Token...');
    
    const result = await makeRequest('/auth/user', {
        method: 'GET'
        // No Authorization header
    });
    
    console.log(`   📊 Status: ${result.status} ${result.statusText}`);
    
    if (result.status === 401) {
        console.log('   ✅ Access correctly denied without token');
        return true;
    } else {
        console.log('   ❌ Should have denied access without token');
        return false;
    }
}

// Test 7: Token Refresh
async function testTokenRefresh() {
    console.log('\n7️⃣ Testing Token Refresh...');
    
    if (!authTokens.refreshToken) {
        console.log('   ⏭️ Skipping - no refresh token available');
        return false;
    }
    
    const result = await makeRequest('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({
            refreshToken: authTokens.refreshToken
        })
    });
    
    console.log(`   📊 Status: ${result.status} ${result.statusText}`);
    
    if (result.status === 200 && result.data.success) {
        console.log('   ✅ Token refreshed successfully');
        
        // Update tokens
        authTokens.accessToken = result.data.data.token;
        authTokens.refreshToken = result.data.data.refreshToken;
        
        console.log('   🎫 New access token received');
        return true;
    } else {
        console.log('   ❌ Token refresh failed');
        return false;
    }
}

// Test 8: Logout
async function testLogout() {
    console.log('\n8️⃣ Testing Logout...');
    
    if (!authTokens.accessToken) {
        console.log('   ⏭️ Skipping - no access token available');
        return false;
    }
    
    const result = await makeRequest('/auth/logout', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${authTokens.accessToken}`
        }
    });
    
    console.log(`   📊 Status: ${result.status} ${result.statusText}`);
    
    if (result.status === 200 && result.data.success) {
        console.log('   ✅ Logout successful');
        
        // Clear tokens
        authTokens.accessToken = null;
        authTokens.refreshToken = null;
        
        return true;
    } else {
        console.log('   ❌ Logout failed');
        return false;
    }
}

// Test 9: Validation Testing
async function testValidation() {
    console.log('\n9️⃣ Testing Input Validation...');
    
    // Test invalid email
    const invalidEmailResult = await makeRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
            email: 'invalid-email',
            password: 'ValidPassword123!',
            firstName: 'Test',
            lastName: 'User'
        })
    });
    
    const invalidEmailTest = invalidEmailResult.status === 400;
    console.log(`   📧 Invalid email validation: ${invalidEmailTest ? '✅' : '❌'}`);
    
    // Test weak password
    const weakPasswordResult = await makeRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
            email: 'test-weak@example.com',
            password: '123',
            firstName: 'Test',
            lastName: 'User'
        })
    });
    
    const weakPasswordTest = weakPasswordResult.status === 400;
    console.log(`   🔐 Weak password validation: ${weakPasswordTest ? '✅' : '❌'}`);
    
    return invalidEmailTest && weakPasswordTest;
}

// Run all tests
async function runAllTests() {
    const results = {
        healthCheck: false,
        userRegistration: false,
        userLogin: false,
        invalidLogin: false,
        getCurrentUser: false,
        protectedRouteNoToken: false,
        tokenRefresh: false,
        logout: false,
        validation: false
    };
    
    console.log('🚀 Starting API authentication tests...\n');
    
    try {
        // Test server availability first
        results.healthCheck = await testHealthCheck();
        
        if (!results.healthCheck) {
            console.log('\n❌ Server is not available. Please start the backend server first:');
            console.log('   npm run dev');
            return false;
        }
        
        // Run authentication tests
        results.userRegistration = await testUserRegistration();
        results.userLogin = await testUserLogin();
        results.invalidLogin = await testInvalidLogin();
        results.getCurrentUser = await testGetCurrentUser();
        results.protectedRouteNoToken = await testProtectedRouteNoToken();
        results.tokenRefresh = await testTokenRefresh();
        results.logout = await testLogout();
        results.validation = await testValidation();
        
    } catch (error) {
        console.error('❌ Test suite failed:', error.message);
    }
    
    // Results Summary
    console.log('\n📊 API Test Results Summary');
    console.log('============================');
    
    const testNames = [
        'Health Check',
        'User Registration',
        'User Login',
        'Invalid Login Rejection',
        'Get Current User',
        'Protected Route (No Token)',
        'Token Refresh',
        'Logout',
        'Input Validation'
    ];
    
    let passedTests = 0;
    Object.entries(results).forEach(([key, passed], index) => {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`${testNames[index]}: ${status}`);
        if (passed) passedTests++;
    });
    
    console.log(`\n📈 Overall Score: ${passedTests}/${Object.keys(results).length} tests passed`);
    
    if (passedTests === Object.keys(results).length) {
        console.log('🎉 All API authentication tests passed!');
    } else {
        console.log('⚠️ Some API tests failed. Check server logs for details.');
    }
    
    return passedTests === Object.keys(results).length;
}

// Check if user wants to run tests
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log('⚠️ Make sure the backend server is running before starting these tests.');
console.log('   Start server: npm run dev\n');

rl.question('Continue with API tests? (y/n): ', (answer) => {
    rl.close();
    
    if (answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') {
        runAllTests().then(success => {
            process.exit(success ? 0 : 1);
        }).catch(error => {
            console.error('💥 Test execution failed:', error);
            process.exit(1);
        });
    } else {
        console.log('👋 Tests cancelled.');
        process.exit(0);
    }
});