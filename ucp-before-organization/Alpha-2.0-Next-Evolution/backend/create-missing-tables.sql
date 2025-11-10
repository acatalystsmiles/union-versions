-- Union Civic Platform - Create Missing Tables Only
-- This script creates only the tables that are missing from the current database

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types if they don't exist
DO $$ BEGIN
    CREATE TYPE entity_type AS ENUM ('congressional', 'organization', 'campaign', 'local_official');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE chamber_type AS ENUM ('House', 'Senate');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE campaign_status AS ENUM ('active', 'completed', 'paused', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================
-- MISSING CONGRESSIONAL TABLES
-- =============================================

-- Congressional committees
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
);

-- Committee memberships
CREATE TABLE IF NOT EXISTS committee_memberships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id VARCHAR(50) REFERENCES congress_members(id),
    committee_id VARCHAR(50) REFERENCES committees(id),
    title VARCHAR(100), -- 'Chair', 'Ranking Member', 'Member'
    begin_date DATE,
    end_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- MISSING CAMPAIGN TABLES
-- =============================================

-- Campaign signatures/supporters
CREATE TABLE IF NOT EXISTS campaign_signatures (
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
-- MISSING USER INTERACTION TABLES
-- =============================================

-- User search history
CREATE TABLE IF NOT EXISTS user_searches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    query VARCHAR(500) NOT NULL,
    result_count INTEGER DEFAULT 0,
    filters_used JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User alignment responses (for political compass)
CREATE TABLE IF NOT EXISTS user_alignment_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    question_id VARCHAR(50) NOT NULL,
    response_value FLOAT NOT NULL, -- -1 to 1 scale
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, question_id)
);

-- =============================================
-- MISSING SYSTEM TABLES
-- =============================================

-- API usage tracking
CREATE TABLE IF NOT EXISTS api_usage_logs (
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
CREATE TABLE IF NOT EXISTS data_sync_logs (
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
-- CREATE MISSING INDEXES
-- =============================================

-- Congressional committees and memberships
CREATE INDEX IF NOT EXISTS idx_committees_chamber ON committees(chamber);
CREATE INDEX IF NOT EXISTS idx_committee_memberships_member ON committee_memberships(member_id);
CREATE INDEX IF NOT EXISTS idx_committee_memberships_committee ON committee_memberships(committee_id);

-- Campaign signatures
CREATE INDEX IF NOT EXISTS idx_campaign_signatures_campaign ON campaign_signatures(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_signatures_user ON campaign_signatures(user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_signatures_date ON campaign_signatures(signed_at);

-- User interactions
CREATE INDEX IF NOT EXISTS idx_user_searches_user ON user_searches(user_id);
CREATE INDEX IF NOT EXISTS idx_user_searches_created ON user_searches(created_at);
CREATE INDEX IF NOT EXISTS idx_user_searches_query ON user_searches USING gin(to_tsvector('english', query));
CREATE INDEX IF NOT EXISTS idx_user_alignment_user ON user_alignment_responses(user_id);

-- System logs
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_created ON api_usage_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_user ON api_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_endpoint ON api_usage_logs(endpoint);
CREATE INDEX IF NOT EXISTS idx_data_sync_logs_created ON data_sync_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_data_sync_logs_source ON data_sync_logs(source);

-- =============================================
-- CREATE MISSING TRIGGERS
-- =============================================

-- Function to update updated_at timestamp (create if doesn't exist)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to new tables with updated_at
DROP TRIGGER IF EXISTS update_committees_updated_at ON committees;
CREATE TRIGGER update_committees_updated_at BEFORE UPDATE ON committees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_alignment_responses_updated_at ON user_alignment_responses;
CREATE TRIGGER update_user_alignment_responses_updated_at BEFORE UPDATE ON user_alignment_responses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- CREATE MISSING VIEWS
-- =============================================

-- Drop views if they exist (to recreate with potentially missing tables)
DROP VIEW IF EXISTS active_congress_members;
DROP VIEW IF EXISTS organization_summary;
DROP VIEW IF EXISTS user_activity_summary;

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
-- SUCCESS MESSAGE
-- =============================================

-- Insert a record to confirm tables were created
INSERT INTO data_sync_logs (source, sync_type, status, records_processed, records_created, error_message) 
VALUES ('schema_setup', 'missing_tables_creation', 'success', 0, 8, 'Created missing tables: committees, committee_memberships, campaign_signatures, user_searches, user_alignment_responses, api_usage_logs, data_sync_logs');

SELECT 'Missing tables created successfully!' as result;