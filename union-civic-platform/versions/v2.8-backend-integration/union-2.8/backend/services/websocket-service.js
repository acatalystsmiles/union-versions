/**
 * Union v2.8 Backend - WebSocket Service
 *
 * Real-time monitoring and analytics streaming service
 * Provides live updates for circuit breakers, performance metrics, and system health
 */

const { Server } = require('socket.io');
const { createLogger } = require('../middleware/logger');
const { performanceAnalytics } = require('./analytics-service');
const { circuitBreakerManager } = require('../middleware/circuit-breaker');
const { rateLimitManager } = require('../middleware/rate-limiter');

class WebSocketService {
    constructor() {
        this.logger = createLogger();
        this.io = null;
        this.clients = new Map();
        this.broadcastInterval = null;
        this.isStarted = false;

        // Streaming configuration
        this.config = {
            broadcastInterval: 2000, // 2 seconds
            maxClients: 100,
            enableCompression: true,
            cors: {
                origin: "*",
                methods: ["GET", "POST"]
            }
        };
    }

    /**
     * Initialize WebSocket server
     * @param {Object} server - HTTP server instance
     */
    initialize(server) {
        this.io = new Server(server, {
            cors: this.config.cors,
            compression: this.config.enableCompression,
            transports: ['websocket', 'polling']
        });

        this.setupEventHandlers();
        this.startBroadcasting();
        this.isStarted = true;

        this.logger.info('WebSocket service initialized', {
            service: 'union-v2.8-backend',
            version: '2.8.0',
            environment: process.env.NODE_ENV || 'development',
            broadcastInterval: this.config.broadcastInterval,
            maxClients: this.config.maxClients
        });

        return this.io;
    }

    /**
     * Setup Socket.IO event handlers
     */
    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            this.handleClientConnection(socket);
        });

        this.io.on('error', (error) => {
            this.logger.error('WebSocket server error', { error: error.message });
        });
    }

    /**
     * Handle new client connection
     * @param {Object} socket - Socket.IO client socket
     */
    handleClientConnection(socket) {
        const clientId = socket.id;
        const clientInfo = {
            id: clientId,
            connectedAt: new Date(),
            userAgent: socket.request.headers['user-agent'] || 'Unknown',
            ip: socket.request.connection.remoteAddress || 'Unknown',
            subscriptions: new Set()
        };

        this.clients.set(clientId, clientInfo);

        this.logger.info('WebSocket client connected', {
            clientId,
            userAgent: clientInfo.userAgent,
            totalClients: this.clients.size
        });

        // Send initial data
        this.sendInitialData(socket);

        // Setup client event handlers
        this.setupClientEventHandlers(socket, clientInfo);

        // Handle disconnection
        socket.on('disconnect', (reason) => {
            this.handleClientDisconnection(clientId, reason);
        });
    }

    /**
     * Setup event handlers for individual clients
     */
    setupClientEventHandlers(socket, clientInfo) {
        // Subscribe to specific data streams
        socket.on('subscribe', (streams) => {
            this.handleSubscription(socket, clientInfo, streams);
        });

        // Unsubscribe from data streams
        socket.on('unsubscribe', (streams) => {
            this.handleUnsubscription(clientInfo, streams);
        });

        // Request historical data
        socket.on('request_history', (request) => {
            this.handleHistoryRequest(socket, request);
        });

        // Request specific analytics
        socket.on('request_analytics', (request) => {
            this.handleAnalyticsRequest(socket, request);
        });

        // Ping/pong for connection health
        socket.on('ping', () => {
            socket.emit('pong', { timestamp: Date.now() });
        });
    }

    /**
     * Send initial data to newly connected client
     */
    sendInitialData(socket) {
        try {
            // Send current analytics dashboard
            const dashboard = performanceAnalytics.getAnalyticsDashboard();
            socket.emit('analytics_dashboard', dashboard);

            // Send current circuit breaker status
            const circuitStatus = circuitBreakerManager.getAllStatus();
            socket.emit('circuit_breaker_status', circuitStatus);

            // Send current rate limiting status
            const rateLimitStatus = rateLimitManager.getStatus();
            socket.emit('rate_limit_status', rateLimitStatus);

            // Send system health
            const healthCheck = circuitBreakerManager.getHealthCheck();
            socket.emit('system_health', healthCheck);

        } catch (error) {
            this.logger.error('Error sending initial data', {
                clientId: socket.id,
                error: error.message
            });
        }
    }

    /**
     * Handle client subscription requests
     */
    handleSubscription(socket, clientInfo, streams) {
        if (!Array.isArray(streams)) {
            streams = [streams];
        }

        streams.forEach(stream => {
            if (this.isValidStream(stream)) {
                clientInfo.subscriptions.add(stream);
            }
        });

        socket.emit('subscription_confirmed', Array.from(clientInfo.subscriptions));

        this.logger.debug('Client subscribed to streams', {
            clientId: clientInfo.id,
            streams,
            totalSubscriptions: clientInfo.subscriptions.size
        });
    }

    /**
     * Handle client unsubscription requests
     */
    handleUnsubscription(clientInfo, streams) {
        if (!Array.isArray(streams)) {
            streams = [streams];
        }

        streams.forEach(stream => {
            clientInfo.subscriptions.delete(stream);
        });

        this.logger.debug('Client unsubscribed from streams', {
            clientId: clientInfo.id,
            streams,
            remainingSubscriptions: clientInfo.subscriptions.size
        });
    }

    /**
     * Handle historical data requests
     */
    handleHistoryRequest(socket, request) {
        try {
            const { metric, timeRange = 'hour' } = request;
            const historicalData = performanceAnalytics.getHistoricalData(metric, timeRange);

            socket.emit('historical_data', {
                metric,
                timeRange,
                data: historicalData,
                timestamp: Date.now()
            });

        } catch (error) {
            this.logger.error('Error handling history request', {
                clientId: socket.id,
                request,
                error: error.message
            });

            socket.emit('error', {
                type: 'history_request_failed',
                message: 'Failed to retrieve historical data'
            });
        }
    }

    /**
     * Handle analytics data requests
     */
    handleAnalyticsRequest(socket, request) {
        try {
            const { type = 'dashboard' } = request;

            let data;
            switch (type) {
                case 'dashboard':
                    data = performanceAnalytics.getAnalyticsDashboard();
                    break;
                case 'trends':
                    data = performanceAnalytics.getPerformanceTrends();
                    break;
                default:
                    throw new Error(`Unknown analytics type: ${type}`);
            }

            socket.emit('analytics_data', {
                type,
                data,
                timestamp: Date.now()
            });

        } catch (error) {
            this.logger.error('Error handling analytics request', {
                clientId: socket.id,
                request,
                error: error.message
            });

            socket.emit('error', {
                type: 'analytics_request_failed',
                message: 'Failed to retrieve analytics data'
            });
        }
    }

    /**
     * Handle client disconnection
     */
    handleClientDisconnection(clientId, reason) {
        const clientInfo = this.clients.get(clientId);

        if (clientInfo) {
            const sessionDuration = Date.now() - clientInfo.connectedAt.getTime();

            this.logger.info('WebSocket client disconnected', {
                clientId,
                reason,
                sessionDuration: Math.round(sessionDuration / 1000),
                totalClients: this.clients.size - 1
            });

            this.clients.delete(clientId);
        }
    }

    /**
     * Start broadcasting real-time updates
     */
    startBroadcasting() {
        if (this.broadcastInterval) {
            clearInterval(this.broadcastInterval);
        }

        this.broadcastInterval = setInterval(() => {
            this.broadcastUpdates();
        }, this.config.broadcastInterval);

        this.logger.debug('Started broadcasting real-time updates');
    }

    /**
     * Broadcast updates to all connected clients
     */
    broadcastUpdates() {
        if (this.clients.size === 0) {
            return; // No clients connected
        }

        try {
            // Get current data
            const analytics = performanceAnalytics.getAnalyticsDashboard();
            const circuitStatus = circuitBreakerManager.getAllStatus();
            const rateLimitStatus = rateLimitManager.getStatus();
            const healthCheck = circuitBreakerManager.getHealthCheck();

            // Broadcast to all clients based on their subscriptions
            this.clients.forEach((clientInfo, clientId) => {
                const socket = this.io.sockets.sockets.get(clientId);
                if (!socket) return;

                // Send updates based on subscriptions
                if (clientInfo.subscriptions.has('analytics') || clientInfo.subscriptions.size === 0) {
                    socket.emit('analytics_update', analytics);
                }

                if (clientInfo.subscriptions.has('circuit_breakers') || clientInfo.subscriptions.size === 0) {
                    socket.emit('circuit_breaker_update', circuitStatus);
                }

                if (clientInfo.subscriptions.has('rate_limits') || clientInfo.subscriptions.size === 0) {
                    socket.emit('rate_limit_update', rateLimitStatus);
                }

                if (clientInfo.subscriptions.has('health') || clientInfo.subscriptions.size === 0) {
                    socket.emit('health_update', healthCheck);
                }
            });

        } catch (error) {
            this.logger.error('Error broadcasting updates', { error: error.message });
        }
    }

    /**
     * Broadcast specific event to all subscribed clients
     */
    broadcastEvent(eventType, eventData) {
        if (this.clients.size === 0) return;

        this.io.emit(eventType, {
            ...eventData,
            timestamp: Date.now()
        });

        this.logger.debug('Broadcasted event', {
            eventType,
            clientCount: this.clients.size
        });
    }

    /**
     * Send circuit breaker event update
     */
    broadcastCircuitBreakerEvent(serviceName, fromState, toState, reason = null) {
        const event = {
            serviceName,
            fromState,
            toState,
            reason,
            timestamp: Date.now()
        };

        // Record in analytics
        performanceAnalytics.recordCircuitBreakerEvent(serviceName, fromState, toState, reason);

        // Broadcast to clients
        this.broadcastEvent('circuit_breaker_event', event);
    }

    /**
     * Send rate limit event update
     */
    broadcastRateLimitEvent(serviceName, action, currentLimit, utilization) {
        const event = {
            serviceName,
            action,
            currentLimit,
            utilization,
            timestamp: Date.now()
        };

        // Record in analytics
        performanceAnalytics.recordRateLimitEvent(serviceName, action, currentLimit, utilization);

        // Broadcast to clients
        this.broadcastEvent('rate_limit_event', event);
    }

    /**
     * Get connection statistics
     */
    getConnectionStats() {
        return {
            totalClients: this.clients.size,
            isRunning: this.isStarted,
            broadcastInterval: this.config.broadcastInterval,
            clients: Array.from(this.clients.values()).map(client => ({
                id: client.id,
                connectedAt: client.connectedAt,
                userAgent: client.userAgent,
                subscriptions: Array.from(client.subscriptions)
            }))
        };
    }

    /**
     * Validate stream name
     */
    isValidStream(stream) {
        const validStreams = [
            'analytics',
            'circuit_breakers',
            'rate_limits',
            'health',
            'performance',
            'errors'
        ];
        return validStreams.includes(stream);
    }

    /**
     * Stop broadcasting and close connections
     */
    stop() {
        if (this.broadcastInterval) {
            clearInterval(this.broadcastInterval);
            this.broadcastInterval = null;
        }

        if (this.io) {
            this.io.close();
        }

        this.clients.clear();
        this.isStarted = false;

        this.logger.info('WebSocket service stopped');
    }
}

// Global WebSocket service instance
const webSocketService = new WebSocketService();

module.exports = {
    WebSocketService,
    webSocketService
};