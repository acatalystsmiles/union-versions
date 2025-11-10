# Union v2.9 - Monitoring & Alerting Setup Guide

## Overview

Comprehensive monitoring setup for Union v2.9 production deployment covering uptime monitoring, error tracking, performance monitoring, and log aggregation.

---

## 1. UptimeRobot - Uptime Monitoring (FREE)

### Setup

1. Visit [UptimeRobot](https://uptimerobot.com/)
2. Create free account (50 monitors included)
3. Click "Add New Monitor"

### Configure Monitors

#### Health Check Monitor

```yaml
Type: HTTPS
Friendly Name: Union - Health Check
URL: https://yourdomain.com/health
Monitoring Interval: 5 minutes
Monitor Timeout: 30 seconds
```

#### Homepage Monitor

```yaml
Type: HTTPS
Friendly Name: Union - Homepage
URL: https://yourdomain.com/
Monitoring Interval: 5 minutes
Monitor Timeout: 30 seconds
```

#### API Monitor

```yaml
Type: HTTPS
Friendly Name: Union - API Representatives
URL: https://yourdomain.com/api/representatives
Monitoring Interval: 5 minutes
Monitor Timeout: 30 seconds
```

#### Keyword Monitoring (Advanced)

```yaml
Type: Keyword
Friendly Name: Union - API Data Check
URL: https://yourdomain.com/api/representatives
Keyword: results
Keyword Case Type: Case-insensitive
Alert When: Keyword Not Exists
```

### Configure Alerts

1. Go to "Alert Contacts"
2. Add email notification
3. Optional: Add SMS, Slack, Discord, Telegram

**Email Alert:**
- Email Address: your@email.com
- Threshold: Alert when down

**Slack Integration:**
```bash
# Create Slack Incoming Webhook
# 1. Go to https://api.slack.com/apps
# 2. Create New App
# 3. Add Incoming Webhooks
# 4. Copy webhook URL

# Add to UptimeRobot:
# Alert Contact Type: Webhook
# URL to Notify: your-slack-webhook-url
```

**Advanced Settings:**
- Alert when down: 5 minutes
- Alert when back up: Immediately
- SSL certificate expiration: 30 days before

### Status Page (Optional)

1. Create public status page
2. Select monitors to display
3. Customize branding
4. Get public URL: `https://stats.uptimerobot.com/your-id`

---

## 2. Sentry - Error Tracking

### Setup

1. Visit [Sentry.io](https://sentry.io/)
2. Create account (free tier: 5K events/month)
3. Create new project
4. Select platform: Node.js (Express)
5. Copy DSN

### Install Sentry SDK

```bash
cd backend
npm install @sentry/node @sentry/tracing
```

### Configure Sentry

Create `backend/config/sentry.js`:

```javascript
const Sentry = require('@sentry/node');
const Tracing = require('@sentry/tracing');

function initializeSentry(app) {
  if (process.env.SENTRY_DSN && process.env.NODE_ENV === 'production') {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV,

      // Performance Monitoring
      tracesSampleRate: 0.1, // 10% of transactions

      // Release tracking
      release: 'union@2.9.0',

      // Integration with Express
      integrations: [
        new Sentry.Integrations.Http({ tracing: true }),
        new Tracing.Integrations.Express({ app }),
      ],

      // Don't capture certain errors
      ignoreErrors: [
        'NetworkError',
        'NotFoundError',
        /ECONNREFUSED/,
      ],

      // Filter sensitive data
      beforeSend(event, hint) {
        // Remove sensitive data
        if (event.request) {
          delete event.request.cookies;
          delete event.request.headers.authorization;
        }
        return event;
      },
    });

    console.log('✅ Sentry initialized');
  }
}

module.exports = { Sentry, initializeSentry };
```

### Update `backend/server.js`:

```javascript
const { Sentry, initializeSentry } = require('./config/sentry');

// Initialize Sentry BEFORE other middleware
initializeSentry(app);

// Request handler must be the first middleware
app.use(Sentry.Handlers.requestHandler());

// Tracing handler
app.use(Sentry.Handlers.tracingHandler());

// ... your routes ...

// Error handler must be AFTER routes but BEFORE other error handlers
app.use(Sentry.Handlers.errorHandler());

// Then your custom error handler
app.use(errorHandler);
```

### Manual Error Tracking

```javascript
// Capture exception
try {
  // risky code
} catch (error) {
  Sentry.captureException(error);
}

// Capture message
Sentry.captureMessage('Something went wrong', 'warning');

// Add context
Sentry.setContext('user_action', {
  action: 'search_representative',
  zipCode: '10001'
});
```

### Sentry Alerts

1. Go to Sentry project settings
2. Navigate to "Alerts"
3. Create new alert:
   - When: Error rate increases by 50%
   - Notify: Email, Slack
   - Frequency: Immediately

---

## 3. LogTail (formerly Logtail) - Log Aggregation

### Setup

1. Visit [Better Stack](https://betterstack.com/)
2. Create account (free tier: 1GB/month)
3. Create source: Node.js application
4. Copy source token

### Install Winston Transport

```bash
npm install @logtail/node @logtail/winston
```

### Configure Logging

Update `backend/middleware/logger.js`:

```javascript
const winston = require('winston');
const { Logtail } = require('@logtail/node');
const { LogtailTransport } = require('@logtail/winston');

function createLogger() {
  const transports = [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ];

  // Add Logtail in production
  if (process.env.LOGTAIL_TOKEN && process.env.NODE_ENV === 'production') {
    const logtail = new Logtail(process.env.LOGTAIL_TOKEN);
    transports.push(new LogtailTransport(logtail));
  }

  return winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    ),
    defaultMeta: {
      service: 'union-api',
      version: '2.9.0',
      environment: process.env.NODE_ENV
    },
    transports
  });
}

module.exports = { createLogger };
```

### Environment Variable

Add to `.env`:
```env
LOGTAIL_TOKEN=your-logtail-source-token
```

---

## 4. Google Analytics - Usage Analytics

### Setup

1. Visit [Google Analytics](https://analytics.google.com/)
2. Create account and property
3. Get Measurement ID (G-XXXXXXXXXX)

### Install gtag.js

Add to `index.html` (before closing `</head>`):

```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX', {
    page_path: window.location.pathname,
    send_page_view: true
  });
</script>
```

### Track Custom Events

```javascript
// Track representative search
function trackRepresentativeSearch(zipCode, results) {
  gtag('event', 'search_representative', {
    event_category: 'engagement',
    event_label: 'zip_code',
    value: results.length
  });
}

// Track "Take Action" clicks
function trackTakeAction(representative, actionType) {
  gtag('event', 'take_action', {
    event_category: 'engagement',
    event_label: actionType,
    rep_name: representative.name
  });
}

// Track voting record views
function trackVotingRecordView(representative) {
  gtag('event', 'view_voting_record', {
    event_category: 'engagement',
    event_label: representative.name
  });
}
```

### Recommended Goals

1. **Representative Search**
   - Type: Event
   - Category: engagement
   - Action: search_representative

2. **Contact Representative**
   - Type: Event
   - Category: engagement
   - Action: take_action

3. **Page Views**
   - Type: Destination
   - Destination: /

---

## 5. Application Performance Monitoring (APM)

### Option A: New Relic (Recommended)

**Setup:**

```bash
npm install newrelic
```

**Create `newrelic.js` in backend root:**

```javascript
'use strict'

exports.config = {
  app_name: ['Union v2.9'],
  license_key: process.env.NEW_RELIC_LICENSE_KEY,
  logging: {
    level: 'info'
  },
  allow_all_headers: true,
  attributes: {
    exclude: [
      'request.headers.cookie',
      'request.headers.authorization',
      'request.headers.proxyAuthorization',
      'request.headers.setCookie*',
      'request.headers.x*',
      'response.headers.cookie',
      'response.headers.authorization',
      'response.headers.proxyAuthorization',
      'response.headers.setCookie*',
      'response.headers.x*'
    ]
  }
}
```

**Update `server.js`:**

```javascript
// MUST be first line
if (process.env.NEW_RELIC_LICENSE_KEY) {
  require('newrelic');
}

const express = require('express');
// ... rest of your code
```

### Option B: Datadog

```bash
npm install dd-trace --save
```

**Create `backend/datadog.js`:**

```javascript
const tracer = require('dd-trace').init({
  service: 'union-api',
  env: process.env.NODE_ENV,
  version: '2.9.0',
  logInjection: true,
  analytics: true
});

module.exports = tracer;
```

**Update `server.js`:**

```javascript
if (process.env.DD_API_KEY) {
  require('./datadog');
}
```

---

## 6. Health Check Dashboard

### Create Internal Dashboard

Add to `backend/routes/api.js`:

```javascript
router.get('/dashboard', async (req, res) => {
  const cacheStats = await cache.getStats();
  const uptimeSeconds = Math.floor(process.uptime());

  const dashboard = {
    service: 'Union v2.9',
    status: 'healthy',
    version: '2.9.0',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),

    uptime: {
      seconds: uptimeSeconds,
      formatted: formatUptime(uptimeSeconds)
    },

    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memory: {
        used: `${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`,
        total: `${(process.memoryUsage().heapTotal / 1024 / 1024).toFixed(2)} MB`,
        percentage: `${((process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100).toFixed(1)}%`
      },
      cpu: process.cpuUsage()
    },

    cache: cacheStats,

    endpoints: {
      health: '/health',
      api: '/api/representatives',
      dashboard: '/api/dashboard'
    }
  };

  res.json(dashboard);
});

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}
```

---

## 7. Monitoring Checklist

### Daily Monitoring

- [ ] Check UptimeRobot for downtime incidents
- [ ] Review Sentry for new errors
- [ ] Check server resource usage (CPU, memory, disk)
- [ ] Review application logs for warnings
- [ ] Monitor API response times

### Weekly Monitoring

- [ ] Review Google Analytics traffic trends
- [ ] Check SSL certificate expiration (should auto-renew)
- [ ] Review cache hit rates
- [ ] Check Redis memory usage
- [ ] Review performance trends (APM)
- [ ] Check backup completion status

### Monthly Monitoring

- [ ] Review and optimize cloud costs
- [ ] Update dependencies (security patches)
- [ ] Review and archive old logs
- [ ] Performance audit (Lighthouse)
- [ ] Load testing
- [ ] Security audit
- [ ] Review alert thresholds

---

## 8. Alert Configuration

### Critical Alerts (Immediate Response)

```yaml
Service Down:
  - Threshold: 5 minutes downtime
  - Channels: Email, SMS, Slack
  - Response: Page on-call engineer

High Error Rate:
  - Threshold: >50 errors in 5 minutes
  - Channels: Email, Slack
  - Response: Investigate immediately

SSL Certificate Expiring:
  - Threshold: 7 days before expiration
  - Channels: Email
  - Response: Verify auto-renewal

Database Connection Lost:
  - Threshold: Immediate
  - Channels: Email, SMS, Slack
  - Response: Check database status

Out of Memory:
  - Threshold: >85% memory usage
  - Channels: Email, Slack
  - Response: Restart app or scale up
```

### Warning Alerts (Review Within Hours)

```yaml
Slow API Response:
  - Threshold: >2 seconds average
  - Channels: Email
  - Response: Review and optimize

High Cache Miss Rate:
  - Threshold: <60% hit rate
  - Channels: Email
  - Response: Review caching strategy

Disk Space Low:
  - Threshold: >80% disk usage
  - Channels: Email
  - Response: Clean logs or scale storage
```

---

## 9. Monitoring Tools Summary

| Tool | Purpose | Cost | Setup Time |
|------|---------|------|------------|
| **UptimeRobot** | Uptime monitoring | Free | 10 min |
| **Sentry** | Error tracking | Free tier | 20 min |
| **Better Stack** | Log aggregation | Free tier | 15 min |
| **Google Analytics** | Usage analytics | Free | 10 min |
| **New Relic** | APM | Paid ($99+/mo) | 30 min |
| **CloudWatch** | AWS monitoring | Pay-per-use | Built-in |

---

## 10. Environment Variables

Add to `.env`:

```env
# Monitoring
SENTRY_DSN=https://xxxxx@sentry.io/12345
LOGTAIL_TOKEN=your-logtail-token
NEW_RELIC_LICENSE_KEY=your-newrelic-license-key
GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX

# Optional
DD_API_KEY=your-datadog-api-key
```

---

## 11. Monitoring Best Practices

### Do's

✅ Set up alerts for critical issues only
✅ Use different alert channels for different severity levels
✅ Monitor user-facing metrics (response time, uptime)
✅ Track business metrics (searches, actions taken)
✅ Review monitoring data regularly
✅ Set up automated health checks
✅ Create runbooks for common issues

### Don'ts

❌ Alert on every minor issue (alert fatigue)
❌ Only monitor infrastructure (also monitor user experience)
❌ Ignore warning signs until they become critical
❌ Set overly aggressive alert thresholds
❌ Forget to update alert contacts
❌ Monitor without actionable responses

---

## 12. Incident Response Workflow

```mermaid
Alert Triggered
    ↓
Check Status Dashboard
    ↓
Determine Severity
    ↓
Critical? → Page on-call → Investigate → Fix → Post-mortem
    ↓
Warning? → Create ticket → Investigate → Schedule fix
    ↓
Document & Update Runbook
```

### Incident Severity Levels

**P0 - Critical (Immediate)**
- Service completely down
- Data loss or corruption
- Security breach

**P1 - High (< 1 hour)**
- Severe performance degradation
- Major feature broken
- High error rate

**P2 - Medium (< 4 hours)**
- Minor feature broken
- Moderate performance issues
- Non-critical errors

**P3 - Low (< 24 hours)**
- Cosmetic issues
- Minor bugs
- Enhancement requests

---

## 13. Testing Your Monitoring

### Test Alerts

```bash
# Test UptimeRobot
# Temporarily take down your app
pm2 stop union-api
# Wait for alert (5 min)
# Restart app
pm2 start union-api

# Test Sentry
# Trigger a test error in your app
curl https://yourdomain.com/api/test-error

# Test logs
# Generate test log entry
curl https://yourdomain.com/api/representatives
# Check Logtail dashboard
```

### Verify Dashboards

1. UptimeRobot: Check all monitors are green
2. Sentry: Verify events are being captured
3. Google Analytics: Verify real-time users
4. APM: Check response times and throughput
5. Logs: Verify logs are being aggregated

---

## Complete Monitoring Setup

Your Union v2.9 platform now has comprehensive monitoring across:

✅ **Uptime** - UptimeRobot
✅ **Errors** - Sentry
✅ **Logs** - Better Stack/Logtail
✅ **Analytics** - Google Analytics
✅ **Performance** - New Relic or Datadog
✅ **Infrastructure** - CloudWatch (if on AWS)

**You're now production-ready with enterprise-grade monitoring!** 🚀
