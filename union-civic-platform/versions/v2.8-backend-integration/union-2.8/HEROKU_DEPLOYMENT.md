# Union v2.9 - Heroku Deployment Guide

## Prerequisites

- [Heroku account](https://signup.heroku.com/) (free tier available)
- [Heroku CLI](https://devcenter.heroku.com/articles/heroku-cli) installed
- Git installed
- ProPublica API key ([get here](https://www.propublica.org/datastore/api/propublica-congress-api))
- Geocodio API key ([get here](https://www.geocod.io/))

---

## Quick Start Deployment

### 1. Install Heroku CLI

**Windows:**
```powershell
# Using installer
# Download from: https://devcenter.heroku.com/articles/heroku-cli

# Or using Chocolatey
choco install heroku-cli
```

**macOS:**
```bash
brew tap heroku/brew && brew install heroku
```

**Linux:**
```bash
curl https://cli-assets.heroku.com/install.sh | sh
```

### 2. Login to Heroku

```bash
heroku login
```

This will open your browser for authentication.

### 3. Create Heroku App

```bash
cd "Union 2.8"

# Create app with automatic name
heroku create

# Or create with custom name
heroku create union-civic-platform

# Note the URL - this will be your production URL
# Example: https://union-civic-platform.herokuapp.com
```

### 4. Add Redis Add-on (Free)

```bash
# Add Heroku Redis (free tier)
heroku addons:create heroku-redis:mini

# This automatically sets REDIS_URL environment variable
```

### 5. Configure Environment Variables

```bash
# Required API keys
heroku config:set PROPUBLICA_API_KEY=your-propublica-api-key
heroku config:set GEOCODIO_API_KEY=your-geocodio-api-key

# Optional API keys
heroku config:set CONGRESS_GOV_API_KEY=your-congress-gov-api-key

# Session secret (generate random string)
heroku config:set SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")

# Environment
heroku config:set NODE_ENV=production
heroku config:set LOG_LEVEL=info

# Get your app URL first, then set CORS
heroku config:set CORS_ORIGIN=https://your-app-name.herokuapp.com

# Cache configuration
heroku config:set CACHE_TTL=86400
heroku config:set CACHE_CHECK_PERIOD=600
```

### 6. Deploy to Heroku

```bash
# Initialize git if not already done
git init
git add .
git commit -m "Initial Union v2.9 deployment"

# Add Heroku remote
heroku git:remote -a your-app-name

# Deploy
git push heroku main

# If your branch is named 'master'
# git push heroku master
```

### 7. Scale Dynos

```bash
# Ensure at least one web dyno is running
heroku ps:scale web=1
```

### 8. Open Your App

```bash
heroku open
```

Your Union v2.9 platform is now live!

---

## Post-Deployment Configuration

### Enable SSL (Automatic)

Heroku automatically provides SSL certificates for all apps on `herokuapp.com` domains. Your app is accessible via HTTPS by default.

**Custom Domain with SSL:**

```bash
# Add your custom domain
heroku domains:add www.yourdomain.com

# Heroku will provide DNS targets
# Configure your DNS provider to point to Heroku

# Heroku automatically provisions SSL certificate
heroku certs:auto:enable
```

### View Logs

```bash
# Real-time logs
heroku logs --tail

# Last 500 lines
heroku logs -n 500

# Filter by source
heroku logs --source app --tail
```

### Monitor Redis

```bash
# Open Redis dashboard
heroku addons:open heroku-redis

# View Redis info
heroku redis:info

# Check Redis credentials
heroku config:get REDIS_URL
```

---

## Environment Variables Reference

View all environment variables:

```bash
heroku config
```

Update environment variables:

```bash
heroku config:set VARIABLE_NAME=value
```

Remove environment variables:

```bash
heroku config:unset VARIABLE_NAME
```

---

## Monitoring Setup

### 1. Heroku Metrics (Built-in)

```bash
# View metrics dashboard
heroku open --app your-app-name
# Navigate to "Metrics" tab
```

Heroku provides:
- Response time
- Throughput
- Memory usage
- Error rates

### 2. Add Papertrail (Logging)

```bash
# Add Papertrail add-on (free tier)
heroku addons:create papertrail:chokin

# Open Papertrail dashboard
heroku addons:open papertrail
```

### 3. Add New Relic (APM)

```bash
# Add New Relic add-on
heroku addons:create newrelic:wayne

# Configure New Relic
heroku config:set NEW_RELIC_APP_NAME="Union v2.9"
heroku config:set NEW_RELIC_LOG=stdout
```

### 4. External Monitoring - UptimeRobot

1. Visit [UptimeRobot](https://uptimerobot.com/)
2. Create free account
3. Add new monitor:
   - Type: HTTPS
   - URL: `https://your-app-name.herokuapp.com/health`
   - Interval: 5 minutes
   - Alert contacts: Your email/SMS

---

## Performance Optimization on Heroku

### 1. Upgrade Redis (if needed)

```bash
# View Redis plans
heroku addons:services heroku-redis

# Upgrade to premium plan
heroku addons:upgrade heroku-redis:premium-0
```

### 2. Scale Dynos

```bash
# Scale to multiple dynos
heroku ps:scale web=2

# Upgrade to performance dyno
heroku ps:type performance-m
```

### 3. Enable Preboot

```bash
# Prevents downtime during deploys
heroku features:enable preboot
```

### 4. Add CDN (CloudFlare)

1. Sign up at [CloudFlare](https://www.cloudflare.com/)
2. Add your domain
3. Update nameservers
4. Enable CDN and caching rules

---

## Database Setup (Optional)

If you add PostgreSQL in the future:

```bash
# Add Heroku Postgres (free tier)
heroku addons:create heroku-postgresql:mini

# This automatically sets DATABASE_URL

# Access database
heroku pg:psql
```

---

## Troubleshooting

### App Not Starting

```bash
# Check logs
heroku logs --tail

# Check dyno status
heroku ps

# Restart app
heroku restart
```

### Redis Connection Issues

```bash
# Check Redis status
heroku redis:info

# Check if REDIS_URL is set
heroku config:get REDIS_URL

# The app will fall back to in-memory cache if Redis fails
```

### Port Issues

Heroku assigns the port dynamically via `PORT` environment variable. Ensure your `server.js` uses:

```javascript
const port = process.env.PORT || 3000;
```

### CORS Errors

Update CORS origin to match your Heroku URL:

```bash
heroku config:set CORS_ORIGIN=https://your-app-name.herokuapp.com
```

### Out of Memory

```bash
# Check memory usage
heroku ps

# Upgrade dyno type
heroku ps:type performance-m
```

---

## Continuous Deployment

### GitHub Integration

1. Go to Heroku Dashboard
2. Select your app
3. Navigate to "Deploy" tab
4. Connect to GitHub repository
5. Enable automatic deploys from main branch
6. Enable "Wait for CI to pass before deploy"

### Manual Deployment

```bash
# Deploy specific branch
git push heroku feature-branch:main

# Deploy specific commit
git push heroku commit-hash:main
```

---

## Rollback Procedures

### Rollback to Previous Release

```bash
# View release history
heroku releases

# Rollback to previous release
heroku rollback

# Rollback to specific version
heroku rollback v42
```

### Emergency Maintenance Mode

```bash
# Enable maintenance mode
heroku maintenance:on

# Disable maintenance mode
heroku maintenance:off
```

---

## Backup and Recovery

### Manual Backup

```bash
# Backup Redis (if using persistence)
heroku redis:backups:capture --app your-app-name

# Download Redis backup
heroku redis:backups:download --app your-app-name
```

### Database Backup (if using PostgreSQL)

```bash
# Create backup
heroku pg:backups:capture

# Download backup
heroku pg:backups:download

# Restore from backup
heroku pg:backups:restore backup-url --app your-app-name
```

---

## Cost Optimization

### Free Tier Limits

- 550-1000 free dyno hours per month
- Dynos sleep after 30 minutes of inactivity
- Mini Redis: 25 MB storage
- Mini PostgreSQL: 10,000 rows

### Keep App Awake

Add to your `server.js` (optional):

```javascript
// Ping yourself every 25 minutes to prevent sleep
if (process.env.HEROKU_APP_NAME) {
  setInterval(() => {
    http.get(`http://${process.env.HEROKU_APP_NAME}.herokuapp.com/health`);
  }, 25 * 60 * 1000);
}
```

Or use external service like [Kaffeine](https://kaffeine.herokuapp.com/)

---

## Production Checklist

- [ ] Heroku app created
- [ ] Redis add-on added
- [ ] All environment variables configured
- [ ] ProPublica API key added
- [ ] Geocodio API key added
- [ ] Session secret generated and added
- [ ] CORS_ORIGIN set to production URL
- [ ] App deployed successfully
- [ ] SSL certificate active (automatic)
- [ ] Health check endpoint working: `/health`
- [ ] API endpoints tested: `/api/representatives`
- [ ] Logging configured (Papertrail)
- [ ] Monitoring configured (UptimeRobot)
- [ ] Error tracking configured (optional: Sentry)
- [ ] Performance monitoring (optional: New Relic)
- [ ] Custom domain configured (optional)
- [ ] Backup strategy implemented
- [ ] Rollback procedure tested

---

## Support Resources

- [Heroku Dev Center](https://devcenter.heroku.com/)
- [Heroku Node.js Support](https://devcenter.heroku.com/articles/getting-started-with-nodejs)
- [Heroku Redis Docs](https://devcenter.heroku.com/articles/heroku-redis)
- [Heroku Status](https://status.heroku.com/)

---

## Next Steps After Deployment

1. ✅ **Test all features** - Run smoke tests
2. 📊 **Monitor performance** - Check response times
3. 🔍 **Review logs** - Ensure no errors
4. 🚨 **Set up alerts** - UptimeRobot notifications
5. 📈 **Analyze usage** - Track user engagement
6. 🔄 **Plan updates** - Set up CI/CD pipeline
7. 💾 **Schedule backups** - Implement backup strategy

**Your Union v2.9 platform is now live on Heroku!** 🚀
