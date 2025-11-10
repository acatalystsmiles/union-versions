# Union v2.9 - Complete Deployment Guide

## Overview

This guide provides step-by-step instructions for deploying Union v2.9 to production on various hosting platforms.

---

## Quick Platform Comparison

| Platform | Best For | Difficulty | Cost | SSL | Scaling |
|----------|----------|------------|------|-----|---------|
| **Heroku** | Quick deployment | ⭐ Easy | $$ | Auto | Auto |
| **DigitalOcean** | Full control | ⭐⭐ Medium | $ | Manual | Manual |
| **AWS EB** | Enterprise scale | ⭐⭐ Medium | $$$ | Auto | Auto |
| **AWS EC2** | Maximum control | ⭐⭐⭐ Hard | $ | Manual | Manual |
| **Vercel** | Static frontend only | ⭐ Easy | Free | Auto | Auto |
| **Railway** | Simple full-stack | ⭐ Easy | $ | Auto | Auto |

**Recommendation for beginners:** Start with Heroku
**Recommendation for developers:** DigitalOcean
**Recommendation for enterprises:** AWS Elastic Beanstalk

---

## Pre-Deployment Checklist

Before deploying to any platform, complete these steps:

### 1. Obtain API Keys

- [ ] **ProPublica Congress API Key**
  - Get at: https://www.propublica.org/datastore/api/propublica-congress-api
  - Free tier: 5,000 requests/day

- [ ] **Geocodio API Key**
  - Get at: https://www.geocod.io/
  - Free tier: 2,500 requests/day

- [ ] **Congress.gov API Key** (optional)
  - Get at: https://api.congress.gov/sign-up/
  - Free, unlimited requests

### 2. Prepare Application

```bash
# Navigate to your Union folder
cd "Union 2.8"

# Ensure all dependencies are listed in package.json
cd backend
npm install

# Test locally
npm start

# Verify health endpoint
# Open browser: http://localhost:3000/health
# Should see: {"status":"healthy",...}

# Verify API endpoint
# Open browser: http://localhost:3000/api/representatives
# Should see congressional data
```

### 3. Environment Configuration

Review `.env.production.template` and prepare your environment variables:

```env
NODE_ENV=production
PROPUBLICA_API_KEY=your-key
GEOCODIO_API_KEY=your-key
SESSION_SECRET=your-generated-secret
CORS_ORIGIN=https://yourdomain.com
```

**Generate Session Secret:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4. Code Optimization

- [ ] Remove development logging
- [ ] Set NODE_ENV=production
- [ ] Enable caching (Redis recommended)
- [ ] Enable compression (already implemented)
- [ ] Configure CORS for production domain only

---

## Deployment Paths

### Path 1: Heroku (Easiest - Recommended for Beginners)

**Time to Deploy:** 15-30 minutes
**Monthly Cost:** $0-$42 (depending on add-ons)
**Documentation:** [HEROKU_DEPLOYMENT.md](./HEROKU_DEPLOYMENT.md)

**Quick Start:**
```bash
# Install Heroku CLI
npm install -g heroku

# Login
heroku login

# Create app
heroku create union-civic-platform

# Add Redis
heroku addons:create heroku-redis:mini

# Set environment variables
heroku config:set PROPUBLICA_API_KEY=your-key
heroku config:set GEOCODIO_API_KEY=your-key

# Deploy
git push heroku main

# Open app
heroku open
```

**Pros:**
- Zero server management
- Automatic SSL
- Free tier available
- Built-in monitoring
- Automatic deployments from GitHub

**Cons:**
- More expensive at scale
- Less control over infrastructure
- Apps sleep after 30 min inactivity (free tier)

---

### Path 2: DigitalOcean (Best Value)

**Time to Deploy:** 1-2 hours
**Monthly Cost:** $6-$24
**Documentation:** [DIGITALOCEAN_DEPLOYMENT.md](./DIGITALOCEAN_DEPLOYMENT.md)

**Quick Start:**
```bash
# Create droplet (via DO console)
# - Ubuntu 22.04 LTS
# - $6/month plan (1GB RAM)
# - Add SSH key

# SSH into droplet
ssh root@your_droplet_ip

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Redis & Nginx
sudo apt install redis-server nginx -y

# Deploy your code
git clone your-repo /var/www/union

# Configure and start
cd /var/www/union/backend
npm install --production
pm2 start server.js

# Configure Nginx reverse proxy
# Configure SSL with Let's Encrypt

# Done!
```

**Pros:**
- Full server control
- Better value for money
- No sleeping apps
- Simple pricing
- Great documentation

**Cons:**
- Manual server management
- Manual SSL setup
- Manual scaling
- Need to handle security updates

---

### Path 3: AWS Elastic Beanstalk (Enterprise)

**Time to Deploy:** 30-60 minutes
**Monthly Cost:** $42+ (with load balancer)
**Documentation:** [AWS_DEPLOYMENT.md](./AWS_DEPLOYMENT.md)

**Quick Start:**
```bash
# Install EB CLI
pip install awsebcli

# Initialize
eb init

# Create environment
eb create union-production

# Configure environment
eb setenv PROPUBLICA_API_KEY=your-key

# Deploy
eb deploy

# Open
eb open
```

**Pros:**
- Automatic scaling
- Load balancing included
- Enterprise-grade infrastructure
- Managed platform updates
- Integration with AWS services

**Cons:**
- More expensive
- Steeper learning curve
- Can be complex for small apps
- AWS-specific knowledge required

---

### Path 4: AWS EC2 (Maximum Control)

**Time to Deploy:** 2-3 hours
**Monthly Cost:** $8-$50
**Documentation:** [AWS_DEPLOYMENT.md](./AWS_DEPLOYMENT.md) (Option B)

Similar to DigitalOcean but on AWS infrastructure. Best if you're already using AWS services or need integration with other AWS products.

---

## Post-Deployment Steps

After deploying to any platform:

### 1. Verify Deployment

```bash
# Test health endpoint
curl https://yourdomain.com/health

# Expected response:
# {"status":"healthy","timestamp":"...","version":"2.8.0"}

# Test API endpoint
curl https://yourdomain.com/api/representatives

# Should return congressional data
```

### 2. Configure Monitoring

Follow [MONITORING_SETUP.md](./MONITORING_SETUP.md) to set up:

- **UptimeRobot** - Uptime monitoring (free)
- **Sentry** - Error tracking (free tier)
- **Google Analytics** - Usage analytics (free)
- **Better Stack** - Log aggregation (free tier)

### 3. Set Up Alerts

Configure alerts for:
- Service downtime (immediate email/SMS)
- High error rates
- SSL certificate expiration
- Resource usage (CPU, memory)

### 4. Configure Domain (Optional)

If using a custom domain:

1. Purchase domain (Namecheap, GoDaddy, etc.)
2. Configure DNS records:
   ```
   A Record: @ → your-server-ip
   CNAME: www → yourdomain.com
   ```
3. Update CORS_ORIGIN environment variable
4. Obtain SSL certificate (Let's Encrypt or ACM)

### 5. Enable HTTPS

- **Heroku**: Automatic
- **Elastic Beanstalk**: Configure via console
- **DigitalOcean/EC2**: Use Certbot for Let's Encrypt

```bash
# DigitalOcean/EC2
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

### 6. Run Smoke Tests

See [SMOKE_TEST_CHECKLIST.md](./SMOKE_TEST_CHECKLIST.md) for complete testing procedures.

**Quick Smoke Test:**

```bash
# Health check
✓ https://yourdomain.com/health returns 200

# Homepage loads
✓ https://yourdomain.com/ displays correctly

# API works
✓ https://yourdomain.com/api/representatives returns data

# HTTPS enforced
✓ http://yourdomain.com redirects to https://

# Service worker active
✓ Check browser DevTools → Application → Service Workers
```

---

## Performance Optimization

After deployment, optimize performance:

### 1. Redis Caching

**Heroku:**
```bash
heroku addons:create heroku-redis:mini
```

**DigitalOcean/EC2:**
```bash
sudo apt install redis-server
```

**AWS:**
```bash
# Create ElastiCache Redis cluster via console
```

### 2. CDN (Optional)

For global distribution:

1. **CloudFlare** (easiest, free)
   - Add site to CloudFlare
   - Update nameservers
   - Enable CDN caching

2. **AWS CloudFront**
   - Create distribution
   - Point to your origin
   - Update DNS

### 3. Enable Monitoring

```bash
# Add monitoring environment variables
SENTRY_DSN=your-sentry-dsn
LOGTAIL_TOKEN=your-logtail-token
NEW_RELIC_LICENSE_KEY=your-newrelic-key
```

---

## Deployment Workflow

### Development → Staging → Production

```bash
# 1. Develop locally
git checkout -b feature/new-feature
# ... make changes ...
npm test
git commit -m "Add new feature"

# 2. Deploy to staging
git push origin feature/new-feature
# Deploy to staging environment
heroku pipeline:promote -a union-staging

# 3. Test in staging
# Run smoke tests
# Verify functionality

# 4. Deploy to production
git checkout main
git merge feature/new-feature
git push origin main
# Deploy to production
heroku pipeline:promote -a union-production
```

---

## Continuous Deployment

### GitHub Actions (Recommended)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: |
          cd backend
          npm ci

      - name: Run tests
        run: |
          cd backend
          npm test

      - name: Deploy to Heroku
        uses: akhileshns/heroku-deploy@v3.12.12
        with:
          heroku_api_key: ${{secrets.HEROKU_API_KEY}}
          heroku_app_name: "union-civic-platform"
          heroku_email: "your@email.com"
```

---

## Rollback Procedures

See [ROLLBACK_PROCEDURES.md](./ROLLBACK_PROCEDURES.md) for detailed instructions.

### Quick Rollback

**Heroku:**
```bash
heroku releases
heroku rollback v42
```

**DigitalOcean/EC2:**
```bash
cd /var/www/union
git log --oneline
git reset --hard previous-commit
pm2 restart union-api
```

**AWS EB:**
```bash
eb deploy --version previous-version
```

---

## Troubleshooting

### Common Issues

**1. Application won't start**
```bash
# Check logs
heroku logs --tail  # Heroku
pm2 logs            # DigitalOcean/EC2
eb logs --tail      # AWS

# Common causes:
- Missing environment variables
- Port binding issues
- Missing dependencies
```

**2. API returns 500 errors**
```bash
# Check Sentry for error details
# Verify API keys are set correctly
# Check if external APIs (ProPublica) are accessible
```

**3. Redis connection failed**
```bash
# App will fall back to in-memory cache
# Verify Redis is running
redis-cli ping  # Should return PONG

# Check Redis environment variables
```

**4. CORS errors**
```bash
# Update CORS_ORIGIN to match your domain
heroku config:set CORS_ORIGIN=https://yourdomain.com
```

---

## Cost Optimization

### Monthly Cost Estimates

**Minimal Setup (Small Traffic):**
- Heroku: $0 (free tier, with limitations)
- DigitalOcean: $6/month (basic droplet)
- AWS EC2: $8/month (t3.micro)

**Production Setup (Medium Traffic):**
- Heroku: $42/month (dyno + redis + monitoring)
- DigitalOcean: $18/month (droplet + backups + monitoring)
- AWS EB: $50/month (EC2 + load balancer + redis)

**Enterprise Setup (High Traffic):**
- AWS EB: $200+/month (auto-scaling, HA, monitoring)
- DigitalOcean: $100+/month (multiple droplets + load balancer)

---

## Security Checklist

- [ ] HTTPS enabled and enforced
- [ ] Environment variables secured (not in code)
- [ ] API keys rotated regularly
- [ ] CORS configured for production domain only
- [ ] Rate limiting enabled
- [ ] Security headers configured (Helmet)
- [ ] Redis password set (if publicly accessible)
- [ ] Firewall configured (UFW or security groups)
- [ ] SSH key-based authentication only
- [ ] Regular security updates applied
- [ ] Sentry configured for error tracking
- [ ] Monitoring and alerting active

---

## Support & Resources

### Documentation
- [Heroku Deployment](./HEROKU_DEPLOYMENT.md)
- [DigitalOcean Deployment](./DIGITALOCEAN_DEPLOYMENT.md)
- [AWS Deployment](./AWS_DEPLOYMENT.md)
- [Monitoring Setup](./MONITORING_SETUP.md)
- [Smoke Test Checklist](./SMOKE_TEST_CHECKLIST.md)
- [Rollback Procedures](./ROLLBACK_PROCEDURES.md)
- [Performance Optimization](./PERFORMANCE_OPTIMIZATION.md)

### External Resources
- [Node.js Deployment Best Practices](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
- [Express Production Best Practices](https://expressjs.com/en/advanced/best-practice-performance.html)
- [Redis Best Practices](https://redis.io/topics/config)

---

## Next Steps

1. ✅ Choose your deployment platform
2. ✅ Follow platform-specific guide
3. ✅ Configure environment variables
4. ✅ Deploy application
5. ✅ Set up monitoring
6. ✅ Run smoke tests
7. ✅ Configure custom domain (optional)
8. ✅ Enable HTTPS
9. ✅ Set up CI/CD (optional)
10. ✅ Celebrate! 🎉

**Your Union v2.9 Civic Platform is ready for production!** 🚀

---

## Getting Help

If you encounter issues during deployment:

1. Check the platform-specific documentation
2. Review application logs
3. Verify environment variables
4. Check monitoring dashboards (Sentry, UptimeRobot)
5. Test endpoints manually with curl
6. Review this deployment guide

**Remember:** The application is designed to be resilient. If Redis fails, it falls back to in-memory cache. If external APIs fail, errors are handled gracefully.
