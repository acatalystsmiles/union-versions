# Union v2.8 - Production Deployment Guide

Complete guide for deploying Union v2.8 Federal Representatives Platform to production.

## Pre-Deployment Checklist

### 1. Environment Configuration
- [ ] Copy `.env.production` and configure all variables
- [ ] Set secure `SESSION_SECRET` (minimum 32 characters)
- [ ] Configure `PROPUBLICA_API_KEY` for live congressional data
- [ ] Set production `CORS_ORIGIN` to your domain
- [ ] Verify `FRONTEND_URL` matches your domain

### 2. Security
- [ ] Review all environment variables for sensitive data
- [ ] Ensure no development secrets in production config
- [ ] Configure SSL certificates for HTTPS
- [ ] Review rate limiting settings
- [ ] Enable production security headers

### 3. Performance
- [ ] Test with expected traffic load
- [ ] Verify caching is working properly
- [ ] Optimize static file serving
- [ ] Configure CDN if needed

## Deployment Options

### Option 1: PM2 Process Manager (Recommended)

#### Prerequisites
```bash
npm install -g pm2
```

#### Deployment Steps
```bash
# 1. Install dependencies
npm install --production

# 2. Configure environment
cp .env.production .env

# 3. Create logs directory
mkdir -p logs

# 4. Start with PM2
npm run pm2:start

# 5. Verify deployment
pm2 status
npm run health
```

#### PM2 Management Commands
```bash
# View logs
npm run pm2:logs

# Restart application
npm run pm2:restart

# Stop application
npm run pm2:stop

# Monitor processes
pm2 monit

# Auto-restart on server reboot
pm2 startup
pm2 save
```

### Option 2: Docker Deployment

#### Single Container
```bash
# Build image
npm run docker:build

# Run container
npm run docker:run

# Or with environment file
docker run -p 3000:3000 --env-file .env.production union-v2.8-backend
```

#### Docker Compose (Full Stack)
```bash
# Configure environment
cp backend/.env.production backend/.env.production

# Start full stack
npm run docker:compose

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Option 3: Traditional Node.js

#### System Service Setup
```bash
# 1. Install dependencies
npm install --production

# 2. Configure environment
cp .env.production .env

# 3. Start production server
npm run start:prod
```

#### Systemd Service (Linux)
Create `/etc/systemd/system/union-v2.8.service`:
```ini
[Unit]
Description=Union v2.8 Backend Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/union-v2.8
ExecStart=/usr/bin/node server.js
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable union-v2.8
sudo systemctl start union-v2.8
```

## Reverse Proxy Configuration

### Nginx Configuration
Create `/etc/nginx/sites-available/union-v2.8`:
```nginx
server {
    listen 80;
    server_name union.gov www.union.gov;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name union.gov www.union.gov;

    # SSL Configuration
    ssl_certificate /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/key.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;

    # Serve frontend
    location / {
        root /var/www/union-v2.8/frontend;
        try_files $uri $uri/ /index.html;
        expires 1d;
    }

    # API proxy
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3000;
        access_log off;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/union-v2.8 /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Monitoring & Maintenance

### Health Monitoring
```bash
# Check application health
curl https://union.gov/health

# Check detailed status
curl https://union.gov/api/status

# Monitor logs
tail -f logs/union-v2.8.log

# Monitor PM2 processes
pm2 monit
```

### Log Management
Logs are automatically rotated with Winston configuration:
- `logs/union-v2.8.log` - Application logs
- `logs/error.log` - Error-only logs
- `logs/exceptions.log` - Uncaught exceptions
- `logs/rejections.log` - Unhandled promise rejections

### Performance Monitoring
Key metrics to monitor:
- Response time < 500ms
- Memory usage < 1GB
- Cache hit rate > 80%
- Error rate < 1%
- Uptime > 99.9%

## Security Considerations

### Environment Security
- Never commit `.env.production` to version control
- Use strong session secrets
- Configure firewall rules
- Enable fail2ban for SSH protection

### Application Security
- Rate limiting: 100 requests/hour per IP
- CORS restricted to production domain
- Helmet security headers enabled
- Input validation on all endpoints
- Secure error messages (no stack traces in production)

### SSL/TLS
- Use Let's Encrypt for free SSL certificates
- Configure strong cipher suites
- Enable HSTS headers
- Implement certificate pinning if needed

## Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000
# or
netstat -tlnp | grep 3000

# Kill process
sudo kill -9 <PID>
```

#### PM2 Process Not Starting
```bash
# Check PM2 logs
pm2 logs union-v2.8-backend

# Restart PM2
pm2 restart ecosystem.config.js

# Reset PM2
pm2 delete all
pm2 start ecosystem.config.js
```

#### Docker Issues
```bash
# View container logs
docker logs union-v2.8-backend

# Access container shell
docker exec -it union-v2.8-backend sh

# Remove all containers and rebuild
docker-compose down
docker system prune -a
docker-compose up --build
```

### Performance Issues
- Check memory usage: `free -h`
- Monitor CPU: `top` or `htop`
- Check disk space: `df -h`
- Review application logs for errors
- Monitor cache hit rates in `/api/status`

## Backup Strategy

### Database
Union v2.8 uses in-memory caching only, so no database backup needed.

### Configuration
Backup these critical files:
- `.env.production`
- `ecosystem.config.js`
- Nginx configuration
- SSL certificates

### Logs
Configure log rotation and archival:
```bash
# Compress and archive old logs
gzip logs/*.log.1
tar -czf logs-backup-$(date +%Y%m%d).tar.gz logs/*.gz
```

## Scaling Considerations

### Horizontal Scaling
- Use PM2 cluster mode for multi-core utilization
- Deploy multiple instances behind load balancer
- Consider Redis for distributed caching

### Vertical Scaling
- Monitor memory usage and increase as needed
- Optimize cache settings for larger datasets
- Consider CDN for static assets

## Support & Maintenance

### Regular Maintenance
- [ ] Weekly log review
- [ ] Monthly security updates
- [ ] Quarterly performance review
- [ ] Annual SSL certificate renewal

### Emergency Contacts
- Server Administrator: [contact]
- DNS Provider: [contact]
- SSL Provider: [contact]
- API Provider (ProPublica): [contact]

---

## Quick Reference Commands

```bash
# Development
npm run dev

# Production deployment
npm run pm2:start

# Health check
curl https://union.gov/health

# View logs
npm run logs

# Restart service
npm run pm2:restart

# Docker deployment
npm run docker:compose
```

For additional support, refer to the main README.md file or contact the development team.