-- Union Civic Platform Database Schema
-- PostgreSQL 12+ compatible

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE user_role AS ENUM ('user', 'moderator', 'admin');
CREATE TYPE entity_type AS ENUM ('congressional', 'organization', 'campaign', 'local_official');
CREATE TYPE chamber_type AS ENUM ('House', 'Senate');
CREATE TYPE party_type AS ENUM ('Democratic', 'Republican', 'Independent', 'Other');
CREATE TYPE organization_type AS ENUM ('advocacy', 'political', 'nonprofit', 'campaign', 'pac');
CREATE TYPE campaign_status AS ENUM ('active', 'completed', 'paused', 'cancelled');

-- =============================================
-- USERS AND AUTHENTICATION
-- =============================================

-- Users table
CREATE TABLE users (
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
);

-- Password reset tokens
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Refresh tokens
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_revoked BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- CONGRESSIONAL DATA
-- =============================================

-- Congress members
CREATE TABLE congress_members (
    id VARCHAR(50) PRIMARY KEY, -- ProPublica member ID
    name VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    middle_name VARCHAR(100),
    party party_type NOT NULL,
    chamber chamber_type NOT NULL,
    state VARCHAR(2) NOT NULL,
    district VARCHAR(10), -- For House members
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
    dw_nominate FLOAT, -- Ideological score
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
    position FLOAT[] DEFAULT ARRAY[0,0,0], -- [economic, social, institutional]
    voting_record JSONB DEFAULT '{}',
    bio TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Congressional votes
CREATE TABLE congressional_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id VARCHAR(50) REFERENCES congress_members(id),
    bill_id VARCHAR(100) NOT NULL,
    bill_title TEXT,
    bill_description TEXT,
    vote_position VARCHAR(20), -- 'Yes', 'No', 'Not Voting', 'Present'
    vote_date DATE,
    roll_call_number INTEGER,
    session INTEGER,
    chamber chamber_type,
    bill_categories JSONB DEFAULT '[]',
    vote_uri VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Congressional committees
CREATE TABLE committees (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    chamber chamber_type,
    parent_committee_id VARCHAR(50),
    chair VARCHAR(255),
    ranking_member VARCHAR(255),
    api_uri VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Committee memberships
CREATE TABLE committee_memberships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id VARCHAR(50) REFERENCES congress_members(id),
    committee_id VARCHAR(50) REFERENCES committees(id),
    title VARCHAR(100), -- 'Chair', 'Ranking Member', 'Member'
    begin_date DATE,
    end_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- ORGANIZATIONS
-- =============================================

-- Organizations (advocacy groups, PACs, etc.)
CREATE TABLE organizations (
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
    position FLOAT[] DEFAULT ARRAY[0,0,0], -- [economic, social, institutional]
    is_active BOOLEAN DEFAULT true,
    verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- CAMPAIGNS AND PETITIONS
-- =============================================

-- Campaigns/petitions
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) UNIQUE,
    description TEXT,
    organization_id UUID REFERENCES organizations(id),
    creator_name VARCHAR(255),
    target_officials JSONB DEFAULT '[]', -- Array of official IDs/names
    petition_text TEXT,
    goal_signatures INTEGER,
    current_signatures INTEGER DEFAULT 0,
    status campaign_status DEFAULT 'active',
    start_date DATE,
    end_date DATE,
    tags JSONB DEFAULT '[]',
    location JSONB DEFAULT '{}', -- Geographic focus
    external_url VARCHAR(500),
    position FLOAT[] DEFAULT ARRAY[0,0,0], -- [economic, social, institutional]
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Campaign signatures/supporters
CREATE TABLE campaign_signatures (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    signer_name VARCHAR(255),
    signer_email VARCHAR(255),
    comment TEXT,
    is_anonymous BOOLEAN DEFAULT false,
    ip_address INET,
    signed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- USER INTERACTIONS
-- =============================================

-- User favorites
CREATE TABLE user_favorites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    entity_type entity_type NOT NULL,
    entity_id VARCHAR(255) NOT NULL, -- Can reference different table IDs
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, entity_type, entity_id)
);

-- User search history
CREATE TABLE user_searches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    query VARCHAR(500) NOT NULL,
    result_count INTEGER DEFAULT 0,
    filters_used JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User alignment responses (for political compass)
CREATE TABLE user_alignment_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    question_id VARCHAR(50) NOT NULL,
    response_value FLOAT NOT NULL, -- -1 to 1 scale
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, question_id)
);

-- =============================================
-- SYSTEM TABLES
-- =============================================

-- API usage tracking
CREATE TABLE api_usage_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INTEGER,
    response_time INTEGER, -- in milliseconds
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Data sync logs (for external API integration)
CREATE TABLE data_sync_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source VARCHAR(100) NOT NULL, -- 'propublica', 'changeorg', etc.
    sync_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL, -- 'success', 'error', 'partial'
    records_processed INTEGER DEFAULT 0,
    records_updated INTEGER DEFAULT 0,
    records_created INTEGER DEFAULT 0,
    error_message TEXT,
    sync_duration INTEGER, -- in milliseconds
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Congress members
CREATE INDEX idx_congress_members_party ON congress_members(party);
CREATE INDEX idx_congress_members_state ON congress_members(state);
CREATE INDEX idx_congress_members_chamber ON congress_members(chamber);
CREATE INDEX idx_congress_members_name ON congress_members USING gin(to_tsvector('english', name));

-- Congressional votes
CREATE INDEX idx_congressional_votes_member_id ON congressional_votes(member_id);
CREATE INDEX idx_congressional_votes_date ON congressional_votes(vote_date);
CREATE INDEX idx_congressional_votes_bill_id ON congressional_votes(bill_id);

-- Organizations
CREATE INDEX idx_organizations_type ON organizations(organization_type);
CREATE INDEX idx_organizations_name ON organizations USING gin(to_tsvector('english', name));
CREATE INDEX idx_organizations_focus ON organizations USING gin(focus_areas);

-- Campaigns  
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_campaigns_organization ON campaigns(organization_id);
CREATE INDEX idx_campaigns_dates ON campaigns(start_date, end_date);
CREATE INDEX idx_campaigns_title ON campaigns USING gin(to_tsvector('english', title));

-- User interactions
CREATE INDEX idx_user_favorites_user ON user_favorites(user_id);
CREATE INDEX idx_user_favorites_entity ON user_favorites(entity_type, entity_id);
CREATE INDEX idx_user_searches_user ON user_searches(user_id);
CREATE INDEX idx_user_searches_created ON user_searches(created_at);

-- API logs
CREATE INDEX idx_api_usage_logs_created ON api_usage_logs(created_at);
CREATE INDEX idx_api_usage_logs_user ON api_usage_logs(user_id);
CREATE INDEX idx_data_sync_logs_created ON data_sync_logs(created_at);

-- =============================================
-- TRIGGERS FOR UPDATED_AT
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_congress_members_updated_at BEFORE UPDATE ON congress_members FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON campaigns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_committees_updated_at BEFORE UPDATE ON committees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- VIEWS FOR COMMON QUERIES
-- =============================================

-- Active congress members with basic info
CREATE VIEW active_congress_members AS
SELECT 
    id,
    name,
    party,
    chamber,
    state,
    district,
    title,
    website,
    twitter_account,
    position,
    total_votes,
    missed_votes,
    CASE 
        WHEN total_votes > 0 THEN ROUND((missed_votes::DECIMAL / total_votes * 100), 2)
        ELSE 0 
    END as missed_vote_percentage
FROM congress_members 
WHERE in_office = true;

-- Organization summary with campaign counts
CREATE VIEW organization_summary AS
SELECT 
    o.id,
    o.name,
    o.organization_type,
    o.member_count,
    o.annual_budget,
    o.position,
    COUNT(c.id) as active_campaigns,
    COALESCE(SUM(c.current_signatures), 0) as total_signatures
FROM organizations o
LEFT JOIN campaigns c ON o.id = c.organization_id AND c.status = 'active'
WHERE o.is_active = true
GROUP BY o.id, o.name, o.organization_type, o.member_count, o.annual_budget, o.position;

-- User activity summary
CREATE VIEW user_activity_summary AS
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    u.created_at,
    u.last_login,
    COUNT(DISTINCT uf.id) as favorite_count,
    COUNT(DISTINCT us.id) as search_count,
    COUNT(DISTINCT cs.id) as signatures_count
FROM users u
LEFT JOIN user_favorites uf ON u.id = uf.user_id
LEFT JOIN user_searches us ON u.id = us.user_id  
LEFT JOIN campaign_signatures cs ON u.id = cs.user_id
GROUP BY u.id, u.first_name, u.last_name, u.created_at, u.last_login;

-- =============================================
-- SAMPLE DATA COMMENTS
-- =============================================

-- This schema supports:
-- ✅ User authentication and preferences
-- ✅ Congressional member data from ProPublica API
-- ✅ Voting records and committee assignments
-- ✅ Organizations and advocacy groups
-- ✅ Campaigns and petition tracking
-- ✅ User interactions (favorites, searches, signatures)
-- ✅ Full-text search capabilities
-- ✅ Performance optimization with indexes
-- ✅ Data integrity with foreign keys and constraints
-- ✅ Audit trails and system logging