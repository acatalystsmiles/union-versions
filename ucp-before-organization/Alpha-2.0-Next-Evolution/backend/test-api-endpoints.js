#!/usr/bin/env node

/**
 * Comprehensive API Endpoints Test Script
 * Tests all implemented API endpoints for Union Civic Platform
 * Requires the backend server to be running with database setup
 */

import fetch from 'node-fetch';
import readline from 'readline';

const API_BASE_URL = 'http://localhost:3001/api';
const HEALTH_URL = 'http://localhost:3001/health';

// Store test data
let testData = {
    tokens: { accessToken: null, refreshToken: null },
    entities: { userId: null, campaignId: null, organizationId: null },
    testUser: {
        email: 'api-test-user@example.com',
        password: 'ApiTest123!@#',
        firstName: 'API',
        lastName: 'Tester'
    }
};

console.log('🌐 Union Civic Platform - Comprehensive API Test Suite');
console.log('===================================================\n');

// Helper function to make HTTP requests
async function makeRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const defaultOptions = {
        headers: { 'Content-Type': 'application/json' }
    };
    
    const requestOptions = {
        ...defaultOptions,
        ...options,
        headers: { ...defaultOptions.headers, ...options.headers }
    };
    
    try {
        console.log(`   📡 ${requestOptions.method || 'GET'} ${url}`);
        const response = await fetch(url, requestOptions);
        const data = await response.json();
        
        return { status: response.status, statusText: response.statusText, data, headers: response.headers };
    } catch (error) {
        return { error: error.message, status: 0 };
    }
}

// Add authentication header
function withAuth(options = {}) {
    return {
        ...options,
        headers: {
            ...options.headers,
            'Authorization': `Bearer ${testData.tokens.accessToken}`
        }
    };
}

// Test Categories
const testSuites = {
    health: async () => {
        console.log('🏥 Testing Health Check...');
        try {
            const response = await fetch(HEALTH_URL);
            const data = await response.json();
            
            if (response.status === 200 && data.status === 'healthy') {
                console.log('   ✅ Server is healthy');
                return true;
            } else {
                console.log('   ❌ Health check failed');
                return false;
            }
        } catch (error) {
            console.log('   ❌ Cannot connect to server:', error.message);
            return false;
        }
    },

    authentication: async () => {
        console.log('\n🔐 Testing Authentication Endpoints...');
        let results = { register: false, login: false, getCurrentUser: false, refresh: false };
        
        // Test registration
        const registerResult = await makeRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(testData.testUser)
        });
        
        if (registerResult.status === 201 || registerResult.status === 409) {
            results.register = true;
            console.log('   ✅ Registration endpoint working');
            if (registerResult.data?.data?.token) {
                testData.tokens.accessToken = registerResult.data.data.token;
                testData.tokens.refreshToken = registerResult.data.data.refreshToken;
                testData.entities.userId = registerResult.data.data.user.id;
            }
        } else {
            console.log('   ❌ Registration failed:', registerResult.status);
        }
        
        // Test login
        const loginResult = await makeRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: testData.testUser.email,
                password: testData.testUser.password
            })
        });
        
        if (loginResult.status === 200) {
            results.login = true;
            console.log('   ✅ Login endpoint working');
            testData.tokens.accessToken = loginResult.data.data.token;
            testData.tokens.refreshToken = loginResult.data.data.refreshToken;
            testData.entities.userId = loginResult.data.data.user.id;
        } else {
            console.log('   ❌ Login failed:', loginResult.status);
        }
        
        // Test get current user
        if (testData.tokens.accessToken) {
            const userResult = await makeRequest('/auth/user', withAuth({ method: 'GET' }));
            if (userResult.status === 200) {
                results.getCurrentUser = true;
                console.log('   ✅ Get current user working');
            } else {
                console.log('   ❌ Get current user failed:', userResult.status);
            }
        }
        
        // Test token refresh
        if (testData.tokens.refreshToken) {
            const refreshResult = await makeRequest('/auth/refresh', {
                method: 'POST',
                body: JSON.stringify({ refreshToken: testData.tokens.refreshToken })
            });
            if (refreshResult.status === 200) {
                results.refresh = true;
                console.log('   ✅ Token refresh working');
            } else {
                console.log('   ❌ Token refresh failed:', refreshResult.status);
            }
        }
        
        return Object.values(results).every(Boolean);
    },

    congress: async () => {
        console.log('\n🏛️ Testing Congress Endpoints...');
        let results = { getMembers: false, getStats: false, getMemberById: false };
        
        // Test get all members
        const membersResult = await makeRequest('/congress/members?limit=5');
        if (membersResult.status === 200 && membersResult.data.success) {
            results.getMembers = true;
            console.log(`   ✅ Get members working (${membersResult.data.data.members.length} members)`);
        } else {
            console.log('   ❌ Get members failed:', membersResult.status);
        }
        
        // Test get stats
        const statsResult = await makeRequest('/congress/stats');
        if (statsResult.status === 200 && statsResult.data.success) {
            results.getStats = true;
            console.log('   ✅ Get congress stats working');
        } else {
            console.log('   ❌ Get congress stats failed:', statsResult.status);
        }
        
        // Test get specific member (using first member from seed data)
        const memberResult = await makeRequest('/congress/members/sanders-bernard');
        if (memberResult.status === 200 && memberResult.data.success) {
            results.getMemberById = true;
            console.log('   ✅ Get member by ID working');
        } else {
            console.log('   ❌ Get member by ID failed:', memberResult.status);
        }
        
        return Object.values(results).every(Boolean);
    },

    user: async () => {
        console.log('\n👤 Testing User Endpoints...');
        if (!testData.tokens.accessToken) {
            console.log('   ⏭️ Skipping - no authentication token');
            return false;
        }
        
        let results = { preferences: false, favorites: false, alignment: false };
        
        // Test get preferences
        const prefsResult = await makeRequest('/user/preferences', withAuth({ method: 'GET' }));
        if (prefsResult.status === 200 && prefsResult.data.success) {
            results.preferences = true;
            console.log('   ✅ Get preferences working');
        } else {
            console.log('   ❌ Get preferences failed:', prefsResult.status);
        }
        
        // Test update preferences
        const updatePrefsResult = await makeRequest('/user/preferences', withAuth({
            method: 'PUT',
            body: JSON.stringify({ defaultMode: 'organizations' })
        }));
        if (updatePrefsResult.status === 200 && updatePrefsResult.data.success) {
            console.log('   ✅ Update preferences working');
        }
        
        // Test add to favorites
        const favoritesResult = await makeRequest('/user/favorites', withAuth({
            method: 'POST',
            body: JSON.stringify({ entityId: 'sanders-bernard', entityType: 'congress_member' })
        }));
        if (favoritesResult.status === 200 && favoritesResult.data.success) {
            results.favorites = true;
            console.log('   ✅ Add to favorites working');
        } else {
            console.log('   ❌ Add to favorites failed:', favoritesResult.status);
        }
        
        // Test get alignment
        const alignmentResult = await makeRequest('/user/alignment', withAuth({ method: 'GET' }));
        if (alignmentResult.status === 200 && alignmentResult.data.success) {
            results.alignment = true;
            console.log('   ✅ Get alignment working');
        } else {
            console.log('   ❌ Get alignment failed:', alignmentResult.status);
        }
        
        return Object.values(results).every(Boolean);
    },

    search: async () => {
        console.log('\n🔍 Testing Search Endpoints...');
        let results = { searchAll: false, searchCongress: false, searchOrgs: false, suggestions: false };
        
        // Test search all
        const searchResult = await makeRequest('/search?q=bernie&limit=5');
        if (searchResult.status === 200 && searchResult.data.success) {
            results.searchAll = true;
            console.log(`   ✅ Search all working (${searchResult.data.data.results.length} results)`);
        } else {
            console.log('   ❌ Search all failed:', searchResult.status);
        }
        
        // Test search congress
        const congressSearchResult = await makeRequest('/search/congress?q=sanders&limit=5');
        if (congressSearchResult.status === 200 && congressSearchResult.data.success) {
            results.searchCongress = true;
            console.log('   ✅ Search congress working');
        } else {
            console.log('   ❌ Search congress failed:', congressSearchResult.status);
        }
        
        // Test search organizations
        const orgsSearchResult = await makeRequest('/search/organizations?q=environment&limit=5');
        if (orgsSearchResult.status === 200 && orgsSearchResult.data.success) {
            results.searchOrgs = true;
            console.log('   ✅ Search organizations working');
        } else {
            console.log('   ❌ Search organizations failed:', orgsSearchResult.status);
        }
        
        // Test suggestions
        const suggestionsResult = await makeRequest('/search/suggestions?q=san&limit=5');
        if (suggestionsResult.status === 200 && suggestionsResult.data.success) {
            results.suggestions = true;
            console.log('   ✅ Search suggestions working');
        } else {
            console.log('   ❌ Search suggestions failed:', suggestionsResult.status);
        }
        
        return Object.values(results).every(Boolean);
    },

    organizations: async () => {
        console.log('\n🏢 Testing Organizations Endpoints...');
        let results = { getAll: false, getStats: false, getById: false, join: false };
        
        // Test get all organizations
        const orgsResult = await makeRequest('/organizations?limit=5');
        if (orgsResult.status === 200 && orgsResult.data.success) {
            results.getAll = true;
            console.log(`   ✅ Get organizations working (${orgsResult.data.data.organizations.length} orgs)`);
            // Store first org ID for testing
            if (orgsResult.data.data.organizations.length > 0) {
                testData.entities.organizationId = orgsResult.data.data.organizations[0].id;
            }
        } else {
            console.log('   ❌ Get organizations failed:', orgsResult.status);
        }
        
        // Test get stats
        const statsResult = await makeRequest('/organizations/stats');
        if (statsResult.status === 200 && statsResult.data.success) {
            results.getStats = true;
            console.log('   ✅ Get organization stats working');
        } else {
            console.log('   ❌ Get organization stats failed:', statsResult.status);
        }
        
        // Test get by ID
        if (testData.entities.organizationId) {
            const orgResult = await makeRequest(`/organizations/${testData.entities.organizationId}`);
            if (orgResult.status === 200 && orgResult.data.success) {
                results.getById = true;
                console.log('   ✅ Get organization by ID working');
            } else {
                console.log('   ❌ Get organization by ID failed:', orgResult.status);
            }
        }
        
        // Test join organization (requires auth)
        if (testData.tokens.accessToken && testData.entities.organizationId) {
            const joinResult = await makeRequest(`/organizations/${testData.entities.organizationId}/join`, 
                withAuth({ method: 'POST' }));
            if (joinResult.status === 200 && joinResult.data.success) {
                results.join = true;
                console.log('   ✅ Join organization working');
            } else {
                console.log('   ❌ Join organization failed:', joinResult.status);
            }
        }
        
        return Object.values(results).every(Boolean);
    },

    campaigns: async () => {
        console.log('\n📢 Testing Campaigns Endpoints...');
        if (!testData.tokens.accessToken) {
            console.log('   ⏭️ Skipping - no authentication token');
            return false;
        }
        
        let results = { getAll: false, create: false, getById: false, sign: false, trending: false, stats: false };
        
        // Test get all campaigns
        const campaignsResult = await makeRequest('/campaigns?limit=5');
        if (campaignsResult.status === 200 && campaignsResult.data.success) {
            results.getAll = true;
            console.log(`   ✅ Get campaigns working (${campaignsResult.data.data.campaigns.length} campaigns)`);
        } else {
            console.log('   ❌ Get campaigns failed:', campaignsResult.status);
        }
        
        // Test create campaign
        const createResult = await makeRequest('/campaigns', withAuth({
            method: 'POST',
            body: JSON.stringify({
                title: 'API Test Campaign',
                description: 'This is a test campaign created by the API test suite to verify functionality.',
                category: 'Political',
                goal: 1000,
                deadline: '2025-12-31T23:59:59Z',
                tags: ['test', 'api']
            })
        }));
        
        if (createResult.status === 201 && createResult.data.success) {
            results.create = true;
            testData.entities.campaignId = createResult.data.data.campaign.id;
            console.log('   ✅ Create campaign working');
        } else {
            console.log('   ❌ Create campaign failed:', createResult.status);
        }
        
        // Test get campaign by ID
        if (testData.entities.campaignId) {
            const campaignResult = await makeRequest(`/campaigns/${testData.entities.campaignId}`);
            if (campaignResult.status === 200 && campaignResult.data.success) {
                results.getById = true;
                console.log('   ✅ Get campaign by ID working');
            } else {
                console.log('   ❌ Get campaign by ID failed:', campaignResult.status);
            }
        }
        
        // Test sign campaign
        if (testData.entities.campaignId) {
            const signResult = await makeRequest(`/campaigns/${testData.entities.campaignId}/sign`, withAuth({
                method: 'POST',
                body: JSON.stringify({ comment: 'API test signature' })
            }));
            
            if (signResult.status === 200 && signResult.data.success) {
                results.sign = true;
                console.log('   ✅ Sign campaign working');
            } else {
                console.log('   ❌ Sign campaign failed:', signResult.status);
            }
        }
        
        // Test trending campaigns
        const trendingResult = await makeRequest('/campaigns/trending?limit=3');
        if (trendingResult.status === 200 && trendingResult.data.success) {
            results.trending = true;
            console.log('   ✅ Trending campaigns working');
        } else {
            console.log('   ❌ Trending campaigns failed:', trendingResult.status);
        }
        
        // Test campaign stats
        const statsResult = await makeRequest('/campaigns/stats');
        if (statsResult.status === 200 && statsResult.data.success) {
            results.stats = true;
            console.log('   ✅ Campaign stats working');
        } else {
            console.log('   ❌ Campaign stats failed:', statsResult.status);
        }
        
        return Object.values(results).every(Boolean);
    }
};

// Run all test suites
async function runAllTests() {
    console.log('🚀 Starting comprehensive API tests...\n');
    
    const results = {};
    
    try {
        // Run tests in sequence
        for (const [suiteName, testFunction] of Object.entries(testSuites)) {
            results[suiteName] = await testFunction();
            
            // Small delay between test suites
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        
    } catch (error) {
        console.error('❌ Test suite failed:', error.message);
    }
    
    // Results Summary
    console.log('\n📊 Comprehensive Test Results');
    console.log('==============================');
    
    const suiteNames = {
        health: 'Health Check',
        authentication: 'Authentication',
        congress: 'Congress Endpoints',
        user: 'User Endpoints',
        search: 'Search Endpoints',
        organizations: 'Organizations',
        campaigns: 'Campaigns'
    };
    
    let passedSuites = 0;
    Object.entries(results).forEach(([key, passed]) => {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`${suiteNames[key]}: ${status}`);
        if (passed) passedSuites++;
    });
    
    console.log(`\n📈 Overall Score: ${passedSuites}/${Object.keys(results).length} test suites passed`);
    
    if (passedSuites === Object.keys(results).length) {
        console.log('🎉 All API endpoints are working correctly!');
        console.log('\n📋 Test Data Created:');
        console.log(`   👤 Test User ID: ${testData.entities.userId}`);
        console.log(`   📢 Test Campaign ID: ${testData.entities.campaignId}`);
        console.log(`   🏢 Test Organization ID: ${testData.entities.organizationId}`);
    } else {
        console.log('⚠️ Some API tests failed. Check server logs and database.');
    }
    
    return passedSuites === Object.keys(results).length;
}

// Check if user wants to run tests
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log('⚠️ Make sure the backend server is running and database is seeded.');
console.log('   Start server: npm run dev');
console.log('   Setup database: npm run setup\n');

rl.question('Continue with comprehensive API tests? (y/n): ', (answer) => {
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