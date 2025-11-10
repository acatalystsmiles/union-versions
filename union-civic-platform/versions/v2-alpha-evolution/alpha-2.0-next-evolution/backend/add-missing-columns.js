import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function addMissingColumns() {
    console.log('🔧 Adding missing columns to match controller expectations...');
    
    const client = new pg.Client({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        await client.connect();
        console.log('✅ Connected to database');

        // Add api_source column to congress_members
        try {
            await client.query(`
                ALTER TABLE congress_members 
                ADD COLUMN IF NOT EXISTS api_source VARCHAR(50) DEFAULT 'propublica'
            `);
            console.log('✅ Added api_source column to congress_members');
        } catch (error) {
            console.log('ℹ️ api_source column may already exist:', error.message);
        }

        // Check what columns we have now
        const result = await client.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'congress_members' 
            ORDER BY column_name
        `);
        
        console.log('\n📊 congress_members table columns:');
        result.rows.forEach(row => {
            console.log(`   ${row.column_name}: ${row.data_type}`);
        });

    } catch (error) {
        console.error('❌ Failed to add columns:', error.message);
        process.exit(1);
    } finally {
        await client.end();
    }

    console.log('\n✅ Missing columns added successfully!');
}

addMissingColumns().catch(console.error);