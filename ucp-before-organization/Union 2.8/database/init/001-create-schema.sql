-- Union v2.8 Civic Platform Database Schema
-- PostgreSQL initialization script for production deployment

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Create database schema
CREATE SCHEMA IF NOT EXISTS union_civic;

-- Set search path
SET search_path = union_civic, public;

-- Congressional Representatives Table
CREATE TABLE IF NOT EXISTS representatives (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bioguide_id VARCHAR(10) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    full_name VARCHAR(200) NOT NULL,
    title VARCHAR(50) NOT NULL,
    party VARCHAR(20) NOT NULL,
    state VARCHAR(2) NOT NULL,
    district INTEGER,
    chamber VARCHAR(20) NOT NULL CHECK (chamber IN ('house', 'senate')),
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    office VARCHAR(200),
    date_of_birth DATE,
    image_url VARCHAR(500),
    social_media JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    term_start DATE,
    term_end DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Committee Information Table
CREATE TABLE IF NOT EXISTS committees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    committee_code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    chamber VARCHAR(20) NOT NULL CHECK (chamber IN ('house', 'senate', 'joint')),
    parent_committee_id UUID REFERENCES committees(id),
    is_subcommittee BOOLEAN DEFAULT false,
    jurisdiction TEXT,
    website VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Representative Committee Memberships
CREATE TABLE IF NOT EXISTS representative_committees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    representative_id UUID NOT NULL REFERENCES representatives(id) ON DELETE CASCADE,
    committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
    position VARCHAR(50) DEFAULT 'Member',
    rank INTEGER,
    date_joined DATE,
    date_left DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(representative_id, committee_id, is_active)
);

-- Campaign Finance Records
CREATE TABLE IF NOT EXISTS campaign_finance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    representative_id UUID NOT NULL REFERENCES representatives(id) ON DELETE CASCADE,
    cycle CHAR(4) NOT NULL,
    total_receipts DECIMAL(15, 2) DEFAULT 0,
    total_disbursements DECIMAL(15, 2) DEFAULT 0,
    cash_on_hand DECIMAL(15, 2) DEFAULT 0,
    debt DECIMAL(15, 2) DEFAULT 0,
    individual_contributions DECIMAL(15, 2) DEFAULT 0,
    pac_contributions DECIMAL(15, 2) DEFAULT 0,
    party_contributions DECIMAL(15, 2) DEFAULT 0,
    candidate_contributions DECIMAL(15, 2) DEFAULT 0,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    data_source VARCHAR(100) DEFAULT 'ProPublica',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(representative_id, cycle)
);

-- Individual Donors/Contributors
CREATE TABLE IF NOT EXISTS campaign_contributors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    representative_id UUID NOT NULL REFERENCES representatives(id) ON DELETE CASCADE,
    cycle CHAR(4) NOT NULL,
    contributor_name VARCHAR(200) NOT NULL,
    contributor_type VARCHAR(50) NOT NULL CHECK (contributor_type IN ('individual', 'pac', 'party', 'candidate')),
    organization VARCHAR(200),
    occupation VARCHAR(100),
    city VARCHAR(100),
    state VARCHAR(2),
    zip_code VARCHAR(10),
    amount DECIMAL(15, 2) NOT NULL,
    date_received DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ZIP Code to Congressional District Mapping
CREATE TABLE IF NOT EXISTS zip_districts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    zip_code CHAR(5) NOT NULL,
    state_code CHAR(2) NOT NULL,
    district INTEGER NOT NULL,
    city VARCHAR(100),
    county VARCHAR(100),
    is_primary BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Preferences and Settings
CREATE TABLE IF NOT EXISTS user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_identifier VARCHAR(255) NOT NULL, -- IP address, session ID, or user ID
    zip_code CHAR(5),
    state_preference VARCHAR(2),
    notification_preferences JSONB DEFAULT '{}',
    theme_preference VARCHAR(20) DEFAULT 'light',
    language_preference VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_accessed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_identifier)
);

-- API Request Logs and Analytics
CREATE TABLE IF NOT EXISTS api_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    endpoint VARCHAR(200) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INTEGER NOT NULL,
    response_time INTEGER, -- in milliseconds
    user_ip INET,
    user_agent TEXT,
    query_params JSONB,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Circuit Breaker Events Log
CREATE TABLE IF NOT EXISTS circuit_breaker_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_name VARCHAR(100) NOT NULL,
    from_state VARCHAR(20) NOT NULL,
    to_state VARCHAR(20) NOT NULL,
    reason TEXT,
    failure_count INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rate Limiting Events Log
CREATE TABLE IF NOT EXISTS rate_limit_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_name VARCHAR(100) NOT NULL,
    action VARCHAR(50) NOT NULL,
    current_limit INTEGER NOT NULL,
    utilization DECIMAL(5, 4) NOT NULL,
    user_ip INET,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- System Health Snapshots
CREATE TABLE IF NOT EXISTS system_health_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    status VARCHAR(20) NOT NULL,
    total_services INTEGER DEFAULT 0,
    healthy_services INTEGER DEFAULT 0,
    cache_hit_rate DECIMAL(5, 4) DEFAULT 0,
    total_requests INTEGER DEFAULT 0,
    error_rate DECIMAL(5, 4) DEFAULT 0,
    avg_response_time INTEGER DEFAULT 0,
    memory_usage_mb INTEGER DEFAULT 0,
    cpu_usage_percent DECIMAL(5, 2) DEFAULT 0,
    degradations INTEGER DEFAULT 0,
    recommendations INTEGER DEFAULT 0,
    snapshot_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_representatives_bioguide ON representatives(bioguide_id);
CREATE INDEX IF NOT EXISTS idx_representatives_state_district ON representatives(state, district);
CREATE INDEX IF NOT EXISTS idx_representatives_party ON representatives(party);
CREATE INDEX IF NOT EXISTS idx_representatives_chamber ON representatives(chamber);
CREATE INDEX IF NOT EXISTS idx_representatives_active ON representatives(is_active);
CREATE INDEX IF NOT EXISTS idx_representatives_name_search ON representatives USING gin(to_tsvector('english', full_name));

CREATE INDEX IF NOT EXISTS idx_committees_code ON committees(committee_code);
CREATE INDEX IF NOT EXISTS idx_committees_chamber ON committees(chamber);
CREATE INDEX IF NOT EXISTS idx_committees_parent ON committees(parent_committee_id);

CREATE INDEX IF NOT EXISTS idx_rep_committees_rep ON representative_committees(representative_id);
CREATE INDEX IF NOT EXISTS idx_rep_committees_committee ON representative_committees(committee_id);
CREATE INDEX IF NOT EXISTS idx_rep_committees_active ON representative_committees(is_active);

CREATE INDEX IF NOT EXISTS idx_campaign_finance_rep ON campaign_finance(representative_id);
CREATE INDEX IF NOT EXISTS idx_campaign_finance_cycle ON campaign_finance(cycle);

CREATE INDEX IF NOT EXISTS idx_contributors_rep ON campaign_contributors(representative_id);
CREATE INDEX IF NOT EXISTS idx_contributors_cycle ON campaign_contributors(cycle);
CREATE INDEX IF NOT EXISTS idx_contributors_type ON campaign_contributors(contributor_type);
CREATE INDEX IF NOT EXISTS idx_contributors_amount ON campaign_contributors(amount);

CREATE INDEX IF NOT EXISTS idx_zip_districts_zip ON zip_districts(zip_code);
CREATE INDEX IF NOT EXISTS idx_zip_districts_state ON zip_districts(state_code);
CREATE INDEX IF NOT EXISTS idx_zip_districts_district ON zip_districts(state_code, district);

CREATE INDEX IF NOT EXISTS idx_user_prefs_identifier ON user_preferences(user_identifier);
CREATE INDEX IF NOT EXISTS idx_user_prefs_zip ON user_preferences(zip_code);

CREATE INDEX IF NOT EXISTS idx_api_requests_endpoint ON api_requests(endpoint);
CREATE INDEX IF NOT EXISTS idx_api_requests_created ON api_requests(created_at);
CREATE INDEX IF NOT EXISTS idx_api_requests_status ON api_requests(status_code);
CREATE INDEX IF NOT EXISTS idx_api_requests_response_time ON api_requests(response_time);

CREATE INDEX IF NOT EXISTS idx_circuit_events_service ON circuit_breaker_events(service_name);
CREATE INDEX IF NOT EXISTS idx_circuit_events_created ON circuit_breaker_events(created_at);

CREATE INDEX IF NOT EXISTS idx_rate_limit_service ON rate_limit_events(service_name);
CREATE INDEX IF NOT EXISTS idx_rate_limit_created ON rate_limit_events(created_at);

CREATE INDEX IF NOT EXISTS idx_health_snapshots_created ON system_health_snapshots(created_at);
CREATE INDEX IF NOT EXISTS idx_health_snapshots_status ON system_health_snapshots(status);

-- Create update trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for automatic updated_at timestamps
CREATE TRIGGER update_representatives_updated_at BEFORE UPDATE ON representatives
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_committees_updated_at BEFORE UPDATE ON committees
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default ZIP code mappings (sample data)
INSERT INTO zip_districts (zip_code, state_code, district, city, county, is_primary) VALUES
('10001', 'NY', 12, 'New York', 'New York', true),
('10002', 'NY', 12, 'New York', 'New York', true),
('10003', 'NY', 12, 'New York', 'New York', true),
('20001', 'DC', 0, 'Washington', 'District of Columbia', true),
('20002', 'DC', 0, 'Washington', 'District of Columbia', true),
('90210', 'CA', 30, 'Beverly Hills', 'Los Angeles', true),
('94102', 'CA', 5, 'San Francisco', 'San Francisco', true),
('60601', 'IL', 5, 'Chicago', 'Cook', true),
('77001', 'TX', 18, 'Houston', 'Harris', true),
('33101', 'FL', 27, 'Miami', 'Miami-Dade', true)
ON CONFLICT (zip_code, state_code, district) DO NOTHING;

-- Create views for common queries
CREATE OR REPLACE VIEW active_representatives AS
SELECT
    r.*,
    COALESCE(cf.total_receipts, 0) as latest_total_receipts,
    cf.cycle as latest_finance_cycle
FROM representatives r
LEFT JOIN campaign_finance cf ON r.id = cf.representative_id
    AND cf.cycle = (
        SELECT MAX(cycle)
        FROM campaign_finance cf2
        WHERE cf2.representative_id = r.id
    )
WHERE r.is_active = true;

CREATE OR REPLACE VIEW representative_summary AS
SELECT
    r.id,
    r.bioguide_id,
    r.full_name,
    r.party,
    r.state,
    r.district,
    r.chamber,
    COUNT(DISTINCT rc.committee_id) as committee_count,
    COALESCE(cf.total_receipts, 0) as total_receipts,
    COALESCE(cf.total_disbursements, 0) as total_disbursements,
    COALESCE(cf.cash_on_hand, 0) as cash_on_hand
FROM representatives r
LEFT JOIN representative_committees rc ON r.id = rc.representative_id AND rc.is_active = true
LEFT JOIN campaign_finance cf ON r.id = cf.representative_id
    AND cf.cycle = (SELECT MAX(cycle) FROM campaign_finance cf2 WHERE cf2.representative_id = r.id)
WHERE r.is_active = true
GROUP BY r.id, r.bioguide_id, r.full_name, r.party, r.state, r.district, r.chamber,
         cf.total_receipts, cf.total_disbursements, cf.cash_on_hand;

-- Grant permissions
GRANT USAGE ON SCHEMA union_civic TO unionapp;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA union_civic TO unionapp;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA union_civic TO unionapp;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA union_civic TO unionapp;