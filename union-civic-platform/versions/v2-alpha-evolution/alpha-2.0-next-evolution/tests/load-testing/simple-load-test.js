import fetch from 'node-fetch';
import { performance } from 'perf_hooks';

// Load test configuration
const CONFIG = {
  baseUrl: 'http://localhost:3001',
  scenarios: [
    { name: 'warmup', duration: 30000, concurrency: 5 },
    { name: 'ramp-up', duration: 60000, concurrency: 15 },
    { name: 'peak-load', duration: 120000, concurrency: 25 },
    { name: 'stress-test', duration: 60000, concurrency: 40 },
    { name: 'cool-down', duration: 30000, concurrency: 10 }
  ],
  endpoints: [
    { path: '/api/health', method: 'GET', weight: 30 },
    { path: '/api/congress', method: 'GET', weight: 20 },
    { path: '/api/search?q=healthcare', method: 'GET', weight: 15 },
    { path: '/api/organizations', method: 'GET', weight: 10 },
    { path: '/api/auth/login', method: 'POST', weight: 15, body: { email: 'test@test.com', password: 'invalid' } },
    { path: '/api/auth/register', method: 'POST', weight: 10, body: { email: 'loadtest@example.com', password: 'Test123!', firstName: 'Load', lastName: 'Test' } }
  ],
  thresholds: {
    errorRate: 0.05,        // 5% error rate threshold
    avgResponseTime: 2000,  // 2 second average response time
    p95ResponseTime: 5000   // 5 second 95th percentile
  }
};

// Test statistics
class LoadTestStats {
  constructor() {
    this.requests = 0;
    this.errors = 0;
    this.responseTimes = [];
    this.statusCodes = {};
    this.startTime = performance.now();
    this.scenarioStats = {};
  }

  recordRequest(responseTime, statusCode, scenario, endpoint) {
    this.requests++;
    this.responseTimes.push(responseTime);
    
    if (!this.statusCodes[statusCode]) {
      this.statusCodes[statusCode] = 0;
    }
    this.statusCodes[statusCode]++;
    
    if (statusCode >= 400) {
      this.errors++;
    }

    if (!this.scenarioStats[scenario]) {
      this.scenarioStats[scenario] = { requests: 0, errors: 0, totalTime: 0 };
    }
    this.scenarioStats[scenario].requests++;
    this.scenarioStats[scenario].totalTime += responseTime;
    if (statusCode >= 400) {
      this.scenarioStats[scenario].errors++;
    }
  }

  getStats() {
    const totalTime = performance.now() - this.startTime;
    const sortedTimes = this.responseTimes.sort((a, b) => a - b);
    
    return {
      duration: totalTime / 1000,
      totalRequests: this.requests,
      totalErrors: this.errors,
      errorRate: this.requests > 0 ? this.errors / this.requests : 0,
      requestsPerSecond: this.requests / (totalTime / 1000),
      responseTime: {
        min: Math.min(...sortedTimes) || 0,
        max: Math.max(...sortedTimes) || 0,
        avg: sortedTimes.reduce((a, b) => a + b, 0) / sortedTimes.length || 0,
        median: sortedTimes[Math.floor(sortedTimes.length / 2)] || 0,
        p95: sortedTimes[Math.floor(sortedTimes.length * 0.95)] || 0,
        p99: sortedTimes[Math.floor(sortedTimes.length * 0.99)] || 0
      },
      statusCodes: this.statusCodes,
      scenarios: this.scenarioStats
    };
  }
}

// HTTP request helper
async function makeRequest(endpoint) {
  const url = `${CONFIG.baseUrl}${endpoint.path}`;
  const options = {
    method: endpoint.method,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Simple-Load-Test/1.0'
    }
  };

  if (endpoint.body) {
    options.body = JSON.stringify(endpoint.body);
  }

  const startTime = performance.now();
  try {
    const response = await fetch(url, options);
    const endTime = performance.now();
    
    return {
      statusCode: response.status,
      responseTime: endTime - startTime,
      success: true
    };
  } catch (error) {
    const endTime = performance.now();
    return {
      statusCode: 0,
      responseTime: endTime - startTime,
      success: false,
      error: error.message
    };
  }
}

// Weighted random endpoint selector
function selectEndpoint() {
  const totalWeight = CONFIG.endpoints.reduce((sum, ep) => sum + ep.weight, 0);
  const random = Math.random() * totalWeight;
  let weightSum = 0;
  
  for (const endpoint of CONFIG.endpoints) {
    weightSum += endpoint.weight;
    if (random <= weightSum) {
      return endpoint;
    }
  }
  
  return CONFIG.endpoints[0];
}

// Virtual user simulation
async function simulateUser(scenarioName, stats, duration) {
  const endTime = performance.now() + duration;
  
  while (performance.now() < endTime) {
    const endpoint = selectEndpoint();
    const result = await makeRequest(endpoint);
    
    stats.recordRequest(
      result.responseTime,
      result.statusCode,
      scenarioName,
      endpoint.path
    );
    
    // Random think time between 100ms and 2s
    const thinkTime = Math.random() * 1900 + 100;
    await new Promise(resolve => setTimeout(resolve, thinkTime));
  }
}

// Run load test scenario
async function runScenario(scenario, stats) {
  console.log(`\n🔄 Starting ${scenario.name} scenario:`);
  console.log(`   Duration: ${scenario.duration / 1000}s`);
  console.log(`   Concurrent Users: ${scenario.concurrency}`);
  
  const startTime = performance.now();
  const promises = [];
  
  // Start virtual users
  for (let i = 0; i < scenario.concurrency; i++) {
    promises.push(simulateUser(scenario.name, stats, scenario.duration));
  }
  
  // Wait for all users to complete
  await Promise.all(promises);
  
  const endTime = performance.now();
  const scenarioStats = stats.scenarioStats[scenario.name];
  
  console.log(`   ✅ Completed in ${((endTime - startTime) / 1000).toFixed(1)}s`);
  console.log(`   📊 Requests: ${scenarioStats.requests}, Errors: ${scenarioStats.errors}`);
  console.log(`   ⚡ Avg Response Time: ${(scenarioStats.totalTime / scenarioStats.requests).toFixed(1)}ms`);
}

// Generate load test report
function generateReport(stats) {
  const data = stats.getStats();
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 LOAD TEST RESULTS SUMMARY');
  console.log('='.repeat(60));
  
  console.log(`\n⏱️  Test Duration: ${data.duration.toFixed(1)}s`);
  console.log(`📈 Total Requests: ${data.totalRequests}`);
  console.log(`❌ Total Errors: ${data.totalErrors}`);
  console.log(`📊 Error Rate: ${(data.errorRate * 100).toFixed(2)}%`);
  console.log(`🚀 Requests/Second: ${data.requestsPerSecond.toFixed(2)}`);
  
  console.log(`\n⚡ Response Time Statistics (ms):`);
  console.log(`   Min: ${data.responseTime.min.toFixed(1)}`);
  console.log(`   Max: ${data.responseTime.max.toFixed(1)}`);
  console.log(`   Average: ${data.responseTime.avg.toFixed(1)}`);
  console.log(`   Median: ${data.responseTime.median.toFixed(1)}`);
  console.log(`   95th percentile: ${data.responseTime.p95.toFixed(1)}`);
  console.log(`   99th percentile: ${data.responseTime.p99.toFixed(1)}`);
  
  console.log(`\n📋 Status Code Distribution:`);
  Object.entries(data.statusCodes)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .forEach(([code, count]) => {
      const percentage = ((count / data.totalRequests) * 100).toFixed(1);
      console.log(`   ${code}: ${count} (${percentage}%)`);
    });
  
  console.log(`\n📊 Scenario Breakdown:`);
  Object.entries(data.scenarios).forEach(([name, scenario]) => {
    const errorRate = scenario.requests > 0 ? (scenario.errors / scenario.requests * 100) : 0;
    const avgTime = scenario.requests > 0 ? (scenario.totalTime / scenario.requests) : 0;
    console.log(`   ${name}: ${scenario.requests} requests, ${errorRate.toFixed(1)}% errors, ${avgTime.toFixed(1)}ms avg`);
  });
  
  // Performance evaluation
  console.log(`\n🎯 Performance Evaluation:`);
  const errorRatePass = data.errorRate <= CONFIG.thresholds.errorRate;
  const avgTimePass = data.responseTime.avg <= CONFIG.thresholds.avgResponseTime;
  const p95TimePass = data.responseTime.p95 <= CONFIG.thresholds.p95ResponseTime;
  
  console.log(`   Error Rate (≤${(CONFIG.thresholds.errorRate * 100).toFixed(1)}%): ${errorRatePass ? '✅ PASS' : '❌ FAIL'} (${(data.errorRate * 100).toFixed(2)}%)`);
  console.log(`   Avg Response Time (≤${CONFIG.thresholds.avgResponseTime}ms): ${avgTimePass ? '✅ PASS' : '❌ FAIL'} (${data.responseTime.avg.toFixed(1)}ms)`);
  console.log(`   95th Percentile (≤${CONFIG.thresholds.p95ResponseTime}ms): ${p95TimePass ? '✅ PASS' : '❌ FAIL'} (${data.responseTime.p95.toFixed(1)}ms)`);
  
  const overallPass = errorRatePass && avgTimePass && p95TimePass;
  console.log(`\n🏆 Overall Result: ${overallPass ? '✅ PASS' : '❌ FAIL'}`);
  
  return {
    summary: data,
    passed: overallPass,
    thresholds: {
      errorRate: errorRatePass,
      avgResponseTime: avgTimePass,
      p95ResponseTime: p95TimePass
    }
  };
}

// Wait for server to be ready
async function waitForServer() {
  console.log('🔍 Checking server availability...');
  let retries = 10;
  
  while (retries > 0) {
    try {
      const response = await fetch(`${CONFIG.baseUrl}/api/health`, {
        timeout: 5000,
        headers: { 'User-Agent': 'Load-Test-Health-Check/1.0' }
      });
      
      if (response.status === 200) {
        console.log('✅ Server is ready for load testing');
        return true;
      }
    } catch (error) {
      console.log(`⏳ Server not ready, retrying... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, 3000));
      retries--;
    }
  }
  
  throw new Error('❌ Server not available for load testing');
}

// Main load test function
async function runLoadTest() {
  try {
    console.log('🧪 Union Civic Platform Load Test');
    console.log('==================================');
    
    // Wait for server
    await waitForServer();
    
    const stats = new LoadTestStats();
    
    console.log(`\n📋 Test Configuration:`);
    console.log(`   Target: ${CONFIG.baseUrl}`);
    console.log(`   Scenarios: ${CONFIG.scenarios.length}`);
    console.log(`   Endpoints: ${CONFIG.endpoints.length}`);
    console.log(`   Total Duration: ${CONFIG.scenarios.reduce((sum, s) => sum + s.duration, 0) / 1000}s`);
    
    // Run all scenarios sequentially
    for (const scenario of CONFIG.scenarios) {
      await runScenario(scenario, stats);
      
      // Brief pause between scenarios
      if (scenario !== CONFIG.scenarios[CONFIG.scenarios.length - 1]) {
        console.log('   ⏸️  Brief pause before next scenario...');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    // Generate and save report
    const report = generateReport(stats);
    
    // Save results to file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportData = {
      timestamp: new Date().toISOString(),
      config: CONFIG,
      results: report.summary,
      passed: report.passed,
      thresholds: report.thresholds
    };
    
    const fs = await import('fs');
    const reportFile = `tests/load-testing/load-test-report-${timestamp}.json`;
    fs.writeFileSync(reportFile, JSON.stringify(reportData, null, 2));
    
    console.log(`\n💾 Report saved to: ${reportFile}`);
    console.log('\n✨ Load test completed!');
    
    process.exit(report.passed ? 0 : 1);
    
  } catch (error) {
    console.error('❌ Load test failed:', error.message);
    process.exit(1);
  }
}

// Run the load test
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runLoadTest();
}

export { runLoadTest, CONFIG };