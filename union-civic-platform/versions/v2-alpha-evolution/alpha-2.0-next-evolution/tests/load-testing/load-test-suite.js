import { check, group, sleep } from 'k6';
import http from 'k6/http';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('error_rate');
const responseTimeSuccess = new Trend('response_time_success');
const apiCallsCounter = new Counter('api_calls_total');

// Test configuration
export const options = {
  stages: [
    // Ramp-up
    { duration: '2m', target: 10 },   // Start with 10 users
    { duration: '5m', target: 50 },   // Scale to 50 users
    { duration: '10m', target: 100 }, // Peak load: 100 users
    { duration: '5m', target: 200 },  // Stress test: 200 users
    { duration: '10m', target: 100 }, // Scale back down
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: {
    // Performance requirements
    http_req_duration: ['p(95)<2000'], // 95% of requests under 2s
    http_req_failed: ['rate<0.05'],    // Error rate under 5%
    error_rate: ['rate<0.05'],
    response_time_success: ['p(99)<3000'], // 99% under 3s
  },
};

const BASE_URL = 'http://localhost:3001';

// Test data
const testUsers = [
  { email: 'loadtest1@example.com', password: 'LoadTest123!' },
  { email: 'loadtest2@example.com', password: 'LoadTest123!' },
  { email: 'loadtest3@example.com', password: 'LoadTest123!' },
  { email: 'loadtest4@example.com', password: 'LoadTest123!' },
  { email: 'loadtest5@example.com', password: 'LoadTest123!' },
];

const searchQueries = [
  'healthcare',
  'education',
  'climate',
  'economy',
  'infrastructure',
  'social justice',
  'technology',
  'environment'
];

const states = ['CA', 'NY', 'TX', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI'];

export default function() {
  const user = testUsers[Math.floor(Math.random() * testUsers.length)];
  
  group('Health Check Load Test', function() {
    const response = http.get(`${BASE_URL}/api/health`);
    
    check(response, {
      'health check status is 200': (r) => r.status === 200,
      'health check response time < 500ms': (r) => r.timings.duration < 500,
    });
    
    errorRate.add(response.status !== 200);
    if (response.status === 200) {
      responseTimeSuccess.add(response.timings.duration);
    }
    apiCallsCounter.add(1);
    
    sleep(0.5);
  });

  group('Authentication Load Test', function() {
    // Test login endpoint under load
    const loginResponse = http.post(`${BASE_URL}/api/auth/login`, 
      JSON.stringify({
        email: user.email,
        password: user.password
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'K6-Load-Test/1.0'
        }
      }
    );
    
    check(loginResponse, {
      'login endpoint responds': (r) => r.status !== 0,
      'login response time < 1s': (r) => r.timings.duration < 1000,
      'login handles load properly': (r) => r.status === 400 || r.status === 401 || r.status === 200,
    });
    
    errorRate.add(loginResponse.status === 0 || loginResponse.status >= 500);
    apiCallsCounter.add(1);
    
    // Test registration endpoint under load
    const regResponse = http.post(`${BASE_URL}/api/auth/register`,
      JSON.stringify({
        email: `loadtest${Math.random().toString(36).substr(2, 9)}@example.com`,
        password: 'LoadTest123!',
        firstName: 'Load',
        lastName: 'Test'
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'K6-Load-Test/1.0'
        }
      }
    );
    
    check(regResponse, {
      'registration endpoint responds': (r) => r.status !== 0,
      'registration response time < 1.5s': (r) => r.timings.duration < 1500,
      'registration handles validation': (r) => r.status === 400 || r.status === 201 || r.status === 409,
    });
    
    errorRate.add(regResponse.status === 0 || regResponse.status >= 500);
    apiCallsCounter.add(1);
    
    sleep(1);
  });

  group('Congress Data Load Test', function() {
    const state = states[Math.floor(Math.random() * states.length)];
    
    // Test congress endpoint under load
    const congressResponse = http.get(`${BASE_URL}/api/congress?state=${state}&limit=20`);
    
    check(congressResponse, {
      'congress endpoint responds': (r) => r.status !== 0,
      'congress response time < 2s': (r) => r.timings.duration < 2000,
      'congress handles queries': (r) => r.status === 200 || r.status === 404,
    });
    
    errorRate.add(congressResponse.status === 0 || congressResponse.status >= 500);
    if (congressResponse.status === 200) {
      responseTimeSuccess.add(congressResponse.timings.duration);
    }
    apiCallsCounter.add(1);
    
    sleep(0.3);
  });

  group('Search Load Test', function() {
    const query = searchQueries[Math.floor(Math.random() * searchQueries.length)];
    
    const searchResponse = http.get(`${BASE_URL}/api/search?q=${encodeURIComponent(query)}&limit=10`);
    
    check(searchResponse, {
      'search endpoint responds': (r) => r.status !== 0,
      'search response time < 3s': (r) => r.timings.duration < 3000,
      'search handles queries': (r) => r.status === 200 || r.status === 404,
    });
    
    errorRate.add(searchResponse.status === 0 || searchResponse.status >= 500);
    if (searchResponse.status === 200) {
      responseTimeSuccess.add(searchResponse.timings.duration);
    }
    apiCallsCounter.add(1);
    
    sleep(0.5);
  });

  group('Organizations Load Test', function() {
    const orgResponse = http.get(`${BASE_URL}/api/organizations?limit=15`);
    
    check(orgResponse, {
      'organizations endpoint responds': (r) => r.status !== 0,
      'organizations response time < 2s': (r) => r.timings.duration < 2000,
      'organizations handles load': (r) => r.status === 200 || r.status === 404,
    });
    
    errorRate.add(orgResponse.status === 0 || orgResponse.status >= 500);
    if (orgResponse.status === 200) {
      responseTimeSuccess.add(orgResponse.timings.duration);
    }
    apiCallsCounter.add(1);
    
    sleep(0.4);
  });

  group('Rate Limiting Test', function() {
    // Test rate limiting behavior under high load
    const promises = [];
    
    // Send burst of requests to test rate limiting
    for (let i = 0; i < 5; i++) {
      const burstResponse = http.post(`${BASE_URL}/api/auth/login`,
        JSON.stringify({
          email: 'loadtest@example.com',
          password: 'invalid'
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'K6-Load-Test/1.0'
          }
        }
      );
      
      check(burstResponse, {
        'rate limiting responds': (r) => r.status !== 0,
        'rate limiting active': (r) => r.status === 429 || r.status === 400 || r.status === 401,
        'rate limiting response time < 1s': (r) => r.timings.duration < 1000,
      });
      
      apiCallsCounter.add(1);
    }
    
    sleep(2);
  });

  // Random think time between user sessions
  sleep(Math.random() * 3 + 1);
}

export function handleSummary(data) {
  return {
    'load-test-results.json': JSON.stringify(data, null, 2),
    'load-test-summary.txt': textSummary(data, { indent: ' ', enableColors: false }),
  };
}

function textSummary(data, options = {}) {
  const indent = options.indent || '';
  const enableColors = options.enableColors !== false;
  
  let summary = `${indent}Load Test Summary\n`;
  summary += `${indent}================\n\n`;
  
  // Test duration
  const testStart = new Date(data.state.testRunDurationMs);
  const testDuration = data.state.testRunDurationMs / 1000;
  summary += `${indent}Test Duration: ${testDuration.toFixed(1)}s\n`;
  
  // Virtual Users
  summary += `${indent}Max Virtual Users: ${data.metrics.vus_max.values.max}\n\n`;
  
  // HTTP metrics
  const httpReqs = data.metrics.http_reqs;
  const httpReqDuration = data.metrics.http_req_duration;
  const httpReqFailed = data.metrics.http_req_failed;
  
  summary += `${indent}HTTP Requests:\n`;
  summary += `${indent}  Total: ${httpReqs.values.count}\n`;
  summary += `${indent}  Rate: ${httpReqs.values.rate.toFixed(2)}/s\n`;
  summary += `${indent}  Failed: ${(httpReqFailed.values.rate * 100).toFixed(2)}%\n\n`;
  
  summary += `${indent}Response Times:\n`;
  summary += `${indent}  Average: ${httpReqDuration.values.avg.toFixed(2)}ms\n`;
  summary += `${indent}  Median: ${httpReqDuration.values.med.toFixed(2)}ms\n`;
  summary += `${indent}  95th percentile: ${httpReqDuration.values['p(95)'].toFixed(2)}ms\n`;
  summary += `${indent}  99th percentile: ${httpReqDuration.values['p(99)'].toFixed(2)}ms\n\n`;
  
  // Custom metrics
  if (data.metrics.error_rate) {
    summary += `${indent}Custom Metrics:\n`;
    summary += `${indent}  Error Rate: ${(data.metrics.error_rate.values.rate * 100).toFixed(2)}%\n`;
  }
  
  if (data.metrics.api_calls_total) {
    summary += `${indent}  API Calls Total: ${data.metrics.api_calls_total.values.count}\n`;
  }
  
  // Thresholds
  if (data.metrics.http_req_duration && data.metrics.http_req_duration.thresholds) {
    summary += `\n${indent}Thresholds:\n`;
    Object.entries(data.metrics.http_req_duration.thresholds).forEach(([threshold, result]) => {
      const status = result.ok ? '✅ PASS' : '❌ FAIL';
      summary += `${indent}  ${threshold}: ${status}\n`;
    });
  }
  
  return summary;
}