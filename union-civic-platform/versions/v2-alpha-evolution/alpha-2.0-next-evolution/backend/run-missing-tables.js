import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import pg from 'pg';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'union_civic_platform',
    password: 'YourPasswordHere',
    port: 5432,
});

async function createMissingTables() {
    try {
        console.log('🚀 Creating missing database tables...');
        
        // Read the SQL file
        const sqlPath = join(__dirname, 'create-missing-tables.sql');
        const sql = readFileSync(sqlPath, 'utf8');
        
        // Execute the SQL
        const result = await pool.query(sql);
        
        console.log('✅ Missing tables created successfully!');
        
        // Verify the tables were created
        console.log('🔍 Verifying new tables...');
        const tableCheck = await pool.query(`
            SELECT tablename FROM pg_tables 
            WHERE schemaname = 'public' 
            AND tablename IN ('committees', 'committee_memberships', 'campaign_signatures', 'user_searches', 'user_alignment_responses', 'api_usage_logs', 'data_sync_logs')
            ORDER BY tablename
        `);
        
        console.log('📋 New tables created:');
        tableCheck.rows.forEach((row, index) => {
            console.log(`${index + 1}. ${row.tablename}`);
        });
        
        console.log('✅ Database schema setup complete!');
        
    } catch (error) {
        console.error('❌ Error creating tables:', error.message);
        
        if (error.message.includes('already exists')) {
            console.log('💡 Some tables already exist - this is normal');
        }
    } finally {
        await pool.end();
    }
}

createMissingTables();