# Union v2.9 - Rollback Procedures

## Overview

This document provides step-by-step procedures for rolling back Union v2.9 to a previous working version in case of deployment issues or critical bugs.

**Golden Rule:** Always test rollback procedures in staging before production deployment.

---

## When to Rollback

### Immediate Rollback (P0 - Critical)

Rollback immediately if:
- ✅ Service is completely down (5+ minutes)
- ✅ Critical security vulnerability discovered
- ✅ Data corruption or loss occurring
- ✅ Complete feature failure affecting all users
- ✅ External API integration completely broken
- ✅ Database connection failures

### Planned Rollback (P1 - High)

Schedule rollback within 1 hour if:
- ⚠️ Major feature broken (but service operational)
- ⚠️ High error rate (>10% of requests failing)
- ⚠️ Severe performance degradation (>5 second response times)
- ⚠️ Authentication/authorization issues

### Monitor and Fix Forward (P2 - Medium)

Consider fixing forward instead of rollback if:
- ℹ️ Minor bugs affecting < 10% of users
- ℹ️ Non-critical feature issues
- ℹ️ Cosmetic problems
- ℹ️ Issues with workarounds available

---

## Pre-Rollback Checklist

Before initiating rollback:

- [ ] Identify the issue causing rollback need
- [ ] Document the problem (screenshots, error logs)
- [ ] Verify previous version was working correctly
- [ ] Notify team members of rollback decision
- [ ] Set up incident communication channel
- [ ] Create rollback ticket/incident report
- [ ] Enable maintenance mode (if applicable)

---

## Heroku Rollback

### Quick Rollback (Recommended)

```bash
# 1. View recent releases
heroku releases --app union-civic-platform

# Output example:
# v42  Deploy abc123  user@email.com  2023/12/01 10:30:00
# v41  Deploy def456  user@email.com  2023/12/01 09:00:00  (current)
# v40  Deploy ghi789  user@email.com  2023/11/30 14:00:00

# 2. Rollback to previous release
heroku rollback --app union-civic-platform

# Or rollback to specific version
heroku rollback v40 --app union-civic-platform

# 3. Verify rollback
heroku ps --app union-civic-platform
heroku logs --tail --app union-civic-platform

# 4. Test application
curl https://union-civic-platform.herokuapp.com/health
```

**Estimated Time:** 2-3 minutes

### Rollback Environment Variables

If environment variables changed:

```bash
# 1. View config history (note: Heroku doesn't store config history)
# You should maintain a .env.backup file

# 2. Restore previous environment variables
heroku config:set \
  VARIABLE_NAME=previous-value \
  --app union-civic-platform

# 3. Restart application
heroku restart --app union-civic-platform
```

### Rollback Redis Data

```bash
# 1. Check if Redis backup exists
heroku redis:backups --app union-civic-platform

# 2. Restore from backup (if available)
heroku redis:backups:restore \
  --app union-civic-platform \
  --backup backup-url

# Note: Redis data is cache, usually safe to clear
# 3. Alternative: Clear cache and let it rebuild
heroku redis:cli --app union-civic-platform
# In Redis CLI:
FLUSHDB
```

---

## DigitalOcean Rollback

### Git-Based Rollback

```bash
# 1. SSH into droplet
ssh unionapp@your-droplet-ip

# 2. Navigate to application directory
cd /var/www/union

# 3. View git commit history
git log --oneline -10

# Output:
# abc123 (HEAD) Fix: Update API endpoint
# def456 Feature: Add new search
# ghi789 Deploy: Version 2.9.0

# 4. Identify working commit (e.g., ghi789)
git reset --hard ghi789

# 5. Reinstall dependencies (if package.json changed)
cd backend
npm install --production

# 6. Clear Redis cache
redis-cli FLUSHDB

# 7. Restart application
pm2 restart union-api

# 8. Verify logs
pm2 logs union-api --lines 50

# 9. Test application
curl http://localhost:3000/health
```

**Estimated Time:** 5-10 minutes

### Snapshot Rollback (Full Server Restore)

If git rollback isn't sufficient:

```bash
# 1. Go to DigitalOcean Control Panel
# 2. Navigate to Droplets → Your Droplet → Snapshots
# 3. Select snapshot from before the deployment
# 4. Click "Create Droplet from Snapshot"
# 5. Update Elastic IP to point to new droplet (if using)
# 6. Update DNS A record to new droplet IP (if not using Elastic IP)

# Alternative: Restore snapshot to existing droplet
# This will destroy current droplet and restore from snapshot
```

**Estimated Time:** 15-20 minutes (includes DNS propagation)

### Nginx Configuration Rollback

```bash
# If Nginx config changed

# 1. Restore previous config
sudo cp /etc/nginx/sites-available/union.backup /etc/nginx/sites-available/union

# 2. Test config
sudo nginx -t

# 3. Reload Nginx
sudo systemctl reload nginx

# 4. Check status
sudo systemctl status nginx
```

---

## AWS Elastic Beanstalk Rollback

### Quick Rollback

```bash
# 1. View application versions
eb appversion --app union-civic-platform

# Output:
# v42 - 2023-12-01 10:30 (current)
# v41 - 2023-12-01 09:00
# v40 - 2023-11-30 14:00

# 2. Deploy previous version
eb deploy --version v41

# Or use AWS Console:
# Elastic Beanstalk → Environments → Application versions → Deploy

# 3. Monitor deployment
eb health

# 4. View logs
eb logs

# 5. Test application
curl https://union-production.us-east-1.elasticbeanstalk.com/health
```

**Estimated Time:** 5-10 minutes

### Environment Rollback

If environment is corrupted:

```bash
# 1. Create new environment from saved configuration
eb create union-production-rollback \
  --cfg saved-config-name \
  --cname union-production

# 2. Verify new environment
eb health union-production-rollback

# 3. Swap CNAMEs (zero-downtime swap)
eb swap union-production-rollback --destination_name union-production

# 4. Terminate old environment (after verification)
eb terminate union-production-old
```

---

## AWS EC2 Rollback

### Git-Based Rollback

Same as DigitalOcean procedure:

```bash
# 1. SSH into EC2 instance
ssh -i your-key.pem ubuntu@ec2-instance-ip

# 2. Navigate to app directory
cd /var/www/union

# 3. Rollback code
git reset --hard previous-commit

# 4. Reinstall dependencies
cd backend
npm install --production

# 5. Restart application
pm2 restart union-api

# 6. Clear cache
redis-cli FLUSHDB
```

### AMI Rollback (Full Instance Restore)

```bash
# Using AWS CLI:

# 1. List AMIs
aws ec2 describe-images \
  --owners self \
  --filters "Name=name,Values=union-backup-*"

# 2. Launch instance from AMI
aws ec2 run-instances \
  --image-id ami-abc12345 \
  --instance-type t3.micro \
  --key-name your-key-pair \
  --security-group-ids sg-12345678

# 3. Update Elastic IP association
aws ec2 associate-address \
  --instance-id i-newinstance123 \
  --allocation-id eipalloc-12345678

# Or use AWS Console:
# EC2 → AMIs → Select backup AMI → Launch
# EC2 → Elastic IPs → Associate with new instance
```

**Estimated Time:** 10-15 minutes

---

## Database Rollback (If Applicable)

### PostgreSQL Rollback

```bash
# 1. Stop application (prevent new writes)
pm2 stop union-api  # or heroku maintenance:on

# 2. List backups
# Heroku:
heroku pg:backups --app union-civic-platform

# DigitalOcean/EC2:
ls -lh /backup/

# 3. Restore from backup
# Heroku:
heroku pg:backups:restore backup-url DATABASE_URL --app union-civic-platform

# DigitalOcean/EC2:
psql -U unionapp union_db < /backup/union_db_20231201.sql

# 4. Verify restoration
psql -U unionapp union_db -c "SELECT COUNT(*) FROM representatives;"

# 5. Restart application
pm2 start union-api  # or heroku maintenance:off
```

### Redis Rollback

```bash
# Redis is cache, usually safe to clear

# Option 1: Clear all cache (safest)
redis-cli FLUSHDB

# Option 2: Restore from backup (if available)
# Stop Redis
sudo systemctl stop redis

# Restore backup
sudo cp /backup/redis_20231201.rdb /var/lib/redis/dump.rdb

# Start Redis
sudo systemctl start redis

# Verify
redis-cli PING  # Should return PONG
```

---

## Environment Variable Rollback

### Heroku

```bash
# Unfortunately, Heroku doesn't track config history
# You must maintain a backup

# 1. Restore from your backup file
cat .env.backup | while read line; do
  heroku config:set "$line" --app union-civic-platform
done

# 2. Restart
heroku restart --app union-civic-platform
```

### DigitalOcean/EC2

```bash
# 1. SSH into server
ssh unionapp@your-droplet-ip

# 2. Restore .env from backup
cd /var/www/union/backend
cp .env.backup .env

# Or use git
git checkout previous-commit -- .env

# 3. Restart application
pm2 restart union-api
```

---

## Monitoring During Rollback

### Real-Time Monitoring

```bash
# Heroku
heroku logs --tail --app union-civic-platform

# DigitalOcean/EC2
pm2 logs union-api --lines 100

# AWS EB
eb logs --stream
```

### Health Checks

```bash
# Continuous health check during rollback
while true; do
  echo "$(date): $(curl -s -o /dev/null -w '%{http_code}' https://yourdomain.com/health)"
  sleep 5
done

# Should consistently return 200
```

### Error Rate Monitoring

Check Sentry for error rate:
1. Open Sentry dashboard
2. View real-time error stream
3. Compare error rate before/after rollback

---

## Post-Rollback Checklist

After rollback completes:

- [ ] **Verify Health Endpoint**
  ```bash
  curl https://yourdomain.com/health
  ```

- [ ] **Run Smoke Tests**
  - Search for representatives (ZIP: 10001)
  - Verify API responses
  - Check frontend loads correctly

- [ ] **Check Monitoring Dashboards**
  - UptimeRobot shows "Up"
  - Sentry error rate decreased
  - Response times normalized

- [ ] **Verify User Flows**
  - Test search functionality
  - Test representative profiles
  - Test contact features

- [ ] **Clear CDN Cache** (if applicable)
  ```bash
  # CloudFlare
  # Caching → Purge Everything

  # AWS CloudFront
  aws cloudfront create-invalidation \
    --distribution-id E1234567890ABC \
    --paths "/*"
  ```

- [ ] **Disable Maintenance Mode**
  ```bash
  heroku maintenance:off --app union-civic-platform
  ```

- [ ] **Notify Team**
  - Update incident channel
  - Send all-clear notification
  - Schedule post-mortem meeting

- [ ] **Document Incident**
  - What went wrong
  - Why rollback was necessary
  - How long service was affected
  - What was learned

---

## Rollback Prevention

### Before Every Deployment

- [ ] Test thoroughly in staging environment
- [ ] Run automated test suite
- [ ] Perform code review
- [ ] Check dependencies for breaking changes
- [ ] Verify environment variables
- [ ] Create backup/snapshot before deployment
- [ ] Have rollback plan ready
- [ ] Deploy during low-traffic period

### Maintain Backups

```bash
# Daily backup script (cron job)
#!/bin/bash

DATE=$(date +%Y%m%d_%H%M%S)

# Backup code
cd /var/www/union
git archive --format=tar.gz HEAD > /backup/union_code_${DATE}.tar.gz

# Backup database (if applicable)
pg_dump -U unionapp union_db > /backup/union_db_${DATE}.sql

# Backup Redis
sudo cp /var/lib/redis/dump.rdb /backup/redis_${DATE}.rdb

# Backup .env
cp /var/www/union/backend/.env /backup/env_${DATE}.backup

# Delete backups older than 30 days
find /backup -name "union_*" -mtime +30 -delete

echo "Backup completed: ${DATE}"
```

Add to crontab:
```bash
# Run daily at 2 AM
0 2 * * * /usr/local/bin/backup_union.sh
```

---

## Rollback Decision Matrix

| Issue Severity | Response Time | Action | Rollback? |
|---------------|---------------|--------|-----------|
| **P0 - Critical** | Immediate | Stop deployment, rollback | ✅ Yes |
| Service down | < 5 min | Emergency rollback | ✅ Yes |
| Data corruption | < 5 min | Emergency rollback | ✅ Yes |
| Security breach | < 5 min | Emergency rollback | ✅ Yes |
| **P1 - High** | < 1 hour | Assess impact | ⚠️ Likely |
| Major feature broken | < 30 min | Quick fix or rollback | ⚠️ Maybe |
| High error rate | < 30 min | Investigate, rollback if unfixable | ⚠️ Maybe |
| **P2 - Medium** | < 4 hours | Monitor and fix | ❌ Unlikely |
| Minor bugs | Next deployment | Fix forward | ❌ No |
| **P3 - Low** | < 24 hours | Create ticket | ❌ No |

---

## Emergency Contacts

Document your team's emergency contacts:

| Role | Name | Phone | Email |
|------|------|-------|-------|
| Lead Developer | _______ | _______ | _______ |
| DevOps Engineer | _______ | _______ | _______ |
| Product Manager | _______ | _______ | _______ |
| On-Call Engineer | _______ | _______ | _______ |

**Incident Communication Channel:** _______________________

---

## Rollback Timing

**Average Rollback Times:**

| Platform | Git Rollback | Full Restore | Estimated Downtime |
|----------|-------------|--------------|-------------------|
| Heroku | 2-3 min | N/A | 2-3 min |
| DigitalOcean | 5-10 min | 15-20 min | 5-20 min |
| AWS EB | 5-10 min | 10-15 min | 5-15 min |
| AWS EC2 | 5-10 min | 10-15 min | 5-15 min |

---

## Testing Your Rollback Procedure

**Recommended:** Test rollback in staging quarterly

```bash
# Staging rollback drill

# 1. Deploy current version to staging
# 2. Deploy a "bad" version with intentional error
# 3. Detect the error
# 4. Execute rollback procedure
# 5. Verify rollback successful
# 6. Time the entire process
# 7. Document any issues encountered
```

---

## Post-Mortem Template

After each rollback, complete this template:

### Incident Summary
- **Date/Time:** _______________________
- **Duration:** _______________________
- **Severity:** _______________________
- **Impact:** _______________________

### Timeline
- **Detection:** _______________________
- **Rollback Started:** _______________________
- **Rollback Completed:** _______________________
- **Service Restored:** _______________________

### Root Cause
_______________________________________________________
_______________________________________________________

### Resolution
_______________________________________________________
_______________________________________________________

### Lessons Learned
_______________________________________________________
_______________________________________________________

### Action Items
1. _______________________________________________________
2. _______________________________________________________
3. _______________________________________________________

---

## Quick Reference Commands

### Heroku
```bash
heroku releases                     # View releases
heroku rollback                     # Rollback to previous
heroku rollback v40                 # Rollback to specific version
heroku logs --tail                  # Monitor logs
```

### DigitalOcean/EC2
```bash
git log --oneline -10               # View commits
git reset --hard commit-hash        # Rollback code
pm2 restart union-api               # Restart app
pm2 logs union-api                  # View logs
```

### AWS EB
```bash
eb appversion                       # List versions
eb deploy --version v41             # Deploy version
eb health                           # Check health
eb logs                             # View logs
```

---

**Rollback Procedures Complete!** ✅

Always remember: Rollback is a safety mechanism, not a failure. Quick, confident rollbacks minimize user impact and allow teams to deploy with confidence.
