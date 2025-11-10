import { query } from './src/config/database.js';
import dotenv from 'dotenv';

dotenv.config();

async function cleanupDuplicates() {
    try {
        console.log('🧹 Cleaning up duplicate congressional members...');
        
        // First, let's see what duplicates we have
        const duplicatesResult = await query(`
            SELECT name, COUNT(*) as count
            FROM congress_members 
            GROUP BY LOWER(name)
            HAVING COUNT(*) > 1
            ORDER BY count DESC
        `);
        
        console.log(`🔍 Found ${duplicatesResult.rows.length} names with duplicates:`);
        duplicatesResult.rows.forEach(row => {
            console.log(`  - ${row.name}: ${row.count} entries`);
        });
        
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
        console.log(`✅ Final count: ${finalCountResult.rows[0].count} congressional members`);
        
        // Show remaining members
        const remainingResult = await query(`
            SELECT name, party, chamber, state, created_at
            FROM congress_members 
            ORDER BY name
        `);
        
        console.log('\n📋 Remaining members:');
        remainingResult.rows.forEach(member => {
            console.log(`  - ${member.name} (${member.party}, ${member.chamber}, ${member.state})`);
        });
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error cleaning up duplicates:', error);
        process.exit(1);
    }
}

cleanupDuplicates();