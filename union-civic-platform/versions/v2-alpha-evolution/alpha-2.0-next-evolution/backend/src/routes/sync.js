import express from 'express';
import { query } from '../config/database.js';
import propublicaSyncService from '../services/propublicaSyncService.js';

const router = express.Router();

/**
 * Manual sync endpoint for ProPublica congressional data
 * POST /api/sync/propublica
 */
router.post('/propublica', async (req, res) => {
    try {
        const { limit = 10, testMode = true } = req.body;
        
        console.log(`🚀 Manual ProPublica sync requested (limit: ${limit}, testMode: ${testMode})`);
        
        // Check if sync is already in progress
        if (propublicaSyncService.isSyncInProgress()) {
            return res.status(409).json({
                success: false,
                error: {
                    message: 'Sync already in progress',
                    code: 'SYNC_IN_PROGRESS'
                },
                stats: propublicaSyncService.getSyncStats()
            });
        }
        
        // Perform sync
        const result = await propublicaSyncService.syncCongressionalMembers({
            limit: Math.min(limit, 50), // Cap at 50 for safety
            testMode
        });
        
        if (result.success) {
            res.json({
                success: true,
                message: result.message,
                stats: result.stats,
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(500).json({
                success: false,
                error: {
                    message: result.message,
                    code: 'SYNC_FAILED'
                },
                stats: result.stats,
                timestamp: new Date().toISOString()
            });
        }
        
    } catch (error) {
        console.error('❌ Sync endpoint error:', error.message);
        
        res.status(500).json({
            success: false,
            error: {
                message: error.message,
                code: 'INTERNAL_ERROR'
            },
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * Get sync status and statistics
 * GET /api/sync/propublica/status
 */
router.get('/propublica/status', async (req, res) => {
    try {
        const stats = propublicaSyncService.getSyncStats();
        
        res.json({
            success: true,
            data: {
                ...stats,
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('❌ Sync status error:', error.message);
        
        res.status(500).json({
            success: false,
            error: {
                message: error.message,
                code: 'INTERNAL_ERROR'
            }
        });
    }
});

/**
 * Get sync history
 * GET /api/sync/propublica/history
 */
router.get('/propublica/history', async (req, res) => {
    try {
        const { limit = 10 } = req.query;
        
        const history = await propublicaSyncService.getSyncHistory(parseInt(limit));
        
        res.json({
            success: true,
            data: {
                history,
                count: history.length
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Sync history error:', error.message);
        
        res.status(500).json({
            success: false,
            error: {
                message: error.message,
                code: 'INTERNAL_ERROR'
            }
        });
    }
});

/**
 * Test Unicode handling with a single member
 * POST /api/sync/propublica/test-unicode
 */
router.post('/propublica/test-unicode', async (req, res) => {
    try {
        console.log('🧪 Unicode handling test requested');
        
        const result = await propublicaSyncService.testUnicodeHandling();
        
        if (result.success) {
            res.json({
                success: true,
                message: 'Unicode handling test completed successfully',
                data: result,
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(500).json({
                success: false,
                error: {
                    message: `Unicode test failed: ${result.error}`,
                    code: 'UNICODE_TEST_FAILED'
                },
                data: result,
                timestamp: new Date().toISOString()
            });
        }
        
    } catch (error) {
        console.error('❌ Unicode test error:', error.message);
        
        res.status(500).json({
            success: false,
            error: {
                message: error.message,
                code: 'INTERNAL_ERROR'
            }
        });
    }
});

/**
 * Clean up duplicate congressional members
 * POST /api/sync/cleanup-duplicates
 */
router.post('/cleanup-duplicates', async (req, res) => {
    try {
        console.log('🧹 Cleaning up duplicate congressional members...');
        
        // First, let's see what duplicates we have
        const duplicatesResult = await query(`
            SELECT 
                MIN(name) as name, 
                COUNT(*) as count
            FROM congress_members 
            GROUP BY LOWER(name)
            HAVING COUNT(*) > 1
            ORDER BY count DESC
        `);
        
        console.log(`🔍 Found ${duplicatesResult.rows.length} names with duplicates:`);
        const duplicateNames = duplicatesResult.rows.map(row => ({
            name: row.name,
            count: parseInt(row.count)
        }));
        
        // Delete older duplicates, keeping the most recent entry for each name
        const deleteResult = await query(`
            DELETE FROM congress_members 
            WHERE id IN (
                SELECT id FROM (
                    SELECT 
                        id, 
                        ROW_NUMBER() OVER (
                            PARTITION BY LOWER(name) 
                            ORDER BY created_at DESC, updated_at DESC
                        ) as rn
                    FROM congress_members
                ) ranked
                WHERE rn > 1
            )
        `);
        
        console.log(`🗑️ Deleted ${deleteResult.rowCount} duplicate entries`);
        
        // Check final count
        const finalCountResult = await query('SELECT COUNT(*) FROM congress_members');
        const finalCount = parseInt(finalCountResult.rows[0].count);
        
        res.json({
            success: true,
            message: `Successfully cleaned up ${deleteResult.rowCount} duplicate entries`,
            data: {
                duplicateNames,
                deletedCount: deleteResult.rowCount,
                finalCount
            },
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Error cleaning up duplicates:', error.message);
        
        res.status(500).json({
            success: false,
            error: {
                message: error.message,
                code: 'CLEANUP_ERROR'
            }
        });
    }
});

export default router;