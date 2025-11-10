# Union Civic Platform - Production Deployment Guide

**Version:** 1.0  
**Last Updated:** September 3, 2025  
**Environment:** Production Ready  

---

## 🚀 **Deployment Overview**

The Union Civic Platform is now production-ready with comprehensive containerization, environment management, monitoring, backup systems, and automated deployment scripts for multiple cloud platforms.

### **Architecture Components**
- **Backend API:** Node.js with Express
- **Database:** PostgreSQL with Redis caching
- **Frontend:** Static HTML/JS with Nginx
- **Monitoring:** Prometheus, Grafana, Loki
- **Containerization:** Docker & Docker Compose
- **Cloud Support:** AWS ECS, Azure Container Instances

---

## 📋 **Prerequisites**

### **Required Software**
- Docker 24+ and Docker Compose
- Node.js 18+ and npm 8+
- Git for version control
- curl for health checks

### **Cloud Platforms (Optional)**
- **AWS:** AWS CLI v2, configured credentials
- **Azure:** Azure CLI, active subscription
- **Kubernetes:** kubectl and helm (for K8s deployments)

### **Environment Variables**
Required environment variables must be set before deployment:

```bash
# Database
export DB_PASSWORD="your_secure_password_here"
export JWT_SECRET="your_jwt_secret_key_here"

# Optional API Keys
export PROPUBLICA_API_KEY="your_api_key"
export REDIS_PASSWORD="your_redis_password"
```

---

## 🏠 **Local Deployment**

### **Quick Start (Development)**
```bash
# Clone and navigate to project
git clone <repository>
cd Alpha-2.0-Next-Evolution

# Set environment variables
cp .env.example .env.local
# Edit .env.local with your values

# Start with Docker Compose
docker-compose up -d

# Verify deployment
curl http://localhost:3001/health
curl http://localhost:80/health
```

### **Production Local Deployment**
```bash
# Use production environment
cp .env.production .env
# Edit .env with production values

# Deploy with build and migrations
./scripts/deploy.sh local --build --migrate

# Monitor logs
docker-compose logs -f
```

---

## ☁️ **Cloud Deployment**

### **AWS Deployment (ECS + RDS)**

#### **Prerequisites**
```bash
# Install and configure AWS CLI
aws configure
aws sts get-caller-identity  # Verify credentials
```

#### **Deploy to AWS**
```bash
# Set required environment variables
export AWS_REGION="us-east-1"
export DB_PASSWORD="your_secure_password"
export JWT_SECRET="your_jwt_secret"

# Run AWS deployment script
./scripts/aws-deploy.sh

# Monitor deployment
aws ecs describe-services --cluster union-civic-cluster --services union-civic-backend
```

#### **AWS Resources Created**
- VPC with subnets and security groups
- RDS PostgreSQL instance
- ElastiCache Redis cluster
- ECR container registry
- ECS cluster with Fargate tasks
- CloudWatch logging

### **Azure Deployment (Container Instances)**

#### **Prerequisites**
```bash
# Install and login to Azure CLI
az login
az account show  # Verify subscription
```

#### **Deploy to Azure**
```bash
# Set required environment variables
export AZURE_LOCATION="eastus"
export DB_PASSWORD="your_secure_password"
export JWT_SECRET="your_jwt_secret"

# Run Azure deployment script
./scripts/azure-deploy.sh

# Monitor deployment
az container show --resource-group union-civic-rg --name union-civic-containers
```

#### **Azure Resources Created**
- Resource group with all components
- Azure Container Registry (ACR)
- Azure Database for PostgreSQL
- Azure Cache for Redis
- Container Instances group
- Key Vault for secrets
- Log Analytics workspace

---

## 🔧 **Configuration Management**

### **Environment Files**
The platform supports multiple environment configurations:

```
.env.production    # Production settings
.env.staging       # Staging environment
.env.development   # Development settings
.env.local        # Local overrides
```

### **Environment-Specific Settings**

#### **Production Configuration**
```bash
NODE_ENV=production
DB_POOL_MIN=5
DB_POOL_MAX=50
CACHE_DEFAULT_TTL=600
LOG_LEVEL=info
BACKUP_ENABLED=true
```

#### **Staging Configuration**
```bash
NODE_ENV=staging
DB_POOL_MIN=2
DB_POOL_MAX=20
CACHE_DEFAULT_TTL=300
LOG_LEVEL=debug
BACKUP_ENABLED=true
```

### **Feature Flags**
Control features through environment variables:
```bash
FEATURE_SOCIAL_SENTIMENT=true
FEATURE_CAMPAIGN_FINANCE=true
FEATURE_CIVIC_ENGAGEMENT=true
FEATURE_3D_VISUALIZATION=true
FEATURE_ML_PREDICTIONS=true
```

---

## 📊 **Monitoring & Logging**

### **Health Checks**
- **Backend Health:** `GET /health`
- **Database Health:** `GET /api/health/database`
- **Redis Health:** `GET /api/health/redis`
- **System Health:** `GET /api/health/system`

### **Monitoring Stack**
The deployment includes a complete monitoring solution:

#### **Prometheus Metrics**
- Application metrics: `http://localhost:9090`
- Custom metrics endpoint: `http://localhost:3001/metrics`

#### **Grafana Dashboards**
- Access: `http://localhost:3000`
- Default credentials: admin/admin (change immediately)
- Pre-configured dashboards for system and application metrics

#### **Loki Log Aggregation**
- Log aggregation: `http://localhost:3100`
- Promtail for log shipping from containers
- Structured JSON logging with correlation IDs

### **Log Levels and Categories**
```javascript
// Available log levels
LOG_LEVEL=error|warn|info|debug

// Log categories
- api: HTTP request/response logs
- database: Query performance and errors  
- cache: Redis operations
- auth: Authentication events
- security: Security-related events
- performance: Slow operations
```

---

## 💾 **Backup & Disaster Recovery**

### **Automated Backups**
```bash
# Manual backup
node scripts/backup.js

# Scheduled backup (cron example)
0 2 * * * /usr/local/bin/node /path/to/scripts/backup.js
```

### **Backup Features**
- **Database Backup:** Compressed PostgreSQL dumps
- **Application Files:** Source code and configuration
- **Integrity Verification:** SHA-256 checksums
- **Cloud Storage:** Optional upload to S3/Azure Blob
- **Retention Policy:** Configurable cleanup of old backups

### **Disaster Recovery**
```bash
# List available backups
node scripts/restore.js --list

# Restore latest backup
node scripts/restore.js --force

# Restore specific timestamp
node scripts/restore.js --timestamp=2025-09-03T10-30-00-000Z

# Restore with options
node scripts/restore.js --no-database --create-snapshot
```

### **Recovery Time Objectives (RTO)**
- **Database Corruption:** 2 hours
- **Complete System Failure:** 4 hours
- **Security Incident:** 1 hour
- **Application Bug:** 30 minutes

---

## 🔄 **Deployment Strategies**

### **Rolling Deployment (Default)**
Zero-downtime deployment with health checks:
```bash
./scripts/deploy.sh production --strategy rolling
```

### **Blue-Green Deployment**
Complete environment switching:
```bash
./scripts/deploy.sh production --strategy blue-green
```

### **Canary Deployment**
Gradual traffic migration:
```bash
./scripts/deploy.sh production --strategy canary
```

### **Deployment Options**
```bash
# Build fresh images
./scripts/deploy.sh production --build

# Run database migrations
./scripts/deploy.sh production --migrate

# Skip tests (not recommended for production)
./scripts/deploy.sh production --skip-tests

# Quick deployment (staging only)
./scripts/deploy.sh staging --quick

# Disable rollback on failure
./scripts/deploy.sh production --no-rollback
```

---

## 🔒 **Security Configuration**

### **Production Security Checklist**
- [ ] Change all default passwords
- [ ] Enable SSL/TLS certificates
- [ ] Configure firewall rules
- [ ] Set up rate limiting
- [ ] Enable audit logging
- [ ] Configure CORS properly
- [ ] Use strong JWT secrets
- [ ] Enable database encryption
- [ ] Set up intrusion detection

### **SSL/TLS Setup**
For production deployments, enable HTTPS:

#### **Docker Compose with SSL**
```yaml
# Add to docker-compose.yml
nginx:
  volumes:
    - ./ssl/cert.pem:/etc/ssl/certs/cert.pem:ro
    - ./ssl/key.pem:/etc/ssl/private/key.pem:ro
  ports:
    - "443:443"
    - "80:80"
```

#### **Cloud Platform SSL**
- **AWS:** Use Application Load Balancer with ACM certificates
- **Azure:** Use Application Gateway with SSL termination

---

## 📈 **Performance Optimization**

### **Database Performance**
The deployment includes comprehensive database optimizations:
- **50+ Performance Indexes** for sub-500ms queries
- **Materialized Views** for complex aggregations
- **Connection Pooling** with optimized settings
- **Query Monitoring** and slow query logging

### **Caching Strategy**
Multiple caching layers for optimal performance:
- **Redis Caching:** Application-level caching
- **API Response Caching:** Intelligent cache strategies
- **CDN Integration:** Static asset caching
- **Browser Caching:** Frontend optimization

### **Frontend Optimization**
- **Bundle Splitting:** Separate vendor and application code
- **Tree Shaking:** Remove unused code
- **Compression:** Gzip/Brotli compression
- **Progressive Loading:** Lazy loading for 3D components

---

## 🚨 **Troubleshooting**

### **Common Issues**

#### **Database Connection Errors**
```bash
# Check database health
docker-compose exec postgres pg_isready

# View database logs
docker-compose logs postgres

# Test connection manually
psql -h localhost -U postgres -d union_civic_platform
```

#### **Redis Connection Issues**
```bash
# Check Redis health
docker-compose exec redis redis-cli ping

# View Redis logs
docker-compose logs redis

# Test connection
redis-cli -h localhost -p 6379 ping
```

#### **Application Startup Issues**
```bash
# View application logs
docker-compose logs backend

# Check health endpoint
curl -v http://localhost:3001/health

# Restart services
docker-compose restart backend
```

### **Performance Issues**
```bash
# Check resource usage
docker stats

# View slow queries
docker-compose logs postgres | grep "slow query"

# Monitor API response times
curl -w "@curl-format.txt" http://localhost:3001/api/congress/members
```

### **Debugging Steps**
1. **Check Health Endpoints:** Verify all services are responding
2. **Review Logs:** Check application and system logs
3. **Verify Configuration:** Ensure environment variables are set correctly
4. **Test Connectivity:** Verify network connectivity between services
5. **Check Resources:** Monitor CPU, memory, and disk usage
6. **Database Status:** Verify database migrations and data integrity

---

## 📞 **Support & Maintenance**

### **Regular Maintenance Tasks**
- **Daily:** Monitor health checks and logs
- **Weekly:** Review performance metrics and alerts
- **Monthly:** Update dependencies and security patches
- **Quarterly:** Backup verification and disaster recovery tests

### **Update Procedures**
```bash
# Update dependencies
npm update

# Rebuild containers
docker-compose build --no-cache

# Deploy with new version
./scripts/deploy.sh production --build --migrate
```

### **Scaling Guidelines**

#### **Horizontal Scaling**
```bash
# Scale backend instances
docker-compose up -d --scale backend=3

# AWS ECS scaling
aws ecs update-service --cluster union-civic-cluster --service union-civic-backend --desired-count 3
```

#### **Vertical Scaling**
Update resource limits in docker-compose.yml or cloud platform configurations.

---

## 📚 **Additional Resources**

### **Documentation**
- [Phase 4 Integration Test Report](./PHASE4-INTEGRATION-TEST-REPORT.md)
- [Disaster Recovery Plan](./scripts/disaster-recovery.md)
- [Frontend Optimization Analysis](./frontend-optimization-analysis.md)

### **Scripts Reference**
- `./scripts/deploy.sh` - Main deployment script
- `./scripts/aws-deploy.sh` - AWS-specific deployment
- `./scripts/azure-deploy.sh` - Azure-specific deployment  
- `./scripts/backup.js` - Backup automation
- `./scripts/restore.js` - Disaster recovery

### **Configuration Files**
- `docker-compose.yml` - Local container orchestration
- `vite.config.js` - Frontend build optimization
- `monitoring/prometheus.yml` - Metrics configuration
- `monitoring/loki-config.yml` - Log aggregation setup

---

**The Union Civic Platform is now ready for production deployment with enterprise-grade reliability, monitoring, and disaster recovery capabilities.**