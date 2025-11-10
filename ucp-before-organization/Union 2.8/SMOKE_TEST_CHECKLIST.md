# Union v2.9 - Smoke Test Checklist

## Overview

Complete this checklist after each deployment to verify that all critical functionality is working correctly in production.

**Estimated Time:** 15-20 minutes

---

## Pre-Test Setup

- [ ] Production URL: `___________________________`
- [ ] Tester Name: `___________________________`
- [ ] Test Date: `___________________________`
- [ ] Deployment Version: `___________________________`
- [ ] Browser(s) Used: `___________________________`

---

## 1. Infrastructure & Health Checks

### 1.1 Server Health

- [ ] **Health Endpoint Accessible**
  ```bash
  curl https://yourdomain.com/health
  ```
  - Expected: `{"status":"healthy", ...}`
  - Status Code: 200

- [ ] **Server Response Time**
  - Health check responds in < 500ms
  - No timeouts

- [ ] **Environment Variables**
  - NODE_ENV=production
  - No development settings exposed

### 1.2 SSL/HTTPS

- [ ] **HTTPS Enabled**
  - Visit: `https://yourdomain.com`
  - Green padlock visible in browser
  - Certificate valid and trusted

- [ ] **HTTP Redirect**
  - Visit: `http://yourdomain.com`
  - Automatically redirects to HTTPS
  - No mixed content warnings

- [ ] **SSL Certificate**
  - Certificate not expired
  - Certificate matches domain
  - Certificate chain valid

### 1.3 DNS & Domain

- [ ] **Domain Resolution**
  ```bash
  nslookup yourdomain.com
  ```
  - Resolves to correct IP

- [ ] **WWW Subdomain**
  - `www.yourdomain.com` works
  - Redirects or resolves correctly

---

## 2. Frontend Tests

### 2.1 Homepage

- [ ] **Homepage Loads**
  - Visit: `https://yourdomain.com`
  - Page loads completely
  - No JavaScript errors in console (F12)

- [ ] **Visual Elements**
  - Union logo/header visible
  - "Enter your ZIP code" input field visible
  - Search button functional
  - Footer displays correctly

- [ ] **Responsive Design**
  - Test on desktop (resize window)
  - Test on mobile view (DevTools responsive mode)
  - All elements scale correctly

### 2.2 Search Functionality

- [ ] **ZIP Code Search**
  - Enter test ZIP: `10001` (NYC)
  - Click search
  - Results display within 3 seconds
  - Representative cards appear

- [ ] **Search Results Display**
  - Representative photos load (or initials show)
  - Names displayed correctly
  - Party affiliation shown (D/R/I)
  - State and district information visible

- [ ] **Multiple ZIP Codes**
  - Test ZIP: `90210` (Beverly Hills)
  - Test ZIP: `02101` (Boston)
  - Test ZIP: `77001` (Houston)
  - All return valid results

### 2.3 Representative Details

- [ ] **Profile Information**
  - Click on a representative card
  - Detailed profile loads
  - Contact information visible (phone, office)
  - Social media links present

- [ ] **Voting Records** (if implemented)
  - Voting history displays
  - Recent votes visible
  - Vote descriptions readable

- [ ] **Committee Assignments**
  - Committees listed
  - Committee names correct
  - Leadership positions shown

### 2.4 Take Action Features

- [ ] **Contact Representative**
  - "Contact" button works
  - Opens email client or contact form
  - Pre-fills representative information

- [ ] **Social Media Links**
  - Twitter link works (if available)
  - Facebook link works (if available)
  - Links open in new tab

- [ ] **Phone Numbers**
  - Phone numbers displayed correctly
  - Click-to-call works on mobile

---

## 3. API Tests

### 3.1 API Endpoints

- [ ] **Representatives API**
  ```bash
  curl https://yourdomain.com/api/representatives
  ```
  - Returns 200 status
  - Returns JSON data
  - Contains array of representatives
  - Response time < 2 seconds

- [ ] **Geocoding API** (if exposed)
  ```bash
  curl https://yourdomain.com/api/geocodio?zip=10001
  ```
  - Returns location data
  - Lat/lng coordinates present

- [ ] **Health API**
  ```bash
  curl https://yourdomain.com/api/health
  ```
  - Returns cache statistics
  - Shows uptime
  - Reports system status

### 3.2 API Performance

- [ ] **Response Times**
  - First request (cold cache): < 2 seconds
  - Cached request: < 500ms
  - No 5xx errors

- [ ] **Error Handling**
  - Invalid ZIP code returns appropriate error
  - Missing parameters handled gracefully
  - Error messages user-friendly

### 3.3 Rate Limiting

- [ ] **Rate Limit Not Triggered (Normal Use)**
  - Make 10 requests in succession
  - All requests succeed
  - No 429 status codes

- [ ] **Rate Limit Works (Excessive Use)**
  ```bash
  for i in {1..110}; do curl https://yourdomain.com/api/representatives; done
  ```
  - After 100 requests, returns 429
  - Error message explains rate limit

---

## 4. Caching & Performance

### 4.1 Cache Functionality

- [ ] **Redis/Cache Working**
  - First search for ZIP 10001: ~2 seconds
  - Second search for ZIP 10001: < 500ms
  - Cache hit rate visible in `/api/health`

- [ ] **Cache Statistics**
  ```bash
  curl https://yourdomain.com/api/health
  ```
  - Cache mode: redis or memory
  - Hit rate > 0% after testing
  - No cache errors

### 4.2 Service Worker

- [ ] **Service Worker Registered**
  - Open DevTools → Application → Service Workers
  - Service worker status: "activated and running"
  - Scope: full domain

- [ ] **Offline Functionality**
  - Visit site, load a representative
  - Open DevTools → Network → Throttling → Offline
  - Refresh page
  - Page still loads from cache
  - Shows cached data

- [ ] **Cache Storage**
  - DevTools → Application → Cache Storage
  - `union-v2.9-cache` exists
  - `union-api-cache` exists
  - Cached assets visible

### 4.3 Image Optimization

- [ ] **Lazy Loading**
  - Open DevTools → Network
  - Scroll down representative list
  - Images load as you scroll (not all at once)
  - Network tab shows staggered image requests

- [ ] **Image Compression**
  - Representative photos load quickly
  - No broken image icons

---

## 5. Security Tests

### 5.1 CORS

- [ ] **CORS Configured**
  - Open DevTools → Console
  - No CORS errors visible
  - API requests from frontend succeed

- [ ] **CORS Restrictions** (if applicable)
  ```bash
  curl -H "Origin: https://malicious-site.com" https://yourdomain.com/api/representatives
  ```
  - If CORS_ORIGIN is set, should block
  - If open, should allow (development only)

### 5.2 Security Headers

- [ ] **Security Headers Present**
  ```bash
  curl -I https://yourdomain.com
  ```
  - `X-Frame-Options: SAMEORIGIN`
  - `X-Content-Type-Options: nosniff`
  - `X-XSS-Protection: 1; mode=block`
  - `Strict-Transport-Security` (HTTPS only)

- [ ] **No Sensitive Data Exposed**
  - View page source
  - No API keys visible
  - No session secrets exposed
  - No environment variables in HTML

### 5.3 Input Validation

- [ ] **ZIP Code Validation**
  - Enter invalid ZIP: `ABCDE`
  - Appropriate error shown
  - No 500 errors

- [ ] **SQL Injection Protection**
  - Enter: `'; DROP TABLE representatives;--`
  - No database errors
  - Input sanitized

- [ ] **XSS Protection**
  - Enter: `<script>alert('XSS')</script>`
  - Script not executed
  - Input escaped or sanitized

---

## 6. Error Handling

### 6.1 404 Errors

- [ ] **404 Page**
  - Visit: `https://yourdomain.com/nonexistent-page`
  - Shows 404 error (not blank page)
  - Provides navigation back to home

### 6.2 API Errors

- [ ] **External API Failure**
  - If ProPublica API is down:
    - Shows user-friendly error message
    - Doesn't crash application
    - Logs error to Sentry (if configured)

- [ ] **Redis Failure**
  - App continues working
  - Falls back to in-memory cache
  - Logs warning but doesn't crash

---

## 7. Mobile & Browser Compatibility

### 7.1 Mobile Devices

- [ ] **Mobile Responsive**
  - Open on actual mobile device OR
  - Use Chrome DevTools → Toggle device toolbar
  - Test on: iPhone 12, iPad, Android

- [ ] **Touch Interactions**
  - Buttons tappable (not too small)
  - Search input works on mobile keyboard
  - Scrolling smooth

- [ ] **Mobile Performance**
  - Page loads in < 3 seconds on 4G
  - No layout shifts
  - Text readable without zooming

### 7.2 Browser Compatibility

Test on multiple browsers:

- [ ] **Chrome** (latest)
  - All features work
  - No console errors

- [ ] **Firefox** (latest)
  - All features work
  - No console errors

- [ ] **Safari** (latest, if available)
  - All features work
  - No console errors

- [ ] **Edge** (latest)
  - All features work
  - No console errors

---

## 8. Monitoring & Logging

### 8.1 Uptime Monitoring

- [ ] **UptimeRobot Configured**
  - Login to UptimeRobot
  - Monitor shows "Up"
  - Last check within 5 minutes

- [ ] **Health Check Endpoint**
  - UptimeRobot monitoring `/health`
  - No alerts triggered

### 8.2 Error Tracking

- [ ] **Sentry Configured** (if applicable)
  - Trigger test error
  - Error appears in Sentry dashboard
  - Error includes stack trace

### 8.3 Analytics

- [ ] **Google Analytics** (if configured)
  - Visit site
  - Check Google Analytics → Real-time
  - Your visit appears in real-time dashboard

---

## 9. Performance Metrics

### 9.1 Lighthouse Audit

Run Lighthouse audit (Chrome DevTools → Lighthouse):

- [ ] **Performance Score**
  - Target: ≥ 90
  - Actual: `_______`

- [ ] **Accessibility Score**
  - Target: ≥ 90
  - Actual: `_______`

- [ ] **Best Practices Score**
  - Target: ≥ 90
  - Actual: `_______`

- [ ] **SEO Score**
  - Target: ≥ 90
  - Actual: `_______`

### 9.2 Load Times

- [ ] **Time to First Byte (TTFB)**
  - Target: < 600ms
  - Actual: `_______`

- [ ] **First Contentful Paint (FCP)**
  - Target: < 1.8s
  - Actual: `_______`

- [ ] **Largest Contentful Paint (LCP)**
  - Target: < 2.5s
  - Actual: `_______`

- [ ] **Time to Interactive (TTI)**
  - Target: < 3.8s
  - Actual: `_______`

---

## 10. User Flow Tests

### 10.1 First-Time Visitor

Simulate new user visiting site:

1. - [ ] Homepage loads clearly
2. - [ ] Search prompt is obvious
3. - [ ] Enter ZIP code: `10001`
4. - [ ] Results appear quickly
5. - [ ] Click on representative
6. - [ ] Profile information comprehensive
7. - [ ] Contact options clear
8. - [ ] Can navigate back to search
9. - [ ] Can search another ZIP code

### 10.2 Returning Visitor

Test with cached data:

1. - [ ] Visit site (should load from cache)
2. - [ ] Search previous ZIP code
3. - [ ] Results load instantly (< 500ms)
4. - [ ] No loading delays

### 10.3 Power User

Test rapid usage:

1. - [ ] Search 5 different ZIP codes rapidly
2. - [ ] No rate limiting errors
3. - [ ] All results load correctly
4. - [ ] No performance degradation

---

## 11. Edge Cases

### 11.1 Unusual ZIP Codes

- [ ] **Territories**
  - Puerto Rico: `00901`
  - Returns territory representative

- [ ] **Small States**
  - Delaware: `19901`
  - Wyoming: `82001`
  - Returns at-large representative

- [ ] **Alaska/Hawaii**
  - Alaska: `99501`
  - Hawaii: `96801`
  - Returns correct representatives

### 11.2 Network Conditions

- [ ] **Slow 3G Simulation**
  - DevTools → Network → Slow 3G
  - Page still loads (may take longer)
  - No crashes or timeouts

- [ ] **Offline Mode**
  - Load site online
  - Switch to offline
  - Page still functional with cached data
  - Appropriate offline message shown

---

## 12. Post-Deployment Verification

### 12.1 Monitoring Alerts

- [ ] **No Alerts Triggered**
  - Check email for alerts
  - Check Slack for notifications
  - All systems green

### 12.2 Log Review

- [ ] **No Critical Errors in Logs**
  ```bash
  # Heroku
  heroku logs --tail

  # DigitalOcean/EC2
  pm2 logs union-api

  # AWS
  eb logs
  ```
  - No 5xx errors
  - No uncaught exceptions
  - Normal INFO/DEBUG logs only

### 12.3 Resource Usage

- [ ] **Server Resources Normal**
  - CPU usage < 50%
  - Memory usage < 75%
  - Disk space sufficient
  - No swap usage

---

## Test Summary

### Overall Results

- **Tests Passed:** `_______ / _______`
- **Tests Failed:** `_______ / _______`
- **Critical Issues:** `_______`
- **Minor Issues:** `_______`

### Critical Issues Found

1. `_____________________________________________`
2. `_____________________________________________`
3. `_____________________________________________`

### Minor Issues Found

1. `_____________________________________________`
2. `_____________________________________________`
3. `_____________________________________________`

### Recommendations

1. `_____________________________________________`
2. `_____________________________________________`
3. `_____________________________________________`

---

## Sign-Off

- [ ] **All Critical Tests Passed**
- [ ] **No Blocking Issues**
- [ ] **Ready for Production Traffic**
- [ ] **Monitoring Configured and Active**

**Tested By:** `___________________________`
**Date:** `___________________________`
**Signature:** `___________________________`

**Approved By:** `___________________________`
**Date:** `___________________________`
**Signature:** `___________________________`

---

## Quick Test Script

For rapid smoke testing, run this script:

```bash
#!/bin/bash

# Union v2.9 Quick Smoke Test
BASE_URL="https://yourdomain.com"

echo "🧪 Union v2.9 Smoke Test"
echo "========================"
echo ""

# Test 1: Health Check
echo "✓ Testing health endpoint..."
curl -f -s "${BASE_URL}/health" > /dev/null && echo "  ✅ PASS" || echo "  ❌ FAIL"

# Test 2: Homepage
echo "✓ Testing homepage..."
curl -f -s "${BASE_URL}/" > /dev/null && echo "  ✅ PASS" || echo "  ❌ FAIL"

# Test 3: API
echo "✓ Testing API endpoint..."
curl -f -s "${BASE_URL}/api/representatives" > /dev/null && echo "  ✅ PASS" || echo "  ❌ FAIL"

# Test 4: HTTPS Redirect
echo "✓ Testing HTTPS redirect..."
curl -s -o /dev/null -w "%{http_code}" "http://yourdomain.com" | grep -q "301\|302" && echo "  ✅ PASS" || echo "  ❌ FAIL"

# Test 5: SSL Certificate
echo "✓ Testing SSL certificate..."
curl -f -s "${BASE_URL}" > /dev/null && echo "  ✅ PASS" || echo "  ❌ FAIL"

echo ""
echo "🎉 Smoke test complete!"
```

**Usage:**
```bash
chmod +x smoke_test.sh
./smoke_test.sh
```

---

## Automated Testing (Future Enhancement)

For continuous testing, consider implementing:

1. **Selenium/Puppeteer** - Automated browser testing
2. **Jest/Mocha** - Unit and integration tests
3. **Artillery/k6** - Load testing
4. **OWASP ZAP** - Security testing
5. **Pa11y** - Accessibility testing

---

**Smoke Test Checklist Complete!** ✅

Save this checklist and use it for every deployment to ensure consistent quality in production.
