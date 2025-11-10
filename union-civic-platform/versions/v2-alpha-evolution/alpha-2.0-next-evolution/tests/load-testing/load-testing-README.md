# Load Testing Documentation

## Overview
This document describes the load testing implementation for the Union Civic Platform project. Load testing ensures the system can handle high-traffic scenarios and maintains performance under stress.

## Test Suite Components

### 1. K6 Load Test Suite (`load-test-suite.js`)
Professional-grade load testing using K6 framework.

**Features:**
- Multi-stage load testing (ramp-up, peak, stress, cool-down)
- Custom metrics tracking (error rates, response times)
- Realistic user scenarios with think time
- Rate limiting validation
- Performance threshold enforcement

**Stages:**
1. **Ramp-up**: 2min to 10 users, 5min to 50 users
2. **Peak Load**: 10min at 100 concurrent users
3. **Stress Test**: 5min at 200 concurrent users
4. **Scale Back**: 10min back to 100 users
5. **Cool Down**: 2min ramp down to 0

**Thresholds:**
- 95% of requests under 2 seconds
- Error rate under 5%
- 99% of successful requests under 3 seconds

### 2. Artillery Configuration (`artillery-load-test.yml`)
YAML-based load testing configuration for Artillery.

**Scenarios:**
- **Health Check** (30% weight): Basic availability testing
- **Authentication** (25% weight): Login/registration load
- **Congress Data** (20% weight): Government data queries
- **Search** (15% weight): Search functionality testing
- **Organizations** (10% weight): Organization data retrieval
- **Rate Limiting** (5% weight): Rate limiting validation
- **Realistic User Journey** (20% weight): Complete user workflows

**Load Phases:**
1. Warm-up: 60s at 5 req/s
2. Ramp-up: 180s from 10 to 25 req/s
3. Sustained Load: 300s at 25 req/s
4. Peak Traffic: 120s at 50 req/s
5. Stress Test: 180s at 75 req/s
6. Cool Down: 60s at 10 req/s

### 3. Simple Node.js Load Test (`simple-load-test.js`)
Self-contained load testing without external dependencies.

**Key Features:**
- Built-in statistics tracking
- Weighted endpoint selection
- Realistic user simulation with think time
- Comprehensive performance reporting
- Pass/fail threshold evaluation
- JSON report generation

**Test Scenarios:**
- Warmup: 30s with 5 concurrent users
- Ramp-up: 60s with 15 concurrent users
- Peak Load: 120s with 25 concurrent users
- Stress Test: 60s with 40 concurrent users
- Cool Down: 30s with 10 concurrent users

## Endpoints Tested

### API Endpoints Coverage
1. **Health Check** (`/api/health`)
   - Weight: 30%
   - Expected: 200 status
   - Tests basic server responsiveness

2. **Congress Data** (`/api/congress`)
   - Weight: 20%
   - Query parameters: state, chamber, limit
   - Tests data retrieval performance

3. **Search** (`/api/search`)
   - Weight: 15%
   - Query parameters: q, type, limit
   - Tests search functionality under load

4. **Organizations** (`/api/organizations`)
   - Weight: 10%
   - Query parameters: type, limit
   - Tests organization data retrieval

5. **Authentication Login** (`/api/auth/login`)
   - Weight: 15%
   - POST requests with credentials
   - Tests authentication system load

6. **Authentication Registration** (`/api/auth/register`)
   - Weight: 10%
   - POST requests with user data
   - Tests user creation under load

## Performance Metrics

### Response Time Targets
- **Average**: ≤ 2000ms
- **95th Percentile**: ≤ 5000ms
- **99th Percentile**: ≤ 8000ms
- **Maximum**: ≤ 10000ms

### Throughput Targets
- **Peak RPS**: 75 requests per second
- **Sustained RPS**: 25 requests per second
- **Concurrent Users**: 200+ users

### Reliability Targets
- **Error Rate**: ≤ 5%
- **Availability**: ≥ 99.9% during test
- **Rate Limiting**: Proper 429 responses

## Running Load Tests

### K6 Load Test
```bash
# Install K6 (if not installed)
# Windows: winget install k6
# macOS: brew install k6
# Linux: apt install k6

# Run K6 load test
k6 run tests/load-testing/load-test-suite.js

# Run with custom options
k6 run --vus 50 --duration 5m tests/load-testing/load-test-suite.js
```

### Artillery Load Test
```bash
# Install Artillery
npm install -g artillery

# Run Artillery test
artillery run tests/load-testing/artillery-load-test.yml

# Generate HTML report
artillery run --output report.json tests/load-testing/artillery-load-test.yml
artillery report --output report.html report.json
```

### Simple Node.js Load Test
```bash
# Run simple load test (no dependencies required)
node tests/load-testing/simple-load-test.js

# Results automatically saved to JSON file
```

## Test Data and Scenarios

### Realistic Test Data
- **Search Terms**: Healthcare reform, climate change, education policy, etc.
- **States**: CA, NY, TX, FL, IL, PA, OH, GA, NC, MI
- **User Accounts**: Pre-generated test users with valid credentials
- **Think Time**: Randomized 100ms to 2s between requests

### User Journey Simulation
1. **App Loading**: Health check request
2. **Information Search**: Search for relevant topics
3. **Data Exploration**: Browse congress members and organizations
4. **Account Actions**: Registration attempts (30% probability)
5. **Content Reading**: Realistic pauses between actions

## Performance Monitoring

### Real-time Metrics
- Requests per second (RPS)
- Response time percentiles
- Error rates by endpoint
- Active virtual users
- Memory and CPU usage

### Alerting Thresholds
- Response time > 5s (Warning)
- Error rate > 5% (Critical)
- RPS drops > 50% (Warning)
- Server unavailable (Critical)

## Results Analysis

### Key Performance Indicators
1. **Throughput**: Requests successfully processed per second
2. **Latency**: Time to first byte and total response time
3. **Error Rates**: HTTP errors, timeouts, connection failures
4. **Resource Utilization**: CPU, memory, database connections
5. **Rate Limiting**: Proper enforcement and recovery

### Expected Results
- **Health Endpoint**: Sub-500ms response times
- **Data Endpoints**: 1-2s response times under load
- **Authentication**: 1-1.5s response times
- **Search**: 2-3s response times with complex queries
- **Rate Limiting**: 429 responses after threshold exceeded

## Troubleshooting

### Common Issues
1. **High Error Rates**
   - Check server logs for specific errors
   - Verify database connections
   - Monitor system resources

2. **Slow Response Times**
   - Check database query performance
   - Monitor memory usage
   - Verify network connectivity

3. **Rate Limiting Issues**
   - Confirm rate limiting configuration
   - Check IP-based vs user-based limits
   - Verify rate limit recovery

### Debug Commands
```bash
# Monitor server during load test
curl -s http://localhost:3001/api/health | jq
curl -s http://localhost:3001/health | jq

# Check server logs
tail -f backend/logs/server.log

# Monitor system resources
top -p $(pgrep node)
```

## Integration with CI/CD

### Automated Load Testing
```yaml
# GitHub Actions example
- name: Run Load Tests
  run: |
    npm start &
    sleep 30
    node tests/load-testing/simple-load-test.js
    kill %1
```

### Performance Regression Detection
- Compare results with baseline performance
- Alert on significant performance degradation
- Integrate with monitoring systems (DataDog, New Relic)

## Best Practices

### Test Design
1. **Realistic Load Patterns**: Mirror actual user behavior
2. **Gradual Ramp-up**: Avoid sudden load spikes
3. **Think Time**: Include pauses between requests
4. **Data Variety**: Use diverse test data
5. **Error Handling**: Test failure scenarios

### Execution Guidelines
1. **Baseline Testing**: Establish performance baselines
2. **Regular Execution**: Run load tests on schedule
3. **Environment Isolation**: Use dedicated test environment
4. **Resource Monitoring**: Monitor all system components
5. **Result Documentation**: Track performance over time

## Future Enhancements

### Planned Improvements
1. **WebSocket Load Testing**: Real-time feature testing
2. **Database Load Testing**: Direct database performance
3. **CDN Testing**: Content delivery performance
4. **Mobile Load Testing**: Mobile-specific scenarios
5. **Geographic Distribution**: Multi-region load testing

### Advanced Scenarios
1. **Chaos Engineering**: Failure injection during load
2. **Spike Testing**: Sudden traffic surges
3. **Soak Testing**: Extended duration tests
4. **Volume Testing**: Large data set processing
5. **Scalability Testing**: Auto-scaling validation