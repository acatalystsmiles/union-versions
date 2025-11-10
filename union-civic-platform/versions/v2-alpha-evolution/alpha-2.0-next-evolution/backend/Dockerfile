# Union Civic Platform Backend - Production Dockerfile
# Multi-stage build for optimized production image

# Stage 1: Dependencies and build
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Install system dependencies for native modules
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git \
    curl

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY . .

# Remove development files
RUN rm -rf tests/ docs/ *.md .git/

# Stage 2: Production runtime
FROM node:18-alpine AS production

# Install security updates and required packages
RUN apk add --no-cache \
    dumb-init \
    curl \
    postgresql-client \
    redis \
    && addgroup -g 1001 -S nodejs \
    && adduser -S unionapp -u 1001

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3001
ENV USER=unionapp

# Set working directory
WORKDIR /app

# Copy built application from builder stage
COPY --from=builder --chown=unionapp:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=unionapp:nodejs /app/src ./src
COPY --from=builder --chown=unionapp:nodejs /app/package*.json ./

# Create logs directory
RUN mkdir -p /app/logs && chown unionapp:nodejs /app/logs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:${PORT}/health || exit 1

# Switch to non-root user
USER unionapp

# Expose port
EXPOSE 3001

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "src/server.js"]