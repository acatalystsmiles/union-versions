import { query, transaction } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

class CivicEngagementService {
    // ===== CAMPAIGN AND PETITION MANAGEMENT =====
    
    async createCampaign(userId, campaignData) {
        return await transaction(async (client) => {
            const {
                title,
                description,
                campaignType,
                targetSignatures,
                targetDate,
                tags = [],
                relatedBills = [],
                targetRepresentatives = [],
                mediaUrls = [],
                contactInfo = {},
                geographicScope = 'national',
                targetStates = [],
                targetDistricts = [],
                petitionText,
                targetEntity,
                targetEntityType
            } = campaignData;
            
            // Create campaign
            const campaignResult = await client.query(`
                INSERT INTO civic_campaigns (
                    creator_id, title, description, campaign_type, target_signatures,
                    target_date, tags, related_bills, target_representatives,
                    media_urls, contact_info, geographic_scope, target_states, target_districts
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
                RETURNING *
            `, [
                userId, title, description, campaignType, targetSignatures,
                targetDate, tags, relatedBills, targetRepresentatives,
                mediaUrls, JSON.stringify(contactInfo), geographicScope, targetStates, targetDistricts
            ]);
            
            const campaign = campaignResult.rows[0];
            
            // If it's a petition, create petition record
            if (campaignType === 'petition' && petitionText && targetEntity && targetEntityType) {
                const petitionResult = await client.query(`
                    INSERT INTO petitions (campaign_id, petition_text, target_entity, target_entity_type, minimum_signatures)
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING *
                `, [campaign.id, petitionText, targetEntity, targetEntityType, Math.min(targetSignatures || 100, 100)]);
                
                campaign.petition = petitionResult.rows[0];
            }
            
            // Generate initial recommendations for campaign creator
            await this.generateCampaignRecommendations(userId, campaign.id);
            
            return campaign;
        });
    }
    
    async getCampaigns(filters = {}) {
        const {
            status = 'active',
            campaignType,
            geographicScope,
            tags,
            limit = 20,
            offset = 0,
            sortBy = 'created_at',
            sortOrder = 'DESC'
        } = filters;
        
        let queryStr = `
            SELECT 
                c.*,
                u.username as creator_name,
                COUNT(ps.id) as signature_count,
                p.petition_text,
                p.target_entity,
                p.target_entity_type
            FROM civic_campaigns c
            LEFT JOIN users u ON c.creator_id = u.id
            LEFT JOIN petitions p ON c.id = p.campaign_id
            LEFT JOIN petition_signatures ps ON p.id = ps.petition_id
            WHERE c.status = $1
        `;
        
        const queryParams = [status];
        let paramCount = 1;
        
        if (campaignType) {
            queryStr += ` AND c.campaign_type = $${++paramCount}`;
            queryParams.push(campaignType);
        }
        
        if (geographicScope) {
            queryStr += ` AND c.geographic_scope = $${++paramCount}`;
            queryParams.push(geographicScope);
        }
        
        if (tags && tags.length > 0) {
            queryStr += ` AND c.tags && $${++paramCount}`;
            queryParams.push(tags);
        }
        
        queryStr += `
            GROUP BY c.id, u.username, p.petition_text, p.target_entity, p.target_entity_type
            ORDER BY c.${sortBy} ${sortOrder}
            LIMIT $${++paramCount} OFFSET $${++paramCount}
        `;
        
        queryParams.push(limit, offset);
        
        const result = await query(queryStr, queryParams);
        return result.rows;
    }
    
    async getCampaignById(campaignId) {
        const result = await query(`
            SELECT 
                c.*,
                u.username as creator_name,
                u.email as creator_email,
                p.id as petition_id,
                p.petition_text,
                p.target_entity,
                p.target_entity_type,
                p.minimum_signatures,
                COUNT(ps.id) as signature_count
            FROM civic_campaigns c
            LEFT JOIN users u ON c.creator_id = u.id
            LEFT JOIN petitions p ON c.id = p.campaign_id
            LEFT JOIN petition_signatures ps ON p.id = ps.petition_id
            WHERE c.id = $1
            GROUP BY c.id, u.username, u.email, p.id, p.petition_text, p.target_entity, p.target_entity_type, p.minimum_signatures
        `, [campaignId]);
        
        if (result.rows.length === 0) {
            throw new Error('Campaign not found');
        }
        
        return result.rows[0];
    }
    
    async updateCampaign(campaignId, userId, updateData) {
        const { title, description, targetSignatures, targetDate, tags, status } = updateData;
        
        const result = await query(`
            UPDATE civic_campaigns 
            SET 
                title = COALESCE($3, title),
                description = COALESCE($4, description),
                target_signatures = COALESCE($5, target_signatures),
                target_date = COALESCE($6, target_date),
                tags = COALESCE($7, tags),
                status = COALESCE($8, status),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1 AND creator_id = $2
            RETURNING *
        `, [campaignId, userId, title, description, targetSignatures, targetDate, tags, status]);
        
        if (result.rows.length === 0) {
            throw new Error('Campaign not found or unauthorized');
        }
        
        return result.rows[0];
    }
    
    // ===== USER ENGAGEMENT TRACKING =====
    
    async signPetition(petitionId, userId, signatureData) {
        return await transaction(async (client) => {
            const {
                signatureName,
                email,
                zipCode,
                comments = '',
                isAnonymous = false
            } = signatureData;
            
            // Check if user already signed
            const existingSignature = await client.query(`
                SELECT id FROM petition_signatures 
                WHERE petition_id = $1 AND (user_id = $2 OR email = $3)
            `, [petitionId, userId, email]);
            
            if (existingSignature.rows.length > 0) {
                throw new Error('You have already signed this petition');
            }
            
            // Create signature
            const signatureResult = await client.query(`
                INSERT INTO petition_signatures (
                    petition_id, user_id, signature_name, email, zip_code, 
                    comments, is_anonymous
                ) VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *
            `, [petitionId, userId, signatureName, email, zipCode, comments, isAnonymous]);
            
            const signature = signatureResult.rows[0];
            
            // Get campaign info for notifications
            const campaignInfo = await client.query(`
                SELECT c.id, c.title, c.creator_id, c.target_signatures, c.current_signatures
                FROM civic_campaigns c
                JOIN petitions p ON c.id = p.campaign_id
                WHERE p.id = $1
            `, [petitionId]);
            
            const campaign = campaignInfo.rows[0];
            
            // Check if milestone reached
            const milestones = [100, 500, 1000, 5000, 10000, 25000, 50000, 100000];
            const newCount = campaign.current_signatures + 1;
            
            if (milestones.includes(newCount)) {
                await this.createCampaignUpdate(campaign.id, campaign.creator_id, {
                    updateType: 'milestone',
                    title: `${newCount} Signatures Reached!`,
                    content: `This petition has reached ${newCount} signatures. Thank you for your support!`
                });
            }
            
            return signature;
        });
    }
    
    async addToFavorites(userId, entityType, entityId, metadata = {}) {
        // First check if already favorited
        const existing = await query(`
            SELECT id FROM user_engagement_history 
            WHERE user_id = $1 AND action_type = 'favorite' 
            AND entity_type = $2 AND entity_id = $3
        `, [userId, entityType, entityId]);
        
        if (existing.rows.length > 0) {
            throw new Error('Already added to favorites');
        }
        
        const result = await query(`
            INSERT INTO user_engagement_history (user_id, action_type, entity_type, entity_id, metadata)
            VALUES ($1, 'favorite', $2, $3, $4)
            RETURNING *
        `, [userId, entityType, entityId, JSON.stringify(metadata)]);
        
        return result.rows[0];
    }
    
    async getUserFavorites(userId, entityType = null) {
        let queryStr = `
            SELECT entity_type, entity_id, metadata, created_at
            FROM user_engagement_history 
            WHERE user_id = $1 AND action_type = 'favorite'
        `;
        
        const params = [userId];
        
        if (entityType) {
            queryStr += ' AND entity_type = $2';
            params.push(entityType);
        }
        
        queryStr += ' ORDER BY created_at DESC';
        
        const result = await query(queryStr, params);
        return result.rows;
    }
    
    async getUserEngagementStats(userId) {
        const result = await query(`
            SELECT 
                COUNT(*) FILTER (WHERE action_type = 'sign_petition') as petitions_signed,
                COUNT(*) FILTER (WHERE action_type = 'create_campaign') as campaigns_created,
                COUNT(*) FILTER (WHERE action_type = 'contact_representative') as representatives_contacted,
                COUNT(*) FILTER (WHERE action_type = 'favorite') as items_favorited,
                COUNT(DISTINCT DATE(created_at)) as active_days
            FROM user_engagement_history
            WHERE user_id = $1
        `, [userId]);
        
        return result.rows[0];
    }
    
    // ===== NOTIFICATION SYSTEMS =====
    
    async subscribeToNotifications(userId, subscriptionData) {
        const {
            notificationType,
            entityType,
            entityId,
            keywords = [],
            deliveryMethod = 'email',
            frequency = 'immediate'
        } = subscriptionData;
        
        // Get notification type ID
        const typeResult = await query(`
            SELECT id FROM notification_types WHERE type_name = $1
        `, [notificationType]);
        
        if (typeResult.rows.length === 0) {
            throw new Error('Invalid notification type');
        }
        
        const typeId = typeResult.rows[0].id;
        
        const result = await query(`
            INSERT INTO notification_subscriptions (
                user_id, notification_type_id, entity_type, entity_id, 
                keywords, delivery_method, frequency
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (user_id, notification_type_id, entity_type, entity_id)
            DO UPDATE SET 
                keywords = EXCLUDED.keywords,
                delivery_method = EXCLUDED.delivery_method,
                frequency = EXCLUDED.frequency,
                is_active = true,
                updated_at = CURRENT_TIMESTAMP
            RETURNING *
        `, [userId, typeId, entityType, entityId, keywords, deliveryMethod, frequency]);
        
        return result.rows[0];
    }
    
    async getUserNotificationSubscriptions(userId) {
        const result = await query(`
            SELECT 
                ns.*,
                nt.type_name,
                nt.description
            FROM notification_subscriptions ns
            JOIN notification_types nt ON ns.notification_type_id = nt.id
            WHERE ns.user_id = $1 AND ns.is_active = true
            ORDER BY ns.created_at DESC
        `, [userId]);
        
        return result.rows;
    }
    
    async sendBillUpdateNotification(billId, updateType, updateContent) {
        // Get all users subscribed to bill updates for this bill
        const subscribers = await query(`
            SELECT DISTINCT u.id, u.email, u.username, ns.delivery_method, ns.frequency
            FROM notification_subscriptions ns
            JOIN users u ON ns.user_id = u.id
            JOIN notification_types nt ON ns.notification_type_id = nt.id
            WHERE nt.type_name = 'bill_updates' 
            AND ns.entity_type = 'bill' 
            AND ns.entity_id = $1
            AND ns.is_active = true
        `, [billId]);
        
        // Create notification records (mock implementation - would integrate with email service)
        const notifications = [];
        for (const subscriber of subscribers.rows) {
            const notification = {
                userId: subscriber.id,
                type: 'bill_update',
                title: `Bill ${billId} Update: ${updateType}`,
                content: updateContent,
                deliveryMethod: subscriber.delivery_method,
                scheduled: new Date()
            };
            notifications.push(notification);
        }
        
        console.log(`📧 Would send ${notifications.length} bill update notifications for bill ${billId}`);
        return notifications;
    }
    
    // ===== REPRESENTATIVE CONTACT TOOLS =====
    
    async contactRepresentative(userId, contactData) {
        const {
            representativeId,
            contactType,
            subject,
            message,
            contactMethodUsed,
            campaignId,
            billId
        } = contactData;
        
        const result = await query(`
            INSERT INTO representative_contacts (
                user_id, representative_id, contact_type, subject, message,
                contact_method_used, campaign_id, bill_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `, [userId, representativeId, contactType, subject, message, contactMethodUsed, campaignId, billId]);
        
        return result.rows[0];
    }
    
    async getRepresentativeContactHistory(userId, representativeId = null) {
        let queryStr = `
            SELECT 
                rc.*,
                cm.name as representative_name,
                cm.party as representative_party,
                cm.chamber as representative_chamber
            FROM representative_contacts rc
            LEFT JOIN congress_members cm ON rc.representative_id = cm.id
            WHERE rc.user_id = $1
        `;
        
        const params = [userId];
        
        if (representativeId) {
            queryStr += ' AND rc.representative_id = $2';
            params.push(representativeId);
        }
        
        queryStr += ' ORDER BY rc.created_at DESC';
        
        const result = await query(queryStr, params);
        return result.rows;
    }
    
    async updateContactStatus(contactId, userId, statusUpdate) {
        const { status, responseReceived, responseContent, responseDate } = statusUpdate;
        
        const result = await query(`
            UPDATE representative_contacts 
            SET 
                status = COALESCE($3, status),
                response_received = COALESCE($4, response_received),
                response_content = COALESCE($5, response_content),
                response_date = COALESCE($6, response_date),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1 AND user_id = $2
            RETURNING *
        `, [contactId, userId, status, responseReceived, responseContent, responseDate]);
        
        if (result.rows.length === 0) {
            throw new Error('Contact record not found or unauthorized');
        }
        
        return result.rows[0];
    }
    
    // ===== CIVIC ACTION RECOMMENDATIONS =====
    
    async generateUserRecommendations(userId) {
        return await transaction(async (client) => {
            // Get user interests
            const interests = await client.query(`
                SELECT category, subcategory, interest_level, keywords
                FROM user_interests
                WHERE user_id = $1
                ORDER BY interest_level DESC
            `, [userId]);
            
            // Get user's recent engagement
            const recentEngagement = await client.query(`
                SELECT action_type, entity_type, entity_id, created_at
                FROM user_engagement_history
                WHERE user_id = $1 
                AND created_at > CURRENT_TIMESTAMP - INTERVAL '30 days'
                ORDER BY created_at DESC
            `, [userId]);
            
            const recommendations = [];
            
            // Recommend petitions based on interests
            for (const interest of interests.rows) {
                const matchingCampaigns = await client.query(`
                    SELECT c.id, c.title, c.description, c.campaign_type, c.current_signatures, c.target_signatures
                    FROM civic_campaigns c
                    WHERE c.status = 'active' 
                    AND c.tags && $1
                    AND c.id NOT IN (
                        SELECT DISTINCT p.campaign_id 
                        FROM petitions p
                        JOIN petition_signatures ps ON p.id = ps.petition_id
                        WHERE ps.user_id = $2
                    )
                    LIMIT 2
                `, [interest.keywords, userId]);
                
                for (const campaign of matchingCampaigns.rows) {
                    recommendations.push({
                        type: 'sign_petition',
                        title: `Sign: ${campaign.title}`,
                        description: campaign.description,
                        actionUrl: `/campaigns/${campaign.id}`,
                        priority: Math.ceil(interest.interest_level / 2),
                        relevanceScore: interest.interest_level / 10,
                        relatedEntityType: 'campaign',
                        relatedEntityId: campaign.id
                    });
                }
            }
            
            // Recommend contacting representatives on trending issues
            const trendingIssues = await client.query(`
                SELECT tags, COUNT(*) as frequency
                FROM civic_campaigns 
                WHERE status = 'active' 
                AND created_at > CURRENT_TIMESTAMP - INTERVAL '7 days'
                GROUP BY tags
                ORDER BY frequency DESC
                LIMIT 3
            `);
            
            for (const issue of trendingIssues.rows) {
                if (issue.tags && issue.tags.length > 0) {
                    recommendations.push({
                        type: 'contact_rep',
                        title: `Contact your representative about ${issue.tags[0]}`,
                        description: `This issue is trending with ${issue.frequency} new campaigns this week`,
                        actionUrl: '/contact-representative',
                        priority: 7,
                        relevanceScore: 0.8,
                        relatedEntityType: 'issue',
                        relatedEntityId: issue.tags[0]
                    });
                }
            }
            
            // Save recommendations to database
            for (const rec of recommendations.slice(0, 5)) { // Limit to 5 recommendations
                await client.query(`
                    INSERT INTO civic_action_recommendations (
                        user_id, recommendation_type, title, description, action_url,
                        priority, relevance_score, related_entity_type, related_entity_id,
                        expires_at
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                `, [
                    userId, rec.type, rec.title, rec.description, rec.actionUrl,
                    rec.priority, rec.relevanceScore, rec.relatedEntityType, rec.relatedEntityId,
                    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Expires in 7 days
                ]);
            }
            
            return recommendations;
        });
    }
    
    async getUserRecommendations(userId, includeCompleted = false) {
        let queryStr = `
            SELECT * FROM civic_action_recommendations
            WHERE user_id = $1 
            AND is_dismissed = false
            AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
        `;
        
        if (!includeCompleted) {
            queryStr += ' AND is_completed = false';
        }
        
        queryStr += ' ORDER BY priority DESC, relevance_score DESC, created_at DESC';
        
        const result = await query(queryStr, [userId]);
        return result.rows;
    }
    
    async updateRecommendationStatus(recommendationId, userId, statusUpdate) {
        const { isDismissed, isCompleted } = statusUpdate;
        
        const result = await query(`
            UPDATE civic_action_recommendations
            SET 
                is_dismissed = COALESCE($3, is_dismissed),
                is_completed = COALESCE($4, is_completed),
                completed_at = CASE WHEN $4 = true THEN CURRENT_TIMESTAMP ELSE completed_at END,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1 AND user_id = $2
            RETURNING *
        `, [recommendationId, userId, isDismissed, isCompleted]);
        
        if (result.rows.length === 0) {
            throw new Error('Recommendation not found or unauthorized');
        }
        
        return result.rows[0];
    }
    
    // ===== HELPER FUNCTIONS =====
    
    async createCampaignUpdate(campaignId, authorId, updateData) {
        const { updateType, title, content } = updateData;
        
        const result = await query(`
            INSERT INTO campaign_updates (campaign_id, update_type, title, content, author_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [campaignId, updateType, title, content, authorId]);
        
        return result.rows[0];
    }
    
    async generateCampaignRecommendations(userId, campaignId) {
        // Generate recommendations for campaign creators
        const recommendations = [
            {
                type: 'contact_rep',
                title: 'Contact your representatives about this campaign',
                description: 'Reach out to your elected officials to discuss this issue',
                actionUrl: '/contact-representative',
                priority: 8,
                relevanceScore: 0.9
            },
            {
                type: 'join_campaign',
                title: 'Share this campaign on social media',
                description: 'Help spread awareness by sharing with your network',
                actionUrl: `/campaigns/${campaignId}/share`,
                priority: 6,
                relevanceScore: 0.7
            }
        ];
        
        for (const rec of recommendations) {
            await query(`
                INSERT INTO civic_action_recommendations (
                    user_id, recommendation_type, title, description, action_url,
                    priority, relevance_score, related_entity_type, related_entity_id,
                    expires_at
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'campaign', $8, $9)
            `, [
                userId, rec.type, rec.title, rec.description, rec.actionUrl,
                rec.priority, rec.relevanceScore, campaignId,
                new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // Expires in 14 days
            ]);
        }
    }
    
    async getEngagementMetrics(dateRange = '30 days') {
        const result = await query(`
            SELECT 
                DATE(created_at) as date,
                COUNT(*) FILTER (WHERE action_type = 'sign_petition') as daily_signatures,
                COUNT(*) FILTER (WHERE action_type = 'create_campaign') as daily_campaigns,
                COUNT(*) FILTER (WHERE action_type = 'contact_representative') as daily_contacts,
                COUNT(DISTINCT user_id) as daily_active_users
            FROM user_engagement_history
            WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '${dateRange}'
            GROUP BY DATE(created_at)
            ORDER BY date DESC
        `);
        
        return result.rows;
    }
}

export default new CivicEngagementService();