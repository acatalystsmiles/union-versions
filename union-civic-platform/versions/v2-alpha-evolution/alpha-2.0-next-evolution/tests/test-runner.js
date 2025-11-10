#!/usr/bin/env node

/**
 * Union Civic Platform - Test Runner
 * 
 * Orchestrates comprehensive testing across all aspects of the platform:
 * - Data accuracy validation
 * - Performance and load testing  
 * - Privacy compliance auditing
 * - Educational content verification
 * - Cross-platform compatibility
 */

import { spawn } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class UnionTestRunner {
    constructor() {
        this.testResults = {
            summary: {
                totalTests: 0,
                passed: 0,
                failed: 0,
                skipped: 0,
                duration: 0,
                startTime: null,
                endTime: null
            },
            suites: [],
            failures: [],
            coverage: {
                accuracy: 0,
                performance: 0,
                privacy: 0,
                education: 0,
                attribution: 0,
                compatibility: 0
            }
        };
        
        this.testSuites = [
            {
                name: 'Position Calculation Accuracy',
                script: 'test:accuracy',
                critical: true,
                timeout: 60000,
                description: 'Validates political position calculations match known alignments'
            },
            {
                name: 'API Rate Limiting',
                script: 'test:api',
                critical: true,
                timeout: 30000,
                description: 'Ensures API usage respects rate limits and implements backoff'
            },
            {
                name: 'Load Testing - 10k Users',
                script: 'test:performance',
                critical: true,
                timeout: 180000,
                description: 'Tests platform performance under high concurrent load'
            },
            {
                name: 'Educational Content Accuracy',
                script: 'test:education',
                critical: true,
                timeout: 45000,
                description: 'Validates all educational content for factual accuracy'
            },
            {
                name: 'Privacy Compliance Audit',
                script: 'test:privacy',
                critical: true,
                timeout: 60000,
                description: 'Ensures no PII collection and proper data handling'
            },
            {
                name: 'Data Attribution Verification',
                script: 'test:attribution',
                critical: true,
                timeout: 30000,
                description: 'Verifies proper source attribution and data integrity'
            },
            {
                name: 'Cross-Platform Compatibility',
                script: 'test:compatibility',
                critical: false,
                timeout: 120000,
                description: 'Tests across multiple browsers and device types'
            }
        ];
    }
    
    async runAllTests() {
        console.log('🚀 Starting Union Civic Platform Comprehensive Test Suite');
        console.log('=' .repeat(80));
        
        this.testResults.summary.startTime = new Date();
        
        // Ensure results directory exists
        const resultsDir = join(__dirname, 'results');
        if (!existsSync(resultsDir)) {
            mkdirSync(resultsDir, { recursive: true });
        }
        
        // Run each test suite
        for (const suite of this.testSuites) {
            await this.runTestSuite(suite);
        }
        
        this.testResults.summary.endTime = new Date();
        this.testResults.summary.duration = this.testResults.summary.endTime - this.testResults.summary.startTime;
        
        // Generate comprehensive report
        await this.generateReport();
        
        // Exit with appropriate code
        const hasFailures = this.testResults.summary.failed > 0;
        const hasCriticalFailures = this.testResults.suites.some(s => s.critical && s.status === 'failed');
        
        if (hasCriticalFailures) {
            console.log('❌ Critical test failures detected. Platform not ready for production.');
            process.exit(1);
        } else if (hasFailures) {
            console.log('⚠️  Some non-critical tests failed. Review recommended before production.');
            process.exit(2);
        } else {
            console.log('✅ All tests passed! Platform ready for production deployment.');
            process.exit(0);
        }
    }
    
    async runTestSuite(suite) {
        console.log(`\n📋 Running: ${suite.name}`);
        console.log(`   ${suite.description}`);
        console.log('   ' + '-'.repeat(60));
        
        const startTime = Date.now();
        
        try {
            const result = await this.executeTest(suite);
            const duration = Date.now() - startTime;
            
            const suiteResult = {
                name: suite.name,
                status: result.success ? 'passed' : 'failed',
                duration: duration,
                testsRun: result.tests || 0,
                passed: result.passing || 0,
                failed: result.failures || 0,
                skipped: result.pending || 0,
                critical: suite.critical,
                output: result.output,
                errors: result.errors || []
            };
            
            this.testResults.suites.push(suiteResult);
            this.testResults.summary.totalTests += suiteResult.testsRun;
            this.testResults.summary.passed += suiteResult.passed;
            this.testResults.summary.failed += suiteResult.failed;
            this.testResults.summary.skipped += suiteResult.skipped;
            
            if (result.success) {
                console.log(`   ✅ ${suite.name} completed successfully (${duration}ms)`);
                console.log(`      ${suiteResult.passed} passed, ${suiteResult.failed} failed, ${suiteResult.skipped} skipped`);
            } else {
                console.log(`   ❌ ${suite.name} failed (${duration}ms)`);
                console.log(`      ${suiteResult.passed} passed, ${suiteResult.failed} failed, ${suiteResult.skipped} skipped`);
                if (result.errors && result.errors.length > 0) {
                    console.log('      Errors:');
                    result.errors.slice(0, 3).forEach(error => {
                        console.log(`        - ${error}`);
                    });
                }
            }
            
        } catch (error) {
            console.log(`   💥 ${suite.name} encountered critical error: ${error.message}`);
            
            this.testResults.suites.push({
                name: suite.name,
                status: 'error',
                duration: Date.now() - startTime,
                critical: suite.critical,
                error: error.message
            });
            
            this.testResults.summary.failed += 1;
        }
    }
    
    executeTest(suite) {
        return new Promise((resolve) => {
            const testProcess = spawn('npm', ['run', suite.script], {
                cwd: __dirname,
                stdio: ['pipe', 'pipe', 'pipe']
            });
            
            let stdout = '';
            let stderr = '';
            
            testProcess.stdout.on('data', (data) => {
                stdout += data.toString();
            });
            
            testProcess.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            
            const timeout = setTimeout(() => {
                testProcess.kill('SIGKILL');
                resolve({
                    success: false,
                    output: stdout,
                    errors: [`Test timeout after ${suite.timeout}ms`],
                    timedOut: true
                });
            }, suite.timeout);
            
            testProcess.on('close', (code) => {
                clearTimeout(timeout);
                
                // Parse test results from output
                const results = this.parseTestOutput(stdout, stderr);
                
                resolve({
                    success: code === 0,
                    output: stdout,
                    errors: stderr ? [stderr] : [],
                    ...results
                });
            });
            
            testProcess.on('error', (error) => {
                clearTimeout(timeout);
                resolve({
                    success: false,
                    output: stdout,
                    errors: [error.message]
                });
            });
        });
    }
    
    parseTestOutput(stdout, stderr) {
        // Parse Mocha output for test counts
        const results = {
            tests: 0,
            passing: 0,
            failures: 0,
            pending: 0
        };
        
        // Look for Mocha summary line: "  5 passing (2s)"
        const passingMatch = stdout.match(/(\d+) passing/);
        if (passingMatch) {
            results.passing = parseInt(passingMatch[1]);
            results.tests += results.passing;
        }
        
        // Look for failures: "  2 failing"
        const failingMatch = stdout.match(/(\d+) failing/);
        if (failingMatch) {
            results.failures = parseInt(failingMatch[1]);
            results.tests += results.failures;
        }
        
        // Look for pending: "  1 pending"
        const pendingMatch = stdout.match(/(\d+) pending/);
        if (pendingMatch) {
            results.pending = parseInt(pendingMatch[1]);
            results.tests += results.pending;
        }
        
        return results;
    }
    
    async generateReport() {
        console.log('\n' + '='.repeat(80));
        console.log('📊 UNION CIVIC PLATFORM - COMPREHENSIVE TEST REPORT');
        console.log('='.repeat(80));
        
        // Summary statistics
        const { summary } = this.testResults;
        console.log('\n📈 SUMMARY STATISTICS:');
        console.log(`   Total Test Suites: ${this.testResults.suites.length}`);
        console.log(`   Total Tests: ${summary.totalTests}`);
        console.log(`   Passed: ${summary.passed} ✅`);
        console.log(`   Failed: ${summary.failed} ${summary.failed > 0 ? '❌' : '✅'}`);
        console.log(`   Skipped: ${summary.skipped} ⏭️`);
        console.log(`   Duration: ${(summary.duration / 1000).toFixed(2)}s`);
        
        const successRate = summary.totalTests > 0 ? (summary.passed / summary.totalTests * 100) : 0;
        console.log(`   Success Rate: ${successRate.toFixed(1)}%`);
        
        // Suite-by-suite breakdown
        console.log('\n📋 SUITE BREAKDOWN:');
        this.testResults.suites.forEach(suite => {
            const status = suite.status === 'passed' ? '✅' : 
                          suite.status === 'failed' ? '❌' : '💥';
            const critical = suite.critical ? '[CRITICAL]' : '[NON-CRITICAL]';
            
            console.log(`   ${status} ${suite.name} ${critical}`);
            console.log(`      Duration: ${(suite.duration / 1000).toFixed(2)}s`);
            
            if (suite.testsRun) {
                console.log(`      Tests: ${suite.passed}✅ ${suite.failed}❌ ${suite.skipped}⏭️`);
            }
            
            if (suite.errors && suite.errors.length > 0) {
                console.log(`      Errors: ${suite.errors.slice(0, 2).join(', ')}`);
            }
        });
        
        // Critical issues
        const criticalFailures = this.testResults.suites.filter(s => s.critical && s.status !== 'passed');
        if (criticalFailures.length > 0) {
            console.log('\n🚨 CRITICAL ISSUES:');
            criticalFailures.forEach(suite => {
                console.log(`   ❌ ${suite.name}`);
                if (suite.errors) {
                    suite.errors.slice(0, 2).forEach(error => {
                        console.log(`      ${error}`);
                    });
                }
            });
        }
        
        // Coverage assessment
        this.calculateCoverage();
        console.log('\n📊 TEST COVERAGE ASSESSMENT:');
        Object.entries(this.testResults.coverage).forEach(([area, score]) => {
            const status = score >= 90 ? '✅' : score >= 70 ? '⚠️' : '❌';
            console.log(`   ${status} ${area.charAt(0).toUpperCase() + area.slice(1)}: ${score}%`);
        });
        
        // Recommendations
        console.log('\n💡 RECOMMENDATIONS:');
        this.generateRecommendations();
        
        // Save detailed report
        const reportPath = join(__dirname, 'results', `test-report-${Date.now()}.json`);
        writeFileSync(reportPath, JSON.stringify(this.testResults, null, 2));
        console.log(`\n📄 Detailed report saved: ${reportPath}`);
    }
    
    calculateCoverage() {
        const suiteMap = {
            'Position Calculation Accuracy': 'accuracy',
            'Load Testing - 10k Users': 'performance',
            'Privacy Compliance Audit': 'privacy',
            'Educational Content Accuracy': 'education',
            'Data Attribution Verification': 'attribution',
            'Cross-Platform Compatibility': 'compatibility'
        };
        
        this.testResults.suites.forEach(suite => {
            const area = suiteMap[suite.name];
            if (area) {
                if (suite.status === 'passed') {
                    this.testResults.coverage[area] = 100;
                } else if (suite.status === 'failed' && suite.passed > 0) {
                    // Partial coverage based on passed/total ratio
                    const ratio = suite.passed / (suite.passed + suite.failed);
                    this.testResults.coverage[area] = Math.round(ratio * 100);
                } else {
                    this.testResults.coverage[area] = 0;
                }
            }
        });
    }
    
    generateRecommendations() {
        const recommendations = [];
        
        // Check critical failures
        const criticalFailures = this.testResults.suites.filter(s => s.critical && s.status !== 'passed');
        if (criticalFailures.length > 0) {
            recommendations.push('🔧 Address all critical test failures before production deployment');
        }
        
        // Check performance
        const performanceSuite = this.testResults.suites.find(s => s.name.includes('Load Testing'));
        if (performanceSuite && performanceSuite.status !== 'passed') {
            recommendations.push('⚡ Optimize application performance for high concurrent load');
        }
        
        // Check privacy compliance
        const privacySuite = this.testResults.suites.find(s => s.name.includes('Privacy'));
        if (privacySuite && privacySuite.status !== 'passed') {
            recommendations.push('🔒 Review and fix privacy compliance issues immediately');
        }
        
        // Check educational accuracy
        const educationSuite = this.testResults.suites.find(s => s.name.includes('Educational'));
        if (educationSuite && educationSuite.status !== 'passed') {
            recommendations.push('📚 Verify and correct educational content inaccuracies');
        }
        
        // General recommendations
        if (this.testResults.summary.failed === 0) {
            recommendations.push('✨ All tests passing! Consider adding more edge case coverage');
        }
        
        if (recommendations.length === 0) {
            recommendations.push('🎉 Platform meets all quality standards for production deployment');
        }
        
        recommendations.forEach(rec => console.log(`   ${rec}`));
    }
}

// Production readiness checklist
function displayProductionChecklist(testResults) {
    console.log('\n' + '='.repeat(80));
    console.log('🚀 PRODUCTION READINESS CHECKLIST');
    console.log('='.repeat(80));
    
    const checklist = [
        {
            item: 'Position calculations validated against known political alignments',
            status: testResults.coverage.accuracy >= 90
        },
        {
            item: 'API rate limiting properly implemented and tested',
            status: testResults.suites.find(s => s.name.includes('API'))?.status === 'passed'
        },
        {
            item: 'Platform handles 10,000+ concurrent users',
            status: testResults.coverage.performance >= 80
        },
        {
            item: 'Educational content factually accurate and up-to-date',
            status: testResults.coverage.education >= 95
        },
        {
            item: 'No personally identifiable information collected or stored',
            status: testResults.coverage.privacy === 100
        },
        {
            item: 'All data sources properly attributed',
            status: testResults.coverage.attribution >= 90
        },
        {
            item: 'Cross-browser and cross-device compatibility verified',
            status: testResults.coverage.compatibility >= 70
        }
    ];
    
    checklist.forEach(check => {
        const status = check.status ? '✅' : '❌';
        console.log(`   ${status} ${check.item}`);
    });
    
    const readyForProduction = checklist.every(check => check.status);
    
    console.log('\n' + '='.repeat(80));
    if (readyForProduction) {
        console.log('🎉 PLATFORM READY FOR PRODUCTION DEPLOYMENT! 🎉');
    } else {
        console.log('⚠️  PLATFORM NOT READY - ADDRESS FAILING CHECKS FIRST');
    }
    console.log('='.repeat(80));
}

// Main execution
if (import.meta.url === `file://${process.argv[1]}`) {
    const testRunner = new UnionTestRunner();
    
    process.on('SIGINT', () => {
        console.log('\n⏹️  Test run interrupted by user');
        process.exit(130);
    });
    
    process.on('uncaughtException', (error) => {
        console.error('💥 Test runner encountered critical error:', error.message);
        process.exit(1);
    });
    
    testRunner.runAllTests().then(() => {
        displayProductionChecklist(testRunner.testResults);
    }).catch((error) => {
        console.error('💥 Test execution failed:', error.message);
        process.exit(1);
    });
}

export { UnionTestRunner };