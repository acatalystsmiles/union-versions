# Union v2.8 Backend - Production Dockerfile
# Multi-stage build for optimized production container

# Stage 1: Build dependencies and install packages
FROM node:18-alpine AS builder

LABEL maintainer="Union v2.8 Development Team"
LABEL version="2.8.0"
LABEL description="Union Civic Platform Backend - Production Container"

# Create app directory
WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install dependencies with production optimization
RUN npm ci --only=production && npm cache clean --force

# Stage 2: Production runtime
FROM node:18-alpine AS production

# Install dumb-init for proper signal handling and curl for health checks
RUN apk add --no-cache dumb-init curl

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S unionapp -u 1001

# Create app directory
WORKDIR /usr/src/app

# Copy node_modules from builder stage
COPY --from=builder --chown=unionapp:nodejs /usr/src/app/node_modules ./node_modules

# Copy application files
COPY --chown=unionapp:nodejs . .

# Remove unnecessary files for production
RUN rm -f Dockerfile* docker-compose* .dockerignore .env .env.example

# Create necessary directories with proper permissions
RUN mkdir -p /usr/src/app/logs && \
    chown -R unionapp:nodejs /usr/src/app

# Environment variables for production
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV LOG_LEVEL=info

# Health check endpoint
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# Expose application port
EXPOSE 3000

# Switch to non-root user
USER unionapp

# Start the application with proper signal handling
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]