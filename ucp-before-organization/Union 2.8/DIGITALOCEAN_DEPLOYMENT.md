# Union v2.9 - DigitalOcean Deployment Guide

## Prerequisites

- [DigitalOcean account](https://www.digitalocean.com/)
- Domain name (optional, but recommended)
- SSH key for secure access
- ProPublica API key
- Geocodio API key

---

## Quick Start Deployment

### 1. Create Droplet

1. Log in to [DigitalOcean](https://cloud.digitalocean.com/)
2. Click "Create" → "Droplets"
3. Choose configuration:
   - **Image**: Ubuntu 22.04 LTS
   - **Plan**: Basic ($6/month - 1GB RAM, 1 vCPU, 25GB SSD)
   - **Datacenter**: Choose closest to your users
   - **Authentication**: SSH keys (recommended)
   - **Hostname**: union-production
4. Click "Create Droplet"

### 2. Initial Server Setup

```bash
# SSH into your droplet
ssh root@your_droplet_ip

# Update system packages
apt update && apt upgrade -y

# Create non-root user
adduser unionapp
usermod -aG sudo unionapp

# Switch to new user
su - unionapp
```

### 3. Install Node.js

```bash
# Install Node.js 18.x LTS
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version
npm --version
```

### 4. Install Redis

```bash
# Install Redis
sudo apt install redis-server -y

# Configure Redis for production
sudo nano /etc/redis/redis.conf

# Find and change these lines:
# supervised no → supervised systemd
# bind 127.0.0.1 ::1 (keep this for security)

# Save and exit (Ctrl+X, Y, Enter)

# Restart Redis
sudo systemctl restart redis
sudo systemctl enable redis

# Test Redis
redis-cli ping
# Should return: PONG
```

### 5. Install Nginx

```bash
# Install Nginx
sudo apt install nginx -y

# Start Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Test - visit http://your_droplet_ip in browser
# Should see "Welcome to nginx"
```

### 6. Install PM2 (Process Manager)

```bash
# Install PM2 globally
sudo npm install -g pm2

# Configure PM2 to start on boot
pm2 startup systemd
# Follow the command it outputs
```

### 7. Deploy Application

```bash
# Create app directory
sudo mkdir -p /var/www/union
sudo chown unionapp:unionapp /var/www/union
cd /var/www/union

# Clone or upload your code
# Option A: Using Git
git clone https://github.com/yourusername/union-v2.9.git .

# Option B: Using SCP from local machine
# On your local machine:
# scp -r "Union 2.8" unionapp@your_droplet_ip:/var/www/union/

# Install dependencies
cd /var/www/union/backend
npm install --production

# Create .env file
nano .env
```

### 8. Configure Environment Variables

Add to `/var/www/union/backend/.env`:

```env
# Server
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# Security
SESSION_SECRET=your-strong-session-secret-at-least-64-chars
CORS_ORIGIN=https://yourdomain.com

# API Keys
PROPUBLICA_API_KEY=your-propublica-api-key
GEOCODIO_API_KEY=your-geocodio-api-key
CONGRESS_GOV_API_KEY=your-congress-gov-api-key

# Logging
LOG_LEVEL=info

# Cache
CACHE_TTL=86400
CACHE_CHECK_PERIOD=600
```

Save and exit (Ctrl+X, Y, Enter)

### 9. Start Application with PM2

```bash
cd /var/www/union/backend

# Start with PM2
pm2 start server.js --name union-api

# Save PM2 configuration
pm2 save

# Check status
pm2 status
pm2 logs union-api
```

### 10. Configure Nginx Reverse Proxy

```bash
# Create Nginx configuration
sudo nano /etc/nginx/sites-available/union
```

Add this configuration:

```nginx
# Union v2.9 Nginx Configuration

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Redirect HTTP to HTTPS (after SSL setup)
    # return 301 https://$server_name$request_uri;

    # Client body size limit
    client_max_body_size 10M;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss application/rss+xml font/truetype font/opentype application/vnd.ms-fontobject image/svg+xml;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # API proxy
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # WebSocket proxy
    location /socket.io {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        access_log off;
    }

    # Static files
    location / {
        root /var/www/union/backend/public;
        try_files $uri $uri/ /index.html;

        # Cache static assets
        location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Service worker (no cache)
    location = /service-worker.js {
        root /var/www/union/backend/public;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        expires 0;
    }

    # Deny access to hidden files
    location ~ /\. {
        deny all;
        access_log off;
        log_not_found off;
    }
}
```

Save and exit (Ctrl+X, Y, Enter)

Enable the site:

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/union /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### 11. Configure Firewall

```bash
# Allow SSH, HTTP, and HTTPS
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable

# Check status
sudo ufw status
```

### 12. Set Up SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Follow the prompts:
# - Enter email address
# - Agree to terms
# - Choose whether to redirect HTTP to HTTPS (recommended: yes)

# Test auto-renewal
sudo certbot renew --dry-run
```

Certbot automatically:
- Obtains SSL certificate
- Configures Nginx for HTTPS
- Sets up auto-renewal (runs twice daily)

### 13. Update CORS Origin

```bash
# Update .env with HTTPS domain
nano /var/www/union/backend/.env

# Change:
# CORS_ORIGIN=https://yourdomain.com

# Restart app
pm2 restart union-api
```

---

## Monitoring Setup

### 1. PM2 Monitoring

```bash
# View logs
pm2 logs union-api

# Monitor in real-time
pm2 monit

# View detailed info
pm2 info union-api

# View process list
pm2 list
```

### 2. System Monitoring

```bash
# Install htop
sudo apt install htop -y

# Monitor system resources
htop

# Check disk usage
df -h

# Check memory usage
free -h
```

### 3. Nginx Logs

```bash
# Access logs
sudo tail -f /var/log/nginx/access.log

# Error logs
sudo tail -f /var/log/nginx/error.log

# Application logs (PM2)
pm2 logs union-api --lines 100
```

### 4. External Monitoring - UptimeRobot

1. Visit [UptimeRobot](https://uptimerobot.com/)
2. Create free account
3. Add new monitor:
   - Type: HTTPS
   - URL: `https://yourdomain.com/health`
   - Interval: 5 minutes
   - Alert contacts: Your email/SMS

---

## Maintenance & Updates

### Deploy Updates

```bash
# Navigate to app directory
cd /var/www/union

# Pull latest code
git pull origin main

# Install new dependencies
cd backend
npm install --production

# Restart application
pm2 restart union-api

# Clear cache if needed
redis-cli FLUSHDB
```

### Zero-Downtime Deployment

```bash
# Reload app instead of restart
pm2 reload union-api

# This gracefully reloads without downtime
```

### Database Backup (if using PostgreSQL)

```bash
# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Backup database
pg_dump -U unionapp union_db > backup_$(date +%Y%m%d).sql

# Restore database
psql -U unionapp union_db < backup_20231201.sql
```

### Redis Backup

```bash
# Redis automatically saves to /var/lib/redis/dump.rdb

# Manual backup
redis-cli SAVE

# Copy backup
sudo cp /var/lib/redis/dump.rdb /backup/redis_$(date +%Y%m%d).rdb

# Configure Redis persistence
sudo nano /etc/redis/redis.conf
# Uncomment and set:
# save 900 1
# save 300 10
# save 60 10000
```

---

## Performance Optimization

### 1. Redis Optimization

```bash
sudo nano /etc/redis/redis.conf

# Increase max memory (example: 256MB)
maxmemory 256mb
maxmemory-policy allkeys-lru

# Save and restart
sudo systemctl restart redis
```

### 2. PM2 Cluster Mode

```bash
# Stop current instance
pm2 delete union-api

# Start in cluster mode (uses all CPU cores)
pm2 start server.js --name union-api -i max

# Save configuration
pm2 save
```

### 3. Nginx Caching

Add to Nginx config (`/etc/nginx/sites-available/union`):

```nginx
# Add above server block
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m max_size=100m inactive=60m;

# Add inside location /api block
proxy_cache api_cache;
proxy_cache_valid 200 10m;
proxy_cache_bypass $http_cache_control;
add_header X-Proxy-Cache $upstream_cache_status;
```

### 4. Enable HTTP/2

```bash
# Already enabled by Certbot, verify:
sudo nano /etc/nginx/sites-available/union

# Should see:
# listen 443 ssl http2;
```

---

## Security Hardening

### 1. Secure Redis

```bash
# Set Redis password
sudo nano /etc/redis/redis.conf

# Uncomment and set:
requirepass your-strong-redis-password

# Restart Redis
sudo systemctl restart redis

# Update .env
nano /var/www/union/backend/.env
# Add:
REDIS_PASSWORD=your-strong-redis-password

# Restart app
pm2 restart union-api
```

### 2. Automatic Security Updates

```bash
# Install unattended-upgrades
sudo apt install unattended-upgrades -y

# Enable automatic security updates
sudo dpkg-reconfigure --priority=low unattended-upgrades
```

### 3. Fail2Ban (SSH Protection)

```bash
# Install Fail2Ban
sudo apt install fail2ban -y

# Start Fail2Ban
sudo systemctl start fail2ban
sudo systemctl enable fail2ban
```

### 4. Disable Root Login

```bash
# Edit SSH config
sudo nano /etc/ssh/sshd_config

# Change:
# PermitRootLogin no

# Restart SSH
sudo systemctl restart ssh
```

---

## Troubleshooting

### Application Not Starting

```bash
# Check PM2 logs
pm2 logs union-api --lines 50

# Check app status
pm2 status

# Restart app
pm2 restart union-api

# Check if port 3000 is in use
sudo lsof -i :3000
```

### Nginx Issues

```bash
# Test Nginx configuration
sudo nginx -t

# Check Nginx status
sudo systemctl status nginx

# Restart Nginx
sudo systemctl restart nginx

# Check error logs
sudo tail -f /var/log/nginx/error.log
```

### Redis Connection Failed

```bash
# Check if Redis is running
sudo systemctl status redis

# Test Redis connection
redis-cli ping

# Restart Redis
sudo systemctl restart redis

# Check Redis logs
sudo tail -f /var/log/redis/redis-server.log
```

### SSL Certificate Issues

```bash
# Renew certificate manually
sudo certbot renew

# Check certificate status
sudo certbot certificates

# Force renewal
sudo certbot renew --force-renewal
```

### Out of Memory

```bash
# Check memory usage
free -h

# Restart app to free memory
pm2 restart union-api

# Clear system cache
sudo sync && sudo sh -c "echo 3 > /proc/sys/vm/drop_caches"

# Consider upgrading droplet
```

---

## Rollback Procedures

### Quick Rollback

```bash
cd /var/www/union

# Revert to previous commit
git log --oneline -10
git reset --hard commit-hash

# Reinstall dependencies
cd backend
npm install --production

# Restart app
pm2 restart union-api
```

### Restore from Backup

```bash
# Restore code
cd /var/www/union
rm -rf *
tar -xzf /backup/union-backup-20231201.tar.gz

# Restore Redis
sudo systemctl stop redis
sudo cp /backup/redis_20231201.rdb /var/lib/redis/dump.rdb
sudo systemctl start redis

# Restart application
pm2 restart union-api
```

---

## Production Checklist

- [ ] Droplet created and configured
- [ ] Node.js installed (v18.x LTS)
- [ ] Redis installed and running
- [ ] Nginx installed and configured
- [ ] PM2 installed and configured
- [ ] Application deployed
- [ ] Environment variables configured
- [ ] PM2 process running
- [ ] Nginx reverse proxy configured
- [ ] Firewall configured (UFW)
- [ ] SSL certificate obtained and installed
- [ ] HTTPS redirect enabled
- [ ] CORS origin updated for production domain
- [ ] Redis password set (optional but recommended)
- [ ] Automatic security updates enabled
- [ ] Monitoring configured (UptimeRobot)
- [ ] Backup strategy implemented
- [ ] PM2 startup script configured
- [ ] Health check working: `https://yourdomain.com/health`
- [ ] API endpoints tested: `https://yourdomain.com/api/representatives`

---

## Cost Optimization

**Recommended Droplet Sizes:**

- **Development/Testing**: $6/month (1GB RAM)
- **Production (Low Traffic)**: $12/month (2GB RAM)
- **Production (High Traffic)**: $24/month (4GB RAM)

**Additional Services:**

- **Managed Redis**: $15/month (if you want managed Redis)
- **Backups**: $1.20/month (automated droplet backups)
- **Load Balancer**: $12/month (for high availability)

---

## Next Steps

1. ✅ **Test all features** - Run smoke tests
2. 📊 **Monitor performance** - Check PM2 metrics
3. 🔍 **Review logs** - Check for errors
4. 🚨 **Set up alerts** - UptimeRobot notifications
5. 💾 **Schedule backups** - Use DigitalOcean backups or cron jobs
6. 🔄 **Set up CI/CD** - Automate deployments with GitHub Actions
7. 🚀 **Scale as needed** - Upgrade droplet or add load balancer

**Your Union v2.9 platform is now live on DigitalOcean!** 🚀
