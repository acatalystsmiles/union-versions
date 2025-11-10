#!/bin/bash

##############################################################################
# Union Civic Platform - AWS Deployment Script
# 
# Automated deployment to AWS using ECS, RDS, and ElastiCache
# Supports blue-green deployments, auto-scaling, and monitoring
##############################################################################

set -e

# Script configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# AWS Configuration
AWS_REGION="${AWS_REGION:-us-east-1}"
ECS_CLUSTER_NAME="union-civic-cluster"
ECS_SERVICE_NAME="union-civic-backend"
ECR_REPOSITORY="union-civic-platform"
RDS_INSTANCE_ID="union-civic-db"
REDIS_CLUSTER_ID="union-civic-cache"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check AWS CLI and credentials
check_aws_setup() {
    log_info "Checking AWS setup..."
    
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI is not installed"
        exit 1
    fi
    
    if ! aws sts get-caller-identity &>/dev/null; then
        log_error "AWS credentials not configured"
        exit 1
    fi
    
    local caller_identity=$(aws sts get-caller-identity)
    log_info "AWS Account: $(echo "$caller_identity" | jq -r '.Account')"
    log_info "AWS Region: $AWS_REGION"
    
    log_success "AWS setup verified"
}

# Create ECR repository if it doesn't exist
setup_ecr() {
    log_info "Setting up ECR repository..."
    
    if ! aws ecr describe-repositories --repository-names "$ECR_REPOSITORY" --region "$AWS_REGION" &>/dev/null; then
        log_info "Creating ECR repository: $ECR_REPOSITORY"
        aws ecr create-repository \
            --repository-name "$ECR_REPOSITORY" \
            --region "$AWS_REGION"
    fi
    
    # Get ECR login token
    aws ecr get-login-password --region "$AWS_REGION" | \
        docker login --username AWS --password-stdin "$(aws sts get-caller-identity --query Account --output text).dkr.ecr.$AWS_REGION.amazonaws.com"
    
    log_success "ECR setup completed"
}

# Build and push Docker images to ECR
build_and_push_images() {
    log_info "Building and pushing Docker images..."
    
    local account_id=$(aws sts get-caller-identity --query Account --output text)
    local ecr_uri="$account_id.dkr.ecr.$AWS_REGION.amazonaws.com"
    
    cd "$PROJECT_ROOT"
    
    # Build backend image
    log_info "Building backend image..."
    docker build -f backend/Dockerfile -t "$ECR_REPOSITORY:backend-$TIMESTAMP" ./backend
    docker tag "$ECR_REPOSITORY:backend-$TIMESTAMP" "$ecr_uri/$ECR_REPOSITORY:backend-$TIMESTAMP"
    docker tag "$ECR_REPOSITORY:backend-$TIMESTAMP" "$ecr_uri/$ECR_REPOSITORY:backend-latest"
    
    # Build frontend image
    log_info "Building frontend image..."
    docker build -f Dockerfile.frontend -t "$ECR_REPOSITORY:frontend-$TIMESTAMP" .
    docker tag "$ECR_REPOSITORY:frontend-$TIMESTAMP" "$ecr_uri/$ECR_REPOSITORY:frontend-$TIMESTAMP"
    docker tag "$ECR_REPOSITORY:frontend-$TIMESTAMP" "$ecr_uri/$ECR_REPOSITORY:frontend-latest"
    
    # Push images
    log_info "Pushing images to ECR..."
    docker push "$ecr_uri/$ECR_REPOSITORY:backend-$TIMESTAMP"
    docker push "$ecr_uri/$ECR_REPOSITORY:backend-latest"
    docker push "$ecr_uri/$ECR_REPOSITORY:frontend-$TIMESTAMP"
    docker push "$ecr_uri/$ECR_REPOSITORY:frontend-latest"
    
    log_success "Images pushed to ECR"
    export BACKEND_IMAGE_URI="$ecr_uri/$ECR_REPOSITORY:backend-$TIMESTAMP"
    export FRONTEND_IMAGE_URI="$ecr_uri/$ECR_REPOSITORY:frontend-$TIMESTAMP"
}

# Setup VPC and networking
setup_vpc() {
    log_info "Setting up VPC and networking..."
    
    # Check if VPC exists
    local vpc_id=$(aws ec2 describe-vpcs \
        --filters "Name=tag:Name,Values=union-civic-vpc" \
        --query "Vpcs[0].VpcId" \
        --output text \
        --region "$AWS_REGION" 2>/dev/null || echo "None")
    
    if [[ "$vpc_id" == "None" ]]; then
        log_info "Creating VPC..."
        
        # Create VPC
        vpc_id=$(aws ec2 create-vpc \
            --cidr-block 10.0.0.0/16 \
            --query "Vpc.VpcId" \
            --output text \
            --region "$AWS_REGION")
        
        aws ec2 create-tags \
            --resources "$vpc_id" \
            --tags Key=Name,Value=union-civic-vpc \
            --region "$AWS_REGION"
        
        # Enable DNS hostnames
        aws ec2 modify-vpc-attribute \
            --vpc-id "$vpc_id" \
            --enable-dns-hostnames \
            --region "$AWS_REGION"
        
        # Create subnets
        local subnet1_id=$(aws ec2 create-subnet \
            --vpc-id "$vpc_id" \
            --cidr-block 10.0.1.0/24 \
            --availability-zone "${AWS_REGION}a" \
            --query "Subnet.SubnetId" \
            --output text \
            --region "$AWS_REGION")
        
        local subnet2_id=$(aws ec2 create-subnet \
            --vpc-id "$vpc_id" \
            --cidr-block 10.0.2.0/24 \
            --availability-zone "${AWS_REGION}b" \
            --query "Subnet.SubnetId" \
            --output text \
            --region "$AWS_REGION")
        
        # Create internet gateway
        local igw_id=$(aws ec2 create-internet-gateway \
            --query "InternetGateway.InternetGatewayId" \
            --output text \
            --region "$AWS_REGION")
        
        aws ec2 attach-internet-gateway \
            --internet-gateway-id "$igw_id" \
            --vpc-id "$vpc_id" \
            --region "$AWS_REGION"
        
        # Create route table
        local rt_id=$(aws ec2 create-route-table \
            --vpc-id "$vpc_id" \
            --query "RouteTable.RouteTableId" \
            --output text \
            --region "$AWS_REGION")
        
        aws ec2 create-route \
            --route-table-id "$rt_id" \
            --destination-cidr-block 0.0.0.0/0 \
            --gateway-id "$igw_id" \
            --region "$AWS_REGION"
        
        # Associate subnets with route table
        aws ec2 associate-route-table \
            --subnet-id "$subnet1_id" \
            --route-table-id "$rt_id" \
            --region "$AWS_REGION"
        
        aws ec2 associate-route-table \
            --subnet-id "$subnet2_id" \
            --route-table-id "$rt_id" \
            --region "$AWS_REGION"
    fi
    
    export VPC_ID="$vpc_id"
    log_success "VPC setup completed: $vpc_id"
}

# Setup RDS database
setup_rds() {
    log_info "Setting up RDS database..."
    
    # Check if RDS instance exists
    if aws rds describe-db-instances \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --region "$AWS_REGION" &>/dev/null; then
        log_info "RDS instance already exists: $RDS_INSTANCE_ID"
        return 0
    fi
    
    log_info "Creating RDS instance..."
    
    # Create DB subnet group
    local subnet_ids=$(aws ec2 describe-subnets \
        --filters "Name=vpc-id,Values=$VPC_ID" \
        --query "Subnets[].SubnetId" \
        --output text \
        --region "$AWS_REGION")
    
    aws rds create-db-subnet-group \
        --db-subnet-group-name union-civic-db-subnet-group \
        --db-subnet-group-description "Union Civic Platform DB Subnet Group" \
        --subnet-ids $subnet_ids \
        --region "$AWS_REGION" || true
    
    # Create security group for RDS
    local sg_id=$(aws ec2 create-security-group \
        --group-name union-civic-db-sg \
        --description "Union Civic Platform Database Security Group" \
        --vpc-id "$VPC_ID" \
        --query "GroupId" \
        --output text \
        --region "$AWS_REGION" || \
        aws ec2 describe-security-groups \
            --group-names union-civic-db-sg \
            --query "SecurityGroups[0].GroupId" \
            --output text \
            --region "$AWS_REGION")
    
    # Add inbound rule for PostgreSQL
    aws ec2 authorize-security-group-ingress \
        --group-id "$sg_id" \
        --protocol tcp \
        --port 5432 \
        --cidr 10.0.0.0/16 \
        --region "$AWS_REGION" || true
    
    # Create RDS instance
    aws rds create-db-instance \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --db-instance-class db.t3.micro \
        --engine postgres \
        --engine-version 15.4 \
        --master-username postgres \
        --master-user-password "${DB_PASSWORD}" \
        --allocated-storage 20 \
        --vpc-security-group-ids "$sg_id" \
        --db-subnet-group-name union-civic-db-subnet-group \
        --backup-retention-period 7 \
        --storage-encrypted \
        --region "$AWS_REGION"
    
    log_info "Waiting for RDS instance to be available..."
    aws rds wait db-instance-available \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --region "$AWS_REGION"
    
    log_success "RDS instance created and available"
}

# Setup ElastiCache Redis
setup_redis() {
    log_info "Setting up ElastiCache Redis..."
    
    # Check if Redis cluster exists
    if aws elasticache describe-cache-clusters \
        --cache-cluster-id "$REDIS_CLUSTER_ID" \
        --region "$AWS_REGION" &>/dev/null; then
        log_info "Redis cluster already exists: $REDIS_CLUSTER_ID"
        return 0
    fi
    
    log_info "Creating Redis cluster..."
    
    # Create subnet group for Redis
    local subnet_ids=$(aws ec2 describe-subnets \
        --filters "Name=vpc-id,Values=$VPC_ID" \
        --query "Subnets[].SubnetId" \
        --output text \
        --region "$AWS_REGION")
    
    aws elasticache create-cache-subnet-group \
        --cache-subnet-group-name union-civic-redis-subnet-group \
        --cache-subnet-group-description "Union Civic Platform Redis Subnet Group" \
        --subnet-ids $subnet_ids \
        --region "$AWS_REGION" || true
    
    # Create security group for Redis
    local sg_id=$(aws ec2 create-security-group \
        --group-name union-civic-redis-sg \
        --description "Union Civic Platform Redis Security Group" \
        --vpc-id "$VPC_ID" \
        --query "GroupId" \
        --output text \
        --region "$AWS_REGION" || \
        aws ec2 describe-security-groups \
            --group-names union-civic-redis-sg \
            --query "SecurityGroups[0].GroupId" \
            --output text \
            --region "$AWS_REGION")
    
    # Add inbound rule for Redis
    aws ec2 authorize-security-group-ingress \
        --group-id "$sg_id" \
        --protocol tcp \
        --port 6379 \
        --cidr 10.0.0.0/16 \
        --region "$AWS_REGION" || true
    
    # Create Redis cluster
    aws elasticache create-cache-cluster \
        --cache-cluster-id "$REDIS_CLUSTER_ID" \
        --cache-node-type cache.t3.micro \
        --engine redis \
        --num-cache-nodes 1 \
        --cache-subnet-group-name union-civic-redis-subnet-group \
        --security-group-ids "$sg_id" \
        --region "$AWS_REGION"
    
    log_info "Waiting for Redis cluster to be available..."
    aws elasticache wait cache-cluster-available \
        --cache-cluster-id "$REDIS_CLUSTER_ID" \
        --region "$AWS_REGION"
    
    log_success "Redis cluster created and available"
}

# Setup ECS cluster and service
setup_ecs() {
    log_info "Setting up ECS cluster and service..."
    
    # Create ECS cluster if it doesn't exist
    if ! aws ecs describe-clusters \
        --clusters "$ECS_CLUSTER_NAME" \
        --region "$AWS_REGION" | \
        jq -r '.clusters[0].status' | grep -q "ACTIVE"; then
        
        log_info "Creating ECS cluster: $ECS_CLUSTER_NAME"
        aws ecs create-cluster \
            --cluster-name "$ECS_CLUSTER_NAME" \
            --region "$AWS_REGION"
    fi
    
    # Create task execution role
    local execution_role_arn=$(create_ecs_execution_role)
    
    # Register task definition
    register_task_definition "$execution_role_arn"
    
    # Create or update ECS service
    create_or_update_ecs_service
    
    log_success "ECS cluster and service setup completed"
}

# Create ECS task execution role
create_ecs_execution_role() {
    local role_name="ecsTaskExecutionRole"
    
    # Check if role exists
    if aws iam get-role --role-name "$role_name" --region "$AWS_REGION" &>/dev/null; then
        aws iam get-role --role-name "$role_name" --query "Role.Arn" --output text --region "$AWS_REGION"
        return 0
    fi
    
    # Create role
    local trust_policy='{
        "Version": "2012-10-17",
        "Statement": [
            {
                "Effect": "Allow",
                "Principal": {
                    "Service": "ecs-tasks.amazonaws.com"
                },
                "Action": "sts:AssumeRole"
            }
        ]
    }'
    
    aws iam create-role \
        --role-name "$role_name" \
        --assume-role-policy-document "$trust_policy" \
        --region "$AWS_REGION"
    
    # Attach managed policy
    aws iam attach-role-policy \
        --role-name "$role_name" \
        --policy-arn "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy" \
        --region "$AWS_REGION"
    
    aws iam get-role --role-name "$role_name" --query "Role.Arn" --output text --region "$AWS_REGION"
}

# Register ECS task definition
register_task_definition() {
    local execution_role_arn="$1"
    
    log_info "Registering ECS task definition..."
    
    # Get RDS and Redis endpoints
    local rds_endpoint=$(aws rds describe-db-instances \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --query "DBInstances[0].Endpoint.Address" \
        --output text \
        --region "$AWS_REGION")
    
    local redis_endpoint=$(aws elasticache describe-cache-clusters \
        --cache-cluster-id "$REDIS_CLUSTER_ID" \
        --show-cache-node-info \
        --query "CacheClusters[0].CacheNodes[0].Endpoint.Address" \
        --output text \
        --region "$AWS_REGION")
    
    # Create task definition JSON
    cat > /tmp/task-definition.json << EOF
{
    "family": "union-civic-backend",
    "networkMode": "awsvpc",
    "requiresCompatibilities": ["FARGATE"],
    "cpu": "512",
    "memory": "1024",
    "executionRoleArn": "$execution_role_arn",
    "containerDefinitions": [
        {
            "name": "backend",
            "image": "$BACKEND_IMAGE_URI",
            "portMappings": [
                {
                    "containerPort": 3001,
                    "protocol": "tcp"
                }
            ],
            "environment": [
                {
                    "name": "NODE_ENV",
                    "value": "production"
                },
                {
                    "name": "DB_HOST",
                    "value": "$rds_endpoint"
                },
                {
                    "name": "REDIS_HOST",
                    "value": "$redis_endpoint"
                }
            ],
            "secrets": [
                {
                    "name": "DB_PASSWORD",
                    "valueFrom": "arn:aws:secretsmanager:$AWS_REGION:$(aws sts get-caller-identity --query Account --output text):secret:union-civic-db-password"
                },
                {
                    "name": "JWT_SECRET",
                    "valueFrom": "arn:aws:secretsmanager:$AWS_REGION:$(aws sts get-caller-identity --query Account --output text):secret:union-civic-jwt-secret"
                }
            ],
            "logConfiguration": {
                "logDriver": "awslogs",
                "options": {
                    "awslogs-group": "/ecs/union-civic-backend",
                    "awslogs-region": "$AWS_REGION",
                    "awslogs-stream-prefix": "ecs"
                }
            },
            "healthCheck": {
                "command": [
                    "CMD-SHELL",
                    "curl -f http://localhost:3001/health || exit 1"
                ],
                "interval": 30,
                "timeout": 5,
                "retries": 3,
                "startPeriod": 60
            }
        }
    ]
}
EOF
    
    # Register task definition
    aws ecs register-task-definition \
        --cli-input-json file:///tmp/task-definition.json \
        --region "$AWS_REGION"
    
    log_success "Task definition registered"
}

# Create or update ECS service
create_or_update_ecs_service() {
    log_info "Creating or updating ECS service..."
    
    # Get subnet IDs
    local subnet_ids=$(aws ec2 describe-subnets \
        --filters "Name=vpc-id,Values=$VPC_ID" \
        --query "Subnets[].SubnetId" \
        --output text \
        --region "$AWS_REGION" | tr '\t' ',')
    
    # Create security group for ECS service
    local sg_id=$(aws ec2 create-security-group \
        --group-name union-civic-ecs-sg \
        --description "Union Civic Platform ECS Security Group" \
        --vpc-id "$VPC_ID" \
        --query "GroupId" \
        --output text \
        --region "$AWS_REGION" || \
        aws ec2 describe-security-groups \
            --group-names union-civic-ecs-sg \
            --query "SecurityGroups[0].GroupId" \
            --output text \
            --region "$AWS_REGION")
    
    # Add inbound rules
    aws ec2 authorize-security-group-ingress \
        --group-id "$sg_id" \
        --protocol tcp \
        --port 3001 \
        --cidr 0.0.0.0/0 \
        --region "$AWS_REGION" || true
    
    # Check if service exists
    if aws ecs describe-services \
        --cluster "$ECS_CLUSTER_NAME" \
        --services "$ECS_SERVICE_NAME" \
        --region "$AWS_REGION" | \
        jq -r '.services[0].status' | grep -q "ACTIVE"; then
        
        log_info "Updating existing ECS service..."
        aws ecs update-service \
            --cluster "$ECS_CLUSTER_NAME" \
            --service "$ECS_SERVICE_NAME" \
            --task-definition "union-civic-backend" \
            --region "$AWS_REGION"
    else
        log_info "Creating new ECS service..."
        aws ecs create-service \
            --cluster "$ECS_CLUSTER_NAME" \
            --service-name "$ECS_SERVICE_NAME" \
            --task-definition "union-civic-backend" \
            --desired-count 2 \
            --launch-type FARGATE \
            --network-configuration "awsvpcConfiguration={subnets=[$subnet_ids],securityGroups=[$sg_id],assignPublicIp=ENABLED}" \
            --region "$AWS_REGION"
    fi
    
    log_info "Waiting for service to stabilize..."
    aws ecs wait services-stable \
        --cluster "$ECS_CLUSTER_NAME" \
        --services "$ECS_SERVICE_NAME" \
        --region "$AWS_REGION"
    
    log_success "ECS service is stable"
}

# Main deployment function
main() {
    log_info "🚀 Starting AWS deployment for Union Civic Platform"
    
    check_aws_setup
    setup_ecr
    build_and_push_images
    setup_vpc
    setup_rds
    setup_redis
    setup_ecs
    
    log_success "🎉 AWS deployment completed successfully!"
    
    # Output important URLs and information
    local service_url=$(aws ecs describe-services \
        --cluster "$ECS_CLUSTER_NAME" \
        --services "$ECS_SERVICE_NAME" \
        --query "services[0].loadBalancers[0].targetGroupArn" \
        --output text \
        --region "$AWS_REGION" 2>/dev/null || echo "Check ECS console")
    
    log_info "Deployment Information:"
    log_info "- ECS Cluster: $ECS_CLUSTER_NAME"
    log_info "- ECS Service: $ECS_SERVICE_NAME"
    log_info "- RDS Instance: $RDS_INSTANCE_ID"
    log_info "- Redis Cluster: $REDIS_CLUSTER_ID"
    log_info "- Region: $AWS_REGION"
}

# Script execution
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi