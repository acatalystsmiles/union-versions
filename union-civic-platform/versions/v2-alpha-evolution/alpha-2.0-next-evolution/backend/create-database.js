import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function createDatabase() {
    console.log('🚀 Creating Union Civic Platform Database...');
    
    const client = new pg.Client({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: 'postgres' // Connect to default postgres database first
    });

    try {
        await client.connect();
        console.log('✅ Connected to PostgreSQL server');

        // Check if database already exists
        const result = await client.query(
            "SELECT 1 FROM pg_database WHERE datname = 'union_civic_platform'"
        );

        if (result.rows.length > 0) {
            console.log('ℹ️ Database "union_civic_platform" already exists');
        } else {
            // Create the database
            await client.query('CREATE DATABASE union_civic_platform');
            console.log('✅ Database "union_civic_platform" created successfully');
        }

        // Create user if needed (optional - postgres user should work)
        try {
            await client.query("CREATE USER union_user WITH PASSWORD 'union_password'");
            console.log('✅ User "union_user" created');
        } catch (error) {
            if (error.code === '42710') {
                console.log('ℹ️ User "union_user" already exists');
            } else {
                console.log('⚠️ Could not create user:', error.message);
            }
        }

        // Grant privileges
        try {
            await client.query('GRANT ALL PRIVILEGES ON DATABASE union_civic_platform TO postgres');
            console.log('✅ Privileges granted to postgres user');
        } catch (error) {
            console.log('⚠️ Could not grant privileges:', error.message);
        }

    } catch (error) {
        console.error('❌ Database creation failed:', error.message);
        process.exit(1);
    } finally {
        await client.end();
    }

    console.log('🎉 Database setup complete!');
    console.log('💡 You can now update .env to use: union_civic_platform');
}

createDatabase().catch(console.error);