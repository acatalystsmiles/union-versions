import { query } from '../config/database.js';
import { NotFoundError, ValidationError } from '../middleware/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const organizationsController = {
    /**
     * Get all organizations
     */
    getAllOrganizations: async (req, res) => {
        const { 
            type, 
            leaning, 
            search,
            limit = 50, 
            offset = 0,
            sortBy = 'name',
            sortOrder = 'ASC'
        } = req.query;
        
        let queryText = `
            SELECT id, name, type, leaning, focus_areas, description, 
                   members_count, website, social_media, founded_date,
                   created_at, updated_at
            FROM organizations
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 0;
        
        if (type) {
            queryText += ` AND type = $${++paramCount}`;
            params.push(type);
        }
        
        if (leaning) {
            queryText += ` AND leaning = $${++paramCount}`;
            params.push(leaning);
        }
        
        if (search) {
            queryText += ` AND (name ILIKE $${++paramCount} OR description ILIKE $${paramCount})`;
            params.push(`%${search}%`);
        }
        
        // Validate and apply sorting
        const validSortColumns = ['name', 'members_count', 'founded_date', 'created_at'];
        const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'name';
        const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
        
        queryText += ` ORDER BY ${sortColumn} ${order}`;
        queryText += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
        params.push(limit, offset);
        
        const result = await query(queryText, params);
        
        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) FROM organizations WHERE 1=1';
        const countParams = [];
        let countParamCount = 0;
        
        if (type) {
            countQuery += ` AND type = $${++countParamCount}`;
            countParams.push(type);
        }
        if (leaning) {
            countQuery += ` AND leaning = $${++countParamCount}`;
            countParams.push(leaning);
        }
        if (search) {
            countQuery += ` AND (name ILIKE $${++countParamCount} OR description ILIKE $${countParamCount})`;
            countParams.push(`%${search}%`);
        }
        
        const countResult = await query(countQuery, countParams);
        const total = parseInt(countResult.rows[0].count);
        
        res.json({
            success: true,
            data: {
                organizations: result.rows,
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
     * Get organization by ID
     */
    getOrganizationById: async (req, res) => {
        const { id } = req.params;
        
        const result = await query(
            `SELECT id, name, type, leaning, focus_areas, description,
                    members_count, website, social_media, founded_date,
                    leadership, funding_sources, achievements,
                    created_at, updated_at
             FROM organizations 
             WHERE id = $1`,
            [id]
        );
        
        if (result.rows.length === 0) {
            throw new NotFoundError('Organization');
        }
        
        const organization = result.rows[0];
        
        // Get associated campaigns
        const campaignsResult = await query(
            `SELECT id, title, status, signatures_count, goal
             FROM campaigns
             WHERE organization_id = $1
             ORDER BY created_at DESC
             LIMIT 5`,
            [id]
        );
        
        organization.recentCampaigns = campaignsResult.rows;
        
        res.json({
            success: true,
            data: {
                organization
            }
        });
    },
    
    /**
     * Create new organization (admin only)
     */
    createOrganization: async (req, res) => {
        const {
            name,
            type,
            leaning,
            focusAreas,
            description,
            website,
            socialMedia,
            foundedDate
        } = req.body;
        
        const id = uuidv4();
        
        const result = await query(
            `INSERT INTO organizations (
                id, name, type, leaning, focus_areas, description,
                website, social_media, founded_date, members_count,
                created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, NOW(), NOW())
            RETURNING *`,
            [
                id,
                name,
                type,
                leaning,
                JSON.stringify(focusAreas || []),
                description,
                website,
                JSON.stringify(socialMedia || {}),
                foundedDate
            ]
        );
        
        res.status(201).json({
            success: true,
            data: {
                organization: result.rows[0]
            },
            message: 'Organization created successfully'
        });
    },
    
    /**
     * Update organization (admin only)
     */
    updateOrganization: async (req, res) => {
        const { id } = req.params;
        const updates = req.body;
        
        // Check if organization exists
        const existingResult = await query(
            'SELECT id FROM organizations WHERE id = $1',
            [id]
        );
        
        if (existingResult.rows.length === 0) {
            throw new NotFoundError('Organization');
        }
        
        // Build dynamic update query
        const updateFields = [];
        const params = [];
        let paramCount = 0;
        
        const allowedFields = [
            'name', 'type', 'leaning', 'focus_areas', 'description',
            'website', 'social_media', 'founded_date', 'leadership',
            'funding_sources', 'achievements', 'members_count'
        ];
        
        for (const [key, value] of Object.entries(updates)) {
            if (allowedFields.includes(key)) {
                const fieldName = key.replace(/([A-Z])/g, '_$1').toLowerCase();
                updateFields.push(`${fieldName} = $${++paramCount}`);
                
                // Handle JSON fields
                if (['focus_areas', 'social_media', 'leadership', 'funding_sources', 'achievements'].includes(fieldName)) {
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
            UPDATE organizations 
            SET ${updateFields.join(', ')}
            WHERE id = $${++paramCount}
            RETURNING *
        `;
        
        const result = await query(updateQuery, params);
        
        res.json({
            success: true,
            data: {
                organization: result.rows[0]
            },
            message: 'Organization updated successfully'
        });
    },
    
    /**
     * Delete organization (admin only)
     */
    deleteOrganization: async (req, res) => {
        const { id } = req.params;
        
        // Check if organization exists
        const existingResult = await query(
            'SELECT id FROM organizations WHERE id = $1',
            [id]
        );
        
        if (existingResult.rows.length === 0) {
            throw new NotFoundError('Organization');
        }
        
        // Delete associated campaigns first (if cascade delete not set)
        await query('DELETE FROM campaigns WHERE organization_id = $1', [id]);
        
        // Delete organization
        await query('DELETE FROM organizations WHERE id = $1', [id]);
        
        res.json({
            success: true,
            message: 'Organization deleted successfully'
        });
    },
    
    /**
     * Get organization statistics
     */
    getOrganizationStats: async (req, res) => {
        const stats = await query(`
            SELECT 
                COUNT(*) as total_organizations,
                COUNT(CASE WHEN type = 'Political' THEN 1 END) as political,
                COUNT(CASE WHEN type = 'Social' THEN 1 END) as social,
                COUNT(CASE WHEN type = 'Environmental' THEN 1 END) as environmental,
                COUNT(CASE WHEN type = 'Economic' THEN 1 END) as economic,
                COUNT(CASE WHEN leaning = 'Progressive' THEN 1 END) as progressive,
                COUNT(CASE WHEN leaning = 'Conservative' THEN 1 END) as conservative,
                COUNT(CASE WHEN leaning = 'Centrist' THEN 1 END) as centrist,
                AVG(members_count) as avg_members,
                MAX(members_count) as max_members
            FROM organizations
        `);
        
        const topOrganizations = await query(`
            SELECT id, name, members_count
            FROM organizations
            ORDER BY members_count DESC
            LIMIT 10
        `);
        
        res.json({
            success: true,
            data: {
                stats: stats.rows[0],
                topOrganizations: topOrganizations.rows
            }
        });
    },
    
    /**
     * Join organization (for users)
     */
    joinOrganization: async (req, res) => {
        const { id } = req.params;
        const userId = req.user.id;
        
        // Check if organization exists
        const orgResult = await query(
            'SELECT id, members_count FROM organizations WHERE id = $1',
            [id]
        );
        
        if (orgResult.rows.length === 0) {
            throw new NotFoundError('Organization');
        }
        
        // Check if already a member (would need a separate members table in production)
        // For now, just increment the count
        
        await query(
            'UPDATE organizations SET members_count = members_count + 1 WHERE id = $1',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Successfully joined organization'
        });
    },
    
    /**
     * Leave organization (for users)
     */
    leaveOrganization: async (req, res) => {
        const { id } = req.params;
        const userId = req.user.id;
        
        // Check if organization exists
        const orgResult = await query(
            'SELECT id, members_count FROM organizations WHERE id = $1',
            [id]
        );
        
        if (orgResult.rows.length === 0) {
            throw new NotFoundError('Organization');
        }
        
        // Decrement member count (ensure it doesn't go below 0)
        await query(
            'UPDATE organizations SET members_count = GREATEST(0, members_count - 1) WHERE id = $1',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Successfully left organization'
        });
    }
};

export default organizationsController;