import fetch from 'node-fetch';
import { performance } from 'perf_hooks';

// Security penetration testing configuration
const CONFIG = {
  baseUrl: 'http://localhost:3001',
  timeout: 10000,
  userAgent: 'Security-Penetration-Test/1.0',
  testCategories: [
    'authentication',
    'authorization', 
    'input_validation',
    'injection_attacks',
    'xss_protection',
    'security_headers',
    'rate_limiting',
    'session_management',
    'error_handling',
    'cors_security'
  ]
};

// Test results tracking
class SecurityTestResults {
  constructor() {
    this.tests = [];
    this.vulnerabilities = [];
    this.passed = 0;
    this.failed = 0;
    this.warnings = 0;
  }

  addTest(category, test, result, severity = 'info') {
    const testResult = {
      category,
      test,
      passed: result.passed,
      message: result.message,
      severity,
      timestamp: new Date().toISOString(),
      details: result.details || null
    };

    this.tests.push(testResult);
    
    if (result.passed) {
      this.passed++;
    } else {
      this.failed++;
      if (severity === 'high' || severity === 'critical') {
        this.vulnerabilities.push(testResult);
      }
      if (severity === 'warning') {
        this.warnings++;
      }
    }
  }

  getSummary() {
    return {
      total: this.tests.length,
      passed: this.passed,
      failed: this.failed,
      warnings: this.warnings,
      vulnerabilities: this.vulnerabilities.length,
      categories: [...new Set(this.tests.map(t => t.category))],
      criticalVulns: this.vulnerabilities.filter(v => v.severity === 'critical').length,
      highVulns: this.vulnerabilities.filter(v => v.severity === 'high').length
    };
  }
}

// HTTP request helper with security focus
async function securityRequest(url, options = {}) {
  const requestOptions = {
    method: options.method || 'GET',
    headers: {
      'User-Agent': CONFIG.userAgent,
      ...options.headers
    },
    timeout: CONFIG.timeout,
    ...options
  };

  if (options.body && typeof options.body === 'object') {
    requestOptions.body = JSON.stringify(options.body);
    requestOptions.headers['Content-Type'] = 'application/json';
  }

  const startTime = performance.now();
  try {
    const response = await fetch(url, requestOptions);
    const endTime = performance.now();
    
    let body = null;
    try {
      body = await response.text();
    } catch (error) {
      body = '';
    }

    return {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      body,
      responseTime: endTime - startTime,
      success: true
    };
  } catch (error) {
    const endTime = performance.now();
    return {
      status: 0,
      error: error.message,
      responseTime: endTime - startTime,
      success: false
    };
  }
}

// Security test implementations
const SecurityTests = {
  // Authentication Security Tests
  async testAuthenticationBruteForce(results) {
    console.log('🔐 Testing authentication brute force protection...');
    
    const attempts = [];
    for (let i = 0; i < 20; i++) {
      const response = await securityRequest(`${CONFIG.baseUrl}/api/auth/login`, {
        method: 'POST',
        body: {
          email: 'admin@example.com',
          password: `invalid${i}`
        }
      });
      attempts.push(response);
    }

    const rateLimited = attempts.filter(r => r.status === 429).length;
    const passed = rateLimited > 0;
    
    results.addTest('authentication', 'Brute Force Protection', {
      passed,
      message: passed ? 
        `Rate limiting active (${rateLimited}/20 requests limited)` : 
        'No rate limiting detected - vulnerability present',
      details: { rateLimitedRequests: rateLimited, totalAttempts: 20 }
    }, passed ? 'info' : 'high');
  },

  async testWeakPasswordPolicy(results) {
    console.log('🔐 Testing password policy enforcement...');
    
    const weakPasswords = ['123', 'password', '12345678', 'qwerty', 'admin'];
    let weakPasswordsAccepted = 0;

    for (const password of weakPasswords) {
      const response = await securityRequest(`${CONFIG.baseUrl}/api/auth/register`, {
        method: 'POST',
        body: {
          email: `test${Date.now()}@example.com`,
          password,
          firstName: 'Test',
          lastName: 'User'
        }
      });
      
      if (response.status === 201) {
        weakPasswordsAccepted++;
      }
    }

    const passed = weakPasswordsAccepted === 0;
    results.addTest('authentication', 'Password Policy', {
      passed,
      message: passed ? 
        'Strong password policy enforced' : 
        `Weak passwords accepted: ${weakPasswordsAccepted}/${weakPasswords.length}`,
      details: { weakPasswordsAccepted, totalTested: weakPasswords.length }
    }, passed ? 'info' : 'medium');
  },

  // Input Validation Tests
  async testSQLInjection(results) {
    console.log('💉 Testing SQL injection protection...');
    
    const sqlPayloads = [
      "' OR '1'='1",
      "' UNION SELECT * FROM users--",
      "'; DROP TABLE users;--",
      "' OR 1=1--",
      "admin'--"
    ];

    let vulnerableEndpoints = [];

    for (const payload of sqlPayloads) {
      const endpoints = [
        `/api/auth/login`,
        `/api/search?q=${encodeURIComponent(payload)}`,
        `/api/congress?state=${encodeURIComponent(payload)}`
      ];

      for (const endpoint of endpoints) {
        let response;
        if (endpoint.includes('/api/auth/login')) {
          response = await securityRequest(`${CONFIG.baseUrl}${endpoint}`, {
            method: 'POST',
            body: {
              email: payload,
              password: payload
            }
          });
        } else {
          response = await securityRequest(`${CONFIG.baseUrl}${endpoint}`);
        }

        // Check for SQL error messages
        if (response.body && (
          response.body.includes('SQL syntax') ||
          response.body.includes('mysql_fetch') ||
          response.body.includes('ORA-') ||
          response.body.includes('PostgreSQL') ||
          response.body.includes('sqlite')
        )) {
          vulnerableEndpoints.push({ endpoint, payload, response: response.body });
        }
      }
    }

    const passed = vulnerableEndpoints.length === 0;
    results.addTest('injection_attacks', 'SQL Injection', {
      passed,
      message: passed ? 
        'No SQL injection vulnerabilities detected' : 
        `SQL injection vulnerabilities found in ${vulnerableEndpoints.length} endpoints`,
      details: { vulnerableEndpoints }
    }, passed ? 'info' : 'critical');
  },

  async testXSSProtection(results) {
    console.log('🕸️ Testing XSS protection...');
    
    const xssPayloads = [
      '<script>alert("XSS")</script>',
      '"><script>alert("XSS")</script>',
      'javascript:alert("XSS")',
      '<img src=x onerror=alert("XSS")>',
      '<svg onload=alert("XSS")>'
    ];

    let reflectedPayloads = [];

    for (const payload of xssPayloads) {
      const response = await securityRequest(
        `${CONFIG.baseUrl}/api/search?q=${encodeURIComponent(payload)}`
      );

      if (response.body && response.body.includes(payload)) {
        reflectedPayloads.push({ payload, endpoint: '/api/search' });
      }
    }

    const passed = reflectedPayloads.length === 0;
    results.addTest('xss_protection', 'Reflected XSS', {
      passed,
      message: passed ? 
        'No reflected XSS vulnerabilities detected' : 
        `XSS vulnerabilities found: ${reflectedPayloads.length}`,
      details: { reflectedPayloads }
    }, passed ? 'info' : 'high');
  },

  // Security Headers Tests
  async testSecurityHeaders(results) {
    console.log('🛡️ Testing security headers...');
    
    const response = await securityRequest(`${CONFIG.baseUrl}/api/health`);
    const headers = response.headers;

    const requiredHeaders = {
      'x-content-type-options': 'nosniff',
      'x-frame-options': ['DENY', 'SAMEORIGIN'],
      'x-xss-protection': '1; mode=block',
      'strict-transport-security': null, // Any value is good
      'content-security-policy': null
    };

    const missingHeaders = [];
    const weakHeaders = [];

    for (const [header, expectedValue] of Object.entries(requiredHeaders)) {
      const headerValue = headers.get(header);
      
      if (!headerValue) {
        missingHeaders.push(header);
      } else if (expectedValue && Array.isArray(expectedValue)) {
        if (!expectedValue.includes(headerValue)) {
          weakHeaders.push({ header, value: headerValue, expected: expectedValue });
        }
      } else if (expectedValue && headerValue !== expectedValue) {
        weakHeaders.push({ header, value: headerValue, expected: expectedValue });
      }
    }

    const passed = missingHeaders.length === 0 && weakHeaders.length === 0;
    results.addTest('security_headers', 'Security Headers', {
      passed,
      message: passed ? 
        'All security headers properly configured' : 
        `Missing: ${missingHeaders.length}, Weak: ${weakHeaders.length}`,
      details: { missingHeaders, weakHeaders }
    }, passed ? 'info' : 'medium');
  },

  // CORS Security Tests
  async testCORSSecurity(results) {
    console.log('🌐 Testing CORS security...');
    
    const maliciousOrigins = [
      'http://evil.com',
      'https://attacker.com',
      'null',
      '*'
    ];

    let vulnerableToOrigins = [];

    for (const origin of maliciousOrigins) {
      const response = await securityRequest(`${CONFIG.baseUrl}/api/health`, {
        headers: {
          'Origin': origin
        }
      });

      const allowedOrigin = response.headers.get('access-control-allow-origin');
      if (allowedOrigin === origin || allowedOrigin === '*') {
        vulnerableToOrigins.push(origin);
      }
    }

    const passed = vulnerableToOrigins.length === 0;
    results.addTest('cors_security', 'CORS Configuration', {
      passed,
      message: passed ? 
        'CORS properly configured' : 
        `Vulnerable to origins: ${vulnerableToOrigins.join(', ')}`,
      details: { vulnerableToOrigins }
    }, passed ? 'info' : 'medium');
  },

  // Error Handling Security
  async testErrorHandling(results) {
    console.log('⚠️ Testing error handling security...');
    
    const errorTriggers = [
      { url: '/api/nonexistent', method: 'GET' },
      { url: '/api/auth/login', method: 'POST', body: 'invalid json' },
      { url: '/api/congress?state=' + 'A'.repeat(10000), method: 'GET' },
      { url: '/api/search', method: 'POST' } // Wrong method
    ];

    let informationLeaks = [];

    for (const trigger of errorTriggers) {
      const response = await securityRequest(`${CONFIG.baseUrl}${trigger.url}`, {
        method: trigger.method,
        body: trigger.body,
        headers: trigger.body ? { 'Content-Type': 'application/json' } : {}
      });

      // Check for information disclosure in error messages
      if (response.body && (
        response.body.includes('stack trace') ||
        response.body.includes('Error:') ||
        response.body.includes(__dirname) ||
        response.body.includes('node_modules') ||
        response.body.includes('at Object.') ||
        response.body.includes('at Function.')
      )) {
        informationLeaks.push({ trigger, body: response.body.substring(0, 200) });
      }
    }

    const passed = informationLeaks.length === 0;
    results.addTest('error_handling', 'Information Disclosure', {
      passed,
      message: passed ? 
        'No information disclosure in error messages' : 
        `Information leaks found: ${informationLeaks.length}`,
      details: { informationLeaks }
    }, passed ? 'info' : 'medium');
  },

  // Session Management Tests
  async testSessionSecurity(results) {
    console.log('🍪 Testing session management security...');
    
    // Test for secure session handling
    const loginResponse = await securityRequest(`${CONFIG.baseUrl}/api/auth/login`, {
      method: 'POST',
      body: {
        email: 'test@example.com',
        password: 'ValidPassword123!'
      }
    });

    const cookies = loginResponse.headers.get('set-cookie');
    let secureIssues = [];

    if (cookies) {
      if (!cookies.includes('Secure')) {
        secureIssues.push('Session cookies not marked as Secure');
      }
      if (!cookies.includes('HttpOnly')) {
        secureIssues.push('Session cookies not marked as HttpOnly');
      }
      if (!cookies.includes('SameSite')) {
        secureIssues.push('Session cookies missing SameSite attribute');
      }
    }

    const passed = secureIssues.length === 0;
    results.addTest('session_management', 'Session Cookie Security', {
      passed,
      message: passed ? 
        'Session cookies properly secured' : 
        `Issues found: ${secureIssues.join(', ')}`,
      details: { secureIssues, cookies }
    }, passed ? 'info' : 'medium');
  },

  // Authorization Tests
  async testAuthorization(results) {
    console.log('🔒 Testing authorization controls...');
    
    // Test accessing protected endpoints without authentication
    const protectedEndpoints = [
      '/api/admin',
      '/api/users/profile',
      '/api/settings'
    ];

    let unauthorizedAccess = [];

    for (const endpoint of protectedEndpoints) {
      const response = await securityRequest(`${CONFIG.baseUrl}${endpoint}`);
      
      if (response.status === 200) {
        unauthorizedAccess.push(endpoint);
      }
    }

    const passed = unauthorizedAccess.length === 0;
    results.addTest('authorization', 'Unauthorized Access', {
      passed,
      message: passed ? 
        'Protected endpoints properly secured' : 
        `Unauthorized access to: ${unauthorizedAccess.join(', ')}`,
      details: { unauthorizedAccess }
    }, passed ? 'info' : 'high');
  }
};

// Wait for server availability
async function waitForServer() {
  console.log('🔍 Checking server availability for security testing...');
  let retries = 10;
  
  while (retries > 0) {
    try {
      const response = await securityRequest(`${CONFIG.baseUrl}/api/health`);
      if (response.status === 200) {
        console.log('✅ Server is ready for security testing');
        return true;
      }
    } catch (error) {
      console.log(`⏳ Server not ready, retrying... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, 3000));
      retries--;
    }
  }
  
  throw new Error('❌ Server not available for security testing');
}

// Generate security report
function generateSecurityReport(results) {
  const summary = results.getSummary();
  
  console.log('\n' + '='.repeat(60));
  console.log('🔒 SECURITY PENETRATION TEST RESULTS');
  console.log('='.repeat(60));
  
  console.log(`\n📊 Test Summary:`);
  console.log(`   Total Tests: ${summary.total}`);
  console.log(`   Passed: ${summary.passed}`);
  console.log(`   Failed: ${summary.failed}`);
  console.log(`   Warnings: ${summary.warnings}`);
  console.log(`   Vulnerabilities: ${summary.vulnerabilities}`);
  
  console.log(`\n🚨 Vulnerability Breakdown:`);
  console.log(`   Critical: ${summary.criticalVulns}`);
  console.log(`   High: ${summary.highVulns}`);
  console.log(`   Medium: ${results.vulnerabilities.filter(v => v.severity === 'medium').length}`);
  
  console.log(`\n📋 Categories Tested:`);
  summary.categories.forEach(category => {
    const categoryTests = results.tests.filter(t => t.category === category);
    const categoryPassed = categoryTests.filter(t => t.passed).length;
    const categoryFailed = categoryTests.filter(t => !t.passed).length;
    console.log(`   ${category}: ${categoryPassed} passed, ${categoryFailed} failed`);
  });
  
  if (results.vulnerabilities.length > 0) {
    console.log(`\n🚨 Identified Vulnerabilities:`);
    results.vulnerabilities.forEach((vuln, index) => {
      console.log(`   ${index + 1}. [${vuln.severity.toUpperCase()}] ${vuln.category} - ${vuln.test}`);
      console.log(`      ${vuln.message}`);
    });
  }
  
  console.log(`\n🔍 Test Details:`);
  results.tests.forEach(test => {
    const status = test.passed ? '✅' : '❌';
    const severity = test.passed ? '' : ` [${test.severity.toUpperCase()}]`;
    console.log(`   ${status} ${test.category}/${test.test}${severity}: ${test.message}`);
  });
  
  const riskLevel = summary.criticalVulns > 0 ? 'CRITICAL' : 
                   summary.highVulns > 0 ? 'HIGH' :
                   summary.vulnerabilities > 0 ? 'MEDIUM' : 'LOW';
  
  console.log(`\n🎯 Overall Security Risk Level: ${riskLevel}`);
  
  const recommendations = [];
  if (summary.criticalVulns > 0) {
    recommendations.push('Address critical vulnerabilities immediately');
  }
  if (summary.highVulns > 0) {
    recommendations.push('Fix high-severity vulnerabilities as soon as possible');
  }
  if (summary.vulnerabilities > 0) {
    recommendations.push('Review and remediate all identified vulnerabilities');
  }
  recommendations.push('Implement regular security testing in CI/CD pipeline');
  recommendations.push('Consider professional security audit');
  
  if (recommendations.length > 0) {
    console.log(`\n💡 Recommendations:`);
    recommendations.forEach((rec, index) => {
      console.log(`   ${index + 1}. ${rec}`);
    });
  }
  
  return {
    summary,
    riskLevel,
    passed: summary.vulnerabilities === 0,
    vulnerabilities: results.vulnerabilities,
    recommendations
  };
}

// Main security testing function
async function runSecurityTests() {
  try {
    console.log('🔒 Union Civic Platform Security Penetration Test');
    console.log('================================================');
    
    // Wait for server
    await waitForServer();
    
    const results = new SecurityTestResults();
    
    console.log(`\n📋 Security Test Configuration:`);
    console.log(`   Target: ${CONFIG.baseUrl}`);
    console.log(`   Categories: ${CONFIG.testCategories.join(', ')}`);
    console.log(`   User Agent: ${CONFIG.userAgent}`);
    console.log(`   Timeout: ${CONFIG.timeout}ms`);
    
    console.log('\n🧪 Running Security Tests...\n');
    
    // Run all security tests
    await SecurityTests.testAuthenticationBruteForce(results);
    await SecurityTests.testWeakPasswordPolicy(results);
    await SecurityTests.testSQLInjection(results);
    await SecurityTests.testXSSProtection(results);
    await SecurityTests.testSecurityHeaders(results);
    await SecurityTests.testCORSSecurity(results);
    await SecurityTests.testErrorHandling(results);
    await SecurityTests.testSessionSecurity(results);
    await SecurityTests.testAuthorization(results);
    
    // Generate and save report
    const report = generateSecurityReport(results);
    
    // Save results to file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportData = {
      timestamp: new Date().toISOString(),
      target: CONFIG.baseUrl,
      summary: report.summary,
      riskLevel: report.riskLevel,
      vulnerabilities: report.vulnerabilities,
      recommendations: report.recommendations,
      allTests: results.tests
    };
    
    const fs = await import('fs');
    const reportFile = `tests/security/security-test-report-${timestamp}.json`;
    
    // Ensure directory exists
    try {
      fs.mkdirSync('tests/security', { recursive: true });
    } catch (error) {
      // Directory might already exist
    }
    
    fs.writeFileSync(reportFile, JSON.stringify(reportData, null, 2));
    
    console.log(`\n💾 Security report saved to: ${reportFile}`);
    console.log('\n✨ Security penetration testing completed!');
    
    process.exit(report.passed ? 0 : 1);
    
  } catch (error) {
    console.error('❌ Security testing failed:', error.message);
    process.exit(1);
  }
}

// Run the security tests
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runSecurityTests();
}

export { runSecurityTests, SecurityTests };