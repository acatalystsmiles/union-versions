import { Server } from 'socket.io';
import { connectDatabase } from '../config/database.js';
import proPublicaService from './proPublicaService.js';
import votingAnalyticsService from './votingAnalyticsService.js';
import legislativeTrackingService from './legislativeTrackingService.js';

class RealTimeStreamingService {
    constructor() {
        this.io = null;
        this.db = null;
        this.activeConnections = new Map();
        this.subscriptions = new Map();
        this.pollingIntervals = new Map();
        
        // Streaming configuration
        this.config = {
            votingUpdateInterval: 30 * 1000, // 30 seconds for voting updates
            legislativeUpdateInterval: 2 * 60 * 1000, // 2 minutes for legislative updates
            analyticsUpdateInterval: 5 * 60 * 1000, // 5 minutes for analytics updates
            maxConnectionsPerUser: 5,
            heartbeatInterval: 30 * 1000 // 30 seconds heartbeat
        };
        
        // Event types for streaming
        this.eventTypes = {
            VOTE_UPDATE: 'vote_update',
            BILL_STATUS_CHANGE: 'bill_status_change',
            MEMBER_ACTIVITY: 'member_activity',
            ANALYTICS_UPDATE: 'analytics_update',
            RELATIONSHIP_CHANGE: 'relationship_change',
            PREDICTION_UPDATE: 'prediction_update',
            SYSTEM_ALERT: 'system_alert',
            USER_SESSION_SYNC: 'user_session_sync',
            USER_PREFERENCE_UPDATE: 'user_preference_update',
            USER_FAVORITES_SYNC: 'user_favorites_sync',
            CAMPAIGN_COLLABORATION: 'campaign_collaboration',
            CAMPAIGN_UPDATE: 'campaign_update',
            CAMPAIGN_MESSAGE: 'campaign_message',
            DATA_VALIDATION: 'data_validation',
            DATA_CONFLICT: 'data_conflict',
            DATA_SYNC_REQUEST: 'data_sync_request'
        };
        
        // Data change detection
        this.lastDataSnapshots = {
            votes: new Map(),
            bills: new Map(),
            members: new Map(),
            analytics: new Map()
        };

        // Representative following tracking
        this.followedRepresentatives = new Map(); // userId -> Set(representativeIds)

        // Campaign collaboration tracking
        this.activeCampaigns = new Map(); // campaignId -> CampaignData
        this.campaignParticipants = new Map(); // campaignId -> Set(userId)
        this.campaignRooms = new Map(); // campaignId -> Set(socketId)

        // Data validation and conflict resolution
        this.dataVersions = new Map(); // dataId -> { version, timestamp, lastModifiedBy }
        this.pendingConflicts = new Map(); // conflictId -> ConflictData
        this.dataLocks = new Map(); // dataId -> { lockedBy, lockTimestamp }
    }

    /**
     * Initialize WebSocket server with Express server
     */
    initialize(httpServer) {
        try {
            console.log('🔴 Initializing Real-time Streaming Service');
            
            this.io = new Server(httpServer, {
                cors: {
                    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
                    credentials: true,
                    methods: ['GET', 'POST']
                },
                transports: ['websocket', 'polling'],
                pingTimeout: 60000,
                pingInterval: 25000
            });

            this.setupEventHandlers();
            this.startDataPolling();
            
            console.log('✅ Real-time Streaming Service initialized');
            return this.io;
            
        } catch (error) {
            console.error('❌ Failed to initialize streaming service:', error);
            throw error;
        }
    }

    /**
     * Setup WebSocket event handlers
     */
    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            console.log(`🔗 Client connected: ${socket.id}`);
            
            // Handle authentication
            socket.on('authenticate', (data) => {
                this.handleAuthentication(socket, data);
            });
            
            // Handle subscription requests
            socket.on('subscribe', (data) => {
                this.handleSubscription(socket, data);
            });
            
            // Handle unsubscribe requests
            socket.on('unsubscribe', (data) => {
                this.handleUnsubscribe(socket, data);
            });
            
            // Handle real-time analytics requests
            socket.on('request_analytics', (data) => {
                this.handleAnalyticsRequest(socket, data);
            });
            
            // Handle prediction requests
            socket.on('request_prediction', (data) => {
                this.handlePredictionRequest(socket, data);
            });
            
            // Handle heartbeat
            socket.on('heartbeat', () => {
                socket.emit('heartbeat_ack', { timestamp: Date.now() });
            });

            // Handle user session sync requests
            socket.on('sync_user_data', (data) => {
                this.handleUserDataSync(socket, data);
            });

            // Handle preference updates
            socket.on('update_preferences', (data) => {
                this.handlePreferenceUpdate(socket, data);
            });

            // Handle favorites sync
            socket.on('sync_favorites', (data) => {
                this.handleFavoritesSync(socket, data);
            });

            // Handle user activity tracking
            socket.on('user_activity', (data) => {
                this.handleUserActivity(socket, data);
            });

            // Handle representative following
            socket.on('follow_representative', (data) => {
                this.handleRepresentativeFollow(socket, data);
            });

            // Handle representative unfollowing
            socket.on('unfollow_representative', (data) => {
                this.handleRepresentativeUnfollow(socket, data);
            });

            // Campaign collaboration handlers
            socket.on('join_campaign', (data) => {
                this.handleCampaignJoin(socket, data);
            });

            socket.on('leave_campaign', (data) => {
                this.handleCampaignLeave(socket, data);
            });

            socket.on('campaign_message', (data) => {
                this.handleCampaignMessage(socket, data);
            });

            socket.on('campaign_action', (data) => {
                this.handleCampaignAction(socket, data);
            });

            socket.on('campaign_update', (data) => {
                this.handleCampaignUpdate(socket, data);
            });

            // Data validation and conflict resolution
            socket.on('validate_data_change', (data) => {
                this.handleDataValidation(socket, data);
            });

            socket.on('resolve_conflict', (data) => {
                this.handleConflictResolution(socket, data);
            });

            socket.on('request_data_sync', (data) => {
                this.handleDataSyncRequest(socket, data);
            });
            
            // Handle disconnection
            socket.on('disconnect', (reason) => {
                this.handleDisconnection(socket, reason);
            });
            
            // Send welcome message
            socket.emit('connection_established', {
                socket_id: socket.id,
                server_time: new Date().toISOString(),
                available_streams: Object.values(this.eventTypes),
                config: {
                    heartbeat_interval: this.config.heartbeatInterval,
                    max_subscriptions: 20
                }
            });
        });
    }

    /**
     * Handle client authentication
     */
    handleAuthentication(socket, authData) {
        try {
            // In production, this would validate JWT tokens
            const userId = authData.user_id || `anonymous_${socket.id}`;
            const userLevel = authData.access_level || 'basic';
            
            // Check connection limits
            const userConnections = Array.from(this.activeConnections.values())
                .filter(conn => conn.userId === userId).length;
                
            if (userConnections >= this.config.maxConnectionsPerUser) {
                socket.emit('auth_error', {
                    error: 'Maximum connections exceeded',
                    max_connections: this.config.maxConnectionsPerUser
                });
                return;
            }
            
            // Store connection info
            this.activeConnections.set(socket.id, {
                userId,
                userLevel,
                connectedAt: new Date(),
                subscriptions: new Set(),
                lastActivity: new Date()
            });
            
            socket.emit('authenticated', {
                user_id: userId,
                access_level: userLevel,
                permissions: this.getUserPermissions(userLevel),
                session_id: socket.id
            });
            
            console.log(`✅ Client authenticated: ${userId} (${userLevel})`);
            
        } catch (error) {
            console.error('Authentication error:', error);
            socket.emit('auth_error', { error: 'Authentication failed' });
        }
    }

    /**
     * Handle subscription to data streams
     */
    handleSubscription(socket, subscriptionData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) {
                socket.emit('subscription_error', { error: 'Not authenticated' });
                return;
            }
            
            const { stream_type, filters = {}, member_ids = [], bill_ids = [] } = subscriptionData;
            
            // Validate subscription permissions
            if (!this.hasStreamPermission(connection.userLevel, stream_type)) {
                socket.emit('subscription_error', { 
                    error: 'Insufficient permissions',
                    required_level: this.getRequiredAccessLevel(stream_type)
                });
                return;
            }
            
            // Create subscription key
            const subscriptionKey = this.createSubscriptionKey(stream_type, filters, member_ids, bill_ids);
            
            // Add to user's subscriptions
            connection.subscriptions.add(subscriptionKey);
            
            // Add to global subscriptions map
            if (!this.subscriptions.has(subscriptionKey)) {
                this.subscriptions.set(subscriptionKey, new Set());
            }
            this.subscriptions.get(subscriptionKey).add(socket.id);
            
            socket.emit('subscription_confirmed', {
                stream_type,
                subscription_key: subscriptionKey,
                filters,
                member_ids,
                bill_ids,
                estimated_frequency: this.getStreamFrequency(stream_type)
            });
            
            console.log(`📡 Subscription added: ${stream_type} for ${connection.userId}`);
            
            // Send initial data if available
            this.sendInitialStreamData(socket, stream_type, filters, member_ids, bill_ids);
            
        } catch (error) {
            console.error('Subscription error:', error);
            socket.emit('subscription_error', { error: 'Failed to process subscription' });
        }
    }

    /**
     * Handle unsubscribe requests
     */
    handleUnsubscribe(socket, unsubscribeData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;
            
            const { subscription_key, stream_type } = unsubscribeData;
            
            if (subscription_key) {
                // Remove specific subscription
                connection.subscriptions.delete(subscription_key);
                const subscribers = this.subscriptions.get(subscription_key);
                if (subscribers) {
                    subscribers.delete(socket.id);
                    if (subscribers.size === 0) {
                        this.subscriptions.delete(subscription_key);
                    }
                }
            } else if (stream_type) {
                // Remove all subscriptions of this type
                const keysToRemove = Array.from(connection.subscriptions)
                    .filter(key => key.startsWith(`${stream_type}:`));
                    
                keysToRemove.forEach(key => {
                    connection.subscriptions.delete(key);
                    const subscribers = this.subscriptions.get(key);
                    if (subscribers) {
                        subscribers.delete(socket.id);
                        if (subscribers.size === 0) {
                            this.subscriptions.delete(key);
                        }
                    }
                });
            }
            
            socket.emit('unsubscribed', { subscription_key, stream_type });
            
        } catch (error) {
            console.error('Unsubscribe error:', error);
        }
    }

    /**
     * Handle real-time analytics requests
     */
    async handleAnalyticsRequest(socket, requestData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection || !this.hasStreamPermission(connection.userLevel, 'analytics')) {
                socket.emit('analytics_error', { error: 'Insufficient permissions' });
                return;
            }
            
            const { analysis_type, member_id, timeframe } = requestData;
            
            let analyticsData;
            
            switch (analysis_type) {
                case 'member_voting':
                    analyticsData = await votingAnalyticsService.analyzeMemberVotingPatterns(member_id);
                    break;
                case 'legislative_trends':
                    analyticsData = await legislativeTrackingService.getLegislativeDashboard();
                    break;
                default:
                    throw new Error(`Unknown analysis type: ${analysis_type}`);
            }
            
            socket.emit('analytics_data', {
                request_id: requestData.request_id,
                analysis_type,
                data: analyticsData,
                generated_at: new Date().toISOString()
            });
            
        } catch (error) {
            console.error('Analytics request error:', error);
            socket.emit('analytics_error', { 
                request_id: requestData.request_id,
                error: error.message 
            });
        }
    }

    /**
     * Handle prediction requests
     */
    async handlePredictionRequest(socket, requestData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection || !this.hasStreamPermission(connection.userLevel, 'predictions')) {
                socket.emit('prediction_error', { error: 'Insufficient permissions' });
                return;
            }
            
            const { prediction_type, member_id, bill_info } = requestData;
            
            // Import predictive service dynamically to avoid circular imports
            const { default: predictiveAnalyticsService } = await import('./predictiveAnalyticsService.js');
            
            let predictionData;
            
            switch (prediction_type) {
                case 'voting_behavior':
                    predictionData = await predictiveAnalyticsService.predictVotingBehavior(member_id, bill_info);
                    break;
                case 'bill_success':
                    predictionData = await predictiveAnalyticsService.predictBillSuccess(member_id);
                    break;
                default:
                    throw new Error(`Unknown prediction type: ${prediction_type}`);
            }
            
            socket.emit('prediction_data', {
                request_id: requestData.request_id,
                prediction_type,
                data: predictionData,
                generated_at: new Date().toISOString()
            });
            
        } catch (error) {
            console.error('Prediction request error:', error);
            socket.emit('prediction_error', { 
                request_id: requestData.request_id,
                error: error.message 
            });
        }
    }

    /**
     * Handle user data synchronization across sessions
     */
    async handleUserDataSync(socket, syncData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { sync_type, data, device_id } = syncData;
            
            console.log(`🔄 User data sync requested: ${sync_type} for ${connection.userId}`);

            // Get all other sessions for this user
            const userSessions = Array.from(this.activeConnections.entries())
                .filter(([socketId, conn]) => 
                    socketId !== socket.id && 
                    conn.userId === connection.userId
                );

            if (userSessions.length === 0) {
                socket.emit('sync_response', {
                    sync_type,
                    success: true,
                    message: 'No other sessions to sync with',
                    session_count: 0
                });
                return;
            }

            // Broadcast sync data to all user's other sessions
            const syncMessage = {
                sync_type,
                data,
                source_device: device_id || socket.id,
                source_session: socket.id,
                timestamp: new Date().toISOString()
            };

            userSessions.forEach(([sessionSocketId, sessionConn]) => {
                const sessionSocket = this.io.sockets.sockets.get(sessionSocketId);
                if (sessionSocket) {
                    sessionSocket.emit('user_data_sync', syncMessage);
                }
            });

            // Send confirmation to requesting socket
            socket.emit('sync_response', {
                sync_type,
                success: true,
                sessions_synced: userSessions.length,
                timestamp: new Date().toISOString()
            });

            console.log(`✅ Synced ${sync_type} to ${userSessions.length} sessions for ${connection.userId}`);

        } catch (error) {
            console.error('User data sync error:', error);
            socket.emit('sync_error', { error: error.message });
        }
    }

    /**
     * Handle preference updates and sync across sessions
     */
    async handlePreferenceUpdate(socket, preferenceData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { preferences, sync_to_sessions = true } = preferenceData;
            
            console.log(`⚙️ Preference update for ${connection.userId}`);

            // Update connection with last activity
            connection.lastActivity = new Date();

            if (sync_to_sessions) {
                // Get all other sessions for this user
                const userSessions = Array.from(this.activeConnections.entries())
                    .filter(([socketId, conn]) => 
                        socketId !== socket.id && 
                        conn.userId === connection.userId
                    );

                // Broadcast preference update to other sessions
                const preferenceUpdate = {
                    preferences,
                    updated_by: socket.id,
                    timestamp: new Date().toISOString()
                };

                userSessions.forEach(([sessionSocketId]) => {
                    const sessionSocket = this.io.sockets.sockets.get(sessionSocketId);
                    if (sessionSocket) {
                        sessionSocket.emit('preference_sync', preferenceUpdate);
                    }
                });

                // Also broadcast to any subscribers of user preference updates
                this.broadcastToSubscribers(this.eventTypes.USER_PREFERENCE_UPDATE, {
                    user_id: connection.userId,
                    preferences,
                    updated_at: new Date().toISOString()
                }, {
                    stream_type: 'user_preferences',
                    user_id: connection.userId
                });

                socket.emit('preference_update_confirmed', {
                    success: true,
                    sessions_synced: userSessions.length
                });
            }

        } catch (error) {
            console.error('Preference update error:', error);
            socket.emit('preference_error', { error: error.message });
        }
    }

    /**
     * Handle favorites synchronization
     */
    async handleFavoritesSync(socket, favoritesData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { action, item_type, item_id, favorites_list } = favoritesData;
            
            console.log(`⭐ Favorites ${action} for ${connection.userId}: ${item_type}/${item_id}`);

            // Get all other sessions for this user
            const userSessions = Array.from(this.activeConnections.entries())
                .filter(([socketId, conn]) => 
                    socketId !== socket.id && 
                    conn.userId === connection.userId
                );

            const favoritesUpdate = {
                action, // 'add', 'remove', 'sync_all'
                item_type, // 'member', 'bill', 'issue'
                item_id,
                favorites_list,
                updated_by: socket.id,
                timestamp: new Date().toISOString()
            };

            // Sync to all user sessions
            userSessions.forEach(([sessionSocketId]) => {
                const sessionSocket = this.io.sockets.sockets.get(sessionSocketId);
                if (sessionSocket) {
                    sessionSocket.emit('favorites_sync', favoritesUpdate);
                }
            });

            // Broadcast to subscribers
            this.broadcastToSubscribers(this.eventTypes.USER_FAVORITES_SYNC, {
                user_id: connection.userId,
                favorites_update: favoritesUpdate
            }, {
                stream_type: 'user_favorites',
                user_id: connection.userId
            });

            socket.emit('favorites_sync_confirmed', {
                success: true,
                action,
                sessions_synced: userSessions.length
            });

        } catch (error) {
            console.error('Favorites sync error:', error);
            socket.emit('favorites_error', { error: error.message });
        }
    }

    /**
     * Handle user activity tracking for cross-session awareness
     */
    async handleUserActivity(socket, activityData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { activity_type, page, data, share_with_sessions = true } = activityData;
            
            // Update last activity time
            connection.lastActivity = new Date();

            if (share_with_sessions) {
                // Get all other sessions for this user
                const userSessions = Array.from(this.activeConnections.entries())
                    .filter(([socketId, conn]) => 
                        socketId !== socket.id && 
                        conn.userId === connection.userId
                    );

                const activityUpdate = {
                    activity_type, // 'page_view', 'search', 'vote_analysis', etc.
                    page,
                    data,
                    session_id: socket.id,
                    timestamp: new Date().toISOString()
                };

                // Share activity with other sessions (for awareness, not forced sync)
                userSessions.forEach(([sessionSocketId]) => {
                    const sessionSocket = this.io.sockets.sockets.get(sessionSocketId);
                    if (sessionSocket) {
                        sessionSocket.emit('user_activity_update', activityUpdate);
                    }
                });

                console.log(`📍 Activity shared: ${activity_type} to ${userSessions.length} sessions`);
            }

        } catch (error) {
            console.error('User activity tracking error:', error);
        }
    }

    /**
     * Handle representative following
     */
    async handleRepresentativeFollow(socket, followData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { representative_id, representative_name } = followData;
            
            if (!this.followedRepresentatives.has(connection.userId)) {
                this.followedRepresentatives.set(connection.userId, new Set());
            }

            const userFollows = this.followedRepresentatives.get(connection.userId);
            userFollows.add(representative_id);

            console.log(`👤 ${connection.userId} is now following ${representative_name} (${representative_id})`);

            // Confirm to user
            socket.emit('representative_follow_confirmed', {
                representative_id,
                representative_name,
                total_following: userFollows.size,
                timestamp: new Date().toISOString()
            });

            // Sync to other user sessions
            const userSessions = Array.from(this.activeConnections.entries())
                .filter(([socketId, conn]) => 
                    socketId !== socket.id && 
                    conn.userId === connection.userId
                );

            userSessions.forEach(([sessionSocketId]) => {
                const sessionSocket = this.io.sockets.sockets.get(sessionSocketId);
                if (sessionSocket) {
                    sessionSocket.emit('representative_follow_sync', {
                        action: 'follow',
                        representative_id,
                        representative_name,
                        total_following: userFollows.size
                    });
                }
            });

        } catch (error) {
            console.error('Representative follow error:', error);
            socket.emit('follow_error', { error: error.message });
        }
    }

    /**
     * Handle representative unfollowing
     */
    async handleRepresentativeUnfollow(socket, unfollowData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { representative_id, representative_name } = unfollowData;
            
            const userFollows = this.followedRepresentatives.get(connection.userId);
            if (userFollows) {
                userFollows.delete(representative_id);
                
                if (userFollows.size === 0) {
                    this.followedRepresentatives.delete(connection.userId);
                }
            }

            console.log(`👤 ${connection.userId} unfollowed ${representative_name} (${representative_id})`);

            // Confirm to user
            socket.emit('representative_unfollow_confirmed', {
                representative_id,
                representative_name,
                total_following: userFollows?.size || 0,
                timestamp: new Date().toISOString()
            });

            // Sync to other user sessions
            const userSessions = Array.from(this.activeConnections.entries())
                .filter(([socketId, conn]) => 
                    socketId !== socket.id && 
                    conn.userId === connection.userId
                );

            userSessions.forEach(([sessionSocketId]) => {
                const sessionSocket = this.io.sockets.sockets.get(sessionSocketId);
                if (sessionSocket) {
                    sessionSocket.emit('representative_follow_sync', {
                        action: 'unfollow',
                        representative_id,
                        representative_name,
                        total_following: userFollows?.size || 0
                    });
                }
            });

        } catch (error) {
            console.error('Representative unfollow error:', error);
            socket.emit('unfollow_error', { error: error.message });
        }
    }

    /**
     * Handle campaign joining
     */
    async handleCampaignJoin(socket, joinData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { campaign_id, campaign_name, user_role = 'participant' } = joinData;
            
            console.log(`📢 ${connection.userId} joining campaign: ${campaign_name} (${campaign_id})`);

            // Initialize campaign data if doesn't exist
            if (!this.activeCampaigns.has(campaign_id)) {
                this.activeCampaigns.set(campaign_id, {
                    id: campaign_id,
                    name: campaign_name,
                    created_at: new Date().toISOString(),
                    participants: [],
                    messages: [],
                    activities: [],
                    status: 'active'
                });
                this.campaignParticipants.set(campaign_id, new Set());
                this.campaignRooms.set(campaign_id, new Set());
            }

            // Add user to campaign
            const participants = this.campaignParticipants.get(campaign_id);
            const room = this.campaignRooms.get(campaign_id);
            
            participants.add(connection.userId);
            room.add(socket.id);

            // Join socket room for this campaign
            socket.join(`campaign_${campaign_id}`);

            // Update campaign data
            const campaign = this.activeCampaigns.get(campaign_id);
            const existingParticipant = campaign.participants.find(p => p.user_id === connection.userId);
            if (!existingParticipant) {
                campaign.participants.push({
                    user_id: connection.userId,
                    role: user_role,
                    joined_at: new Date().toISOString()
                });
            }

            // Notify user
            socket.emit('campaign_joined', {
                campaign_id,
                campaign_name,
                participant_count: participants.size,
                user_role,
                joined_at: new Date().toISOString()
            });

            // Notify other campaign participants
            socket.to(`campaign_${campaign_id}`).emit('campaign_participant_joined', {
                user_id: connection.userId,
                campaign_id,
                participant_count: participants.size,
                timestamp: new Date().toISOString()
            });

            console.log(`✅ ${connection.userId} joined campaign ${campaign_name} (${participants.size} participants)`);

        } catch (error) {
            console.error('Campaign join error:', error);
            socket.emit('campaign_join_error', { error: error.message });
        }
    }

    /**
     * Handle campaign leaving
     */
    async handleCampaignLeave(socket, leaveData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { campaign_id } = leaveData;
            
            console.log(`📢 ${connection.userId} leaving campaign: ${campaign_id}`);

            // Remove from campaign tracking
            const participants = this.campaignParticipants.get(campaign_id);
            const room = this.campaignRooms.get(campaign_id);
            
            if (participants) participants.delete(connection.userId);
            if (room) room.delete(socket.id);

            // Leave socket room
            socket.leave(`campaign_${campaign_id}`);

            // Update campaign data
            if (this.activeCampaigns.has(campaign_id)) {
                const campaign = this.activeCampaigns.get(campaign_id);
                campaign.participants = campaign.participants.filter(p => p.user_id !== connection.userId);
            }

            // Notify user
            socket.emit('campaign_left', {
                campaign_id,
                left_at: new Date().toISOString()
            });

            // Notify other participants
            socket.to(`campaign_${campaign_id}`).emit('campaign_participant_left', {
                user_id: connection.userId,
                campaign_id,
                participant_count: participants?.size || 0,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('Campaign leave error:', error);
            socket.emit('campaign_leave_error', { error: error.message });
        }
    }

    /**
     * Handle campaign messages
     */
    async handleCampaignMessage(socket, messageData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { campaign_id, message, message_type = 'text' } = messageData;
            
            // Verify user is in campaign
            const participants = this.campaignParticipants.get(campaign_id);
            if (!participants || !participants.has(connection.userId)) {
                socket.emit('campaign_message_error', { error: 'Not a participant in this campaign' });
                return;
            }

            const messageObj = {
                id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                campaign_id,
                user_id: connection.userId,
                message,
                message_type,
                timestamp: new Date().toISOString()
            };

            // Store message in campaign data
            if (this.activeCampaigns.has(campaign_id)) {
                const campaign = this.activeCampaigns.get(campaign_id);
                campaign.messages.push(messageObj);
                
                // Keep only last 100 messages
                if (campaign.messages.length > 100) {
                    campaign.messages = campaign.messages.slice(-100);
                }
            }

            // Broadcast message to all campaign participants
            this.io.to(`campaign_${campaign_id}`).emit('campaign_message_received', messageObj);

            console.log(`💬 Campaign message from ${connection.userId} in ${campaign_id}`);

        } catch (error) {
            console.error('Campaign message error:', error);
            socket.emit('campaign_message_error', { error: error.message });
        }
    }

    /**
     * Handle campaign actions (collaborative activities)
     */
    async handleCampaignAction(socket, actionData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { campaign_id, action_type, action_data, description } = actionData;
            
            // Verify user is in campaign
            const participants = this.campaignParticipants.get(campaign_id);
            if (!participants || !participants.has(connection.userId)) {
                socket.emit('campaign_action_error', { error: 'Not a participant in this campaign' });
                return;
            }

            const actionObj = {
                id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                campaign_id,
                user_id: connection.userId,
                action_type, // 'task_created', 'task_completed', 'document_shared', 'vote_scheduled', etc.
                action_data,
                description,
                timestamp: new Date().toISOString()
            };

            // Store activity in campaign data
            if (this.activeCampaigns.has(campaign_id)) {
                const campaign = this.activeCampaigns.get(campaign_id);
                campaign.activities.push(actionObj);
                
                // Keep only last 200 activities
                if (campaign.activities.length > 200) {
                    campaign.activities = campaign.activities.slice(-200);
                }
            }

            // Broadcast action to all campaign participants
            this.io.to(`campaign_${campaign_id}`).emit('campaign_action_received', actionObj);

            // Also broadcast as general collaboration event
            this.broadcastToSubscribers(this.eventTypes.CAMPAIGN_COLLABORATION, {
                campaign_id,
                action: actionObj,
                participant_count: participants.size
            }, {
                stream_type: 'campaign_collaboration',
                campaign_id
            });

            console.log(`🎯 Campaign action: ${action_type} by ${connection.userId} in ${campaign_id}`);

        } catch (error) {
            console.error('Campaign action error:', error);
            socket.emit('campaign_action_error', { error: error.message });
        }
    }

    /**
     * Handle campaign updates (status changes, milestones)
     */
    async handleCampaignUpdate(socket, updateData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { campaign_id, update_type, update_data, announcement } = updateData;
            
            // Verify user is in campaign
            const participants = this.campaignParticipants.get(campaign_id);
            if (!participants || !participants.has(connection.userId)) {
                socket.emit('campaign_update_error', { error: 'Not a participant in this campaign' });
                return;
            }

            const updateObj = {
                id: `update_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                campaign_id,
                updated_by: connection.userId,
                update_type, // 'milestone_reached', 'status_change', 'goal_updated', etc.
                update_data,
                announcement,
                timestamp: new Date().toISOString()
            };

            // Update campaign data
            if (this.activeCampaigns.has(campaign_id)) {
                const campaign = this.activeCampaigns.get(campaign_id);
                
                // Apply specific updates
                if (update_type === 'status_change' && update_data.status) {
                    campaign.status = update_data.status;
                }
                
                campaign.activities.push({
                    ...updateObj,
                    action_type: 'campaign_update'
                });
            }

            // Broadcast update to all campaign participants
            this.io.to(`campaign_${campaign_id}`).emit('campaign_update_received', updateObj);

            // Broadcast as campaign update event
            this.broadcastToSubscribers(this.eventTypes.CAMPAIGN_UPDATE, {
                campaign_id,
                update: updateObj,
                participant_count: participants.size
            }, {
                stream_type: 'campaign_updates',
                campaign_id
            });

            console.log(`📈 Campaign update: ${update_type} by ${connection.userId} in ${campaign_id}`);

        } catch (error) {
            console.error('Campaign update error:', error);
            socket.emit('campaign_update_error', { error: error.message });
        }
    }

    /**
     * Handle data validation requests
     */
    async handleDataValidation(socket, validationData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { data_id, data_type, proposed_data, current_version } = validationData;
            
            console.log(`✅ Data validation request from ${connection.userId} for ${data_type}:${data_id}`);

            // Check current data version
            const versionInfo = this.dataVersions.get(data_id);
            const isVersionConflict = versionInfo && versionInfo.version !== current_version;

            // Check if data is locked by another user
            const lockInfo = this.dataLocks.get(data_id);
            const isLocked = lockInfo && lockInfo.lockedBy !== connection.userId;

            let validationResult = {
                data_id,
                data_type,
                is_valid: true,
                conflicts: [],
                suggestions: [],
                timestamp: new Date().toISOString()
            };

            // Version conflict detection
            if (isVersionConflict) {
                validationResult.is_valid = false;
                validationResult.conflicts.push({
                    type: 'version_mismatch',
                    current_version: versionInfo.version,
                    proposed_version: current_version,
                    last_modified_by: versionInfo.lastModifiedBy,
                    last_modified_at: versionInfo.timestamp
                });
            }

            // Lock conflict detection
            if (isLocked) {
                const lockAge = Date.now() - new Date(lockInfo.lockTimestamp).getTime();
                if (lockAge < 300000) { // 5 minutes lock timeout
                    validationResult.is_valid = false;
                    validationResult.conflicts.push({
                        type: 'data_locked',
                        locked_by: lockInfo.lockedBy,
                        lock_timestamp: lockInfo.lockTimestamp,
                        lock_expires_in: Math.max(0, 300000 - lockAge)
                    });
                } else {
                    // Lock expired, remove it
                    this.dataLocks.delete(data_id);
                }
            }

            // Data integrity validation
            const integrityCheck = this.validateDataIntegrity(data_type, proposed_data);
            if (!integrityCheck.is_valid) {
                validationResult.is_valid = false;
                validationResult.conflicts.push({
                    type: 'data_integrity',
                    issues: integrityCheck.issues
                });
            }

            // If validation fails, create conflict record
            if (!validationResult.is_valid) {
                const conflictId = `conflict_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                this.pendingConflicts.set(conflictId, {
                    id: conflictId,
                    data_id,
                    data_type,
                    initiated_by: connection.userId,
                    proposed_data,
                    current_version,
                    conflicts: validationResult.conflicts,
                    status: 'pending',
                    created_at: new Date().toISOString()
                });

                validationResult.conflict_id = conflictId;
            }

            // Send validation result
            socket.emit('data_validation_result', validationResult);

            // If there's a conflict, notify relevant users
            if (!validationResult.is_valid) {
                this.notifyConflictStakeholders(data_id, data_type, validationResult, connection.userId);
            }

        } catch (error) {
            console.error('Data validation error:', error);
            socket.emit('validation_error', { error: error.message });
        }
    }

    /**
     * Handle conflict resolution
     */
    async handleConflictResolution(socket, resolutionData) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { conflict_id, resolution_type, resolved_data } = resolutionData;
            
            const conflict = this.pendingConflicts.get(conflict_id);
            if (!conflict) {
                socket.emit('conflict_resolution_error', { error: 'Conflict not found' });
                return;
            }

            console.log(`🔧 Conflict resolution by ${connection.userId}: ${resolution_type} for ${conflict.data_id}`);

            let resolution = {
                conflict_id,
                resolution_type, // 'accept_proposed', 'merge', 'reject', 'manual'
                resolved_by: connection.userId,
                resolved_data,
                resolved_at: new Date().toISOString()
            };

            // Apply resolution
            switch (resolution_type) {
                case 'accept_proposed':
                    this.applyDataChange(conflict.data_id, conflict.data_type, conflict.proposed_data, connection.userId);
                    break;
                    
                case 'merge':
                    this.applyDataChange(conflict.data_id, conflict.data_type, resolved_data, connection.userId);
                    break;
                    
                case 'manual':
                    this.applyDataChange(conflict.data_id, conflict.data_type, resolved_data, connection.userId);
                    break;
                    
                case 'reject':
                    // No data changes applied
                    break;
            }

            // Update conflict status
            conflict.status = 'resolved';
            conflict.resolution = resolution;

            // Notify all stakeholders of resolution
            this.notifyConflictResolution(conflict, resolution);

            // Clean up resolved conflict after delay
            setTimeout(() => {
                this.pendingConflicts.delete(conflict_id);
            }, 60000); // Keep for 1 minute

            socket.emit('conflict_resolved', {
                conflict_id,
                resolution_type,
                success: true
            });

        } catch (error) {
            console.error('Conflict resolution error:', error);
            socket.emit('conflict_resolution_error', { error: error.message });
        }
    }

    /**
     * Handle data synchronization requests
     */
    async handleDataSyncRequest(socket, syncRequest) {
        try {
            const connection = this.activeConnections.get(socket.id);
            if (!connection) return;

            const { data_ids, data_types, last_sync_time } = syncRequest;
            
            console.log(`🔄 Data sync request from ${connection.userId} for ${data_ids?.length || 'all'} items`);

            let syncResponse = {
                sync_timestamp: new Date().toISOString(),
                updated_data: [],
                conflicts: [],
                data_versions: {}
            };

            // Gather requested data with version information
            if (data_ids && data_ids.length > 0) {
                for (const data_id of data_ids) {
                    const versionInfo = this.dataVersions.get(data_id);
                    
                    if (versionInfo && new Date(versionInfo.timestamp) > new Date(last_sync_time)) {
                        // Data has been updated since last sync
                        syncResponse.updated_data.push({
                            data_id,
                            current_version: versionInfo.version,
                            last_modified_by: versionInfo.lastModifiedBy,
                            last_modified_at: versionInfo.timestamp
                        });
                        
                        syncResponse.data_versions[data_id] = versionInfo.version;
                    }
                }
            }

            // Check for any pending conflicts involving this user
            this.pendingConflicts.forEach((conflict, conflictId) => {
                if (conflict.initiated_by === connection.userId || 
                    (data_ids && data_ids.includes(conflict.data_id))) {
                    syncResponse.conflicts.push({
                        conflict_id: conflictId,
                        data_id: conflict.data_id,
                        data_type: conflict.data_type,
                        status: conflict.status,
                        created_at: conflict.created_at
                    });
                }
            });

            socket.emit('data_sync_response', syncResponse);

        } catch (error) {
            console.error('Data sync request error:', error);
            socket.emit('sync_request_error', { error: error.message });
        }
    }

    /**
     * Validate data integrity
     */
    validateDataIntegrity(dataType, data) {
        let validation = { is_valid: true, issues: [] };

        try {
            switch (dataType) {
                case 'user_preferences':
                    if (!data || typeof data !== 'object') {
                        validation.is_valid = false;
                        validation.issues.push('Invalid preferences format');
                    }
                    break;
                    
                case 'campaign_data':
                    if (!data.campaign_id || !data.name) {
                        validation.is_valid = false;
                        validation.issues.push('Missing required campaign fields');
                    }
                    break;
                    
                case 'user_favorites':
                    if (!Array.isArray(data)) {
                        validation.is_valid = false;
                        validation.issues.push('Favorites must be an array');
                    }
                    break;
                    
                default:
                    // Basic validation for unknown types
                    if (data === null || data === undefined) {
                        validation.is_valid = false;
                        validation.issues.push('Data cannot be null or undefined');
                    }
            }
        } catch (error) {
            validation.is_valid = false;
            validation.issues.push(`Validation error: ${error.message}`);
        }

        return validation;
    }

    /**
     * Apply data change and update version
     */
    applyDataChange(dataId, dataType, newData, userId) {
        const currentVersion = this.dataVersions.get(dataId)?.version || 0;
        const newVersion = currentVersion + 1;
        
        this.dataVersions.set(dataId, {
            version: newVersion,
            timestamp: new Date().toISOString(),
            lastModifiedBy: userId
        });
        
        // Remove any locks on this data
        this.dataLocks.delete(dataId);
        
        console.log(`💾 Applied data change: ${dataType}:${dataId} v${newVersion} by ${userId}`);
    }

    /**
     * Notify stakeholders of conflicts
     */
    notifyConflictStakeholders(dataId, dataType, validationResult, initiatingUserId) {
        const notification = {
            notification_type: 'data_conflict',
            data_id: dataId,
            data_type: dataType,
            conflict_id: validationResult.conflict_id,
            initiated_by: initiatingUserId,
            conflicts: validationResult.conflicts,
            timestamp: new Date().toISOString()
        };

        // In a full implementation, this would notify relevant users based on data ownership/permissions
        // For now, we'll broadcast to users who have subscribed to data validation events
        this.broadcastToSubscribers(this.eventTypes.DATA_CONFLICT, notification, {
            stream_type: 'data_validation',
            data_type: dataType
        });
    }

    /**
     * Notify stakeholders of conflict resolution
     */
    notifyConflictResolution(conflict, resolution) {
        const notification = {
            notification_type: 'conflict_resolved',
            conflict_id: conflict.id,
            data_id: conflict.data_id,
            data_type: conflict.data_type,
            resolution_type: resolution.resolution_type,
            resolved_by: resolution.resolved_by,
            resolved_at: resolution.resolved_at
        };

        this.broadcastToSubscribers(this.eventTypes.DATA_VALIDATION, notification, {
            stream_type: 'data_validation',
            data_type: conflict.data_type
        });
    }

    /**
     * Handle client disconnection
     */
    handleDisconnection(socket, reason) {
        const connection = this.activeConnections.get(socket.id);
        if (connection) {
            console.log(`🔌 Client disconnected: ${connection.userId} (${reason})`);
            
            // Clean up subscriptions
            connection.subscriptions.forEach(subscriptionKey => {
                const subscribers = this.subscriptions.get(subscriptionKey);
                if (subscribers) {
                    subscribers.delete(socket.id);
                    if (subscribers.size === 0) {
                        this.subscriptions.delete(subscriptionKey);
                    }
                }
            });
            
            // Clean up campaign participation
            this.campaignRooms.forEach((roomSockets, campaignId) => {
                if (roomSockets.has(socket.id)) {
                    roomSockets.delete(socket.id);
                    socket.leave(`campaign_${campaignId}`);
                    
                    // Notify remaining campaign participants
                    socket.to(`campaign_${campaignId}`).emit('campaign_participant_disconnected', {
                        user_id: connection.userId,
                        campaign_id: campaignId,
                        timestamp: new Date().toISOString()
                    });
                    
                    console.log(`🏃‍♂️ ${connection.userId} left campaign ${campaignId} (disconnection)`);
                }
            });

            // Clean up followed representatives if this was the user's last session
            const remainingUserSessions = Array.from(this.activeConnections.values())
                .filter(conn => conn.userId === connection.userId);
                
            if (remainingUserSessions.length === 0) {
                // No more sessions for this user, clean up followed representatives
                this.followedRepresentatives.delete(connection.userId);
                
                // Also clean up from campaign participants
                this.campaignParticipants.forEach((participantSet, campaignId) => {
                    if (participantSet.has(connection.userId)) {
                        participantSet.delete(connection.userId);
                        
                        // Update campaign data
                        if (this.activeCampaigns.has(campaignId)) {
                            const campaign = this.activeCampaigns.get(campaignId);
                            campaign.participants = campaign.participants.filter(p => p.user_id !== connection.userId);
                        }
                        
                        console.log(`🧹 Cleaned up ${connection.userId} from campaign ${campaignId}`);
                    }
                });
                
                console.log(`🧹 Cleaned up followed representatives for ${connection.userId}`);
            }

            // Remove connection
            this.activeConnections.delete(socket.id);
        }
    }

    /**
     * Start polling for data changes
     */
    startDataPolling() {
        console.log('🔄 Starting real-time data polling');
        
        // Poll for voting updates
        this.pollingIntervals.set('voting', setInterval(() => {
            this.pollVotingUpdates();
        }, this.config.votingUpdateInterval));
        
        // Poll for legislative updates
        this.pollingIntervals.set('legislative', setInterval(() => {
            this.pollLegislativeUpdates();
        }, this.config.legislativeUpdateInterval));
        
        // Poll for analytics updates
        this.pollingIntervals.set('analytics', setInterval(() => {
            this.pollAnalyticsUpdates();
        }, this.config.analyticsUpdateInterval));
        
        console.log('✅ Data polling started');
    }

    /**
     * Poll for voting updates
     */
    async pollVotingUpdates() {
        try {
            // Get recent votes from ProPublica API
            const recentVotes = await proPublicaService.getRecentVotes(5);
            
            for (const vote of recentVotes) {
                const voteId = `${vote.chamber}_${vote.roll_call}_${vote.date}`;
                
                // Check if we've already processed this vote
                const lastSnapshot = this.lastDataSnapshots.votes.get(voteId);
                const currentSnapshot = {
                    result: vote.result,
                    total_yes: vote.total_yes,
                    total_no: vote.total_no,
                    timestamp: vote.date
                };
                
                // Only broadcast if this is a new vote or if the results have changed
                if (!lastSnapshot || 
                    lastSnapshot.result !== currentSnapshot.result ||
                    lastSnapshot.total_yes !== currentSnapshot.total_yes ||
                    lastSnapshot.total_no !== currentSnapshot.total_no) {
                    
                    const votingUpdate = {
                        vote_id: voteId,
                        bill_id: vote.bill?.bill_id || 'unknown',
                        bill_title: vote.bill?.title || vote.description,
                        chamber: vote.chamber,
                        roll_call: vote.roll_call,
                        question: vote.question,
                        vote_type: vote.question?.toLowerCase().includes('passage') ? 'passage' : 'procedural',
                        result: vote.result,
                        vote_breakdown: {
                            yes: vote.total_yes,
                            no: vote.total_no,
                            not_voting: vote.total_not_voting,
                            present: vote.total_present
                        },
                        date: vote.date,
                        time: vote.time,
                        timestamp: new Date().toISOString(),
                        is_new: !lastSnapshot,
                        changed_from: lastSnapshot?.result
                    };
                    
                    // Store current snapshot for future comparison
                    this.lastDataSnapshots.votes.set(voteId, currentSnapshot);
                    
                    // Check if this is a significant update
                    if (this.isSignificantVotingUpdate(votingUpdate)) {
                        this.broadcastToSubscribers(this.eventTypes.VOTE_UPDATE, votingUpdate, {
                            stream_type: 'vote_updates',
                            chamber: vote.chamber
                        });
                        
                        console.log(`📊 Broadcasting vote update: ${vote.chamber} ${vote.roll_call} - ${vote.result}`);

                        // Send notifications to users following representatives involved in this vote
                        this.sendRepresentativeNotifications(votingUpdate);
                    }
                }
            }
            
        } catch (error) {
            console.error('Voting update polling error:', error);
            
            // Fallback to mock data if ProPublica API fails
            const mockVotingUpdate = {
                vote_id: `fallback_vote_${Date.now()}`,
                bill_id: 'hr1234',
                chamber: 'House',
                vote_type: 'passage',
                result: 'Passed',
                vote_breakdown: {
                    yes: 218,
                    no: 212,
                    abstain: 5
                },
                timestamp: new Date().toISOString(),
                is_fallback: true,
                error_reason: 'ProPublica API unavailable'
            };
            
            this.broadcastToSubscribers(this.eventTypes.VOTE_UPDATE, mockVotingUpdate, {
                stream_type: 'vote_updates'
            });
        }
    }

    /**
     * Poll for legislative updates
     */
    async pollLegislativeUpdates() {
        try {
            // Get recent bills from ProPublica API
            const [introducedBills, updatedBills] = await Promise.all([
                proPublicaService.getRecentBills('introduced', 3),
                proPublicaService.getRecentBills('updated', 3)
            ]);
            
            // Process introduced bills
            for (const bill of introducedBills) {
                const billId = bill.bill_id;
                const lastSnapshot = this.lastDataSnapshots.bills.get(billId);
                
                // Only broadcast if this is a new bill introduction
                if (!lastSnapshot) {
                    const billIntroduction = {
                        event_type: 'bill_introduced',
                        bill_id: bill.bill_id,
                        title: bill.title || bill.short_title,
                        bill_type: bill.bill_type,
                        number: bill.number,
                        sponsor: {
                            name: bill.sponsor_name,
                            title: bill.sponsor_title,
                            party: bill.sponsor_party,
                            state: bill.sponsor_state,
                            id: bill.sponsor_id
                        },
                        introduced_date: bill.introduced_date,
                        latest_action: bill.latest_major_action,
                        latest_action_date: bill.latest_major_action_date,
                        timestamp: new Date().toISOString(),
                        is_new: true
                    };
                    
                    // Store snapshot
                    this.lastDataSnapshots.bills.set(billId, {
                        latest_action: bill.latest_major_action,
                        latest_action_date: bill.latest_major_action_date,
                        status: 'introduced'
                    });
                    
                    this.broadcastToSubscribers(this.eventTypes.BILL_STATUS_CHANGE, billIntroduction, {
                        stream_type: 'bill_updates',
                        bill_ids: [bill.bill_id],
                        event_subtype: 'introduction'
                    });
                    
                    console.log(`📋 Broadcasting bill introduction: ${bill.bill_id} - ${bill.short_title}`);
                }
            }
            
            // Process updated bills for status changes
            for (const bill of updatedBills) {
                const billId = bill.bill_id;
                const lastSnapshot = this.lastDataSnapshots.bills.get(billId);
                const currentSnapshot = {
                    latest_action: bill.latest_major_action,
                    latest_action_date: bill.latest_major_action_date,
                    house_passage: bill.house_passage,
                    senate_passage: bill.senate_passage
                };
                
                // Check for status changes
                if (lastSnapshot && 
                    (lastSnapshot.latest_action !== currentSnapshot.latest_action ||
                     lastSnapshot.house_passage !== currentSnapshot.house_passage ||
                     lastSnapshot.senate_passage !== currentSnapshot.senate_passage)) {
                    
                    const statusChange = this.determineStatusChange(lastSnapshot, currentSnapshot, bill);
                    
                    const billUpdate = {
                        event_type: 'bill_status_change',
                        bill_id: bill.bill_id,
                        title: bill.title || bill.short_title,
                        status_change: statusChange,
                        sponsor: {
                            name: bill.sponsor_name,
                            party: bill.sponsor_party,
                            state: bill.sponsor_state
                        },
                        latest_action: bill.latest_major_action,
                        latest_action_date: bill.latest_major_action_date,
                        house_passage: bill.house_passage,
                        senate_passage: bill.senate_passage,
                        timestamp: new Date().toISOString()
                    };
                    
                    // Store updated snapshot
                    this.lastDataSnapshots.bills.set(billId, currentSnapshot);
                    
                    this.broadcastToSubscribers(this.eventTypes.BILL_STATUS_CHANGE, billUpdate, {
                        stream_type: 'bill_updates',
                        bill_ids: [bill.bill_id],
                        event_subtype: 'status_change'
                    });
                    
                    console.log(`📋 Broadcasting bill status change: ${bill.bill_id} - ${statusChange.to}`);
                }
            }
            
        } catch (error) {
            console.error('Legislative update polling error:', error);
            
            // Fallback to mock data if ProPublica API fails
            const mockBillUpdate = {
                bill_id: `fallback_bill_${Date.now()}`,
                title: 'Infrastructure Investment Act (Fallback)',
                status_change: {
                    from: 'committee_review',
                    to: 'committee_approved',
                    committee: 'Transportation and Infrastructure'
                },
                timestamp: new Date().toISOString(),
                is_fallback: true,
                error_reason: 'ProPublica API unavailable'
            };
            
            this.broadcastToSubscribers(this.eventTypes.BILL_STATUS_CHANGE, mockBillUpdate, {
                stream_type: 'bill_updates',
                bill_ids: [mockBillUpdate.bill_id]
            });
        }
    }

    /**
     * Poll for analytics updates
     */
    async pollAnalyticsUpdates() {
        try {
            const mockAnalyticsUpdate = {
                update_type: 'influence_shift',
                affected_members: [
                    {
                        member_id: 'warren-elizabeth',
                        name: 'Elizabeth Warren',
                        influence_change: '+0.05',
                        new_influence_score: 0.87,
                        reason: 'Increased bipartisan collaboration'
                    }
                ],
                coalition_changes: [
                    {
                        coalition: 'progressive',
                        change_type: 'member_added',
                        member_id: 'new-member-1',
                        strength_impact: '+0.02'
                    }
                ],
                predictions_updated: 15,
                timestamp: new Date().toISOString()
            };
            
            this.broadcastToSubscribers(this.eventTypes.ANALYTICS_UPDATE, mockAnalyticsUpdate, {
                stream_type: 'analytics_updates'
            });
            
        } catch (error) {
            console.error('Analytics update polling error:', error);
        }
    }

    /**
     * Send notifications to users following representatives involved in voting activity
     */
    async sendRepresentativeNotifications(votingUpdate) {
        try {
            // In a full implementation, we would fetch individual vote records to identify
            // which representatives voted. For now, we'll send notifications based on chamber.
            
            // For each user who follows representatives, check if they should be notified
            this.followedRepresentatives.forEach(async (followedRepIds, userId) => {
                if (followedRepIds.size === 0) return;

                // Get user's active sessions
                const userSessions = Array.from(this.activeConnections.entries())
                    .filter(([socketId, conn]) => conn.userId === userId);

                if (userSessions.length === 0) return;

                // Create representative notification
                const notification = {
                    notification_type: 'representative_vote_activity',
                    vote_info: {
                        bill_id: votingUpdate.bill_id,
                        bill_title: votingUpdate.bill_title,
                        chamber: votingUpdate.chamber,
                        result: votingUpdate.result,
                        vote_breakdown: votingUpdate.vote_breakdown,
                        date: votingUpdate.date,
                        time: votingUpdate.time
                    },
                    message: `Voting activity in the ${votingUpdate.chamber} on ${votingUpdate.bill_title || votingUpdate.bill_id}`,
                    priority: this.getNotificationPriority(votingUpdate),
                    timestamp: new Date().toISOString(),
                    followed_representatives_count: followedRepIds.size
                };

                // Send to all user sessions
                userSessions.forEach(([sessionSocketId]) => {
                    const sessionSocket = this.io.sockets.sockets.get(sessionSocketId);
                    if (sessionSocket) {
                        sessionSocket.emit('representative_notification', notification);
                    }
                });

                console.log(`🔔 Sent representative notification to ${userId} (${userSessions.length} sessions)`);
            });

        } catch (error) {
            console.error('Error sending representative notifications:', error);
        }
    }

    /**
     * Determine notification priority based on vote importance
     */
    getNotificationPriority(votingUpdate) {
        if (votingUpdate.vote_type === 'passage') return 'high';
        if (votingUpdate.result === 'Passed' || votingUpdate.result === 'Failed') return 'medium';
        return 'low';
    }

    /**
     * Broadcast data to relevant subscribers
     */
    broadcastToSubscribers(eventType, data, filters = {}) {
        const relevantSubscriptions = this.findRelevantSubscriptions(eventType, filters);
        
        relevantSubscriptions.forEach(({ subscriptionKey, socketIds }) => {
            socketIds.forEach(socketId => {
                const socket = this.io.sockets.sockets.get(socketId);
                if (socket) {
                    socket.emit('stream_data', {
                        event_type: eventType,
                        subscription_key: subscriptionKey,
                        data: data,
                        timestamp: new Date().toISOString()
                    });
                }
            });
        });
        
        if (relevantSubscriptions.length > 0) {
            console.log(`📡 Broadcasted ${eventType} to ${relevantSubscriptions.length} subscription groups`);
        }
    }

    /**
     * Find relevant subscriptions for an event
     */
    findRelevantSubscriptions(eventType, filters) {
        const relevantSubs = [];
        
        this.subscriptions.forEach((socketIds, subscriptionKey) => {
            if (this.isSubscriptionRelevant(subscriptionKey, eventType, filters)) {
                relevantSubs.push({ subscriptionKey, socketIds });
            }
        });
        
        return relevantSubs;
    }

    /**
     * Check if subscription is relevant to event
     */
    isSubscriptionRelevant(subscriptionKey, eventType, filters) {
        const [streamType] = subscriptionKey.split(':');
        
        // Map event types to stream types
        const eventStreamMapping = {
            [this.eventTypes.VOTE_UPDATE]: 'vote_updates',
            [this.eventTypes.BILL_STATUS_CHANGE]: 'bill_updates',
            [this.eventTypes.ANALYTICS_UPDATE]: 'analytics_updates',
            [this.eventTypes.MEMBER_ACTIVITY]: 'member_activity',
            [this.eventTypes.USER_SESSION_SYNC]: 'user_session_sync',
            [this.eventTypes.USER_PREFERENCE_UPDATE]: 'user_preferences',
            [this.eventTypes.USER_FAVORITES_SYNC]: 'user_favorites',
            [this.eventTypes.CAMPAIGN_COLLABORATION]: 'campaign_collaboration',
            [this.eventTypes.CAMPAIGN_UPDATE]: 'campaign_updates',
            [this.eventTypes.CAMPAIGN_MESSAGE]: 'campaign_messages',
            [this.eventTypes.DATA_VALIDATION]: 'data_validation',
            [this.eventTypes.DATA_CONFLICT]: 'data_conflicts',
            [this.eventTypes.DATA_SYNC_REQUEST]: 'data_sync'
        };
        
        return eventStreamMapping[eventType] === streamType;
    }

    /**
     * Send initial data when client subscribes
     */
    async sendInitialStreamData(socket, streamType, filters, memberIds, billIds) {
        try {
            let initialData = null;
            
            switch (streamType) {
                case 'vote_updates':
                    initialData = {
                        recent_votes: [],
                        active_votes: [],
                        upcoming_votes: []
                    };
                    break;
                    
                case 'bill_updates':
                    initialData = {
                        tracked_bills: billIds.length > 0 ? billIds.map(id => ({ 
                            bill_id: id, 
                            status: 'tracking' 
                        })) : [],
                        recent_activities: []
                    };
                    break;
                    
                case 'analytics_updates':
                    initialData = {
                        current_trends: [],
                        active_predictions: [],
                        recent_changes: []
                    };
                    break;
            }
            
            if (initialData) {
                socket.emit('initial_stream_data', {
                    stream_type: streamType,
                    data: initialData,
                    timestamp: new Date().toISOString()
                });
            }
            
        } catch (error) {
            console.error('Error sending initial stream data:', error);
        }
    }

    // Utility methods
    getUserPermissions(userLevel) {
        const permissions = {
            basic: ['vote_updates', 'bill_updates'],
            premium: ['vote_updates', 'bill_updates', 'analytics_updates', 'member_activity'],
            admin: ['vote_updates', 'bill_updates', 'analytics_updates', 'member_activity', 'predictions', 'system_alerts']
        };
        
        return permissions[userLevel] || permissions.basic;
    }

    hasStreamPermission(userLevel, streamType) {
        const permissions = this.getUserPermissions(userLevel);
        return permissions.includes(streamType);
    }

    getRequiredAccessLevel(streamType) {
        const levels = {
            vote_updates: 'basic',
            bill_updates: 'basic',
            analytics_updates: 'premium',
            member_activity: 'premium',
            predictions: 'admin',
            system_alerts: 'admin'
        };
        
        return levels[streamType] || 'basic';
    }

    createSubscriptionKey(streamType, filters, memberIds, billIds) {
        const parts = [streamType];
        
        if (Object.keys(filters).length > 0) {
            parts.push(`filters:${JSON.stringify(filters)}`);
        }
        
        if (memberIds.length > 0) {
            parts.push(`members:${memberIds.join(',')}`);
        }
        
        if (billIds.length > 0) {
            parts.push(`bills:${billIds.join(',')}`);
        }
        
        return parts.join(':');
    }

    getStreamFrequency(streamType) {
        const frequencies = {
            vote_updates: '30 seconds',
            bill_updates: '2 minutes',
            analytics_updates: '5 minutes',
            member_activity: '1 minute',
            predictions: 'on demand'
        };
        
        return frequencies[streamType] || 'varies';
    }

    isSignificantVotingUpdate(update) {
        // Determine if a voting update is significant enough to broadcast
        const significantCriteria = [
            update.is_new, // New votes are always significant
            update.vote_type === 'passage', // Bill passage votes
            update.result === 'Passed' || update.result === 'Failed', // Decisive outcomes
            update.changed_from && update.changed_from !== update.result // Status changes
        ];
        
        return significantCriteria.some(criteria => criteria);
    }

    /**
     * Determine what type of status change occurred for a bill
     */
    determineStatusChange(lastSnapshot, currentSnapshot, bill) {
        // Check for chamber passage changes
        if (!lastSnapshot.house_passage && currentSnapshot.house_passage) {
            return {
                from: 'house_pending',
                to: 'house_passed',
                chamber: 'House',
                date: currentSnapshot.house_passage
            };
        }
        
        if (!lastSnapshot.senate_passage && currentSnapshot.senate_passage) {
            return {
                from: 'senate_pending', 
                to: 'senate_passed',
                chamber: 'Senate',
                date: currentSnapshot.senate_passage
            };
        }
        
        // Check for general action changes
        if (lastSnapshot.latest_action !== currentSnapshot.latest_action) {
            return {
                from: this.parseActionStatus(lastSnapshot.latest_action),
                to: this.parseActionStatus(currentSnapshot.latest_action),
                action: currentSnapshot.latest_action,
                date: currentSnapshot.latest_action_date
            };
        }
        
        return {
            from: 'unknown',
            to: 'updated',
            action: currentSnapshot.latest_action,
            date: currentSnapshot.latest_action_date
        };
    }

    /**
     * Parse bill action text to determine status
     */
    parseActionStatus(actionText) {
        if (!actionText) return 'unknown';
        
        const action = actionText.toLowerCase();
        
        if (action.includes('introduced')) return 'introduced';
        if (action.includes('committee') && action.includes('referred')) return 'committee_referred';
        if (action.includes('committee') && action.includes('reported')) return 'committee_reported';
        if (action.includes('passed') && action.includes('house')) return 'house_passed';
        if (action.includes('passed') && action.includes('senate')) return 'senate_passed';
        if (action.includes('signed') || action.includes('enacted')) return 'enacted';
        if (action.includes('vetoed')) return 'vetoed';
        
        return 'in_process';
    }

    /**
     * Get streaming service status
     */
    getServiceStatus() {
        return {
            service_status: 'active',
            active_connections: this.activeConnections.size,
            total_subscriptions: this.subscriptions.size,
            polling_intervals: {
                voting: this.config.votingUpdateInterval,
                legislative: this.config.legislativeUpdateInterval,
                analytics: this.config.analyticsUpdateInterval
            },
            event_types: Object.values(this.eventTypes),
            uptime: process.uptime(),
            memory_usage: process.memoryUsage()
        };
    }

    /**
     * Shutdown streaming service
     */
    async shutdown() {
        console.log('🛑 Shutting down Real-time Streaming Service');
        
        // Clear all polling intervals
        this.pollingIntervals.forEach((interval) => {
            clearInterval(interval);
        });
        this.pollingIntervals.clear();
        
        // Notify all connected clients
        this.io.emit('service_shutdown', {
            message: 'Streaming service is shutting down',
            timestamp: new Date().toISOString()
        });
        
        // Close all connections
        this.io.close();
        
        // Clear data structures
        this.activeConnections.clear();
        this.subscriptions.clear();
        this.lastDataSnapshots = { votes: new Map(), bills: new Map(), members: new Map(), analytics: new Map() };
        
        console.log('✅ Real-time Streaming Service shutdown complete');
    }
}

export default new RealTimeStreamingService();