import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function verifyDatabase() {
    console.log('🔍 Verifying Union Civic Platform database structure...');
    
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

        // Check all tables
        const tablesResult = await client.query(`
            SELECT tablename 
            FROM pg_tables 
            WHERE schemaname = 'public' 
            ORDER BY tablename;
        `);
        
        console.log('\n📊 Database Tables:');
        const expectedTables = [
            'users', 'refresh_tokens', 'password_reset_tokens',
            'congress_members', 'congressional_votes', 'committees', 'committee_memberships',
            'organizations', 'campaigns', 'campaign_signatures', 
            'user_favorites', 'user_searches', 'user_alignment_responses',
            'api_usage_logs', 'data_sync_logs'
        ];
        
        const existingTables = tablesResult.rows.map(row => row.tablename);
        
        expectedTables.forEach(table => {
            if (existingTables.includes(table)) {
                console.log(`   ✅ ${table}`);
            } else {
                console.log(`   ❌ ${table} (missing)`);
            }
        });

        // Check views
        const viewsResult = await client.query(`
            SELECT viewname 
            FROM pg_views 
            WHERE schemaname = 'public' 
            ORDER BY viewname;
        `);
        
        console.log('\n👁️ Database Views:');
        viewsResult.rows.forEach(row => {
            console.log(`   ✅ ${row.viewname}`);
        });

        // Check custom types
        const typesResult = await client.query(`
            SELECT typname 
            FROM pg_type 
            WHERE typtype = 'e'
            ORDER BY typname;
        `);
        
        console.log('\n🏷️ Custom Types:');
        typesResult.rows.forEach(row => {
            console.log(`   ✅ ${row.typname}`);
        });

        // Test critical tables
        console.log('\n🧪 Testing table access:');
        
        const criticalTables = ['users', 'congress_members', 'organizations', 'campaigns'];
        
        for (const table of criticalTables) {
            try {
                const result = await client.query(`SELECT COUNT(*) FROM ${table}`);
                console.log(`   ✅ ${table}: ${result.rows[0].count} records`);
            } catch (error) {
                console.log(`   ❌ ${table}: ${error.message}`);
            }
        }

    } catch (error) {
        console.error('❌ Database verification failed:', error.message);
        process.exit(1);
    } finally {
        await client.end();
    }

    console.log('\n✅ Database verification complete!');
}

verifyDatabase().catch(console.error);