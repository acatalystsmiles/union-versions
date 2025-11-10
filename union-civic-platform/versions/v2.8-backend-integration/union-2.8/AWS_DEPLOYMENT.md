# Union v2.9 - AWS Deployment Guide

## Prerequisites

- [AWS account](https://aws.amazon.com/)
- AWS CLI installed and configured
- Domain name (optional, but recommended)
- SSH key pair
- ProPublica API key
- Geocodio API key

---

## Deployment Options

### Option A: AWS Elastic Beanstalk (Easiest)
- Managed platform
- Automatic scaling
- Load balancing included
- One-click deployment

### Option B: AWS EC2 (More Control)
- Full server control
- Custom configuration
- Manual setup required
- Lower cost for small apps

### Option C: AWS ECS with Fargate (Containerized)
- Docker-based deployment
- Serverless containers
- Best for microservices

This guide covers **Option A (Elastic Beanstalk)** and **Option B (EC2)**.

---

## Option A: AWS Elastic Beanstalk Deployment

### 1. Install EB CLI

**Windows:**
```powershell
pip install awsebcli
```

**macOS/Linux:**
```bash
pip3 install awsebcli
```

Verify installation:
```bash
eb --version
```

### 2. Configure AWS Credentials

```bash
# Install AWS CLI if not already installed
# Windows: https://aws.amazon.com/cli/
# macOS: brew install awscli
# Linux: sudo apt install awscli

# Configure credentials
aws configure

# Enter your:
# - AWS Access Key ID
# - AWS Secret Access Key
# - Default region (e.g., us-east-1)
# - Output format (json)
```

### 3. Prepare Application

```bash
cd "Union 2.8"

# Create .ebignore file
cat > .ebignore << 'EOF'
node_modules/
.git/
.env
*.log
.DS_Store
EOF

# Create package.json at root if not exists
cat > package.json << 'EOF'
{
  "name": "union-civic-platform",
  "version": "2.9.0",
  "scripts": {
    "start": "cd backend && node server.js"
  },
  "engines": {
    "node": "18.x",
    "npm": "9.x"
  }
}
EOF
```

### 4. Initialize Elastic Beanstalk

```bash
# Initialize EB application
eb init

# Follow prompts:
# 1. Select region (e.g., us-east-1)
# 2. Create new application: union-civic-platform
# 3. Platform: Node.js
# 4. Platform version: Node.js 18 running on 64bit Amazon Linux 2
# 5. Use CodeCommit: No
# 6. SSH: Yes (select your key pair)
```

### 5. Create Environment

```bash
# Create production environment
eb create union-production

# This will:
# - Create EC2 instances
# - Set up load balancer
# - Configure security groups
# - Deploy your application

# Wait 5-10 minutes for deployment
```

### 6. Configure Environment Variables

```bash
# Set environment variables
eb setenv \
  NODE_ENV=production \
  PROPUBLICA_API_KEY=your-propublica-api-key \
  GEOCODIO_API_KEY=your-geocodio-api-key \
  SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))") \
  LOG_LEVEL=info \
  CACHE_TTL=86400

# For CORS, get your EB URL first:
eb status
# Then set CORS_ORIGIN:
eb setenv CORS_ORIGIN=http://union-production.us-east-1.elasticbeanstalk.com
```

### 7. Add Redis (ElastiCache)

1. Go to [AWS ElastiCache Console](https://console.aws.amazon.com/elasticache/)
2. Click "Create" → "Redis cluster"
3. Configure:
   - **Engine**: Redis
   - **Name**: union-redis
   - **Node type**: cache.t3.micro (free tier eligible)
   - **Number of replicas**: 0 (for testing)
   - **Subnet group**: Default
   - **Security group**: Same as EB environment
4. Click "Create"
5. Get Redis endpoint and configure:

```bash
# Get Redis endpoint from console
# Format: union-redis.abc123.0001.use1.cache.amazonaws.com:6379

eb setenv \
  REDIS_HOST=your-redis-endpoint \
  REDIS_PORT=6379
```

### 8. Configure HTTPS

```bash
# Request SSL certificate in AWS Certificate Manager
# 1. Go to AWS Certificate Manager
# 2. Request public certificate
# 3. Add your domain name
# 4. Validate via DNS or email

# Configure load balancer for HTTPS
eb config

# Add under aws:elbv2:listener:443:
# Protocol: HTTPS
# SSLCertificateArns: your-certificate-arn
```

### 9. Deploy Updates

```bash
# Deploy changes
eb deploy

# Monitor deployment
eb logs --tail

# Open application
eb open
```

---

## Option B: AWS EC2 Deployment

### 1. Launch EC2 Instance

1. Go to [EC2 Console](https://console.aws.amazon.com/ec2/)
2. Click "Launch Instance"
3. Configure:
   - **Name**: union-production
   - **AMI**: Ubuntu Server 22.04 LTS
   - **Instance type**: t3.micro (free tier) or t3.small
   - **Key pair**: Select or create new
   - **Network**: Default VPC
   - **Storage**: 25 GB gp3
   - **Security group**: Create new with ports 22, 80, 443
4. Click "Launch Instance"

### 2. Connect to Instance

```bash
# Get instance public IP from console
ssh -i your-key.pem ubuntu@your-instance-ip
```

### 3. Install Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Redis
sudo apt install redis-server -y
sudo systemctl enable redis
sudo systemctl start redis

# Install Nginx
sudo apt install nginx -y
sudo systemctl enable nginx
sudo systemctl start nginx

# Install PM2
sudo npm install -g pm2

# Install Git
sudo apt install git -y
```

### 4. Deploy Application

```bash
# Create app directory
sudo mkdir -p /var/www/union
sudo chown ubuntu:ubuntu /var/www/union

# Clone or upload code
cd /var/www/union
git clone your-repo-url .

# Install dependencies
cd backend
npm install --production

# Create .env file
nano .env
# Add all environment variables (see .env.production.template)
```

### 5. Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/union
```

Copy Nginx configuration from `DIGITALOCEAN_DEPLOYMENT.md` (same config works for AWS EC2).

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/union /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

### 6. Start Application

```bash
cd /var/www/union/backend

# Start with PM2
pm2 start server.js --name union-api

# Configure PM2 startup
pm2 startup systemd
# Run the command it outputs

# Save PM2 configuration
pm2 save
```

### 7. Configure Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

### 8. Set Up SSL

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Follow prompts and choose HTTPS redirect
```

### 9. Configure Elastic IP (Optional)

To keep a static IP even if you stop/start the instance:

1. Go to EC2 Console → Elastic IPs
2. Click "Allocate Elastic IP address"
3. Associate with your instance
4. Update DNS records to point to Elastic IP

---

## AWS Services Configuration

### ElastiCache Redis (Managed Redis)

**Create Redis Cluster:**

```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id union-redis \
  --engine redis \
  --cache-node-type cache.t3.micro \
  --num-cache-nodes 1 \
  --region us-east-1
```

**Get Endpoint:**

```bash
aws elasticache describe-cache-clusters \
  --cache-cluster-id union-redis \
  --show-cache-node-info \
  --region us-east-1
```

### RDS PostgreSQL (If Using Database)

**Create Database:**

```bash
aws rds create-db-instance \
  --db-instance-identifier union-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username unionadmin \
  --master-user-password your-strong-password \
  --allocated-storage 20 \
  --region us-east-1
```

### S3 for Static Assets (Optional)

**Create S3 Bucket:**

```bash
aws s3 mb s3://union-static-assets --region us-east-1

# Enable public access for static files
aws s3api put-bucket-policy \
  --bucket union-static-assets \
  --policy file://bucket-policy.json
```

**bucket-policy.json:**
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "PublicReadGetObject",
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::union-static-assets/*"
  }]
}
```

### CloudFront CDN (Optional)

1. Go to CloudFront Console
2. Create distribution
3. Origin: Your S3 bucket or EC2/EB URL
4. Enable HTTPS
5. Update environment variable:

```bash
eb setenv CDN_URL=https://d123456.cloudfront.net
```

---

## Monitoring & Logging

### CloudWatch Logs

**Elastic Beanstalk:**
```bash
# View logs
eb logs

# Stream logs in real-time
eb logs --stream
```

**EC2:**
```bash
# Install CloudWatch agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i amazon-cloudwatch-agent.deb

# Configure agent
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-config-wizard
```

### CloudWatch Alarms

```bash
# Create CPU alarm
aws cloudwatch put-metric-alarm \
  --alarm-name union-high-cpu \
  --alarm-description "Alert when CPU exceeds 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2
```

### Application Monitoring

Add AWS X-Ray for distributed tracing:

```bash
npm install aws-xray-sdk

# In server.js:
const AWSXRay = require('aws-xray-sdk');
const express = AWSXRay.express.openSegment('Union');
```

---

## Auto Scaling

### Elastic Beanstalk Auto Scaling

```bash
# Configure auto scaling
eb config

# Add under aws:autoscaling:asg:
# MinSize: 1
# MaxSize: 4
# Cooldown: 360

# Add trigger for scaling:
# aws:autoscaling:trigger:
# MeasureName: CPUUtilization
# UpperThreshold: 80
# LowerThreshold: 20
```

### EC2 Auto Scaling Group

1. Create AMI from configured instance
2. Create Launch Template
3. Create Auto Scaling Group
4. Configure scaling policies
5. Add Application Load Balancer

---

## Backup Strategy

### Automated Backups

**Elastic Beanstalk:**
```bash
# Snapshots are automatic for EB environments
# To create manual snapshot:
eb create-env-snapshot
```

**EC2:**
```bash
# Create AMI
aws ec2 create-image \
  --instance-id i-1234567890abcdef0 \
  --name "union-backup-$(date +%Y%m%d)" \
  --description "Union backup"
```

**ElastiCache:**
```bash
# Create snapshot
aws elasticache create-snapshot \
  --cache-cluster-id union-redis \
  --snapshot-name union-redis-backup
```

---

## Cost Optimization

### Estimated Monthly Costs:

**Elastic Beanstalk (Small):**
- EC2 t3.micro: $8.50
- Application Load Balancer: $16
- ElastiCache t3.micro: $12
- Data transfer: $5
- **Total: ~$42/month**

**EC2 (Small):**
- EC2 t3.micro: $8.50
- Elastic IP: $3.60
- Data transfer: $5
- **Total: ~$17/month**

**Free Tier Eligible:**
- 750 hours EC2 t2.micro/t3.micro
- 750 hours RDS db.t2.micro
- 5GB S3 storage
- 15GB data transfer

### Cost Saving Tips:

1. Use Reserved Instances (40-60% savings)
2. Right-size instances (monitor and downsize)
3. Use Spot Instances for non-critical workloads
4. Enable S3 lifecycle policies
5. Use CloudFront to reduce data transfer costs

---

## Security Best Practices

### IAM Roles

```bash
# Create IAM role for EC2
aws iam create-role \
  --role-name UnionEC2Role \
  --assume-role-policy-document file://trust-policy.json

# Attach policies
aws iam attach-role-policy \
  --role-name UnionEC2Role \
  --policy-arn arn:aws:iam::aws:policy/CloudWatchLogsFullAccess
```

### Security Groups

```bash
# Create security group
aws ec2 create-security-group \
  --group-name union-sg \
  --description "Union security group"

# Allow HTTP
aws ec2 authorize-security-group-ingress \
  --group-name union-sg \
  --protocol tcp \
  --port 80 \
  --cidr 0.0.0.0/0

# Allow HTTPS
aws ec2 authorize-security-group-ingress \
  --group-name union-sg \
  --protocol tcp \
  --port 443 \
  --cidr 0.0.0.0/0

# Allow SSH (restrict to your IP)
aws ec2 authorize-security-group-ingress \
  --group-name union-sg \
  --protocol tcp \
  --port 22 \
  --cidr your-ip/32
```

### Secrets Manager (for API Keys)

```bash
# Store API key
aws secretsmanager create-secret \
  --name union/propublica-api-key \
  --secret-string "your-api-key"

# Retrieve in application:
# npm install @aws-sdk/client-secrets-manager
```

---

## Troubleshooting

### Elastic Beanstalk Issues

```bash
# Check environment health
eb health

# View detailed logs
eb logs

# SSH into instance
eb ssh

# Rebuild environment
eb rebuild
```

### EC2 Connection Issues

```bash
# Check instance status
aws ec2 describe-instances --instance-ids i-1234567890abcdef0

# Connect via Session Manager (no SSH needed)
aws ssm start-session --target i-1234567890abcdef0

# Check security group rules
aws ec2 describe-security-groups --group-ids sg-1234567890abcdef0
```

### Application Errors

```bash
# View CloudWatch logs
aws logs tail /aws/elasticbeanstalk/union-production/var/log/nodejs/nodejs.log --follow

# Check PM2 logs (EC2)
pm2 logs union-api

# Monitor in real-time
pm2 monit
```

---

## Rollback Procedures

### Elastic Beanstalk Rollback

```bash
# List versions
eb appversion

# Deploy previous version
eb deploy --version previous-version-label

# Restore environment
eb restore environment-name
```

### EC2 Rollback

```bash
# Stop application
pm2 stop union-api

# Restore from AMI
# 1. Launch new instance from backup AMI
# 2. Update Elastic IP association
# 3. Update DNS if needed

# Or revert code
cd /var/www/union
git log --oneline
git reset --hard previous-commit
npm install --production
pm2 restart union-api
```

---

## Production Checklist

- [ ] AWS account created and configured
- [ ] Deployment method chosen (EB or EC2)
- [ ] Application deployed successfully
- [ ] Environment variables configured
- [ ] Redis/ElastiCache configured
- [ ] SSL certificate obtained and installed
- [ ] HTTPS enabled and HTTP redirected
- [ ] Auto-scaling configured (if using EB)
- [ ] CloudWatch monitoring enabled
- [ ] CloudWatch alarms configured
- [ ] Logs centralized (CloudWatch Logs)
- [ ] Backup strategy implemented
- [ ] Security groups configured properly
- [ ] IAM roles configured with least privilege
- [ ] Cost alerts set up
- [ ] Health check working: `/health`
- [ ] API endpoints tested
- [ ] Domain configured (if applicable)
- [ ] CDN configured (optional)
- [ ] Load testing completed

---

## Next Steps

1. ✅ **Test deployment** - Run smoke tests
2. 📊 **Monitor metrics** - CloudWatch dashboards
3. 🔍 **Review logs** - Check for errors
4. 🚨 **Set up alerts** - CloudWatch alarms
5. 💾 **Automate backups** - Schedule snapshots
6. 🔄 **Set up CI/CD** - AWS CodePipeline or GitHub Actions
7. 📈 **Optimize costs** - Right-size resources
8. 🔒 **Security audit** - AWS Security Hub

**Your Union v2.9 platform is now live on AWS!** 🚀
