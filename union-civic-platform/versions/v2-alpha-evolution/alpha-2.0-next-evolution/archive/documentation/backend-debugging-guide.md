# Union Civic Platform - Integration Debugging Guide
## Comprehensive Troubleshooting Documentation

**Version:** 1.0  
**Last Updated:** August 29, 2025  
**Scope:** Phase 3 & 4 Integration Testing

---

## Table of Contents

1. [Quick Diagnosis Commands](#quick-diagnosis-commands)
2. [Common Error Patterns](#common-error-patterns)
3. [Environment Troubleshooting](#environment-troubleshooting)
4. [Database Issues](#database-issues)
5. [API Endpoint Debugging](#api-endpoint-debugging)
6. [Playwright Test Debugging](#playwright-test-debugging)
7. [Performance Issues](#performance-issues)
8. [WebSocket & Streaming Issues](#websocket--streaming-issues)
9. [Frontend Integration Issues](#frontend-integration-issues)
10. [Production Deployment Issues](#production-deployment-issues)

---

## Quick Diagnosis Commands

### System Health Check
```bash
# Quick system status
cd "C:\Users\ttaylor\Documents\Claude Code Demo\Alpha-2.0-Next-Evolution\backend"

# Check if server can start
npm start

# Check test server
node test-server.js

# Run specific test
npx playwright test --grep "3.1"

# Check all dependencies
npm list --depth=0

# Environment variables
echo $NODE_ENV
```

### Port and Process Management
```bash
# Check what's running on port 3001
netstat -ano | findstr :3001

# Kill process on port 3001 (if needed)
# Get PID from netstat, then:
taskkill /PID <PID_NUMBER> /F

# Check PostgreSQL status
net start | findstr postgres
```

---

## Common Error Patterns

### 1. "No tests found" Error

**Error Message:**
```
No tests found. Make sure that arguments are regular expressions matching test files.
```

**Causes:**
- Incorrect `testMatch` pattern in playwright.config.js
- Test file naming convention issues
- Working directory problems

**Solutions:**
```javascript
// playwright.config.js - Correct configuration
export default defineConfig({
  testDir: './',
  testMatch: '**/playwright-integration-test.js',
  // ... rest of config
});
```

**Verification:**
```bash
# Verify test file exists and is readable
ls -la playwright-integration-test.js
npx playwright test --list
```

### 2. Database Connection Errors

**Error Message:**
```
❌ Database connection failed: connect ECONNREFUSED ::1:5432
```

**Causes:**
- PostgreSQL not running
- Incorrect database credentials
- Firewall blocking connection
- Database doesn't exist

**Solutions:**
```bash
# Check PostgreSQL status (Windows)
net start postgresql-x64-15

# Start PostgreSQL service
net start postgresql-x64-15

# Create database (if needed)
createdb -U postgres union_civic_platform

# Test connection
psql -U postgres -d union_civic_platform -c "SELECT version();"
```

**Environment Variables Check:**
```bash
# Create .env file with:
DB_HOST=localhost
DB_PORT=5432
DB_NAME=union_civic_platform
DB_USER=postgres
DB_PASSWORD=your_password
NODE_ENV=development
```

### 3. CORS Errors

**Error Message:**
```
❌ Server error: Error: Not allowed by CORS
```

**Causes:**
- Origin not in allowedOrigins list
- Playwright user-agent blocked
- Missing CORS middleware

**Solutions:**
```javascript
// Modify CORS configuration in server files
const corsOptions = {
    origin: function (origin, callback) {
        console.log('CORS origin check:', origin); // Debug log
        
        // Allow all origins in development/test mode
        if (process.env.NODE_ENV !== 'production') {
            return callback(null, true);
        }
        
        const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    optionsSuccessStatus: 200
};
```

### 4. Timeout Errors

**Error Message:**
```
Command timed out after 2m 0.0s
```

**Causes:**
- Long server startup times
- Infinite loops in test logic
- Slow API responses

**Solutions:**
```javascript
// Increase timeouts in playwright.config.js
export default defineConfig({
  timeout: 60000, // 60 seconds
  expect: {
    timeout: 15000 // 15 seconds for assertions
  },
  // Per test timeout override
  use: {
    actionTimeout: 30000,
    navigationTimeout: 30000
  }
});
```

### 5. Module Import Errors

**Error Message:**
```
TypeError: The "callback" argument must be of type function. Received type number
```

**Causes:**
- Incorrect import of setTimeout from 'timers/promises'
- Mixed ES6/CommonJS modules
- Node.js version incompatibility

**Solutions:**
```javascript
// Correct setTimeout usage
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Use sleep instead of setTimeout
await sleep(3000); // 3 second delay
```

---

## Environment Troubleshooting

### Node.js Environment Issues

**Check Node.js Version:**
```bash
node --version  # Should be >= 18.0.0
npm --version   # Should be >= 9.0.0
```

**Common Node.js Fixes:**
```bash
# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check for security vulnerabilities
npm audit
npm audit fix
```

### Package Dependencies

**Key Dependencies Check:**
```bash
# Verify critical packages are installed
npm list @playwright/test
npm list express
npm list socket.io
npm list pg
npm list cors
```

**Reinstall Missing Dependencies:**
```bash
npm install @playwright/test --save-dev
npm install express cors helmet compression morgan --save
npm install socket.io pg bcryptjs jsonwebtoken --save
```

---

## Database Issues

### PostgreSQL Setup (Windows)

**Installation Check:**
```bash
# Check if PostgreSQL is installed
where psql

# If not installed, download from:
# https://www.postgresql.org/download/windows/
```

**Database Setup:**
```sql
-- Connect to PostgreSQL
psql -U postgres

-- Create database
CREATE DATABASE union_civic_platform;

-- Create user (optional)
CREATE USER civic_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE union_civic_platform TO civic_user;

-- Verify connection
\c union_civic_platform
\dt  -- List tables (should be empty initially)
```

**Docker Alternative:**
```bash
# Use Docker for development database
docker run --name civic-postgres \
  -e POSTGRES_DB=union_civic_platform \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=dev123 \
  -p 5432:5432 -d postgres:15

# Connect to Docker database
psql -h localhost -U postgres -d union_civic_platform
```

### Database Migration Issues

**Run Migrations:**
```bash
# If migration scripts exist
npm run migrate

# Manual table creation (if needed)
node src/config/migrate.js
```

---

## API Endpoint Debugging

### Missing Endpoint Diagnosis

**Test Individual Endpoints:**
```bash
# Health check
curl http://localhost:3001/health

# API documentation
curl http://localhost:3001/api

# Specific endpoints
curl http://localhost:3001/api/congress/members
curl http://localhost:3001/api/analytics/dashboard
curl http://localhost:3001/api/streaming/status
```

**Add Debug Logging:**
```javascript
// Add to server files for debugging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    console.log('Headers:', req.headers);
    console.log('Query:', req.query);
    if (req.body) console.log('Body:', req.body);
    next();
});
```

### API Response Structure Issues

**Standard Response Format:**
```javascript
// Success response
res.json({
    success: true,
    data: {
        // actual data here
    },
    metadata: {
        timestamp: new Date().toISOString(),
        // additional metadata
    }
});

// Error response
res.status(400).json({
    success: false,
    error: {
        message: 'Descriptive error message',
        code: 'ERROR_CODE',
        details: {}
    },
    timestamp: new Date().toISOString()
});
```

---

## Playwright Test Debugging

### Test Execution Debug Mode

**Verbose Testing:**
```bash
# Run with debug output
DEBUG=pw:* npx playwright test

# Run specific test with trace
npx playwright test --grep "3.1" --trace on

# Run in headed mode (see browser)
npx playwright test --headed

# Generate test report
npx playwright test --reporter=html
```

**Test Isolation Issues:**
```javascript
// Ensure proper test isolation
test.beforeEach(async () => {
    // Setup fresh state for each test
    await startCleanServer();
});

test.afterEach(async () => {
    // Cleanup after each test
    await stopServer();
    await cleanup();
});
```

### Common Test Patterns

**Reliable API Testing:**
```javascript
async function retryApiRequest(endpoint, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
        try {
            const response = await fetch(`${SERVER_URL}${endpoint}`);
            if (response.ok) return response;
            
            if (i < maxRetries - 1) {
                console.log(`API request attempt ${i + 1} failed, retrying...`);
                await sleep(1000 * (i + 1)); // Exponential backoff
            }
        } catch (error) {
            if (i < maxRetries - 1) {
                console.log(`API request attempt ${i + 1} error, retrying...`);
                await sleep(1000 * (i + 1));
            } else {
                throw error;
            }
        }
    }
    throw new Error(`API request failed after ${maxRetries} attempts`);
}
```

---

## Performance Issues

### Slow Test Execution

**Optimization Strategies:**
```javascript
// playwright.config.js optimizations
export default defineConfig({
    workers: process.env.CI ? 1 : 2, // Limit concurrent tests
    retries: process.env.CI ? 2 : 0,  // Reduce retries in development
    use: {
        // Disable unnecessary features
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure'
    }
});
```

**Server Optimization:**
```javascript
// Reduce startup time in test server
if (process.env.NODE_ENV === 'test') {
    // Skip heavy middleware in test mode
    // app.use(morgan('combined')); // Skip logging
    // Reduce rate limiting
    // Use in-memory session store
}
```

### Memory Issues

**Monitor Memory Usage:**
```bash
# Monitor Node.js memory usage
node --inspect test-server.js

# Check system memory
wmic OS get TotalVisibleMemorySize,FreePhysicalMemory /format:list
```

**Memory Leak Prevention:**
```javascript
// Proper cleanup in tests
process.on('SIGTERM', async () => {
    console.log('Cleaning up...');
    await server.close();
    await db.end();
    process.exit(0);
});

// Clear timers and intervals
clearInterval(dataPollingInterval);
clearTimeout(connectionTimeout);
```

---

## WebSocket & Streaming Issues

### WebSocket Connection Debugging

**Test WebSocket Manually:**
```javascript
// Simple WebSocket test client
const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:3001');

ws.on('open', () => {
    console.log('WebSocket connected');
    ws.send('test message');
});

ws.on('message', (data) => {
    console.log('Received:', data);
});

ws.on('error', (error) => {
    console.error('WebSocket error:', error);
});
```

### Socket.IO Integration Issues

**Debug Socket.IO:**
```javascript
// Enable Socket.IO debug logging
const { Server } = require('socket.io');

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Debug events
io.engine.on("connection_error", (err) => {
    console.log('Socket.IO connection error:', err.req);
    console.log('Error code:', err.code);
    console.log('Error message:', err.message);
    console.log('Error context:', err.context);
});
```

---

## Frontend Integration Issues

### HTML File Path Issues

**Windows Path Resolution:**
```javascript
// Correct Windows path handling
const path = require('path');

const FRONTEND_PATH = path.resolve(__dirname, '../../union-civic-platform-v3-2-0.html');

// Test file existence
const fs = require('fs');
if (!fs.existsSync(FRONTEND_PATH)) {
    console.error('Frontend file not found:', FRONTEND_PATH);
}
```

### Browser Compatibility

**Test Multiple Browsers:**
```javascript
// playwright.config.js - Multiple browser testing
export default defineConfig({
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] }
        },
        {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] }
        },
        {
            name: 'webkit',
            use: { ...devices['Desktop Safari'] }
        }
    ]
});
```

---

## Production Deployment Issues

### Environment Configuration

**Production Environment Variables:**
```bash
# .env.production
NODE_ENV=production
PORT=3001
DB_HOST=production_db_host
DB_NAME=union_civic_platform_prod
ALLOWED_ORIGINS=https://your-domain.com
RATE_LIMIT_MAX_REQUESTS=1000
LOG_LEVEL=info
```

### SSL/HTTPS Issues

**Enable HTTPS in Production:**
```javascript
// server.js modifications for HTTPS
const https = require('https');
const fs = require('fs');

if (process.env.NODE_ENV === 'production') {
    const options = {
        key: fs.readFileSync('path/to/private-key.pem'),
        cert: fs.readFileSync('path/to/certificate.pem')
    };
    
    https.createServer(options, app).listen(443, () => {
        console.log('HTTPS Server running on port 443');
    });
}
```

---

## Emergency Procedures

### Complete System Reset

**Nuclear Option - Full Reset:**
```bash
# Stop all processes
taskkill /f /im node.exe
taskkill /f /im postgres.exe

# Clean project
rm -rf node_modules package-lock.json
npm cache clean --force

# Reinstall everything
npm install
npx playwright install

# Reset database
dropdb -U postgres union_civic_platform
createdb -U postgres union_civic_platform

# Restart from scratch
npm start
```

### Backup and Recovery

**Create Backup Before Major Changes:**
```bash
# Backup database
pg_dump -U postgres union_civic_platform > backup.sql

# Backup project files
tar -czf project_backup_$(date +%Y%m%d).tar.gz .

# Restore from backup
psql -U postgres union_civic_platform < backup.sql
```

---

## Getting Help

### Log Collection for Support

**Comprehensive Log Collection:**
```bash
# Create debug log directory
mkdir debug_logs

# Collect system information
systeminfo > debug_logs/system_info.txt
node --version > debug_logs/node_version.txt
npm list > debug_logs/npm_packages.txt

# Run tests with full logging
npx playwright test --reporter=json > debug_logs/test_results.json 2>&1

# Server logs
npm start > debug_logs/server_logs.txt 2>&1

# Package information
npm ls --depth=0 > debug_logs/dependencies.txt

# Compress logs
tar -czf debug_logs_$(date +%Y%m%d_%H%M).tar.gz debug_logs/
```

### Support Contacts

**When to Escalate:**
1. Database corruption issues
2. Security vulnerabilities discovered
3. Performance degradation > 5x baseline
4. Complete system failure > 4 hours

**Information to Include:**
- Error messages (complete stack traces)
- Steps to reproduce
- System environment details
- Recent changes made
- Debug logs (from above collection script)

---

*This debugging guide should be consulted systematically when issues arise. Start with quick diagnosis, then move to specific sections based on error patterns identified.*