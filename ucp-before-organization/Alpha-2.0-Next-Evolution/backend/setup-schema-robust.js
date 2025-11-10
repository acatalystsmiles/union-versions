import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function setupSchemaRobust() {
    console.log('🚀 Setting up database schema (robust version)...');
    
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

        // Step 1: Ensure UUID extension
        console.log('📦 Setting up extensions...');
        await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

        // Step 2: Create custom types (with IF NOT EXISTS equivalent)
        console.log('🏷️ Creating custom types...');
        
        const types = [
            `DO $$ BEGIN
                CREATE TYPE user_role AS ENUM ('user', 'moderator', 'admin');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;`,
            `DO $$ BEGIN
                CREATE TYPE entity_type AS ENUM ('congressional', 'organization', 'campaign', 'local_official');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;`,
            `DO $$ BEGIN
                CREATE TYPE chamber_type AS ENUM ('House', 'Senate');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;`,
            `DO $$ BEGIN
                CREATE TYPE party_type AS ENUM ('Democratic', 'Republican', 'Independent', 'Other');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;`,
            `DO $$ BEGIN
                CREATE TYPE organization_type AS ENUM ('advocacy', 'political', 'nonprofit', 'campaign', 'pac');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;`,
            `DO $$ BEGIN
                CREATE TYPE campaign_status AS ENUM ('active', 'completed', 'paused', 'cancelled');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;`
        ];

        for (const typeSQL of types) {
            await client.query(typeSQL);
        }

        // Step 3: Create core tables
        console.log('📊 Creating core tables...');

        // Users table (might already exist)
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                first_name VARCHAR(100) NOT NULL,
                last_name VARCHAR(100) NOT NULL,
                role user_role DEFAULT 'user',
                preferences JSONB DEFAULT '{}',
                is_active BOOLEAN DEFAULT true,
                email_verified BOOLEAN DEFAULT false,
                last_login TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // Password reset tokens
        await client.query(`
            CREATE TABLE IF NOT EXISTS password_reset_tokens (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                token VARCHAR(255) UNIQUE NOT NULL,
                expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
                used_at TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // Refresh tokens (might already exist)
        await client.query(`
            CREATE TABLE IF NOT EXISTS refresh_tokens (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                token VARCHAR(500) UNIQUE NOT NULL,
                expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
                is_revoked BOOLEAN DEFAULT false,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // Congress members - THE KEY TABLE
        await client.query(`
            CREATE TABLE IF NOT EXISTS congress_members (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                first_name VARCHAR(100),
                last_name VARCHAR(100),
                middle_name VARCHAR(100),
                party party_type NOT NULL,
                chamber chamber_type NOT NULL,
                state VARCHAR(2) NOT NULL,
                district VARCHAR(10),
                title VARCHAR(100),
                short_title VARCHAR(50),
                api_uri VARCHAR(500),
                website VARCHAR(500),
                contact_form VARCHAR(500),
                phone VARCHAR(20),
                twitter_account VARCHAR(100),
                facebook_account VARCHAR(100),
                youtube_account VARCHAR(100),
                in_office BOOLEAN DEFAULT true,
                dw_nominate FLOAT,
                ideal_point FLOAT,
                seniority VARCHAR(10),
                next_election VARCHAR(4),
                total_votes INTEGER DEFAULT 0,
                missed_votes INTEGER DEFAULT 0,
                total_present INTEGER DEFAULT 0,
                last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                office VARCHAR(200),
                fec_candidate_id VARCHAR(20),
                committees JSONB DEFAULT '[]',
                position FLOAT[] DEFAULT ARRAY[0,0,0],
                voting_record JSONB DEFAULT '{}',
                bio TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // Congressional votes
        await client.query(`
            CREATE TABLE IF NOT EXISTS congressional_votes (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                member_id VARCHAR(50) REFERENCES congress_members(id),
                bill_id VARCHAR(100) NOT NULL,
                bill_title TEXT,
                bill_description TEXT,
                vote_position VARCHAR(20),
                vote_date DATE,
                roll_call_number INTEGER,
                session INTEGER,
                chamber chamber_type,
                bill_categories JSONB DEFAULT '[]',
                vote_uri VARCHAR(500),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // Organizations
        await client.query(`
            CREATE TABLE IF NOT EXISTS organizations (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                name VARCHAR(255) NOT NULL,
                slug VARCHAR(255) UNIQUE,
                organization_type organization_type NOT NULL,
                description TEXT,
                focus_areas JSONB DEFAULT '[]',
                website VARCHAR(500),
                founded_year INTEGER,
                headquarters_location VARCHAR(255),
                annual_budget BIGINT,
                member_count INTEGER,
                contact_info JSONB DEFAULT '{}',
                social_media JSONB DEFAULT '{}',
                position FLOAT[] DEFAULT ARRAY[0,0,0],
                is_active BOOLEAN DEFAULT true,
                verified BOOLEAN DEFAULT false,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // Campaigns
        await client.query(`
            CREATE TABLE IF NOT EXISTS campaigns (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                title VARCHAR(500) NOT NULL,
                slug VARCHAR(500) UNIQUE,
                description TEXT,
                organization_id UUID REFERENCES organizations(id),
                creator_name VARCHAR(255),
                target_officials JSONB DEFAULT '[]',
                petition_text TEXT,
                goal_signatures INTEGER,
                current_signatures INTEGER DEFAULT 0,
                status campaign_status DEFAULT 'active',
                start_date DATE,
                end_date DATE,
                tags JSONB DEFAULT '[]',
                location JSONB DEFAULT '{}',
                external_url VARCHAR(500),
                position FLOAT[] DEFAULT ARRAY[0,0,0],
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // User favorites
        await client.query(`
            CREATE TABLE IF NOT EXISTS user_favorites (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                entity_type entity_type NOT NULL,
                entity_id VARCHAR(255) NOT NULL,
                notes TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                UNIQUE(user_id, entity_type, entity_id)
            )
        `);

        // Step 4: Create essential indexes
        console.log('📊 Creating indexes...');
        await client.query(`CREATE INDEX IF NOT EXISTS idx_congress_members_party ON congress_members(party)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_congress_members_state ON congress_members(state)`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_congress_members_chamber ON congress_members(chamber)`);

        console.log('✅ Database schema setup completed successfully!');

    } catch (error) {
        console.error('❌ Schema setup failed:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    } finally {
        await client.end();
    }

    console.log('🎉 Database is ready for congressional data!');
}

setupSchemaRobust().catch(console.error);