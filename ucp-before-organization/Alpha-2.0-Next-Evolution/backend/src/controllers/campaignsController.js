import { query } from '../config/database.js';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const campaignsController = {
    /**
     * Get all campaigns
     */
    getAllCampaigns: async (req, res) => {
        const { 
            status, 
            organizationId,
            category,
            search,
            limit = 50, 
            offset = 0,
            sortBy = 'created_at',
            sortOrder = 'DESC'
        } = req.query;
        
        let queryText = `
            SELECT 
                c.id, c.title, c.description, c.status, c.category,
                c.goal, c.signatures_count, c.deadline, c.tags,
                c.organization_id, c.created_by, c.created_at, c.updated_at,
                o.name as organization_name,
                u.first_name || ' ' || u.last_name as creator_name
            FROM campaigns c
            LEFT JOIN organizations o ON c.organization_id = o.id
            LEFT JOIN users u ON c.created_by = u.id
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 0;
        
        if (status) {
            queryText += ` AND c.status = $${++paramCount}`;
            params.push(status);
        }
        
        if (organizationId) {
            queryText += ` AND c.organization_id = $${++paramCount}`;
            params.push(organizationId);
        }
        
        if (category) {
            queryText += ` AND c.category = $${++paramCount}`;
            params.push(category);
        }
        
        if (search) {
            queryText += ` AND (c.title ILIKE $${++paramCount} OR c.description ILIKE $${paramCount})`;
            params.push(`%${search}%`);
        }
        
        // Validate and apply sorting
        const validSortColumns = ['created_at', 'signatures_count', 'deadline', 'title'];
        const sortColumn = validSortColumns.includes(sortBy) ? `c.${sortBy}` : 'c.created_at';
        const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        
        queryText += ` ORDER BY ${sortColumn} ${order}`;
        queryText += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
        params.push(limit, offset);
        
        const result = await query(queryText, params);
        
        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) FROM campaigns c WHERE 1=1';
        const countParams = [];
        let countParamCount = 0;
        
        if (status) {
            countQuery += ` AND c.status = $${++countParamCount}`;
            countParams.push(status);
        }
        if (organizationId) {
            countQuery += ` AND c.organization_id = $${++countParamCount}`;
            countParams.push(organizationId);
        }
        if (category) {
            countQuery += ` AND c.category = $${++countParamCount}`;
            countParams.push(category);
        }
        if (search) {
            countQuery += ` AND (c.title ILIKE $${++countParamCount} OR c.description ILIKE $${countParamCount})`;
            countParams.push(`%${search}%`);
        }
        
        const countResult = await query(countQuery, countParams);
        const total = parseInt(countResult.rows[0].count);
        
        res.json({
            success: true,
            data: {
                campaigns: result.rows.map(campaign => ({
                    ...campaign,
                    progress: campaign.goal ? (campaign.signatures_count / campaign.goal) * 100 : 0
                })),
                pagination: {
                    total,
                    limit: parseInt(limit),
                    offset: parseInt(offset),
                    hasMore: parseInt(offset) + parseInt(limit) < total
                }
            }
        });
    },
    
    /**
     * Get campaign by ID
     */
    getCampaignById: async (req, res) => {
        const { id } = req.params;
        
        const result = await query(
            `SELECT 
                c.*, 
                o.name as organization_name,
                u.first_name || ' ' || u.last_name as creator_name
             FROM campaigns c
             LEFT JOIN organizations o ON c.organization_id = o.id
             LEFT JOIN users u ON c.created_by = u.id
             WHERE c.id = $1`,
            [id]
        );
        
        if (result.rows.length === 0) {
            throw new NotFoundError('Campaign');
        }
        
        const campaign = result.rows[0];
        
        // Get recent signatures
        const signaturesResult = await query(
            `SELECT 
                cs.id, cs.signed_at, cs.comment,
                u.first_name, u.last_name
             FROM campaign_signatures cs
             JOIN users u ON cs.user_id = u.id
             WHERE cs.campaign_id = $1
             ORDER BY cs.signed_at DESC
             LIMIT 10`,
            [id]
        );
        
        campaign.recentSignatures = signaturesResult.rows;
        campaign.progress = campaign.goal ? (campaign.signatures_count / campaign.goal) * 100 : 0;
        
        res.json({
            success: true,
            data: {
                campaign
            }
        });
    },
    
    /**
     * Create new campaign
     */
    createCampaign: async (req, res) => {
        const userId = req.user.id;
        const {
            title,
            description,
            category,
            goal,
            deadline,
            tags,
            organizationId,
            targetEntities
        } = req.body;
        
        const id = uuidv4();
        
        const result = await query(
            `INSERT INTO campaigns (
                id, title, description, category, goal, deadline,
                tags, organization_id, created_by, target_entities,
                status, signatures_count, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Active', 0, NOW(), NOW())
            RETURNING *`,
            [
                id,
                title,
                description,
                category,
                goal,
                deadline,
                JSON.stringify(tags || []),
                organizationId || null,
                userId,
                JSON.stringify(targetEntities || [])
            ]
        );
        
        res.status(201).json({
            success: true,
            data: {
                campaign: result.rows[0]
            },
            message: 'Campaign created successfully'
        });
    },
    
    /**
     * Update campaign
     */
    updateCampaign: async (req, res) => {
        const { id } = req.params;
        const userId = req.user.id;
        const updates = req.body;
        
        // Check if campaign exists and user owns it
        const existingResult = await query(
            'SELECT id, created_by FROM campaigns WHERE id = $1',
            [id]
        );
        
        if (existingResult.rows.length === 0) {
            throw new NotFoundError('Campaign');
        }
        
        if (existingResult.rows[0].created_by !== userId) {
            throw new ValidationError('You can only edit your own campaigns');
        }
        
        // Build dynamic update query
        const updateFields = [];
        const params = [];
        let paramCount = 0;
        
        const allowedFields = [
            'title', 'description', 'category', 'goal', 'deadline',
            'tags', 'status', 'target_entities'
        ];
        
        for (const [key, value] of Object.entries(updates)) {
            if (allowedFields.includes(key)) {
                const fieldName = key.replace(/([A-Z])/g, '_$1').toLowerCase();
                updateFields.push(`${fieldName} = $${++paramCount}`);
                
                // Handle JSON fields
                if (['tags', 'target_entities'].includes(fieldName)) {
                    params.push(JSON.stringify(value));
                } else {
                    params.push(value);
                }
            }
        }
        
        if (updateFields.length === 0) {
            throw new ValidationError('No valid fields to update');
        }
        
        updateFields.push(`updated_at = NOW()`);
        params.push(id);
        
        const updateQuery = `
            UPDATE campaigns 
            SET ${updateFields.join(', ')}
            WHERE id = $${++paramCount}
            RETURNING *
        `;
        
        const result = await query(updateQuery, params);
        
        res.json({
            success: true,
            data: {
                campaign: result.rows[0]
            },
            message: 'Campaign updated successfully'
        });
    },
    
    /**
     * Delete campaign
     */
    deleteCampaign: async (req, res) => {
        const { id } = req.params;
        const userId = req.user.id;
        
        // Check if campaign exists and user owns it
        const existingResult = await query(
            'SELECT id, created_by FROM campaigns WHERE id = $1',
            [id]
        );
        
        if (existingResult.rows.length === 0) {
            throw new NotFoundError('Campaign');
        }
        
        if (existingResult.rows[0].created_by !== userId) {
            throw new ValidationError('You can only delete your own campaigns');
        }
        
        // Delete signatures first
        await query('DELETE FROM campaign_signatures WHERE campaign_id = $1', [id]);
        
        // Delete campaign
        await query('DELETE FROM campaigns WHERE id = $1', [id]);
        
        res.json({
            success: true,
            message: 'Campaign deleted successfully'
        });
    },
    
    /**
     * Sign a campaign
     */
    signCampaign: async (req, res) => {
        const { id } = req.params;
        const userId = req.user.id;
        const { comment } = req.body;
        
        // Check if campaign exists and is active
        const campaignResult = await query(
            'SELECT id, status, signatures_count FROM campaigns WHERE id = $1',
            [id]
        );
        
        if (campaignResult.rows.length === 0) {
            throw new NotFoundError('Campaign');
        }
        
        if (campaignResult.rows[0].status !== 'Active') {
            throw new ValidationError('Campaign is not active');
        }
        
        // Check if user already signed
        const existingSignature = await query(
            'SELECT id FROM campaign_signatures WHERE campaign_id = $1 AND user_id = $2',
            [id, userId]
        );
        
        if (existingSignature.rows.length > 0) {
            throw new ConflictError('You have already signed this campaign');
        }
        
        // Add signature
        const signatureId = uuidv4();
        await query(
            `INSERT INTO campaign_signatures (id, campaign_id, user_id, comment, signed_at)
             VALUES ($1, $2, $3, $4, NOW())`,
            [signatureId, id, userId, comment || null]
        );
        
        // Update signature count
        await query(
            'UPDATE campaigns SET signatures_count = signatures_count + 1 WHERE id = $1',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Campaign signed successfully'
        });
    },
    
    /**
     * Remove signature from campaign
     */
    unsignCampaign: async (req, res) => {
        const { id } = req.params;
        const userId = req.user.id;
        
        // Check if signature exists
        const signatureResult = await query(
            'SELECT id FROM campaign_signatures WHERE campaign_id = $1 AND user_id = $2',
            [id, userId]
        );
        
        if (signatureResult.rows.length === 0) {
            throw new NotFoundError('Signature not found');
        }
        
        // Remove signature
        await query(
            'DELETE FROM campaign_signatures WHERE campaign_id = $1 AND user_id = $2',
            [id, userId]
        );
        
        // Update signature count
        await query(
            'UPDATE campaigns SET signatures_count = GREATEST(0, signatures_count - 1) WHERE id = $1',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Signature removed successfully'
        });
    },
    
    /**
     * Get campaign signatures
     */
    getCampaignSignatures: async (req, res) => {
        const { id } = req.params;
        const { limit = 50, offset = 0 } = req.query;
        
        // Check if campaign exists
        const campaignResult = await query(
            'SELECT id FROM campaigns WHERE id = $1',
            [id]
        );
        
        if (campaignResult.rows.length === 0) {
            throw new NotFoundError('Campaign');
        }
        
        // Get signatures
        const signaturesResult = await query(
            `SELECT 
                cs.id, cs.signed_at, cs.comment,
                u.first_name, u.last_name, u.email
             FROM campaign_signatures cs
             JOIN users u ON cs.user_id = u.id
             WHERE cs.campaign_id = $1
             ORDER BY cs.signed_at DESC
             LIMIT $2 OFFSET $3`,
            [id, limit, offset]
        );
        
        // Get total count
        const countResult = await query(
            'SELECT COUNT(*) FROM campaign_signatures WHERE campaign_id = $1',
            [id]
        );
        
        const total = parseInt(countResult.rows[0].count);
        
        res.json({
            success: true,
            data: {
                signatures: signaturesResult.rows.map(sig => ({
                    ...sig,
                    // Hide full email for privacy
                    email: sig.email.substring(0, 3) + '***@' + sig.email.split('@')[1]
                })),
                pagination: {
                    total,
                    limit: parseInt(limit),
                    offset: parseInt(offset),
                    hasMore: parseInt(offset) + parseInt(limit) < total
                }
            }
        });
    },
    
    /**
     * Get trending campaigns
     */
    getTrendingCampaigns: async (req, res) => {
        const { limit = 10 } = req.query;
        
        // Get campaigns with most recent activity
        const result = await query(
            `SELECT 
                c.id, c.title, c.description, c.status, c.category,
                c.goal, c.signatures_count, c.deadline,
                o.name as organization_name,
                (c.signatures_count * 1.0 / GREATEST(1, EXTRACT(EPOCH FROM (NOW() - c.created_at)) / 86400)) as momentum
             FROM campaigns c
             LEFT JOIN organizations o ON c.organization_id = o.id
             WHERE c.status = 'Active'
             ORDER BY momentum DESC
             LIMIT $1`,
            [limit]
        );
        
        res.json({
            success: true,
            data: {
                campaigns: result.rows.map(campaign => ({
                    ...campaign,
                    progress: campaign.goal ? (campaign.signatures_count / campaign.goal) * 100 : 0
                }))
            }
        });
    },
    
    /**
     * Get campaign statistics
     */
    getCampaignStats: async (req, res) => {
        const stats = await query(`
            SELECT 
                COUNT(*) as total_campaigns,
                COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_campaigns,
                COUNT(CASE WHEN status = 'Completed' THEN 1 END) as completed_campaigns,
                COUNT(CASE WHEN status = 'Archived' THEN 1 END) as archived_campaigns,
                SUM(signatures_count) as total_signatures,
                AVG(signatures_count) as avg_signatures,
                MAX(signatures_count) as max_signatures
            FROM campaigns
        `);
        
        const categoriesStats = await query(`
            SELECT category, COUNT(*) as count
            FROM campaigns
            GROUP BY category
            ORDER BY count DESC
        `);
        
        const topCampaigns = await query(`
            SELECT id, title, signatures_count
            FROM campaigns
            WHERE status = 'Active'
            ORDER BY signatures_count DESC
            LIMIT 5
        `);
        
        res.json({
            success: true,
            data: {
                stats: stats.rows[0],
                categories: categoriesStats.rows,
                topCampaigns: topCampaigns.rows
            }
        });
    }
};

export default campaignsController;