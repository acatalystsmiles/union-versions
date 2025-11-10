/**
 * Union v2.8 - Load Test Processor
 *
 * Custom Artillery processor for circuit breaker and performance testing
 */

module.exports = {
    trackCircuitBreakerState,
    validateCircuitBreakerBehavior,
    recordPerformanceMetrics,
    setupMetrics,
    teardownMetrics
};

let metrics = {
    circuitBreakerStates: {
        closed: 0,
        open: 0,
        halfOpen: 0
    },
    errorRates: {
        total: 0,
        errors: 0
    },
    responseTimes: [],
    circuitBreakerEvents: [],
    performanceBaseline: null
};

function setupMetrics(context, events, done) {
    console.log('🔧 Setting up load test metrics tracking...');

    // Reset metrics for this test run
    metrics.circuitBreakerStates = { closed: 0, open: 0, halfOpen: 0 };
    metrics.errorRates = { total: 0, errors: 0 };
    metrics.responseTimes = [];
    metrics.circuitBreakerEvents = [];

    // Set up event listeners for custom metrics
    events.on('response', (response, context, events, done) => {
        recordPerformanceMetrics(context, response);
        trackCircuitBreakerState(context, response);
        done();
    });

    events.on('error', (error, context, events, done) => {
        console.log(`❌ Error during load test: ${error.message}`);
        metrics.errorRates.errors++;
        done();
    });

    done();
}

function trackCircuitBreakerState(context, response) {
    const cbState = response.headers['x-circuit-breaker-state'];

    if (cbState) {
        const stateLower = cbState.toLowerCase();
        if (metrics.circuitBreakerStates[stateLower] !== undefined) {
            metrics.circuitBreakerStates[stateLower]++;
        }

        // Log state transitions
        if (context.vars.previousCBState !== cbState) {
            console.log(`🔄 Circuit breaker state transition: ${context.vars.previousCBState} → ${cbState}`);

            metrics.circuitBreakerEvents.push({
                timestamp: Date.now(),
                from: context.vars.previousCBState,
                to: cbState,
                url: response.request.uri.href,
                statusCode: response.statusCode
            });
        }

        context.vars.previousCBState = cbState;
    }

    // Track error patterns that might indicate circuit breaker activation
    if (response.statusCode >= 500) {
        console.log(`⚠️  Server error detected: ${response.statusCode} - Circuit breaker likely activating`);
    } else if (response.statusCode === 429) {
        console.log(`⏱️  Rate limit hit: ${response.statusCode} - System under stress`);
    }
}

function validateCircuitBreakerBehavior(context, response, done) {
    const cbState = response.headers['x-circuit-breaker-state'];
    const statusCode = response.statusCode;

    // Validate expected behavior based on circuit breaker state
    if (cbState === 'OPEN' && statusCode === 200) {
        console.warn(`⚠️  Unexpected: Circuit breaker is OPEN but received 200 response`);
        context.vars.circuitBreakerInconsistencies = (context.vars.circuitBreakerInconsistencies || 0) + 1;
    }

    if (cbState === 'CLOSED' && statusCode >= 500) {
        console.log(`🔴 Circuit breaker is CLOSED but service is failing (${statusCode})`);
    }

    if (cbState === 'HALF_OPEN') {
        console.log(`🟡 Circuit breaker in HALF_OPEN state - testing recovery`);
    }

    done();
}

function recordPerformanceMetrics(context, response) {
    metrics.errorRates.total++;

    if (response.statusCode >= 400) {
        metrics.errorRates.errors++;
    }

    // Record response time if available
    if (response.timings && response.timings.response) {
        const responseTime = response.timings.response;
        metrics.responseTimes.push(responseTime);

        // Log slow responses
        if (responseTime > 2000) {
            console.log(`🐌 Slow response: ${responseTime}ms for ${response.request.uri.path}`);
        }
    }

    // Calculate running error rate
    const errorRate = (metrics.errorRates.errors / metrics.errorRates.total) * 100;

    // Log significant error rate increases
    if (errorRate > 10 && metrics.errorRates.total > 50) {
        console.log(`📈 High error rate detected: ${errorRate.toFixed(1)}%`);
    }
}

function teardownMetrics(context, events, done) {
    console.log('\n📊 Load Test Summary:');
    console.log('========================');

    // Circuit Breaker States Summary
    console.log('🔧 Circuit Breaker States:');
    console.log(`   CLOSED: ${metrics.circuitBreakerStates.closed}`);
    console.log(`   OPEN: ${metrics.circuitBreakerStates.open}`);
    console.log(`   HALF_OPEN: ${metrics.circuitBreakerStates.halfOpen}`);

    // Error Rate Summary
    const errorRate = metrics.errorRates.total > 0 ?
        (metrics.errorRates.errors / metrics.errorRates.total) * 100 : 0;
    console.log(`\n📈 Error Rate: ${errorRate.toFixed(2)}% (${metrics.errorRates.errors}/${metrics.errorRates.total})`);

    // Response Time Summary
    if (metrics.responseTimes.length > 0) {
        const sortedTimes = metrics.responseTimes.sort((a, b) => a - b);
        const p50 = sortedTimes[Math.floor(sortedTimes.length * 0.5)];
        const p95 = sortedTimes[Math.floor(sortedTimes.length * 0.95)];
        const p99 = sortedTimes[Math.floor(sortedTimes.length * 0.99)];
        const avg = sortedTimes.reduce((a, b) => a + b, 0) / sortedTimes.length;

        console.log('\n⏱️  Response Times:');
        console.log(`   Average: ${avg.toFixed(2)}ms`);
        console.log(`   P50: ${p50}ms`);
        console.log(`   P95: ${p95}ms`);
        console.log(`   P99: ${p99}ms`);
    }

    // Circuit Breaker Events Summary
    if (metrics.circuitBreakerEvents.length > 0) {
        console.log('\n🔄 Circuit Breaker State Transitions:');
        metrics.circuitBreakerEvents.forEach((event, index) => {
            const timestamp = new Date(event.timestamp).toLocaleTimeString();
            console.log(`   ${index + 1}. ${timestamp}: ${event.from} → ${event.to} (${event.statusCode})`);
        });
    }

    // Test Validation
    console.log('\n✅ Test Validation:');

    // Validate that circuit breaker activated under stress
    if (metrics.circuitBreakerStates.open > 0) {
        console.log('   ✅ Circuit breaker successfully activated under stress');
    } else {
        console.log('   ⚠️  Circuit breaker did not activate - may need adjustment');
    }

    // Validate recovery behavior
    if (metrics.circuitBreakerStates.halfOpen > 0) {
        console.log('   ✅ Circuit breaker attempted recovery (HALF_OPEN state detected)');
    }

    // Performance validation
    if (errorRate > 0 && errorRate < 80) {
        console.log('   ✅ Error handling is working (some errors expected under stress)');
    } else if (errorRate >= 80) {
        console.log('   ⚠️  Very high error rate - system may be overwhelmed');
    }

    console.log('\n========================\n');

    done();
}

// Helper function to generate realistic test data
function generateTestPayload(userContext, events, done) {
    // Generate realistic representative names and ZIP codes for testing
    const names = [
        'Johnson', 'Smith', 'Williams', 'Brown', 'Davis', 'Miller',
        'Wilson', 'Moore', 'Taylor', 'Anderson', 'Thomas', 'Jackson'
    ];

    const zipCodes = [
        '90210', '10001', '60601', '30301', '77001', '85001',
        '98101', '02101', '33101', '97201', '73301', '55401'
    ];

    userContext.vars.testName = names[Math.floor(Math.random() * names.length)];
    userContext.vars.testZip = zipCodes[Math.floor(Math.random() * zipCodes.length)];
    userContext.vars.testParty = ['Democrat', 'Republican', 'Independent'][Math.floor(Math.random() * 3)];

    return done();
}

// Export additional utility functions
module.exports.generateTestPayload = generateTestPayload;