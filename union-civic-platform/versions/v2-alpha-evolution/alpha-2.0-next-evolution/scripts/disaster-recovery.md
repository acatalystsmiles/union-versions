# Union Civic Platform - Disaster Recovery Plan

**Document Version:** 1.0  
**Last Updated:** September 3, 2025  
**Review Schedule:** Quarterly  

---

## 📋 **Executive Summary**

This document outlines the disaster recovery procedures for the Union Civic Platform, ensuring rapid restoration of services in the event of system failures, data corruption, natural disasters, or security incidents.

**Recovery Time Objectives (RTO):** 4 hours maximum  
**Recovery Point Objectives (RPO):** 1 hour maximum data loss  
**Business Continuity Priority:** High  

---

## 🎯 **Disaster Scenarios & Response**

### **Critical Scenarios**

| Scenario | Likelihood | Impact | RTO | Response Team |
|----------|-----------|--------|-----|---------------|
| Database Corruption | Medium | High | 2 hours | DevOps + DBA |
| Complete Server Failure | Low | Critical | 4 hours | Full Team |
| Cyber Security Breach | Medium | Critical | 1 hour | Security + DevOps |
| Natural Disaster (Data Center) | Low | Critical | 8 hours | Full Team + Vendor |
| Application Bug/Corruption | High | Medium | 30 minutes | Development Team |

---

## 🔄 **Recovery Procedures**

### **1. Immediate Response (0-15 minutes)**

#### **Assessment Phase**
```bash
# System health check
curl -f http://localhost:3001/health
docker ps
docker logs union-civic-backend
docker logs union-civic-postgres
```

#### **Notification Protocol**
1. **Automated Alerts:** Prometheus/Grafana monitoring triggers
2. **Manual Escalation:** 
   - Primary: DevOps Lead
   - Secondary: CTO/Technical Director
   - Tertiary: External Support Vendor

#### **Initial Triage Commands**
```bash
# Check system resources
df -h
free -m
top -n 1

# Check Docker services
docker-compose logs --tail=100

# Check database connectivity
psql -h postgres -U postgres -d union_civic_platform -c "SELECT version();"
```

### **2. Data Recovery (15-120 minutes)**

#### **Automatic Backup Restoration**
```bash
# List available backups
node scripts/restore.js --list

# Restore latest backup with verification
node scripts/restore.js --force --create-snapshot

# Restore specific timestamp
node scripts/restore.js --timestamp=2025-09-03T10-30-00-000Z
```

#### **Manual Database Recovery**
```bash
# Emergency database restore
docker exec -it union-civic-postgres pg_restore \
  --clean --if-exists --no-owner --no-privileges \
  --dbname=union_civic_platform \
  /backups/database-latest.sql.gz
```

#### **Application Recovery**
```bash
# Rebuild containers from scratch
docker-compose down
docker-compose pull
docker-compose up --build -d

# Verify services
docker-compose ps
curl -f http://localhost:3001/health
```

### **3. Service Restoration (60-240 minutes)**

#### **Container Orchestration Recovery**
```bash
# Full stack restart with health checks
docker-compose down
docker system prune -f
docker-compose up -d --force-recreate

# Monitor startup logs
docker-compose logs -f backend
```

#### **Load Balancer & Proxy Recovery**
```bash
# Restart Nginx with health checks
docker restart union-civic-frontend
nginx -t
systemctl reload nginx
```

#### **Cache & Session Recovery**
```bash
# Redis cache rebuild
docker exec -it union-civic-redis redis-cli FLUSHALL
# Cache will rebuild automatically from database
```

---

## 🏗️ **Infrastructure Recovery**

### **Cloud Deployment Recovery (AWS/Azure)**

#### **AWS Infrastructure Recovery**
```bash
# Launch from AMI snapshots
aws ec2 run-instances \
  --image-id ami-12345678 \
  --instance-type t3.large \
  --key-name union-civic-key \
  --security-group-ids sg-12345678 \
  --subnet-id subnet-12345678

# Restore RDS from snapshot
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier union-civic-restored \
  --db-snapshot-identifier union-civic-daily-snapshot
```

#### **Container Orchestration (ECS/EKS)**
```bash
# Update service with new task definition
aws ecs update-service \
  --cluster union-civic-cluster \
  --service union-civic-backend \
  --force-new-deployment

# Scale up service
aws ecs update-service \
  --cluster union-civic-cluster \
  --service union-civic-backend \
  --desired-count 3
```

### **Local/On-Premise Recovery**

#### **Hardware Replacement Procedure**
1. **Provision new hardware** with identical specifications
2. **Install Docker and Docker Compose**
3. **Restore from backup repository**
4. **Update DNS records** to point to new server
5. **Perform full system verification**

---

## 📊 **Recovery Verification**

### **System Health Checklist**

#### **Database Verification**
```bash
# Verify critical tables exist and have data
psql -h postgres -U postgres -d union_civic_platform -c "
  SELECT 
    'congress_members' as table_name, COUNT(*) as record_count 
  FROM congress_members
  UNION ALL
  SELECT 
    'civic_campaigns' as table_name, COUNT(*) as record_count 
  FROM civic_campaigns;
"
```

#### **Application Verification**
```bash
# API endpoint tests
curl -f http://localhost:3001/api/congress/members | jq '.[] | .name' | head -5
curl -f http://localhost:3001/api/analytics/dashboard
curl -f http://localhost:3001/api/phase4-integration/dashboard/overview
```

#### **Frontend Verification**
```bash
# Check frontend accessibility
curl -I http://localhost:80/
curl -f http://localhost:80/health
```

#### **Monitoring Verification**
```bash
# Check Prometheus metrics
curl -f http://localhost:9090/metrics
curl -f http://localhost:3001/metrics

# Verify Grafana dashboards
curl -f http://localhost:3000/api/health
```

---

## 🚨 **Emergency Procedures**

### **Security Incident Response**

#### **Immediate Containment**
```bash
# Isolate compromised systems
docker-compose down
iptables -A INPUT -j DROP  # Block all incoming traffic
iptables -A OUTPUT -j DROP # Block all outgoing traffic

# Preserve evidence
docker logs union-civic-backend > /tmp/incident-logs.txt
cp /var/log/nginx/access.log /tmp/nginx-incident.log
```

#### **Forensic Data Collection**
```bash
# System snapshot
df -h > /tmp/disk-usage.txt
ps aux > /tmp/processes.txt
netstat -tulpn > /tmp/network-connections.txt

# Database audit trail
psql -h postgres -U postgres -d union_civic_platform -c "
  SELECT * FROM audit_log 
  WHERE created_at > NOW() - INTERVAL '24 hours'
  ORDER BY created_at DESC;
" > /tmp/db-audit.txt
```

### **Data Breach Response**

#### **User Notification Preparation**
```bash
# Export user data for notification
psql -h postgres -U postgres -d union_civic_platform -c "
  SELECT email, first_name, last_name, created_at 
  FROM users 
  WHERE email IS NOT NULL
" > /tmp/user-notification-list.csv
```

#### **Password Reset Enforcement**
```sql
-- Force password reset for all users
UPDATE users 
SET password_reset_required = true, 
    password_reset_token = gen_random_uuid()::text,
    updated_at = NOW();
```

---

## 📞 **Emergency Contacts**

### **Internal Team**
- **DevOps Lead:** [Name] - [Phone] - [Email]
- **Database Administrator:** [Name] - [Phone] - [Email]
- **Security Officer:** [Name] - [Phone] - [Email]
- **CTO/Technical Director:** [Name] - [Phone] - [Email]

### **External Vendors**
- **Cloud Provider Support:** [AWS/Azure Premium Support]
- **Database Vendor:** [PostgreSQL Professional Services]
- **Security Firm:** [Incident Response Team]
- **Legal Counsel:** [Law Firm Contact]

### **Escalation Matrix**

| Time | Internal | External |
|------|----------|----------|
| 0-15 min | DevOps Lead | - |
| 15-60 min | + CTO | Cloud Support |
| 1-4 hours | + Security Officer | + Security Firm |
| 4+ hours | + Legal | + Professional Services |

---

## 🔄 **Recovery Testing Schedule**

### **Monthly Tests**
- **Backup Integrity:** Verify all backup checksums
- **Basic Recovery:** Test database restore on staging
- **Monitoring Alerts:** Verify alert notification system

### **Quarterly Tests**
- **Full Recovery Simulation:** Complete disaster recovery drill
- **Failover Testing:** Test backup infrastructure
- **Contact List Verification:** Update emergency contacts

### **Annual Tests**
- **Business Continuity Exercise:** Full organization drill
- **Third-Party Recovery:** Test vendor recovery procedures
- **Plan Review and Update:** Comprehensive plan revision

---

## 📋 **Recovery Documentation**

### **Post-Incident Report Template**

#### **Incident Summary**
- **Date/Time:** [Timestamp]
- **Duration:** [Total downtime]
- **Impact:** [Systems affected]
- **Root Cause:** [Primary cause analysis]

#### **Recovery Actions Taken**
1. **Detection:** [How incident was discovered]
2. **Response:** [Immediate actions taken]
3. **Resolution:** [Steps to restore service]
4. **Verification:** [How recovery was confirmed]

#### **Lessons Learned**
- **What Worked Well:** [Successful procedures]
- **What Could Improve:** [Areas for enhancement]
- **Action Items:** [Follow-up tasks]

---

## 🛡️ **Prevention Measures**

### **Automated Monitoring**
```yaml
# Prometheus alert rules
groups:
  - name: union-civic-alerts
    rules:
    - alert: DatabaseDown
      expr: up{job="postgres"} == 0
      for: 30s
      annotations:
        summary: "Database is down"
        
    - alert: HighMemoryUsage
      expr: (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100 > 90
      for: 2m
      annotations:
        summary: "High memory usage detected"
```

### **Backup Automation**
```bash
# Cron job for automated backups
0 2 * * * /usr/local/bin/node /app/scripts/backup.js >> /var/log/backup.log 2>&1
```

### **Health Check Integration**
```bash
# Docker health checks
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/health || exit 1
```

---

**This disaster recovery plan is a living document and should be updated regularly based on infrastructure changes, lessons learned, and best practices evolution.**