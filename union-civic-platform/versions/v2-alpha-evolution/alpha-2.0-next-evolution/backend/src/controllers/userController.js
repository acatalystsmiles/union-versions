import { query } from '../config/database.js';
import { NotFoundError, ConflictError } from '../middleware/errorHandler.js';

const userController = {
    /**
     * Get user preferences
     */
    getPreferences: async (req, res) => {
        const userId = req.user.id;
        
        const result = await query(
            'SELECT preferences FROM users WHERE id = $1',
            [userId]
        );
        
        if (result.rows.length === 0) {
            throw new NotFoundError('User');
        }
        
        const preferences = result.rows[0].preferences || {
            favoriteEntities: [],
            hiddenTypes: [],
            defaultMode: 'congress',
            alignmentValues: [0, 0, 0]
        };
        
        res.json({
            success: true,
            data: {
                preferences
            }
        });
    },
    
    /**
     * Update user preferences
     */
    updatePreferences: async (req, res) => {
        const userId = req.user.id;
        const { favoriteEntities, hiddenTypes, defaultMode, alignmentValues } = req.body;
        
        // Get current preferences
        const currentResult = await query(
            'SELECT preferences FROM users WHERE id = $1',
            [userId]
        );
        
        if (currentResult.rows.length === 0) {
            throw new NotFoundError('User');
        }
        
        const currentPreferences = currentResult.rows[0].preferences || {};
        
        // Merge new preferences with existing ones
        const updatedPreferences = {
            ...currentPreferences,
            ...(favoriteEntities !== undefined && { favoriteEntities }),
            ...(hiddenTypes !== undefined && { hiddenTypes }),
            ...(defaultMode !== undefined && { defaultMode }),
            ...(alignmentValues !== undefined && { alignmentValues }),
            lastUpdated: new Date().toISOString()
        };
        
        // Update preferences
        await query(
            'UPDATE users SET preferences = $1, updated_at = NOW() WHERE id = $2',
            [JSON.stringify(updatedPreferences), userId]
        );
        
        res.json({
            success: true,
            data: {
                preferences: updatedPreferences
            },
            message: 'Preferences updated successfully'
        });
    },
    
    /**
     * Get user's favorite entities
     */
    getFavorites: async (req, res) => {
        const userId = req.user.id;
        
        const result = await query(
            'SELECT preferences FROM users WHERE id = $1',
            [userId]
        );
        
        const preferences = result.rows[0]?.preferences || {};
        const favoriteEntities = preferences.favoriteEntities || [];
        
        // In a full implementation, we would fetch the actual entity data
        // For now, return the entity IDs
        res.json({
            success: true,
            data: {
                favorites: favoriteEntities
            }
        });
    },
    
    /**
     * Add entity to favorites
     */
    addToFavorites: async (req, res) => {
        const userId = req.user.id;
        const { entityId, entityType } = req.body;
        
        // Get current preferences
        const result = await query(
            'SELECT preferences FROM users WHERE id = $1',
            [userId]
        );
        
        if (result.rows.length === 0) {
            throw new NotFoundError('User');
        }
        
        const preferences = result.rows[0].preferences || {};
        const favoriteEntities = preferences.favoriteEntities || [];
        
        // Check if already in favorites
        if (favoriteEntities.includes(entityId)) {
            throw new ConflictError('Entity already in favorites');
        }
        
        // Add to favorites
        favoriteEntities.push(entityId);
        
        const updatedPreferences = {
            ...preferences,
            favoriteEntities,
            lastUpdated: new Date().toISOString()
        };
        
        await query(
            'UPDATE users SET preferences = $1, updated_at = NOW() WHERE id = $2',
            [JSON.stringify(updatedPreferences), userId]
        );
        
        res.json({
            success: true,
            data: {
                entityId,
                entityType
            },
            message: 'Entity added to favorites'
        });
    },
    
    /**
     * Remove entity from favorites
     */
    removeFromFavorites: async (req, res) => {
        const userId = req.user.id;
        const { entityId } = req.params;
        
        // Get current preferences
        const result = await query(
            'SELECT preferences FROM users WHERE id = $1',
            [userId]
        );
        
        if (result.rows.length === 0) {
            throw new NotFoundError('User');
        }
        
        const preferences = result.rows[0].preferences || {};
        const favoriteEntities = preferences.favoriteEntities || [];
        
        // Remove from favorites
        const updatedFavorites = favoriteEntities.filter(id => id !== entityId);
        
        const updatedPreferences = {
            ...preferences,
            favoriteEntities: updatedFavorites,
            lastUpdated: new Date().toISOString()
        };
        
        await query(
            'UPDATE users SET preferences = $1, updated_at = NOW() WHERE id = $2',
            [JSON.stringify(updatedPreferences), userId]
        );
        
        res.json({
            success: true,
            message: 'Entity removed from favorites'
        });
    },
    
    /**
     * Get user's political alignment
     */
    getAlignment: async (req, res) => {
        const userId = req.user.id;
        
        const result = await query(
            'SELECT preferences FROM users WHERE id = $1',
            [userId]
        );
        
        const preferences = result.rows[0]?.preferences || {};
        const alignmentValues = preferences.alignmentValues || [0, 0, 0];
        
        res.json({
            success: true,
            data: {
                alignment: {
                    economic: alignmentValues[0],
                    social: alignmentValues[1], 
                    institutional: alignmentValues[2]
                }
            }
        });
    },
    
    /**
     * Update user's alignment values
     */
    updateAlignment: async (req, res) => {
        const userId = req.user.id;
        const { economic, social, institutional } = req.body;
        
        const alignmentValues = [economic, social, institutional];
        
        // Get current preferences
        const result = await query(
            'SELECT preferences FROM users WHERE id = $1',
            [userId]
        );
        
        if (result.rows.length === 0) {
            throw new NotFoundError('User');
        }
        
        const preferences = result.rows[0].preferences || {};
        const updatedPreferences = {
            ...preferences,
            alignmentValues,
            lastUpdated: new Date().toISOString()
        };
        
        await query(
            'UPDATE users SET preferences = $1, updated_at = NOW() WHERE id = $2',
            [JSON.stringify(updatedPreferences), userId]
        );
        
        res.json({
            success: true,
            data: {
                alignment: {
                    economic,
                    social,
                    institutional
                }
            },
            message: 'Alignment updated successfully'
        });
    }
};

export default userController;