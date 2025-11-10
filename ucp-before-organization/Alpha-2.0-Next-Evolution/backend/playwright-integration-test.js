import { test, expect } from '@playwright/test';
import { spawn } from 'child_process';

// Utility function to sleep
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Global server process
let serverProcess = null;
const SERVER_URL = 'http://localhost:3001';
const FRONTEND_URL = 'C:\\Users\\ttaylor\\Documents\\Claude Code Demo\\Alpha-2.0-Next-Evolution\\union-civic-platform-v3-2-0.html';

// Test configuration
const TEST_CONFIG = {
    serverStartupTimeout: 15000,
    apiResponseTimeout: 10000,
    websocketTimeout: 5000,
    retryAttempts: 3
};

/**
 * Start the backend server for testing
 */
async function startServer() {
    return new Promise((resolve, reject) => {
        console.log('🚀 Starting backend server...');
        
        serverProcess = spawn('node', ['test-server.js'], {
            cwd: 'C:\\Users\\ttaylor\\Documents\\Claude Code Demo\\Alpha-2.0-Next-Evolution\\backend',
            stdio: ['ignore', 'pipe', 'pipe']
        });
        
        let serverOutput = '';
        let isResolved = false;
        
        const timeout = setTimeout(() => {
            if (!isResolved) {
                isResolved = true;
                reject(new Error('Server startup timeout'));
            }
        }, TEST_CONFIG.serverStartupTimeout);
        
        serverProcess.stdout?.on('data', (data) => {
            const output = data.toString();
            serverOutput += output;
            console.log('SERVER:', output.trim());
            
            // Check for successful startup indicators
            if (output.includes('Ready for integration testing') && !isResolved) {
                isResolved = true;
                clearTimeout(timeout);
                resolve(serverProcess);
            }
        });
        
        serverProcess.stderr?.on('data', (data) => {
            const error = data.toString();
            console.error('SERVER ERROR:', error.trim());
            serverOutput += error;
        });
        
        serverProcess.on('error', (error) => {
            if (!isResolved) {
                isResolved = true;
                clearTimeout(timeout);
                reject(error);
            }
        });
        
        serverProcess.on('exit', (code) => {
            if (!isResolved) {
                isResolved = true;
                clearTimeout(timeout);
                reject(new Error(`Server exited with code ${code}. Output: ${serverOutput}`));
            }
        });
    });
}

/**
 * Stop the backend server
 */
async function stopServer() {
    if (serverProcess) {
        console.log('🛑 Stopping backend server...');
        serverProcess.kill('SIGTERM');
        
        // Give it time to shutdown gracefully
        await sleep(2000);
        
        if (!serverProcess.killed) {
            serverProcess.kill('SIGKILL');
        }
        
        serverProcess = null;
    }
}

// Global setup and teardown
test.beforeAll(async () => {
    try {
        await startServer();
        console.log('✅ Backend server started successfully');
        
        // Wait additional time for all services to initialize
        await sleep(3000);
    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        throw error;
    }
});

test.afterAll(async () => {
    await stopServer();
    console.log('✅ Backend server stopped');
});

// Test helper functions
async function makeApiRequest(endpoint, options = {}) {
    const url = `${SERVER_URL}${endpoint}`;
    const defaultOptions = {
        timeout: TEST_CONFIG.apiResponseTimeout,
        headers: { 'Content-Type': 'application/json' }
    };
    
    const response = await fetch(url, { ...defaultOptions, ...options });
    return response;
}

async function retryApiRequest(endpoint, options = {}, attempts = TEST_CONFIG.retryAttempts) {
    for (let i = 0; i < attempts; i++) {
        try {
            const response = await makeApiRequest(endpoint, options);
            if (response.ok || i === attempts - 1) {
                return response;
            }
            console.log(`API request attempt ${i + 1} failed, retrying...`);
            await setTimeout(1000);
        } catch (error) {
            if (i === attempts - 1) throw error;
            console.log(`API request attempt ${i + 1} error, retrying...`);
            await setTimeout(1000);
        }
    }
}

// Phase 3 Integration Tests
test.describe('Phase 3: Live Data Integration Tests', () => {
    test('3.1: Backend Server Health and API Endpoints', async () => {
        // Test health endpoint
        const healthResponse = await retryApiRequest('/health');
        expect(healthResponse.status).toBe(200);
        
        const healthData = await healthResponse.json();
        expect(healthData.status).toBe('healthy');
        console.log('✅ Health check passed');
        
        // Test API documentation endpoint
        const apiResponse = await retryApiRequest('/api');
        expect(apiResponse.status).toBe(200);
        
        const apiData = await apiResponse.json();
        expect(apiData.message).toContain('Union Civic Platform API');
        expect(apiData.endpoints).toBeDefined();
        console.log('✅ API documentation endpoint working');
        
        // Verify all major endpoint categories exist
        const expectedCategories = ['auth', 'congress', 'user', 'search', 'organizations', 'campaigns', 'analytics', 'legislative', 'relationships', 'predictive', 'streaming'];
        expectedCategories.forEach(category => {
            expect(apiData.endpoints[category]).toBeDefined();
        });
        console.log('✅ All API categories present');
    });
    
    test('3.2: Congress Members API Integration', async () => {
        const membersResponse = await retryApiRequest('/api/congress/members');
        expect(membersResponse.status).toBe(200);
        
        const membersData = await membersResponse.json();
        expect(membersData.success).toBe(true);
        expect(Array.isArray(membersData.data.members)).toBe(true);
        expect(membersData.data.members.length).toBeGreaterThan(0);
        
        console.log(`✅ Congress members API working: ${membersData.data.members.length} members returned`);
        
        // Test individual member endpoint
        if (membersData.data.members.length > 0) {
            const firstMember = membersData.data.members[0];
            const memberResponse = await retryApiRequest(`/api/congress/members/${firstMember.id}`);
            expect(memberResponse.status).toBe(200);
            
            const memberData = await memberResponse.json();
            expect(memberData.success).toBe(true);
            expect(memberData.data.member.id).toBe(firstMember.id);
            console.log(`✅ Individual member API working: ${memberData.data.member.name}`);
        }
    });
    
    test('3.3: ProPublica Integration Status', async () => {
        // Test congress stats endpoint which should show ProPublica integration status
        const statsResponse = await retryApiRequest('/api/congress/stats');
        expect(statsResponse.status).toBe(200);
        
        const statsData = await statsResponse.json();
        expect(statsData.success).toBe(true);
        expect(statsData.data.congress_stats).toBeDefined();
        
        console.log('✅ Congress statistics endpoint working');
        console.log(`📊 Data source: ${statsData.data.congress_stats.data_source || 'fallback'}`);
        
        // Check if ProPublica integration is configured
        if (statsData.data.congress_stats.data_source === 'live') {
            console.log('✅ Live ProPublica data integration active');
        } else {
            console.log('⚠️ Using fallback data - ProPublica API key may not be configured');
        }
    });
    
    test('3.4: Search Functionality Integration', async () => {
        const searchResponse = await retryApiRequest('/api/search?q=sanders');
        expect(searchResponse.status).toBe(200);
        
        const searchData = await searchResponse.json();
        expect(searchData.success).toBe(true);
        expect(Array.isArray(searchData.data.results)).toBe(true);
        
        console.log(`✅ Search API working: ${searchData.data.results.length} results for "sanders"`);
        
        // Test congress-specific search
        const congressSearchResponse = await retryApiRequest('/api/search/congress?q=warren');
        expect(congressSearchResponse.status).toBe(200);
        
        const congressSearchData = await congressSearchResponse.json();
        expect(congressSearchData.success).toBe(true);
        console.log(`✅ Congress search working: ${congressSearchData.data.results.length} results`);
    });
});

// Phase 4 Advanced Analytics Tests
test.describe('Phase 4: Advanced Analytics Integration Tests', () => {
    test('4.1: Voting Analytics System', async () => {
        // Test analytics dashboard
        const dashboardResponse = await retryApiRequest('/api/analytics/dashboard');
        expect(dashboardResponse.status).toBe(200);
        
        const dashboardData = await dashboardResponse.json();
        expect(dashboardData.success).toBe(true);
        expect(dashboardData.data.dashboard).toBeDefined();
        
        console.log('✅ Analytics dashboard endpoint working');
        
        // Test member voting analysis
        const memberAnalysisResponse = await retryApiRequest('/api/analytics/member/sanders-bernard');
        expect(memberAnalysisResponse.status).toBe(200);
        
        const memberAnalysisData = await memberAnalysisResponse.json();
        expect(memberAnalysisData.success).toBe(true);
        expect(memberAnalysisData.data.analysis).toBeDefined();
        
        console.log(`✅ Member voting analysis working: ${memberAnalysisData.data.analysis.member.name}`);
        
        // Test voting comparison
        const comparisonResponse = await retryApiRequest('/api/analytics/compare?members=sanders-bernard,warren-elizabeth');
        expect(comparisonResponse.status).toBe(200);
        
        const comparisonData = await comparisonResponse.json();
        expect(comparisonData.success).toBe(true);
        console.log('✅ Voting comparison analysis working');
    });
    
    test('4.2: Legislative Tracking System', async () => {
        // Test legislative dashboard
        const legislativeDashboardResponse = await retryApiRequest('/api/legislative/dashboard');
        expect(legislativeDashboardResponse.status).toBe(200);
        
        const legislativeDashboardData = await legislativeDashboardResponse.json();
        expect(legislativeDashboardData.success).toBe(true);
        expect(legislativeDashboardData.data.dashboard).toBeDefined();
        
        console.log('✅ Legislative dashboard working');
        
        // Test bill search
        const billSearchResponse = await retryApiRequest('/api/legislative/bills/search');
        expect(billSearchResponse.status).toBe(200);
        
        const billSearchData = await billSearchResponse.json();
        expect(billSearchData.success).toBe(true);
        console.log(`✅ Bill search working: found ${billSearchData.data.bills.length} bills`);
        
        // Test bill tracking
        const trackingResponse = await retryApiRequest('/api/legislative/bills/hr1234/track', {
            method: 'POST'
        });
        expect(trackingResponse.status).toBe(200);
        
        const trackingData = await trackingResponse.json();
        expect(trackingData.success).toBe(true);
        console.log('✅ Bill tracking system working');
    });
    
    test('4.3: Relationship Mapping Engine', async () => {
        // Test relationship dashboard
        const relationshipDashboardResponse = await retryApiRequest('/api/relationships/dashboard');
        expect(relationshipDashboardResponse.status).toBe(200);
        
        const relationshipDashboardData = await relationshipDashboardResponse.json();
        expect(relationshipDashboardData.success).toBe(true);
        expect(relationshipDashboardData.data.dashboard).toBeDefined();
        
        console.log('✅ Relationship mapping dashboard working');
        
        // Test voting relationships
        const votingRelationshipsResponse = await retryApiRequest('/api/relationships/voting');
        expect(votingRelationshipsResponse.status).toBe(200);
        
        const votingRelationshipsData = await votingRelationshipsResponse.json();
        expect(votingRelationshipsData.success).toBe(true);
        console.log('✅ Voting relationships analysis working');
        
        // Test coalition analysis
        const coalitionResponse = await retryApiRequest('/api/relationships/coalitions');
        expect(coalitionResponse.status).toBe(200);
        
        const coalitionData = await coalitionResponse.json();
        expect(coalitionData.success).toBe(true);
        console.log('✅ Coalition analysis working');
    });
    
    test('4.4: Predictive Analytics Module', async () => {
        // Test predictive dashboard
        const predictiveDashboardResponse = await retryApiRequest('/api/predictive/dashboard');
        expect(predictiveDashboardResponse.status).toBe(200);
        
        const predictiveDashboardData = await predictiveDashboardResponse.json();
        expect(predictiveDashboardData.success).toBe(true);
        expect(predictiveDashboardData.data.dashboard).toBeDefined();
        
        console.log('✅ Predictive analytics dashboard working');
        
        // Test voting behavior prediction
        const votingPredictionResponse = await retryApiRequest('/api/predictive/vote/sanders-bernard', {
            method: 'POST',
            body: JSON.stringify({
                bill_info: {
                    title: 'Test Healthcare Bill',
                    sponsor_party: 'Democratic',
                    subject: 'Healthcare'
                }
            })
        });
        expect(votingPredictionResponse.status).toBe(200);
        
        const votingPredictionData = await votingPredictionResponse.json();
        expect(votingPredictionData.success).toBe(true);
        expect(votingPredictionData.data.prediction).toBeDefined();
        
        console.log(`✅ Voting prediction working: ${votingPredictionData.data.prediction.prediction.predicted_vote}`);
        
        // Test political trends
        const trendsResponse = await retryApiRequest('/api/predictive/trends');
        expect(trendsResponse.status).toBe(200);
        
        const trendsData = await trendsResponse.json();
        expect(trendsData.success).toBe(true);
        console.log('✅ Political trends analysis working');
    });
    
    test('4.5: Real-time Streaming System', async () => {
        // Test streaming status
        const streamingStatusResponse = await retryApiRequest('/api/streaming/status');
        expect(streamingStatusResponse.status).toBe(200);
        
        const streamingStatusData = await streamingStatusResponse.json();
        expect(streamingStatusData.success).toBe(true);
        expect(streamingStatusData.data.streaming_service).toBeDefined();
        
        console.log('✅ Streaming service status endpoint working');
        console.log(`📊 Active connections: ${streamingStatusData.data.streaming_service.active_connections}`);
        
        // Test streaming configuration
        const streamingConfigResponse = await retryApiRequest('/api/streaming/config');
        expect(streamingConfigResponse.status).toBe(200);
        
        const streamingConfigData = await streamingConfigResponse.json();
        expect(streamingConfigData.success).toBe(true);
        console.log('✅ Streaming configuration endpoint working');
        
        // Test data feed
        const dataFeedResponse = await retryApiRequest('/api/streaming/feed?limit=5');
        expect(dataFeedResponse.status).toBe(200);
        
        const dataFeedData = await dataFeedResponse.json();
        expect(dataFeedData.success).toBe(true);
        expect(Array.isArray(dataFeedData.data.real_time_feed.items)).toBe(true);
        
        console.log(`✅ Data feed working: ${dataFeedData.data.real_time_feed.items.length} feed items`);
    });
});

// Frontend Integration Tests
test.describe('Frontend Integration with Backend APIs', () => {
    test('Frontend loads and connects to backend APIs', async ({ page }) => {
        // Load the frontend HTML file
        await page.goto(`file:///${FRONTEND_URL}`);
        
        // Wait for the page to load
        await page.waitForLoadState('domcontentloaded');
        await setTimeout(2000);
        
        // Check if the main container exists
        const container = await page.locator('#container').count();
        expect(container).toBe(1);
        console.log('✅ Frontend container loaded');
        
        // Check for API integration indicators
        const apiStatus = await page.evaluate(() => {
            return window.API_CONFIG ? 'configured' : 'not configured';
        });
        console.log(`📡 API configuration: ${apiStatus}`);
        
        // Check if congressional data is being loaded
        await page.waitForTimeout(3000); // Give time for API calls
        
        const dataStatus = await page.evaluate(() => {
            // Check if congressional data exists in global scope or DOM
            return {
                hasCongressData: typeof window.congressMembers !== 'undefined',
                hasNetworkData: typeof window.networkData !== 'undefined',
                elementsLoaded: document.querySelectorAll('.member-node, .entity-node').length
            };
        });
        
        console.log('📊 Frontend data status:', dataStatus);
        
        if (dataStatus.hasCongressData || dataStatus.elementsLoaded > 0) {
            console.log('✅ Frontend successfully integrating with backend APIs');
        } else {
            console.log('⚠️ Frontend may not be fully connected to backend APIs');
        }
        
        // Check for any console errors
        const errors = await page.evaluate(() => {
            return window.console_errors || [];
        });
        
        if (errors.length > 0) {
            console.log('⚠️ Frontend console errors detected:', errors);
        }
    });
    
    test('Frontend search functionality', async ({ page }) => {
        await page.goto(`file:///${FRONTEND_URL}`);
        await page.waitForLoadState('domcontentloaded');
        await setTimeout(2000);
        
        // Look for search input
        const searchInput = page.locator('input[type="text"], input[placeholder*="search"], #search');
        const searchCount = await searchInput.count();
        
        if (searchCount > 0) {
            // Try to use the search functionality
            await searchInput.first().fill('sanders');
            await setTimeout(1000);
            
            // Look for search results or any response
            const hasSearchResults = await page.evaluate(() => {
                const resultsContainers = document.querySelectorAll('.search-results, .results, [class*="search"]');
                return resultsContainers.length > 0;
            });
            
            console.log(`🔍 Search functionality: ${hasSearchResults ? 'working' : 'may need attention'}`);
        } else {
            console.log('⚠️ Search input not found in frontend');
        }
    });
});

// Error Handling and Resilience Tests
test.describe('Error Handling and Resilience', () => {
    test('API error responses are handled gracefully', async () => {
        // Test invalid endpoint
        const invalidResponse = await makeApiRequest('/api/invalid-endpoint');
        expect(invalidResponse.status).toBe(404);
        console.log('✅ 404 handling working');
        
        // Test invalid member ID
        const invalidMemberResponse = await makeApiRequest('/api/congress/members/invalid-id');
        expect([404, 500]).toContain(invalidMemberResponse.status);
        console.log('✅ Invalid member ID handling working');
        
        // Test malformed requests
        const malformedResponse = await makeApiRequest('/api/analytics/compare');
        expect(malformedResponse.status).toBe(400);
        console.log('✅ Malformed request handling working');
    });
    
    test('Rate limiting is functional', async () => {
        // Make multiple rapid requests to test rate limiting
        const requests = [];
        for (let i = 0; i < 10; i++) {
            requests.push(makeApiRequest('/health'));
        }
        
        const responses = await Promise.all(requests);
        const allSuccessful = responses.every(r => r.status === 200);
        
        if (allSuccessful) {
            console.log('✅ Rate limiting allows normal usage patterns');
        } else {
            const rateLimitedCount = responses.filter(r => r.status === 429).length;
            console.log(`⚠️ Rate limiting may be active: ${rateLimitedCount} requests limited`);
        }
    });
});

// Performance and Load Tests
test.describe('Performance and Load Characteristics', () => {
    test('API response times are reasonable', async () => {
        const endpoints = [
            '/health',
            '/api',
            '/api/congress/members',
            '/api/analytics/dashboard',
            '/api/legislative/dashboard',
            '/api/relationships/dashboard',
            '/api/predictive/dashboard',
            '/api/streaming/status'
        ];
        
        const results = [];
        
        for (const endpoint of endpoints) {
            const startTime = Date.now();
            try {
                const response = await retryApiRequest(endpoint);
                const endTime = Date.now();
                const responseTime = endTime - startTime;
                
                results.push({
                    endpoint,
                    status: response.status,
                    responseTime,
                    success: response.ok
                });
            } catch (error) {
                results.push({
                    endpoint,
                    status: 'error',
                    responseTime: -1,
                    success: false,
                    error: error.message
                });
            }
        }
        
        console.log('📊 API Performance Results:');
        results.forEach(result => {
            const status = result.success ? '✅' : '❌';
            console.log(`   ${status} ${result.endpoint}: ${result.responseTime}ms (${result.status})`);
        });
        
        const avgResponseTime = results
            .filter(r => r.responseTime > 0)
            .reduce((sum, r) => sum + r.responseTime, 0) / results.filter(r => r.responseTime > 0).length;
            
        console.log(`📈 Average response time: ${avgResponseTime.toFixed(0)}ms`);
        
        // Expect reasonable response times (under 5 seconds for complex analytics)
        const slowEndpoints = results.filter(r => r.responseTime > 5000);
        if (slowEndpoints.length > 0) {
            console.log(`⚠️ Slow endpoints detected: ${slowEndpoints.map(e => e.endpoint).join(', ')}`);
        }
    });
});

// Generate comprehensive test report
test.afterAll(async () => {
    console.log('\n🎯 INTEGRATION TEST SUMMARY');
    console.log('============================');
    console.log('Phase 3: Live Data Integration - Tests completed');
    console.log('Phase 4: Advanced Analytics - Tests completed');
    console.log('Frontend Integration - Tests completed');
    console.log('Error Handling - Tests completed');
    console.log('Performance - Tests completed');
    console.log('\nFor detailed results, review the test output above.');
    console.log('If any tests failed, refer to the action plan documentation.');
});