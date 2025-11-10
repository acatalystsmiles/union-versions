import civicEngagementService from '../services/civicEngagementService.js';

class CivicEngagementController {
    // ===== CAMPAIGN MANAGEMENT =====
    
    createCampaign = async (req, res) => {
        try {
            const userId = req.user.id;
            const campaign = await civicEngagementService.createCampaign(userId, req.body);
            
            res.status(201).json({
                success: true,
                message: 'Campaign created successfully',
                data: campaign
            });
        } catch (error) {
            console.error('Error creating campaign:', error);
            res.status(400).json({
                success: false,
                message: error.message || 'Failed to create campaign',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    getCampaigns = async (req, res) => {
        try {
            const filters = {
                status: req.query.status,
                campaignType: req.query.type,
                geographicScope: req.query.scope,
                tags: req.query.tags ? req.query.tags.split(',') : undefined,
                limit: parseInt(req.query.limit) || 20,
                offset: parseInt(req.query.offset) || 0,
                sortBy: req.query.sortBy || 'created_at',
                sortOrder: req.query.sortOrder || 'DESC'
            };
            
            const campaigns = await civicEngagementService.getCampaigns(filters);
            
            res.json({
                success: true,
                data: campaigns,
                pagination: {
                    limit: filters.limit,
                    offset: filters.offset,
                    total: campaigns.length
                }
            });
        } catch (error) {
            console.error('Error fetching campaigns:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch campaigns',
                error: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    };
    
    getCampaignById = async (req, res) => {
        try {
            const { id } = req.params;
            const campaign = await civicEngagementService.getCampaignById(id);
            
            res.json({
                success: true,
                data: campaign
            });
        } catch (error) {
            console.error('Error fetching campaign:', error);
            const statusCode = error.message === 'Campaign not found' ? 404 : 500;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Failed to fetch campaign'
            });
        }
    };
    
    updateCampaign = async (req, res) => {
        try {
            const { id } = req.params;
            const userId = req.user.id;
            
            const campaign = await civicEngagementService.updateCampaign(id, userId, req.body);
            
            res.json({
                success: true,
                message: 'Campaign updated successfully',
                data: campaign
            });
        } catch (error) {
            console.error('Error updating campaign:', error);
            const statusCode = error.message.includes('not found') || error.message.includes('unauthorized') ? 404 : 500;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Failed to update campaign'
            });
        }
    };
    
    // ===== PETITION MANAGEMENT =====
    
    signPetition = async (req, res) => {
        try {
            const { petitionId } = req.params;
            const userId = req.user.id;
            
            const signature = await civicEngagementService.signPetition(petitionId, userId, req.body);
            
            res.status(201).json({
                success: true,
                message: 'Petition signed successfully',
                data: signature
            });
        } catch (error) {
            console.error('Error signing petition:', error);
            const statusCode = error.message.includes('already signed') ? 409 : 400;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Failed to sign petition'
            });
        }
    };
    
    // ===== USER ENGAGEMENT =====
    
    addToFavorites = async (req, res) => {
        try {
            const userId = req.user.id;
            const { entityType, entityId, metadata } = req.body;
            
            const favorite = await civicEngagementService.addToFavorites(userId, entityType, entityId, metadata);
            
            res.status(201).json({
                success: true,
                message: 'Added to favorites',
                data: favorite
            });
        } catch (error) {
            console.error('Error adding to favorites:', error);
            const statusCode = error.message.includes('Already added') ? 409 : 400;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Failed to add to favorites'
            });
        }
    };
    
    getUserFavorites = async (req, res) => {
        try {
            const userId = req.user.id;
            const { entityType } = req.query;
            
            const favorites = await civicEngagementService.getUserFavorites(userId, entityType);
            
            res.json({
                success: true,
                data: favorites
            });
        } catch (error) {
            console.error('Error fetching favorites:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch favorites'
            });
        }
    };
    
    getUserEngagementStats = async (req, res) => {
        try {
            const userId = req.user.id;
            const stats = await civicEngagementService.getUserEngagementStats(userId);
            
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            console.error('Error fetching engagement stats:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch engagement statistics'
            });
        }
    };
    
    // ===== NOTIFICATION MANAGEMENT =====
    
    subscribeToNotifications = async (req, res) => {
        try {
            const userId = req.user.id;
            const subscription = await civicEngagementService.subscribeToNotifications(userId, req.body);
            
            res.status(201).json({
                success: true,
                message: 'Notification subscription created',
                data: subscription
            });
        } catch (error) {
            console.error('Error creating notification subscription:', error);
            res.status(400).json({
                success: false,
                message: error.message || 'Failed to create notification subscription'
            });
        }
    };
    
    getUserNotifications = async (req, res) => {
        try {
            const userId = req.user.id;
            const subscriptions = await civicEngagementService.getUserNotificationSubscriptions(userId);
            
            res.json({
                success: true,
                data: subscriptions
            });
        } catch (error) {
            console.error('Error fetching notification subscriptions:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch notification subscriptions'
            });
        }
    };
    
    sendBillUpdateNotification = async (req, res) => {
        try {
            const { billId } = req.params;
            const { updateType, content } = req.body;
            
            const notifications = await civicEngagementService.sendBillUpdateNotification(billId, updateType, content);
            
            res.json({
                success: true,
                message: `Notification scheduled for ${notifications.length} subscribers`,
                data: { notificationCount: notifications.length }
            });
        } catch (error) {
            console.error('Error sending bill update notification:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send bill update notification'
            });
        }
    };
    
    // ===== REPRESENTATIVE CONTACT =====
    
    contactRepresentative = async (req, res) => {
        try {
            const userId = req.user.id;
            const contact = await civicEngagementService.contactRepresentative(userId, req.body);
            
            res.status(201).json({
                success: true,
                message: 'Representative contact recorded',
                data: contact
            });
        } catch (error) {
            console.error('Error contacting representative:', error);
            res.status(400).json({
                success: false,
                message: error.message || 'Failed to record representative contact'
            });
        }
    };
    
    getContactHistory = async (req, res) => {
        try {
            const userId = req.user.id;
            const { representativeId } = req.query;
            
            const history = await civicEngagementService.getRepresentativeContactHistory(userId, representativeId);
            
            res.json({
                success: true,
                data: history
            });
        } catch (error) {
            console.error('Error fetching contact history:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch contact history'
            });
        }
    };
    
    updateContactStatus = async (req, res) => {
        try {
            const { contactId } = req.params;
            const userId = req.user.id;
            
            const contact = await civicEngagementService.updateContactStatus(contactId, userId, req.body);
            
            res.json({
                success: true,
                message: 'Contact status updated',
                data: contact
            });
        } catch (error) {
            console.error('Error updating contact status:', error);
            const statusCode = error.message.includes('not found') || error.message.includes('unauthorized') ? 404 : 500;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Failed to update contact status'
            });
        }
    };
    
    // ===== RECOMMENDATIONS =====
    
    generateRecommendations = async (req, res) => {
        try {
            const userId = req.user.id;
            const recommendations = await civicEngagementService.generateUserRecommendations(userId);
            
            res.json({
                success: true,
                message: `Generated ${recommendations.length} personalized recommendations`,
                data: recommendations
            });
        } catch (error) {
            console.error('Error generating recommendations:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate recommendations'
            });
        }
    };
    
    getUserRecommendations = async (req, res) => {
        try {
            const userId = req.user.id;
            const includeCompleted = req.query.includeCompleted === 'true';
            
            const recommendations = await civicEngagementService.getUserRecommendations(userId, includeCompleted);
            
            res.json({
                success: true,
                data: recommendations
            });
        } catch (error) {
            console.error('Error fetching recommendations:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch recommendations'
            });
        }
    };
    
    updateRecommendationStatus = async (req, res) => {
        try {
            const { recommendationId } = req.params;
            const userId = req.user.id;
            
            const recommendation = await civicEngagementService.updateRecommendationStatus(recommendationId, userId, req.body);
            
            res.json({
                success: true,
                message: 'Recommendation status updated',
                data: recommendation
            });
        } catch (error) {
            console.error('Error updating recommendation status:', error);
            const statusCode = error.message.includes('not found') || error.message.includes('unauthorized') ? 404 : 500;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Failed to update recommendation status'
            });
        }
    };
    
    // ===== ANALYTICS =====
    
    getEngagementDashboard = async (req, res) => {
        try {
            const userId = req.user ? req.user.id : null;
            const dateRange = req.query.dateRange || '30 days';
            
            // Get platform-wide metrics
            const metrics = await civicEngagementService.getEngagementMetrics(dateRange);
            
            // Get user-specific stats if authenticated
            let userStats = null;
            if (userId) {
                userStats = await civicEngagementService.getUserEngagementStats(userId);
            }
            
            res.json({
                success: true,
                data: {
                    platformMetrics: metrics,
                    userStats: userStats,
                    dateRange: dateRange
                }
            });
        } catch (error) {
            console.error('Error fetching engagement dashboard:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch engagement dashboard'
            });
        }
    };
    
    // ===== USER INTERESTS =====
    
    updateUserInterests = async (req, res) => {
        try {
            const userId = req.user.id;
            const { interests } = req.body; // Array of interest objects
            
            // This would typically be handled by a user service, but adding here for completeness
            const results = [];
            
            for (const interest of interests) {
                const { category, subcategory, interestLevel, keywords } = interest;
                
                const result = await civicEngagementService.pool.query(`
                    INSERT INTO user_interests (user_id, category, subcategory, interest_level, keywords)
                    VALUES ($1, $2, $3, $4, $5)
                    ON CONFLICT (user_id, category, subcategory)
                    DO UPDATE SET 
                        interest_level = EXCLUDED.interest_level,
                        keywords = EXCLUDED.keywords,
                        updated_at = CURRENT_TIMESTAMP
                    RETURNING *
                `, [userId, category, subcategory, interestLevel, keywords]);
                
                results.push(result.rows[0]);
            }
            
            res.json({
                success: true,
                message: 'User interests updated successfully',
                data: results
            });
        } catch (error) {
            console.error('Error updating user interests:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to update user interests'
            });
        }
    };
}

export default new CivicEngagementController();