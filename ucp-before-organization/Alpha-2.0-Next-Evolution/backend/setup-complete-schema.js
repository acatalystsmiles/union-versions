import pg from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

async function setupCompleteSchema() {
    console.log('🚀 Setting up complete Union Civic Platform database schema...');
    
    const client = new pg.Client({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        await client.connect();
        console.log('✅ Connected to PostgreSQL database');

        // Read the schema file
        const schemaPath = path.join(process.cwd(), 'src', 'config', 'schema.sql');
        const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
        
        console.log('📋 Running complete database schema...');
        
        // Execute the complete schema
        await client.query(schemaSQL);
        
        console.log('✅ Database schema created successfully');
        
        // Verify tables were created by listing them
        const tablesResult = await client.query(`
            SELECT tablename 
            FROM pg_tables 
            WHERE schemaname = 'public' 
            ORDER BY tablename;
        `);
        
        console.log('📊 Tables created:');
        tablesResult.rows.forEach(row => {
            console.log(`   ✅ ${row.tablename}`);
        });
        
        console.log(`\n🎯 Total tables: ${tablesResult.rows.length}`);
        
        // Check views
        const viewsResult = await client.query(`
            SELECT viewname 
            FROM pg_views 
            WHERE schemaname = 'public' 
            ORDER BY viewname;
        `);
        
        console.log('\n👁️ Views created:');
        viewsResult.rows.forEach(row => {
            console.log(`   ✅ ${row.viewname}`);
        });
        
        // Check custom types
        const typesResult = await client.query(`
            SELECT typname 
            FROM pg_type 
            WHERE typtype = 'e' 
            AND typname IN ('user_role', 'entity_type', 'chamber_type', 'party_type', 'organization_type', 'campaign_status')
            ORDER BY typname;
        `);
        
        console.log('\n🏷️ Custom types created:');
        typesResult.rows.forEach(row => {
            console.log(`   ✅ ${row.typname}`);
        });

    } catch (error) {
        console.error('❌ Schema setup failed:', error.message);
        
        // If it's a "already exists" error, that's okay
        if (error.message.includes('already exists')) {
            console.log('ℹ️ Some objects already exist, which is fine');
        } else {
            process.exit(1);
        }
    } finally {
        await client.end();
    }

    console.log('\n🎉 Complete database schema setup finished!');
    console.log('💡 The database is now ready for congressional data');
}

setupCompleteSchema().catch(console.error);