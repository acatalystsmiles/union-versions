#!/bin/bash

##############################################################################
# Union Civic Platform - Production Deployment Script
# 
# This script automates the deployment process for the Union Civic Platform
# Supports: Docker, AWS ECS, Azure Container Instances, Kubernetes
#
# Usage:
#   ./deploy.sh [environment] [options]
#
# Examples:
#   ./deploy.sh production --build --migrate
#   ./deploy.sh staging --quick
#   ./deploy.sh local --dev
##############################################################################

set -e  # Exit on any error
set -u  # Exit on undefined variables

# Script configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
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

# Default configuration
ENVIRONMENT="production"
BUILD_IMAGES=false
RUN_MIGRATIONS=false
SKIP_TESTS=false
QUICK_DEPLOY=false
ROLLBACK_ON_FAILURE=true
DEPLOYMENT_STRATEGY="rolling"
BACKUP_BEFORE_DEPLOY=true

# Parse command line arguments
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            production|staging|development|local)
                ENVIRONMENT="$1"
                shift
                ;;
            --build)
                BUILD_IMAGES=true
                shift
                ;;
            --migrate)
                RUN_MIGRATIONS=true
                shift
                ;;
            --skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            --quick)
                QUICK_DEPLOY=true
                SKIP_TESTS=true
                BACKUP_BEFORE_DEPLOY=false
                shift
                ;;
            --no-rollback)
                ROLLBACK_ON_FAILURE=false
                shift
                ;;
            --strategy)
                DEPLOYMENT_STRATEGY="$2"
                shift 2
                ;;
            --help)
                show_help
                exit 0
                ;;
            *)
                log_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done
}

show_help() {
    cat << EOF
Union Civic Platform Deployment Script

Usage: $0 [ENVIRONMENT] [OPTIONS]

Environments:
  production    Deploy to production environment
  staging       Deploy to staging environment
  development   Deploy to development environment
  local         Deploy locally for testing

Options:
  --build                Build Docker images before deployment
  --migrate              Run database migrations after deployment
  --skip-tests          Skip running tests before deployment
  --quick               Quick deployment (skip tests and backup)
  --no-rollback         Disable automatic rollback on failure
  --strategy STRATEGY   Deployment strategy (rolling, blue-green, canary)
  --help                Show this help message

Examples:
  $0 production --build --migrate
  $0 staging --quick
  $0 local --build --skip-tests

EOF
}

# Load environment configuration
load_environment() {
    local env_file="${PROJECT_ROOT}/.env.${ENVIRONMENT}"
    
    if [[ -f "$env_file" ]]; then
        log_info "Loading environment configuration: $env_file"
        export $(grep -v '^#' "$env_file" | xargs)
    else
        log_warning "Environment file not found: $env_file"
        log_info "Using default configuration"
    fi
    
    # Set deployment-specific variables
    export DEPLOY_TIMESTAMP="$TIMESTAMP"
    export DEPLOY_ENVIRONMENT="$ENVIRONMENT"
    export DEPLOY_VERSION="${DEPLOY_VERSION:-latest}"
}

# Pre-deployment checks
pre_deployment_checks() {
    log_info "Running pre-deployment checks..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed or not in PATH"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        log_error "Docker Compose is not installed or not in PATH"
        exit 1
    fi
    
    # Check required files
    local required_files=(
        "docker-compose.yml"
        "backend/Dockerfile"
        "Dockerfile.frontend"
    )
    
    for file in "${required_files[@]}"; do
        if [[ ! -f "${PROJECT_ROOT}/${file}" ]]; then
            log_error "Required file not found: $file"
            exit 1
        fi
    done
    
    # Check environment variables
    local required_vars=("DB_PASSWORD" "JWT_SECRET")
    
    for var in "${required_vars[@]}"; do
        if [[ -z "${!var:-}" ]]; then
            log_error "Required environment variable not set: $var"
            exit 1
        fi
    done
    
    # Check disk space
    local available_space=$(df "${PROJECT_ROOT}" | awk 'NR==2 {print $4}')
    local required_space=1048576  # 1GB in KB
    
    if [[ $available_space -lt $required_space ]]; then
        log_error "Insufficient disk space. Required: 1GB, Available: $(($available_space/1024))MB"
        exit 1
    fi
    
    log_success "Pre-deployment checks passed"
}

# Run tests
run_tests() {
    if [[ "$SKIP_TESTS" == "true" ]]; then
        log_warning "Skipping tests as requested"
        return 0
    fi
    
    log_info "Running test suite..."
    
    cd "${PROJECT_ROOT}"
    
    # Backend tests
    if [[ -d "backend" ]]; then
        log_info "Running backend tests..."
        cd backend
        npm test
        cd ..
    fi
    
    # Frontend tests
    if [[ -f "package.json" ]]; then
        log_info "Running frontend tests..."
        npm test
    fi
    
    # Integration tests
    if [[ -d "tests" ]]; then
        log_info "Running integration tests..."
        npx playwright test
    fi
    
    log_success "All tests passed"
}

# Build Docker images
build_images() {
    if [[ "$BUILD_IMAGES" != "true" ]]; then
        log_info "Using existing Docker images"
        return 0
    fi
    
    log_info "Building Docker images..."
    
    cd "${PROJECT_ROOT}"
    
    # Build with build arguments
    docker-compose build \
        --build-arg BUILD_DATE="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
        --build-arg VCS_REF="$(git rev-parse --short HEAD 2>/dev/null || echo 'unknown')" \
        --build-arg VERSION="${DEPLOY_VERSION}" \
        --no-cache
    
    log_success "Docker images built successfully"
}

# Create backup before deployment
create_backup() {
    if [[ "$BACKUP_BEFORE_DEPLOY" != "true" ]]; then
        log_info "Skipping backup as requested"
        return 0
    fi
    
    log_info "Creating pre-deployment backup..."
    
    if [[ -f "${PROJECT_ROOT}/scripts/backup.js" ]]; then
        cd "${PROJECT_ROOT}"
        node scripts/backup.js
        log_success "Pre-deployment backup completed"
    else
        log_warning "Backup script not found, skipping backup"
    fi
}

# Deploy application
deploy_application() {
    log_info "Deploying Union Civic Platform to $ENVIRONMENT..."
    
    cd "${PROJECT_ROOT}"
    
    case "$DEPLOYMENT_STRATEGY" in
        "rolling")
            deploy_rolling
            ;;
        "blue-green")
            deploy_blue_green
            ;;
        "canary")
            deploy_canary
            ;;
        *)
            log_error "Unknown deployment strategy: $DEPLOYMENT_STRATEGY"
            exit 1
            ;;
    esac
}

# Rolling deployment strategy
deploy_rolling() {
    log_info "Performing rolling deployment..."
    
    # Stop and remove existing containers
    docker-compose down --remove-orphans
    
    # Pull latest images (if not building locally)
    if [[ "$BUILD_IMAGES" != "true" ]]; then
        docker-compose pull
    fi
    
    # Start services with health checks
    docker-compose up -d --force-recreate --remove-orphans
    
    # Wait for services to be healthy
    wait_for_health_check
    
    log_success "Rolling deployment completed"
}

# Blue-green deployment strategy
deploy_blue_green() {
    log_info "Performing blue-green deployment..."
    
    # Create green environment
    export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-unioncivic}-green"
    
    # Deploy to green environment
    docker-compose up -d --force-recreate --remove-orphans
    
    # Wait for green environment to be healthy
    wait_for_health_check
    
    # Switch traffic to green environment
    # (This would typically involve load balancer configuration)
    log_info "Switching traffic to green environment..."
    
    # Clean up blue environment after successful deployment
    export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME%-green}-blue"
    docker-compose down --remove-orphans
    
    log_success "Blue-green deployment completed"
}

# Canary deployment strategy
deploy_canary() {
    log_info "Performing canary deployment..."
    
    # Deploy canary version with limited traffic
    export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-unioncivic}-canary"
    
    # Scale down to single replica for canary
    docker-compose up -d --scale backend=1
    
    # Monitor canary for specified duration
    local canary_duration=300  # 5 minutes
    log_info "Monitoring canary deployment for $canary_duration seconds..."
    sleep $canary_duration
    
    # Check canary health and metrics
    if check_canary_success; then
        log_info "Canary successful, proceeding with full deployment"
        docker-compose up -d --scale backend=3  # Scale up
        # Switch all traffic to new version
    else
        log_error "Canary deployment failed, rolling back"
        docker-compose down --remove-orphans
        exit 1
    fi
    
    log_success "Canary deployment completed"
}

# Wait for health checks to pass
wait_for_health_check() {
    log_info "Waiting for services to become healthy..."
    
    local max_attempts=60  # 5 minutes with 5-second intervals
    local attempt=0
    
    while [[ $attempt -lt $max_attempts ]]; do
        if check_service_health; then
            log_success "All services are healthy"
            return 0
        fi
        
        attempt=$((attempt + 1))
        log_info "Health check attempt $attempt/$max_attempts..."
        sleep 5
    done
    
    log_error "Services failed to become healthy within timeout"
    return 1
}

# Check service health
check_service_health() {
    local services=("backend" "postgres" "redis")
    
    for service in "${services[@]}"; do
        if ! docker-compose exec -T "$service" echo "Health check" &>/dev/null; then
            return 1
        fi
    done
    
    # Check HTTP endpoints
    if ! curl -f -s "http://localhost:${BACKEND_PORT:-3001}/health" &>/dev/null; then
        return 1
    fi
    
    if ! curl -f -s "http://localhost:${FRONTEND_PORT:-80}/health" &>/dev/null; then
        return 1
    fi
    
    return 0
}

# Check canary deployment success
check_canary_success() {
    # Check error rates, response times, etc.
    # This is a simplified check - in production you'd integrate with monitoring systems
    
    local error_count=$(docker-compose logs backend | grep -c "ERROR" || true)
    if [[ $error_count -gt 10 ]]; then
        return 1
    fi
    
    # Check if health endpoint is responding
    if ! check_service_health; then
        return 1
    fi
    
    return 0
}

# Run database migrations
run_migrations() {
    if [[ "$RUN_MIGRATIONS" != "true" ]]; then
        log_info "Skipping database migrations"
        return 0
    fi
    
    log_info "Running database migrations..."
    
    # Wait for database to be ready
    local max_attempts=30
    local attempt=0
    
    while [[ $attempt -lt $max_attempts ]]; do
        if docker-compose exec -T postgres pg_isready -U "${DB_USER}" &>/dev/null; then
            break
        fi
        attempt=$((attempt + 1))
        sleep 2
    done
    
    # Run migrations
    for migration in "${PROJECT_ROOT}/backend/database/migrations"/*.sql; do
        if [[ -f "$migration" ]]; then
            log_info "Running migration: $(basename "$migration")"
            docker-compose exec -T postgres psql -U "${DB_USER}" -d "${DB_NAME}" -f "/docker-entrypoint-initdb.d/$(basename "$migration")"
        fi
    done
    
    log_success "Database migrations completed"
}

# Post-deployment verification
post_deployment_verification() {
    log_info "Running post-deployment verification..."
    
    # API endpoint tests
    local endpoints=(
        "/health"
        "/api/congress/members"
        "/api/analytics/dashboard"
    )
    
    for endpoint in "${endpoints[@]}"; do
        local url="http://localhost:${BACKEND_PORT:-3001}${endpoint}"
        log_info "Testing endpoint: $url"
        
        if curl -f -s "$url" &>/dev/null; then
            log_success "✓ $endpoint"
        else
            log_error "✗ $endpoint failed"
            return 1
        fi
    done
    
    # Database connectivity test
    if docker-compose exec -T postgres psql -U "${DB_USER}" -d "${DB_NAME}" -c "SELECT 1;" &>/dev/null; then
        log_success "✓ Database connectivity"
    else
        log_error "✗ Database connectivity failed"
        return 1
    fi
    
    # Redis connectivity test
    if docker-compose exec -T redis redis-cli ping | grep -q "PONG"; then
        log_success "✓ Redis connectivity"
    else
        log_error "✗ Redis connectivity failed"
        return 1
    fi
    
    log_success "Post-deployment verification completed"
}

# Rollback deployment
rollback_deployment() {
    if [[ "$ROLLBACK_ON_FAILURE" != "true" ]]; then
        log_warning "Rollback disabled, manual intervention required"
        return 0
    fi
    
    log_warning "Rolling back deployment..."
    
    # Stop current deployment
    docker-compose down --remove-orphans
    
    # Restore from backup
    if [[ -f "${PROJECT_ROOT}/scripts/restore.js" ]]; then
        log_info "Restoring from backup..."
        cd "${PROJECT_ROOT}"
        node scripts/restore.js --force --no-snapshot
    fi
    
    log_warning "Rollback completed - manual verification required"
}

# Send deployment notification
send_notification() {
    local status="$1"
    local message="$2"
    
    log_info "Sending deployment notification: $status"
    
    # This would integrate with your notification system
    # (Slack, Discord, email, etc.)
    
    case "$status" in
        "SUCCESS")
            log_success "$message"
            ;;
        "FAILED")
            log_error "$message"
            ;;
        *)
            log_info "$message"
            ;;
    esac
}

# Cleanup temporary files
cleanup() {
    log_info "Cleaning up temporary files..."
    
    # Remove temporary Docker images
    docker image prune -f
    
    # Clean up build artifacts
    if [[ -d "${PROJECT_ROOT}/dist" ]]; then
        rm -rf "${PROJECT_ROOT}/dist"
    fi
    
    log_success "Cleanup completed"
}

# Main deployment function
main() {
    log_info "🚀 Union Civic Platform Deployment Started"
    log_info "Environment: $ENVIRONMENT"
    log_info "Strategy: $DEPLOYMENT_STRATEGY"
    log_info "Timestamp: $TIMESTAMP"
    
    # Change to project root
    cd "$PROJECT_ROOT"
    
    # Trap for cleanup on exit
    trap cleanup EXIT
    
    # Deployment pipeline
    load_environment
    pre_deployment_checks
    
    if [[ "$QUICK_DEPLOY" != "true" ]]; then
        run_tests
        create_backup
    fi
    
    build_images
    deploy_application
    run_migrations
    
    if post_deployment_verification; then
        send_notification "SUCCESS" "Deployment to $ENVIRONMENT completed successfully"
        log_success "🎉 Union Civic Platform deployment completed successfully!"
    else
        send_notification "FAILED" "Deployment to $ENVIRONMENT failed verification"
        log_error "💥 Deployment verification failed"
        rollback_deployment
        exit 1
    fi
}

# Script execution
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    parse_args "$@"
    main
fi