/**
 * Union Civic Platform - Real-Time Alert System with WebSockets
 * Handles live notifications, push alerts, and real-time event streaming
 * Supports email, browser notifications, and custom alert channels
 */

class RealTimeAlertSystem {
    constructor() {
        this.subscribers = new Map();
        this.alertChannels = new Map();
        this.notificationQueue = [];
        this.websocketConnections = new Set();
        this.emailQueue = [];
        this.pushQueue = [];
        this.isActive = false;
        this.config = this.initializeConfig();
        this.alertRules = new Map();
        this.alertHistory = [];
        this.rateLimiting = new Map();
        this.analytics = this.initializeAnalytics();
    }

    initializeConfig() {
        return {
            websocket: {
                port: 8080,
                maxConnections: 1000,
                heartbeatInterval: 30000, // 30 seconds
                reconnectAttempts: 5,
                reconnectDelay: 5000
            },
            notifications: {
                batchSize: 10,
                processingInterval: 1000, // 1 second
                maxRetries: 3,
                retryDelay: 5000
            },
            email: {
                batchSize: 5,
                processingInterval: 10000, // 10 seconds
                maxDaily: 50 // Per subscriber
            },
            push: {
                batchSize: 20,
                processingInterval: 2000, // 2 seconds
                maxHourly: 10 // Per subscriber
            },
            alertLevels: {
                critical: { priority: 5, immediate: true, channels: ['websocket', 'push', 'email'] },
                high: { priority: 4, immediate: true, channels: ['websocket', 'push'] },
                medium: { priority: 3, immediate: false, channels: ['websocket'] },
                low: { priority: 2, immediate: false, channels: ['websocket'] },
                info: { priority: 1, immediate: false, channels: ['websocket'] }
            }
        };
    }

    initializeAnalytics() {
        return {
            alertsSent: 0,
            alertsByLevel: new Map(),
            alertsByChannel: new Map(),
            subscriberCount: 0,
            deliveryRate: 1.0,
            responseRate: 0.0,
            lastReset: Date.now()
        };
    }

    // Initialize alert system
    async startAlertSystem() {
        try {
            console.log('Starting Real-Time Alert System...');

            // Setup WebSocket server (simulated for browser environment)
            this.setupWebSocketServer();

            // Initialize notification channels
            this.initializeNotificationChannels();

            // Setup browser notification permission
            await this.requestNotificationPermission();

            // Start processing queues
            this.startQueueProcessing();

            // Setup default alert rules
            this.setupDefaultAlertRules();

            this.isActive = true;
            console.log('Real-Time Alert System started successfully');

        } catch (error) {
            console.error('Failed to start alert system:', error);
            throw error;
        }
    }

    // WebSocket Server Setup (simulated for browser)
    setupWebSocketServer() {
        // In a real implementation, this would setup a WebSocket server
        // For browser demo, we'll simulate WebSocket functionality

        this.websocketServer = {
            connections: new Set(),
            broadcast: (message) => {
                this.websocketConnections.forEach(connection => {
                    try {
                        if (connection.readyState === 1) { // OPEN
                            connection.send(JSON.stringify(message));
                        }
                    } catch (error) {
                        console.warn('WebSocket send failed:', error.message);
                        this.websocketConnections.delete(connection);
                    }
                });
            }
        };

        // Simulate WebSocket connection for demo
        this.simulateWebSocketConnections();

        console.log('WebSocket server initialized (simulated)');
    }

    simulateWebSocketConnections() {
        // Simulate WebSocket connections for demo purposes
        setInterval(() => {
            if (this.websocketConnections.size < 5) {
                const mockConnection = {
                    id: Date.now() + Math.random(),
                    readyState: 1,
                    send: (data) => {
                        const message = JSON.parse(data);
                        console.log('WebSocket Alert:', message);
                        this.displayWebSocketAlert(message);
                    },
                    close: () => {
                        this.websocketConnections.delete(mockConnection);
                    }
                };
                this.websocketConnections.add(mockConnection);
            }
        }, 10000); // Add connection every 10 seconds
    }

    displayWebSocketAlert(message) {
        // Display WebSocket alert in the UI
        const alertsContainer = document.getElementById('realTimeAlerts');
        if (alertsContainer) {
            const alertElement = document.createElement('div');
            alertElement.className = `alert-item alert-${message.level || 'info'}`;
            alertElement.innerHTML = `
                <div class="flex items-center justify-between">
                    <div>
                        <div class="font-semibold">${message.title || 'Real-Time Alert'}</div>
                        <div class="text-sm">${message.content || message.message}</div>
                    </div>
                    <div class="text-xs text-gray-400">${new Date().toLocaleTimeString()}</div>
                </div>
            `;
            alertsContainer.prepend(alertElement);

            // Remove old alerts (keep last 10)
            while (alertsContainer.children.length > 10) {
                alertsContainer.removeChild(alertsContainer.lastChild);
            }
        }
    }

    // Notification Channels
    initializeNotificationChannels() {
        // Browser Push Notifications
        this.alertChannels.set('push', {
            send: this.sendPushNotification.bind(this),
            rateLimit: this.config.push.maxHourly,
            ratePeriod: 3600000 // 1 hour
        });

        // Email Notifications (simulated)
        this.alertChannels.set('email', {
            send: this.sendEmailNotification.bind(this),
            rateLimit: this.config.email.maxDaily,
            ratePeriod: 86400000 // 24 hours
        });

        // WebSocket Real-time
        this.alertChannels.set('websocket', {
            send: this.sendWebSocketNotification.bind(this),
            rateLimit: Infinity,
            ratePeriod: 0
        });

        // SMS Notifications (placeholder)
        this.alertChannels.set('sms', {
            send: this.sendSMSNotification.bind(this),
            rateLimit: 5,
            ratePeriod: 86400000 // 24 hours
        });

        // In-App Notifications
        this.alertChannels.set('inapp', {
            send: this.sendInAppNotification.bind(this),
            rateLimit: Infinity,
            ratePeriod: 0
        });
    }

    // Alert Rules Engine
    setupDefaultAlertRules() {
        // Critical Events
        this.addAlertRule('presidential-action', {
            keywords: ['POTUS', 'President', 'White House', 'Executive Order'],
            sources: ['twitter:POTUS', 'rss:White House'],
            level: 'critical',
            immediate: true,
            channels: ['websocket', 'push', 'email']
        });

        // Legislative Actions
        this.addAlertRule('congressional-vote', {
            keywords: ['vote', 'passed', 'failed', 'bill'],
            sources: ['federal'],
            contentPatterns: [/H\.R\.\s*\d+/, /S\.\s*\d+/],
            level: 'high',
            immediate: true,
            channels: ['websocket', 'push']
        });

        // Emergency Alerts
        this.addAlertRule('emergency', {
            keywords: ['emergency', 'crisis', 'urgent', 'breaking'],
            level: 'critical',
            immediate: true,
            channels: ['websocket', 'push', 'email', 'sms']
        });

        // State Government
        this.addAlertRule('state-government', {
            keywords: ['governor', 'state legislature', 'state emergency'],
            sources: ['state'],
            level: 'medium',
            channels: ['websocket', 'push']
        });

        // Local Government
        this.addAlertRule('local-government', {
            keywords: ['mayor', 'city council', 'county', 'local emergency'],
            sources: ['local'],
            level: 'medium',
            channels: ['websocket']
        });
    }

    addAlertRule(name, rule) {
        this.alertRules.set(name, {
            ...rule,
            created: new Date().toISOString(),
            triggered: 0,
            lastTriggered: null
        });
    }

    // Alert Processing
    async processAlert(alertData) {
        try {
            // Determine alert level and rules
            const applicableRules = this.findApplicableRules(alertData);

            if (applicableRules.length === 0) {
                // Default processing for unmatched alerts
                return this.processDefaultAlert(alertData);
            }

            // Process each applicable rule
            for (const rule of applicableRules) {
                await this.processRuleBasedAlert(alertData, rule);
            }

        } catch (error) {
            console.error('Alert processing failed:', error);
        }
    }

    findApplicableRules(alertData) {
        const applicableRules = [];

        for (const [name, rule] of this.alertRules) {
            if (this.ruleMatches(alertData, rule)) {
                applicableRules.push({ name, ...rule });
            }
        }

        // Sort by priority (critical first)
        return applicableRules.sort((a, b) =>
            this.config.alertLevels[b.level]?.priority - this.config.alertLevels[a.level]?.priority
        );
    }

    ruleMatches(alertData, rule) {
        const text = (alertData.title || '') + ' ' + (alertData.content || '');

        // Check keywords
        if (rule.keywords) {
            const hasKeyword = rule.keywords.some(keyword =>
                text.toLowerCase().includes(keyword.toLowerCase())
            );
            if (!hasKeyword) return false;
        }

        // Check sources
        if (rule.sources) {
            const sourceMatch = rule.sources.some(source =>
                alertData.source?.includes(source) || alertData.category === source
            );
            if (!sourceMatch) return false;
        }

        // Check content patterns
        if (rule.contentPatterns) {
            const patternMatch = rule.contentPatterns.some(pattern =>
                pattern.test(text)
            );
            if (!patternMatch) return false;
        }

        return true;
    }

    async processRuleBasedAlert(alertData, rule) {
        // Check rate limiting for this rule
        if (!this.checkRuleRateLimit(rule.name)) {
            return;
        }

        // Create alert object
        const alert = this.createAlert(alertData, rule);

        // Update rule statistics
        this.updateRuleStats(rule.name);

        // Send to appropriate channels
        await this.sendToChannels(alert, rule.channels);

        // Store in history
        this.storeAlertHistory(alert);

        // Update analytics
        this.updateAnalytics(alert);
    }

    async processDefaultAlert(alertData) {
        const alert = this.createAlert(alertData, {
            level: 'info',
            channels: ['websocket']
        });

        await this.sendToChannels(alert, ['websocket']);
        this.storeAlertHistory(alert);
        this.updateAnalytics(alert);
    }

    createAlert(alertData, rule) {
        return {
            id: this.generateAlertId(),
            timestamp: new Date().toISOString(),
            level: rule.level || 'info',
            title: alertData.title || 'Government Update',
            content: alertData.content || alertData.message || '',
            source: alertData.source,
            category: alertData.category,
            url: alertData.url,
            significance: alertData.significance || 0,
            rule: rule.name || 'default',
            data: alertData,
            metadata: {
                processed: new Date().toISOString(),
                channels: rule.channels || ['websocket'],
                immediate: rule.immediate || false
            }
        };
    }

    // Channel-specific sending methods
    async sendToChannels(alert, channels) {
        const sendPromises = channels.map(async channel => {
            try {
                const channelHandler = this.alertChannels.get(channel);
                if (channelHandler && this.checkChannelRateLimit(channel, alert)) {
                    await channelHandler.send(alert);
                    this.updateChannelStats(channel, true);
                } else {
                    this.queueForLater(alert, channel);
                }
            } catch (error) {
                console.warn(`Failed to send alert via ${channel}:`, error.message);
                this.updateChannelStats(channel, false);
            }
        });

        await Promise.allSettled(sendPromises);
    }

    async sendWebSocketNotification(alert) {
        const message = {
            type: 'alert',
            level: alert.level,
            title: alert.title,
            content: alert.content,
            timestamp: alert.timestamp,
            url: alert.url,
            source: alert.source,
            id: alert.id
        };

        this.websocketServer.broadcast(message);
    }

    async sendPushNotification(alert) {
        if (!('Notification' in window) || Notification.permission !== 'granted') {
            console.warn('Push notifications not available or not permitted');
            return;
        }

        const notification = new Notification(alert.title, {
            body: alert.content.substring(0, 100) + (alert.content.length > 100 ? '...' : ''),
            icon: '/favicon.ico',
            badge: '/badge.ico',
            tag: alert.id,
            data: {
                url: alert.url,
                alertId: alert.id,
                level: alert.level
            },
            requireInteraction: alert.level === 'critical'
        });

        notification.onclick = (event) => {
            event.preventDefault();
            if (alert.url) {
                window.open(alert.url, '_blank');
            }
            notification.close();
        };

        // Auto-close non-critical notifications
        if (alert.level !== 'critical') {
            setTimeout(() => {
                notification.close();
            }, 5000);
        }
    }

    async sendEmailNotification(alert) {
        // Simulated email sending
        console.log('Email Alert:', {
            to: 'subscriber@example.com',
            subject: `[${alert.level.toUpperCase()}] ${alert.title}`,
            body: alert.content,
            timestamp: alert.timestamp
        });

        // In production, this would integrate with email service
        this.emailQueue.push({
            alert: alert,
            status: 'sent',
            timestamp: new Date().toISOString()
        });
    }

    async sendSMSNotification(alert) {
        // Simulated SMS sending
        console.log('SMS Alert:', {
            to: '+1234567890',
            message: `[${alert.level.toUpperCase()}] ${alert.title}: ${alert.content.substring(0, 100)}`,
            timestamp: alert.timestamp
        });
    }

    async sendInAppNotification(alert) {
        // Create in-app notification element
        this.createInAppNotification(alert);
    }

    createInAppNotification(alert) {
        // Create floating notification
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 max-w-sm bg-${this.getLevelColor(alert.level)}-500 text-white p-4 rounded-lg shadow-lg z-50 transform transition-transform duration-300`;
        notification.style.transform = 'translateX(100%)';

        notification.innerHTML = `
            <div class="flex items-start">
                <div class="flex-1">
                    <div class="font-semibold text-sm">${alert.title}</div>
                    <div class="text-xs opacity-90 mt-1">${alert.content.substring(0, 80)}${alert.content.length > 80 ? '...' : ''}</div>
                </div>
                <button class="ml-2 text-white opacity-70 hover:opacity-100" onclick="this.parentElement.parentElement.remove()">
                    ×
                </button>
            </div>
        `;

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Auto-remove after delay
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 300);
        }, alert.level === 'critical' ? 10000 : 5000);
    }

    getLevelColor(level) {
        const colors = {
            critical: 'red',
            high: 'orange',
            medium: 'yellow',
            low: 'blue',
            info: 'gray'
        };
        return colors[level] || 'gray';
    }

    // Rate Limiting
    checkRuleRateLimit(ruleName) {
        const now = Date.now();
        const rateLimit = this.rateLimiting.get(ruleName);

        if (!rateLimit) {
            this.rateLimiting.set(ruleName, {
                count: 1,
                resetTime: now + 3600000 // 1 hour
            });
            return true;
        }

        if (now >= rateLimit.resetTime) {
            rateLimit.count = 1;
            rateLimit.resetTime = now + 3600000;
            return true;
        }

        if (rateLimit.count < 10) { // Max 10 alerts per hour per rule
            rateLimit.count++;
            return true;
        }

        return false;
    }

    checkChannelRateLimit(channel, alert) {
        const channelConfig = this.alertChannels.get(channel);
        if (!channelConfig || channelConfig.rateLimit === Infinity) {
            return true;
        }

        const now = Date.now();
        const rateLimitKey = `${channel}:subscriber`;
        const rateLimit = this.rateLimiting.get(rateLimitKey);

        if (!rateLimit) {
            this.rateLimiting.set(rateLimitKey, {
                count: 1,
                resetTime: now + channelConfig.ratePeriod
            });
            return true;
        }

        if (now >= rateLimit.resetTime) {
            rateLimit.count = 1;
            rateLimit.resetTime = now + channelConfig.ratePeriod;
            return true;
        }

        if (rateLimit.count < channelConfig.rateLimit) {
            rateLimit.count++;
            return true;
        }

        return false;
    }

    // Queue Processing
    startQueueProcessing() {
        // Process notification queue
        setInterval(() => {
            this.processNotificationQueue();
        }, this.config.notifications.processingInterval);

        // Process email queue
        setInterval(() => {
            this.processEmailQueue();
        }, this.config.email.processingInterval);

        // Process push queue
        setInterval(() => {
            this.processPushQueue();
        }, this.config.push.processingInterval);
    }

    processNotificationQueue() {
        if (this.notificationQueue.length === 0) return;

        const batch = this.notificationQueue.splice(0, this.config.notifications.batchSize);
        batch.forEach(notification => {
            this.processAlert(notification.data);
        });
    }

    processEmailQueue() {
        if (this.emailQueue.length === 0) return;

        const batch = this.emailQueue.splice(0, this.config.email.batchSize);
        batch.forEach(email => {
            // Process email in batch
            console.log('Processing email batch:', batch.length);
        });
    }

    processPushQueue() {
        if (this.pushQueue.length === 0) return;

        const batch = this.pushQueue.splice(0, this.config.push.batchSize);
        batch.forEach(push => {
            // Process push notification in batch
            console.log('Processing push batch:', batch.length);
        });
    }

    queueForLater(alert, channel) {
        this.notificationQueue.push({
            alert: alert,
            channel: channel,
            timestamp: new Date().toISOString(),
            retries: 0
        });
    }

    // Browser Notification Permission
    async requestNotificationPermission() {
        if (!('Notification' in window)) {
            console.warn('Browser notifications not supported');
            return false;
        }

        if (Notification.permission === 'granted') {
            return true;
        }

        if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }

        return false;
    }

    // Analytics and Statistics
    updateRuleStats(ruleName) {
        const rule = this.alertRules.get(ruleName);
        if (rule) {
            rule.triggered++;
            rule.lastTriggered = new Date().toISOString();
        }
    }

    updateChannelStats(channel, success) {
        if (!this.analytics.alertsByChannel.has(channel)) {
            this.analytics.alertsByChannel.set(channel, { sent: 0, failed: 0 });
        }

        const stats = this.analytics.alertsByChannel.get(channel);
        if (success) {
            stats.sent++;
        } else {
            stats.failed++;
        }
    }

    updateAnalytics(alert) {
        this.analytics.alertsSent++;

        if (!this.analytics.alertsByLevel.has(alert.level)) {
            this.analytics.alertsByLevel.set(alert.level, 0);
        }
        this.analytics.alertsByLevel.set(alert.level,
            this.analytics.alertsByLevel.get(alert.level) + 1);
    }

    storeAlertHistory(alert) {
        this.alertHistory.unshift(alert);

        // Keep only recent alerts (last 1000)
        if (this.alertHistory.length > 1000) {
            this.alertHistory = this.alertHistory.slice(0, 1000);
        }
    }

    // Public API
    subscribe(subscriberId, preferences) {
        this.subscribers.set(subscriberId, {
            id: subscriberId,
            preferences: preferences || {},
            channels: preferences?.channels || ['websocket'],
            keywords: preferences?.keywords || [],
            sources: preferences?.sources || [],
            level: preferences?.minLevel || 'info',
            created: new Date().toISOString(),
            lastAlert: null
        });

        this.analytics.subscriberCount = this.subscribers.size;
    }

    unsubscribe(subscriberId) {
        this.subscribers.delete(subscriberId);
        this.analytics.subscriberCount = this.subscribers.size;
    }

    getAlertHistory(limit = 50) {
        return this.alertHistory.slice(0, limit);
    }

    getAnalytics() {
        return {
            ...this.analytics,
            rules: Array.from(this.alertRules.entries()).map(([name, rule]) => ({
                name: name,
                triggered: rule.triggered,
                lastTriggered: rule.lastTriggered
            })),
            channels: Array.from(this.analytics.alertsByChannel.entries()).map(([channel, stats]) => ({
                channel: channel,
                ...stats,
                successRate: stats.sent / (stats.sent + stats.failed) || 0
            }))
        };
    }

    getSystemStatus() {
        return {
            isActive: this.isActive,
            subscribers: this.subscribers.size,
            websocketConnections: this.websocketConnections.size,
            queueSizes: {
                notifications: this.notificationQueue.length,
                email: this.emailQueue.length,
                push: this.pushQueue.length
            },
            alertRules: this.alertRules.size,
            channels: this.alertChannels.size,
            lastAlert: this.alertHistory[0]?.timestamp || null
        };
    }

    // Utility methods
    generateAlertId() {
        return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    async stopAlertSystem() {
        this.isActive = false;
        this.websocketConnections.clear();
        console.log('Real-Time Alert System stopped');
    }

    // Test methods
    async sendTestAlert(level = 'info') {
        const testAlert = {
            title: 'Test Alert',
            content: 'This is a test alert to verify the system is working correctly.',
            source: 'Test System',
            category: 'test',
            significance: 5,
            timestamp: new Date().toISOString()
        };

        await this.processAlert(testAlert);
    }
}

// Export for use in Union Civic Platform
window.RealTimeAlertSystem = RealTimeAlertSystem;
window.realTimeAlerts = new RealTimeAlertSystem();

console.log('Real-Time Alert System with WebSockets loaded successfully');
console.log('Features: WebSocket alerts, Push notifications, Email alerts, SMS alerts, In-app notifications');
console.log('Use realTimeAlerts.startAlertSystem() to begin real-time alerts');