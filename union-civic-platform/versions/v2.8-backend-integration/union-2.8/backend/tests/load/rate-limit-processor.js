/**
 * Union v2.8 - Rate Limiting Load Test Processor
 *
 * Specialized processor for testing rate limiting behavior
 */

module.exports = {
    trackRateLimits,
    analyzeRateLimitBehavior,
    validateRateLimitHeaders,
    setupRateLimitTracking,
    teardownRateLimitTracking
};

let rateLimitMetrics = {
    totalRequests: 0,
    rateLimitedRequests: 0,
    rateLimitHeaders: [],
    userTypeMetrics: {},
    recoveryTimes: [],
    burstPatterns: [],
    headerConsistency: {
        missingLimit: 0,
        missingRemaining: 0,
        missingReset: 0
    }
};

function setupRateLimitTracking(context, events, done) {
    console.log('🚦 Setting up rate limiting test tracking...');

    // Reset metrics
    rateLimitMetrics = {
        totalRequests: 0,
        rateLimitedRequests: 0,
        rateLimitHeaders: [],
        userTypeMetrics: {},
        recoveryTimes: [],
        burstPatterns: [],
        headerConsistency: { missingLimit: 0, missingRemaining: 0, missingReset: 0 }
    };

    // Track all responses for rate limit analysis
    events.on('response', (response, context, events, done) => {
        trackRateLimits(context, response);
        validateRateLimitHeaders(context, response);
        done();
    });

    events.on('error', (error, context, events, done) => {
        if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
            console.log(`⚠️  Connection error (likely due to rate limiting): ${error.code}`);
        }
        done();
    });

    done();
}

function trackRateLimits(context, response) {
    rateLimitMetrics.totalRequests++;

    const statusCode = response.statusCode;
    const userType = response.request.getHeader('X-Test-User-Type') || 'unknown';

    // Initialize user type tracking
    if (!rateLimitMetrics.userTypeMetrics[userType]) {
        rateLimitMetrics.userTypeMetrics[userType] = {
            total: 0,
            rateLimited: 0,
            successful: 0
        };
    }

    rateLimitMetrics.userTypeMetrics[userType].total++;

    // Track rate limited responses
    if (statusCode === 429) {
        rateLimitMetrics.rateLimitedRequests++;
        rateLimitMetrics.userTypeMetrics[userType].rateLimited++;

        console.log(`🚫 Rate limit triggered for ${userType} user - ${response.request.uri.path}`);

        // Track when rate limiting started for recovery analysis
        if (!context.vars.rateLimitStartTime) {
            context.vars.rateLimitStartTime = Date.now();
        }
    } else if (statusCode >= 200 && statusCode < 300) {
        rateLimitMetrics.userTypeMetrics[userType].successful++;

        // Track recovery time if we were previously rate limited
        if (context.vars.rateLimitStartTime) {
            const recoveryTime = Date.now() - context.vars.rateLimitStartTime;
            rateLimitMetrics.recoveryTimes.push(recoveryTime);

            console.log(`✅ Rate limit recovery after ${recoveryTime}ms for ${userType}`);
            delete context.vars.rateLimitStartTime;
        }
    }

    // Capture rate limit headers for analysis
    const rateLimitData = {
        timestamp: Date.now(),
        statusCode: statusCode,
        userType: userType,
        limit: response.headers['x-ratelimit-limit'],
        remaining: response.headers['x-ratelimit-remaining'],
        reset: response.headers['x-ratelimit-reset'],
        endpoint: response.request.uri.path
    };

    rateLimitMetrics.rateLimitHeaders.push(rateLimitData);
}

function validateRateLimitHeaders(context, response) {
    const headers = response.headers;

    // Check for required rate limit headers
    if (!headers['x-ratelimit-limit']) {
        rateLimitMetrics.headerConsistency.missingLimit++;
    }

    if (!headers['x-ratelimit-remaining']) {
        rateLimitMetrics.headerConsistency.missingRemaining++;
    }

    if (!headers['x-ratelimit-reset']) {
        rateLimitMetrics.headerConsistency.missingReset++;
    }

    // Validate header values make sense
    if (headers['x-ratelimit-limit'] && headers['x-ratelimit-remaining']) {
        const limit = parseInt(headers['x-ratelimit-limit']);
        const remaining = parseInt(headers['x-ratelimit-remaining']);

        if (remaining > limit) {
            console.warn(`⚠️  Invalid rate limit headers: remaining (${remaining}) > limit (${limit})`);
        }

        if (remaining === 0 && response.statusCode !== 429) {
            console.warn(`⚠️  Rate limit exhausted but no 429 response`);
        }
    }
}

function analyzeRateLimitBehavior(context, events, done) {
    // This function can be called during the test for real-time analysis
    const currentTime = Date.now();
    const recentRequests = rateLimitMetrics.rateLimitHeaders.filter(
        req => currentTime - req.timestamp < 60000 // Last minute
    );

    if (recentRequests.length > 0) {
        const recentRateLimited = recentRequests.filter(req => req.statusCode === 429).length;
        const recentRateLimitRate = (recentRateLimited / recentRequests.length) * 100;

        if (recentRateLimitRate > 25) {
            console.log(`📊 High rate limiting detected: ${recentRateLimitRate.toFixed(1)}% in last minute`);
        }
    }

    done();
}

function teardownRateLimitTracking(context, events, done) {
    console.log('\n🚦 Rate Limiting Test Summary:');
    console.log('================================');

    // Overall rate limiting statistics
    const rateLimitRate = (rateLimitMetrics.rateLimitedRequests / rateLimitMetrics.totalRequests) * 100;
    console.log(`📈 Overall Rate Limit Rate: ${rateLimitRate.toFixed(2)}% (${rateLimitMetrics.rateLimitedRequests}/${rateLimitMetrics.totalRequests})`);

    // User type analysis
    console.log('\n👥 Rate Limiting by User Type:');
    Object.entries(rateLimitMetrics.userTypeMetrics).forEach(([userType, metrics]) => {
        const userRateLimit = (metrics.rateLimited / metrics.total) * 100;
        console.log(`   ${userType}: ${userRateLimit.toFixed(1)}% rate limited (${metrics.rateLimited}/${metrics.total})`);
    });

    // Recovery time analysis
    if (rateLimitMetrics.recoveryTimes.length > 0) {
        const avgRecovery = rateLimitMetrics.recoveryTimes.reduce((a, b) => a + b, 0) / rateLimitMetrics.recoveryTimes.length;
        const maxRecovery = Math.max(...rateLimitMetrics.recoveryTimes);
        const minRecovery = Math.min(...rateLimitMetrics.recoveryTimes);

        console.log('\n⏱️  Rate Limit Recovery Times:');
        console.log(`   Average: ${avgRecovery.toFixed(0)}ms`);
        console.log(`   Min: ${minRecovery}ms`);
        console.log(`   Max: ${maxRecovery}ms`);
    }

    // Header consistency analysis
    console.log('\n📋 Rate Limit Header Consistency:');
    const totalResponses = rateLimitMetrics.totalRequests;
    console.log(`   Missing x-ratelimit-limit: ${rateLimitMetrics.headerConsistency.missingLimit}/${totalResponses}`);
    console.log(`   Missing x-ratelimit-remaining: ${rateLimitMetrics.headerConsistency.missingRemaining}/${totalResponses}`);
    console.log(`   Missing x-ratelimit-reset: ${rateLimitMetrics.headerConsistency.missingReset}/${totalResponses}`);

    // Rate limit pattern analysis
    console.log('\n📊 Rate Limit Pattern Analysis:');
    const endpointStats = {};

    rateLimitMetrics.rateLimitHeaders.forEach(req => {
        if (!endpointStats[req.endpoint]) {
            endpointStats[req.endpoint] = { total: 0, rateLimited: 0 };
        }
        endpointStats[req.endpoint].total++;
        if (req.statusCode === 429) {
            endpointStats[req.endpoint].rateLimited++;
        }
    });

    Object.entries(endpointStats).forEach(([endpoint, stats]) => {
        const endpointRateLimit = (stats.rateLimited / stats.total) * 100;
        console.log(`   ${endpoint}: ${endpointRateLimit.toFixed(1)}% rate limited`);
    });

    // Validation and recommendations
    console.log('\n✅ Rate Limiting Test Validation:');

    if (rateLimitRate > 0 && rateLimitRate < 80) {
        console.log('   ✅ Rate limiting is functioning (detected rate limited responses)');
    } else if (rateLimitRate === 0) {
        console.log('   ⚠️  No rate limiting detected - limits may be too high for test load');
    } else {
        console.log('   ⚠️  Very high rate limiting - limits may be too restrictive');
    }

    if (rateLimitMetrics.headerConsistency.missingLimit === 0) {
        console.log('   ✅ Rate limit headers are consistently present');
    } else {
        console.log('   ⚠️  Some responses missing rate limit headers');
    }

    if (rateLimitMetrics.recoveryTimes.length > 0) {
        const avgRecovery = rateLimitMetrics.recoveryTimes.reduce((a, b) => a + b, 0) / rateLimitMetrics.recoveryTimes.length;
        if (avgRecovery < 30000) { // 30 seconds
            console.log('   ✅ Fast rate limit recovery detected');
        } else {
            console.log('   ⚠️  Slow rate limit recovery - users may experience delays');
        }
    }

    console.log('\n================================\n');

    done();
}