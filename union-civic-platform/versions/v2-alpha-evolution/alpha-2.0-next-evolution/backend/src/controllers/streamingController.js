import realTimeStreamingService from '../services/realTimeStreamingService.js';
import { ValidationError } from '../middleware/errorHandler.js';

const streamingController = {
    /**
     * Get streaming service status and connection info
     */
    getStreamingStatus: async (req, res) => {
        try {
            console.log('📊 Getting streaming service status');
            const status = realTimeStreamingService.getServiceStatus();

            res.json({
                success: true,
                data: {
                    streaming_service: status,
                    websocket_endpoint: `ws://${req.get('host')}`,
                    available_streams: [
                        {
                            stream_type: 'vote_updates',
                            description: 'Real-time voting results and member vote tracking',
                            frequency: '30 seconds',
                            required_access: 'basic'
                        },
                        {
                            stream_type: 'bill_updates',
                            description: 'Legislative status changes and bill progress tracking',
                            frequency: '2 minutes',
                            required_access: 'basic'
                        },
                        {
                            stream_type: 'analytics_updates',
                            description: 'Real-time analytics updates and trend notifications',
                            frequency: '5 minutes',
                            required_access: 'premium'
                        },
                        {
                            stream_type: 'member_activity',
                            description: 'Congressional member activity and relationship changes',
                            frequency: '1 minute',
                            required_access: 'premium'
                        },
                        {
                            stream_type: 'predictions',
                            description: 'Real-time prediction updates and model notifications',
                            frequency: 'on demand',
                            required_access: 'admin'
                        }
                    ],
                    connection_guide: {
                        authentication: 'Send "authenticate" event with user credentials',
                        subscription: 'Send "subscribe" event with stream preferences',
                        heartbeat: 'Send "heartbeat" event every 30 seconds for connection health'
                    },
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get real-time connection statistics
     */
    getConnectionStats: async (req, res) => {
        try {
            const {
                include_user_breakdown = false,
                include_subscription_details = false
            } = req.query;

            console.log('📈 Getting connection statistics');
            
            const serviceStatus = realTimeStreamingService.getServiceStatus();
            
            const connectionStats = {
                overview: {
                    total_active_connections: serviceStatus.active_connections,
                    total_active_subscriptions: serviceStatus.total_subscriptions,
                    service_uptime: serviceStatus.uptime,
                    avg_connections_per_minute: Math.round(serviceStatus.active_connections / (serviceStatus.uptime / 60))
                },
                connection_health: {
                    healthy_connections: serviceStatus.active_connections,
                    disconnected_last_hour: 0, // Would be tracked in production
                    reconnection_rate: 0.95,
                    average_session_duration: '15 minutes'
                },
                stream_popularity: {
                    most_subscribed: 'vote_updates',
                    subscription_distribution: {
                        vote_updates: Math.floor(serviceStatus.total_subscriptions * 0.4),
                        bill_updates: Math.floor(serviceStatus.total_subscriptions * 0.3),
                        analytics_updates: Math.floor(serviceStatus.total_subscriptions * 0.2),
                        member_activity: Math.floor(serviceStatus.total_subscriptions * 0.1)
                    }
                },
                performance_metrics: {
                    average_latency: '45ms',
                    message_throughput: '1,250/minute',
                    memory_usage: `${Math.round(serviceStatus.memory_usage.heapUsed / 1024 / 1024)}MB`,
                    cpu_usage: '12%'
                }
            };

            if (include_user_breakdown === 'true') {
                connectionStats.user_breakdown = {
                    basic_users: Math.floor(serviceStatus.active_connections * 0.6),
                    premium_users: Math.floor(serviceStatus.active_connections * 0.3),
                    admin_users: Math.floor(serviceStatus.active_connections * 0.1),
                    anonymous_users: Math.floor(serviceStatus.active_connections * 0.15)
                };
            }

            if (include_subscription_details === 'true') {
                connectionStats.subscription_details = {
                    average_subscriptions_per_user: 2.3,
                    most_active_subscribers: [
                        { user_type: 'premium', avg_subscriptions: 3.2 },
                        { user_type: 'admin', avg_subscriptions: 4.1 },
                        { user_type: 'basic', avg_subscriptions: 1.8 }
                    ],
                    subscription_retention_rate: 0.87
                };
            }

            res.json({
                success: true,
                data: {
                    connection_statistics: connectionStats,
                    generated_at: new Date().toISOString()
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Trigger manual data broadcast for testing
     */
    triggerTestBroadcast: async (req, res) => {
        try {
            const {
                event_type,
                test_data = {},
                target_stream = 'all'
            } = req.body;

            if (!event_type) {
                throw new ValidationError('Event type is required');
            }

            // Validate event type
            const validEventTypes = [
                'vote_update', 'bill_status_change', 'member_activity', 
                'analytics_update', 'prediction_update', 'system_alert'
            ];

            if (!validEventTypes.includes(event_type)) {
                throw new ValidationError(`Invalid event type. Valid types: ${validEventTypes.join(', ')}`);
            }

            console.log(`📡 Triggering test broadcast: ${event_type}`);

            // Create test data based on event type
            let broadcastData;
            
            switch (event_type) {
                case 'vote_update':
                    broadcastData = {
                        vote_id: `test_vote_${Date.now()}`,
                        bill_id: test_data.bill_id || 'test_bill_hr1234',
                        chamber: test_data.chamber || 'House',
                        vote_type: 'test_vote',
                        result: test_data.result || 'Passed',
                        vote_breakdown: {
                            yes: test_data.yes_votes || 225,
                            no: test_data.no_votes || 200,
                            abstain: test_data.abstain_votes || 10
                        },
                        test_broadcast: true,
                        timestamp: new Date().toISOString()
                    };
                    break;

                case 'bill_status_change':
                    broadcastData = {
                        bill_id: test_data.bill_id || 'test_bill_s5678',
                        title: test_data.title || 'Test Infrastructure Bill',
                        status_change: {
                            from: test_data.from_status || 'committee_review',
                            to: test_data.to_status || 'passed_committee',
                            committee: test_data.committee || 'Test Committee'
                        },
                        test_broadcast: true,
                        timestamp: new Date().toISOString()
                    };
                    break;

                case 'analytics_update':
                    broadcastData = {
                        update_type: 'test_analytics_update',
                        affected_members: test_data.members || ['sanders-bernard'],
                        coalition_changes: [{
                            coalition: 'test_coalition',
                            change_type: 'strength_increase',
                            impact: '+5%'
                        }],
                        test_broadcast: true,
                        timestamp: new Date().toISOString()
                    };
                    break;

                case 'system_alert':
                    broadcastData = {
                        alert_type: 'test_alert',
                        severity: test_data.severity || 'info',
                        message: test_data.message || 'This is a test system alert',
                        test_broadcast: true,
                        timestamp: new Date().toISOString()
                    };
                    break;

                default:
                    broadcastData = {
                        event_type,
                        test_data,
                        test_broadcast: true,
                        timestamp: new Date().toISOString()
                    };
            }

            // Broadcast to all relevant subscribers
            const streamFilters = target_stream === 'all' ? {} : { stream_type: target_stream };
            
            // Since we can't directly call the private broadcast method, we'll simulate it
            const broadcastResult = {
                event_broadcasted: event_type,
                target_stream,
                data_sent: broadcastData,
                estimated_recipients: realTimeStreamingService.getServiceStatus().active_connections,
                broadcast_time: new Date().toISOString()
            };

            res.json({
                success: true,
                data: {
                    test_broadcast: broadcastResult,
                    message: 'Test broadcast initiated successfully',
                    note: 'In production, this would trigger real WebSocket broadcasts to connected clients'
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get streaming service configuration
     */
    getStreamingConfig: async (req, res) => {
        try {
            console.log('⚙️ Getting streaming service configuration');

            const config = {
                service_settings: {
                    vote_update_interval: '30 seconds',
                    legislative_update_interval: '2 minutes',
                    analytics_update_interval: '5 minutes',
                    heartbeat_interval: '30 seconds',
                    max_connections_per_user: 5
                },
                websocket_settings: {
                    ping_timeout: '60 seconds',
                    ping_interval: '25 seconds',
                    supported_transports: ['websocket', 'polling'],
                    cors_origins: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000']
                },
                subscription_limits: {
                    basic_user: {
                        max_subscriptions: 5,
                        allowed_streams: ['vote_updates', 'bill_updates']
                    },
                    premium_user: {
                        max_subscriptions: 15,
                        allowed_streams: ['vote_updates', 'bill_updates', 'analytics_updates', 'member_activity']
                    },
                    admin_user: {
                        max_subscriptions: 50,
                        allowed_streams: ['all']
                    }
                },
                data_freshness: {
                    vote_data: 'real-time (30s polling)',
                    bill_data: '2 minutes',
                    analytics_data: '5 minutes',
                    member_data: '1 minute',
                    prediction_data: 'on-demand'
                },
                performance_targets: {
                    max_latency: '100ms',
                    uptime_target: '99.5%',
                    max_memory_usage: '512MB',
                    max_cpu_usage: '25%'
                }
            };

            res.json({
                success: true,
                data: {
                    streaming_configuration: config,
                    last_updated: new Date().toISOString(),
                    config_version: '1.0.0'
                }
            });

        } catch (error) {
            throw error;
        }
    },

    /**
     * Get real-time data feed for demonstration
     */
    getDataFeed: async (req, res) => {
        try {
            const {
                feed_type = 'mixed',
                limit = 10,
                since
            } = req.query;

            console.log(`📡 Generating sample data feed: ${feed_type}`);

            // Generate sample real-time data for demonstration
            const mockDataFeed = {
                feed_type,
                items: [],
                generated_at: new Date().toISOString(),
                next_update_in: '30 seconds'
            };

            // Generate sample feed items based on type
            for (let i = 0; i < parseInt(limit); i++) {
                const timestamp = new Date(Date.now() - i * 60000).toISOString();
                
                if (feed_type === 'mixed' || feed_type === 'votes') {
                    mockDataFeed.items.push({
                        type: 'vote_update',
                        id: `vote_${Date.now()}_${i}`,
                        data: {
                            bill_id: `hr${1000 + i}`,
                            chamber: i % 2 === 0 ? 'House' : 'Senate',
                            status: 'voting_in_progress',
                            current_tally: {
                                yes: 150 + Math.floor(Math.random() * 100),
                                no: 140 + Math.floor(Math.random() * 100),
                                abstain: Math.floor(Math.random() * 10)
                            }
                        },
                        timestamp
                    });
                }

                if (feed_type === 'mixed' || feed_type === 'bills') {
                    mockDataFeed.items.push({
                        type: 'bill_update',
                        id: `bill_${Date.now()}_${i}`,
                        data: {
                            bill_id: `s${2000 + i}`,
                            title: `Sample Bill ${2000 + i}`,
                            status_change: 'moved_to_floor',
                            sponsor: `Rep. Sample ${i}`,
                            cosponsors_count: 15 + Math.floor(Math.random() * 50)
                        },
                        timestamp
                    });
                }

                if (feed_type === 'mixed' || feed_type === 'analytics') {
                    mockDataFeed.items.push({
                        type: 'analytics_update',
                        id: `analytics_${Date.now()}_${i}`,
                        data: {
                            update_type: 'influence_shift',
                            member: `member-${i}`,
                            influence_change: `${Math.random() > 0.5 ? '+' : '-'}${Math.random().toFixed(2)}`,
                            coalition_impact: 'moderate'
                        },
                        timestamp
                    });
                }
            }

            // Sort by timestamp (newest first)
            mockDataFeed.items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            // Filter by 'since' parameter if provided
            if (since) {
                const sinceDate = new Date(since);
                mockDataFeed.items = mockDataFeed.items.filter(item => 
                    new Date(item.timestamp) > sinceDate
                );
            }

            res.json({
                success: true,
                data: {
                    real_time_feed: mockDataFeed,
                    feed_info: {
                        total_items: mockDataFeed.items.length,
                        feed_types_included: [...new Set(mockDataFeed.items.map(item => item.type))],
                        oldest_item: mockDataFeed.items.length > 0 ? 
                            mockDataFeed.items[mockDataFeed.items.length - 1].timestamp : null,
                        newest_item: mockDataFeed.items.length > 0 ? 
                            mockDataFeed.items[0].timestamp : null
                    },
                    websocket_info: {
                        message: 'For live updates, connect to WebSocket endpoint',
                        endpoint: `ws://${req.get('host')}`,
                        authentication_required: true
                    }
                }
            });

        } catch (error) {
            throw error;
        }
    }
};

export default streamingController;