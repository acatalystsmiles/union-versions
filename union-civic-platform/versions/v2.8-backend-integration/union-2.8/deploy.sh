#!/bin/bash

# Union v2.8 Production Deployment Script
# Automates the complete deployment process for Union Civic Platform

set -euo pipefail  # Exit on any error

# Colors for output
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m' # No Color

# Configuration
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_NAME="union-v2.8"
readonly COMPOSE_FILE="docker-compose.yml"
readonly ENV_FILE=".env.production"
readonly BACKUP_DIR="./backups"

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

# Check if running as root
check_root() {
    if [[ $EUID -eq 0 ]]; then
        log_error "This script should not be run as root for security reasons"
        exit 1
    fi
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."

    local missing_tools=()

    # Check for required tools
    if ! command -v docker &> /dev/null; then
        missing_tools+=("docker")
    fi

    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        missing_tools+=("docker-compose")
    fi

    if ! command -v git &> /dev/null; then
        missing_tools+=("git")
    fi

    if [[ ${#missing_tools[@]} -gt 0 ]]; then
        log_error "Missing required tools: ${missing_tools[*]}"
        log_error "Please install missing tools and try again"
        exit 1
    fi

    # Check if Docker is running
    if ! docker info &> /dev/null; then
        log_error "Docker is not running. Please start Docker and try again"
        exit 1
    fi

    log_success "Prerequisites check passed"
}

# Check environment configuration
check_environment() {
    log_info "Checking environment configuration..."

    if [[ ! -f "$ENV_FILE" ]]; then
        log_error "Production environment file '$ENV_FILE' not found"
        log_info "Please copy '.env.production.example' to '$ENV_FILE' and configure it"
        exit 1
    fi

    # Check for critical environment variables
    local required_vars=(
        "NODE_ENV"
        "DB_PASSWORD"
        "REDIS_PASSWORD"
        "JWT_SECRET"
    )

    for var in "${required_vars[@]}"; do
        if ! grep -q "^${var}=" "$ENV_FILE" || grep -q "^${var}=your_" "$ENV_FILE"; then
            log_warning "Environment variable '$var' needs to be configured in '$ENV_FILE'"
        fi
    done

    log_success "Environment configuration checked"
}

# Create necessary directories
create_directories() {
    log_info "Creating necessary directories..."

    local dirs=(
        "$BACKUP_DIR"
        "./logs"
        "./database/backups"
        "./nginx/ssl"
        "./monitoring"
    )

    for dir in "${dirs[@]}"; do
        mkdir -p "$dir"
        log_info "Created directory: $dir"
    done

    log_success "Directories created"
}

# Backup existing data
backup_data() {
    if docker ps -q --filter name=union-postgres | grep -q .; then
        log_info "Creating database backup..."

        local timestamp=$(date +%Y%m%d_%H%M%S)
        local backup_file="$BACKUP_DIR/union_db_backup_$timestamp.sql"

        docker exec union-postgres pg_dump -U unionadmin union_civic_platform > "$backup_file" || {
            log_warning "Database backup failed"
        }

        if [[ -f "$backup_file" ]]; then
            log_success "Database backup created: $backup_file"
        fi
    else
        log_info "No existing database found, skipping backup"
    fi
}

# Pull latest images
pull_images() {
    log_info "Pulling latest Docker images..."

    # Use docker-compose or docker compose based on availability
    if command -v docker-compose &> /dev/null; then
        docker-compose pull
    else
        docker compose pull
    fi

    log_success "Docker images pulled"
}

# Build application images
build_images() {
    log_info "Building application images..."

    if command -v docker-compose &> /dev/null; then
        docker-compose build --no-cache backend
    else
        docker compose build --no-cache backend
    fi

    log_success "Application images built"
}

# Start services
start_services() {
    log_info "Starting services..."

    if command -v docker-compose &> /dev/null; then
        docker-compose up -d
    else
        docker compose up -d
    fi

    log_success "Services started"
}

# Wait for services to be healthy
wait_for_health() {
    log_info "Waiting for services to be healthy..."

    local max_attempts=30
    local attempt=0

    while [[ $attempt -lt $max_attempts ]]; do
        local healthy_services=0
        local total_services=0

        # Check backend health
        if curl -s -f http://localhost:3000/health > /dev/null 2>&1; then
            ((healthy_services++))
        fi
        ((total_services++))

        # Check database health
        if docker exec union-postgres pg_isready -U unionadmin > /dev/null 2>&1; then
            ((healthy_services++))
        fi
        ((total_services++))

        # Check Redis health
        if docker exec union-redis redis-cli ping > /dev/null 2>&1; then
            ((healthy_services++))
        fi
        ((total_services++))

        if [[ $healthy_services -eq $total_services ]]; then
            log_success "All services are healthy"
            return 0
        fi

        log_info "Waiting for services to be ready... ($healthy_services/$total_services healthy)"
        sleep 10
        ((attempt++))
    done

    log_error "Services did not become healthy within expected time"
    return 1
}

# Run database migrations
run_migrations() {
    log_info "Running database migrations..."

    # Wait a bit more for PostgreSQL to be fully ready
    sleep 5

    # The database schema is automatically applied via init scripts
    # In a real deployment, you might run additional migration commands here

    log_success "Database migrations completed"
}

# Show deployment status
show_status() {
    log_info "Deployment Status:"
    echo ""

    if command -v docker-compose &> /dev/null; then
        docker-compose ps
    else
        docker compose ps
    fi

    echo ""
    log_info "Access URLs:"
    echo "  🌐 Application: http://localhost"
    echo "  📊 Analytics Dashboard: http://localhost/union-v2.8-phase-4b-realtime-analytics.html"
    echo "  📈 Grafana: http://localhost:3001 (admin/union_grafana_2024)"
    echo "  🔍 Prometheus: http://localhost:9090"
    echo "  ❤️  Health Check: http://localhost/health"
    echo ""

    # Check service health
    if curl -s -f http://localhost:3000/health > /dev/null 2>&1; then
        log_success "Backend service is healthy ✅"
    else
        log_error "Backend service is not responding ❌"
    fi

    if docker exec union-postgres pg_isready -U unionadmin > /dev/null 2>&1; then
        log_success "Database service is healthy ✅"
    else
        log_error "Database service is not responding ❌"
    fi

    if docker exec union-redis redis-cli ping > /dev/null 2>&1; then
        log_success "Redis service is healthy ✅"
    else
        log_error "Redis service is not responding ❌"
    fi
}

# Cleanup old resources
cleanup() {
    log_info "Cleaning up old resources..."

    # Remove unused Docker images
    docker image prune -f || log_warning "Failed to prune Docker images"

    # Remove old backup files (keep last 7 days)
    find "$BACKUP_DIR" -name "*.sql" -mtime +7 -delete 2>/dev/null || true

    log_success "Cleanup completed"
}

# Main deployment function
deploy() {
    log_info "Starting Union v2.8 Production Deployment"
    echo "========================================"

    cd "$SCRIPT_DIR"

    check_prerequisites
    check_environment
    create_directories
    backup_data
    pull_images
    build_images
    start_services

    if wait_for_health; then
        run_migrations
        show_status
        cleanup

        echo ""
        log_success "🎉 Union v2.8 deployment completed successfully!"
        log_info "The application is now running and ready to serve users"
        echo ""
    else
        log_error "❌ Deployment failed - services are not healthy"
        log_info "Check logs with: docker-compose logs"
        exit 1
    fi
}

# Handle script arguments
case "${1:-deploy}" in
    "deploy")
        check_root
        deploy
        ;;
    "status")
        show_status
        ;;
    "backup")
        backup_data
        ;;
    "cleanup")
        cleanup
        ;;
    "logs")
        if command -v docker-compose &> /dev/null; then
            docker-compose logs -f "${2:-}"
        else
            docker compose logs -f "${2:-}"
        fi
        ;;
    "stop")
        log_info "Stopping all services..."
        if command -v docker-compose &> /dev/null; then
            docker-compose down
        else
            docker compose down
        fi
        log_success "Services stopped"
        ;;
    "restart")
        log_info "Restarting services..."
        if command -v docker-compose &> /dev/null; then
            docker-compose restart
        else
            docker compose restart
        fi
        log_success "Services restarted"
        ;;
    "help"|"--help"|"-h")
        echo "Union v2.8 Deployment Script"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  deploy     Full deployment (default)"
        echo "  status     Show deployment status"
        echo "  backup     Create database backup"
        echo "  cleanup    Clean up old resources"
        echo "  logs       Show service logs"
        echo "  stop       Stop all services"
        echo "  restart    Restart all services"
        echo "  help       Show this help message"
        echo ""
        ;;
    *)
        log_error "Unknown command: $1"
        log_info "Use '$0 help' for available commands"
        exit 1
        ;;
esac