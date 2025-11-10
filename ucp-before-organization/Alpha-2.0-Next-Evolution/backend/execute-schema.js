import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function executeSchema() {
    const client = new pg.Client({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'union_civic_platform'
    });

    try {
        await client.connect();
        console.log('✅ Connected to PostgreSQL database');

        // Enable UUID extension
        await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
        console.log('✅ UUID extension enabled');

        // Create enum types
        const enumQueries = [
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

        for (const query of enumQueries) {
            await client.query(query);
        }
        console.log('✅ Enum types created');

        // Create users table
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

        // Create congress_members table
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

        // Create congressional_votes table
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

        // Create committees table
        await client.query(`
            CREATE TABLE IF NOT EXISTS committees (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                chamber chamber_type,
                parent_committee_id VARCHAR(50),
                chair VARCHAR(255),
                ranking_member VARCHAR(255),
                api_uri VARCHAR(500),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);

        // Create organizations table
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

        // Create campaigns table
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

        console.log('✅ All core tables created');

        // Seed some sample congressional data
        console.log('🌱 Seeding sample congressional data...');
        
        const sampleMembers = [
            {
                id: 'A000374',
                name: 'Ralph Norman',
                first_name: 'Ralph',
                last_name: 'Norman',
                party: 'Republican',
                chamber: 'House',
                state: 'SC',
                district: '5',
                title: 'Representative',
                short_title: 'Rep.',
                website: 'https://norman.house.gov'
            },
            {
                id: 'B001230',
                name: 'Tammy Baldwin',
                first_name: 'Tammy',
                last_name: 'Baldwin',
                party: 'Democratic',
                chamber: 'Senate',
                state: 'WI',
                title: 'Senator',
                short_title: 'Sen.',
                website: 'https://baldwin.senate.gov'
            },
            {
                id: 'C001098',
                name: 'Ted Cruz',
                first_name: 'Ted',
                last_name: 'Cruz',
                party: 'Republican',
                chamber: 'Senate',
                state: 'TX',
                title: 'Senator',
                short_title: 'Sen.',
                website: 'https://cruz.senate.gov'
            }
        ];

        for (const member of sampleMembers) {
            await client.query(`
                INSERT INTO congress_members 
                (id, name, first_name, last_name, party, chamber, state, district, title, short_title, website)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                ON CONFLICT (id) DO NOTHING
            `, [member.id, member.name, member.first_name, member.last_name, member.party, 
                member.chamber, member.state, member.district, member.title, member.short_title, member.website]);
        }

        console.log('✅ Sample congressional data seeded');

        // Create basic indexes
        const indexes = [
            'CREATE INDEX IF NOT EXISTS idx_congress_members_party ON congress_members(party)',
            'CREATE INDEX IF NOT EXISTS idx_congress_members_state ON congress_members(state)',
            'CREATE INDEX IF NOT EXISTS idx_congress_members_chamber ON congress_members(chamber)'
        ];

        for (const index of indexes) {
            await client.query(index);
        }
        console.log('✅ Basic indexes created');

        // Verify tables
        const result = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            ORDER BY table_name
        `);
        
        console.log('📋 Tables created:', result.rows.map(row => row.table_name).join(', '));
        
        // Count data
        const memberCount = await client.query('SELECT COUNT(*) FROM congress_members');
        console.log(`👥 Congressional members: ${memberCount.rows[0].count}`);

        console.log('🎉 Database schema and seeding complete!');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await client.end();
    }
}

executeSchema();