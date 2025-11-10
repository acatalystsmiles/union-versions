-- Phase 4.1: Campaign Finance and Lobbying Data Integration
-- Database Schema for Financial Influence Tracking

-- =======================
-- CAMPAIGN CONTRIBUTIONS
-- =======================

-- Main contributions table tracking individual donations
CREATE TABLE IF NOT EXISTS campaign_contributions (
    id SERIAL PRIMARY KEY,
    member_id VARCHAR(20) NOT NULL REFERENCES congress_members(id),
    
    -- Contribution Details
    contribution_id VARCHAR(50) UNIQUE NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    contribution_date DATE NOT NULL,
    election_cycle INTEGER NOT NULL,
    
    -- Contributor Information
    contributor_name VARCHAR(500) NOT NULL,
    contributor_type VARCHAR(50) NOT NULL, -- individual, pac, super_pac, party_committee
    contributor_employer VARCHAR(500),
    contributor_occupation VARCHAR(200),
    contributor_city VARCHAR(100),
    contributor_state VARCHAR(5),
    contributor_zip VARCHAR(10),
    
    -- Industry Classification
    industry_code VARCHAR(10),
    industry_name VARCHAR(200),
    sector_code VARCHAR(5),
    sector_name VARCHAR(100),
    
    -- Transaction Details
    transaction_type VARCHAR(50) NOT NULL, -- contribution, transfer, loan, etc
    committee_id VARCHAR(20),
    committee_name VARCHAR(500),
    
    -- Data Source Tracking
    data_source VARCHAR(50) NOT NULL DEFAULT 'FEC', -- FEC, ProPublica, OpenSecrets
    source_file_id VARCHAR(100),
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Create indexes for performance
    CONSTRAINT valid_amount CHECK (amount >= 0)
);

CREATE INDEX IF NOT EXISTS idx_campaign_contributions_member_id ON campaign_contributions(member_id);
CREATE INDEX IF NOT EXISTS idx_campaign_contributions_cycle ON campaign_contributions(election_cycle);
CREATE INDEX IF NOT EXISTS idx_campaign_contributions_date ON campaign_contributions(contribution_date);
CREATE INDEX IF NOT EXISTS idx_campaign_contributions_amount ON campaign_contributions(amount DESC);
CREATE INDEX IF NOT EXISTS idx_campaign_contributions_industry ON campaign_contributions(industry_code);
CREATE INDEX IF NOT EXISTS idx_campaign_contributions_contributor_type ON campaign_contributions(contributor_type);

-- =======================
-- LOBBYING DATA
-- =======================

-- Lobbying registrations and activities
CREATE TABLE IF NOT EXISTS lobbying_activities (
    id SERIAL PRIMARY KEY,
    
    -- Registration Information
    registration_id VARCHAR(50) UNIQUE NOT NULL,
    client_name VARCHAR(500) NOT NULL,
    registrant_name VARCHAR(500) NOT NULL,
    
    -- Lobbying Details
    reporting_period_start DATE NOT NULL,
    reporting_period_end DATE NOT NULL,
    amount_reported DECIMAL(12, 2),
    expense_amount DECIMAL(12, 2),
    
    -- Issues and Activities
    general_issue_area VARCHAR(100),
    specific_issues TEXT,
    lobbying_activities TEXT,
    
    -- Government Entities Contacted
    government_entities TEXT[],
    house_registrations TEXT[],
    senate_registrations TEXT[],
    
    -- Contact Information
    contact_name VARCHAR(200),
    contact_phone VARCHAR(20),
    contact_email VARCHAR(100),
    
    -- Status and Dates
    registration_status VARCHAR(50) DEFAULT 'active',
    registration_date DATE,
    termination_date DATE,
    
    -- Data Source
    data_source VARCHAR(50) NOT NULL DEFAULT 'Senate_LDA',
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lobbying_activities_client ON lobbying_activities(client_name);
CREATE INDEX IF NOT EXISTS idx_lobbying_activities_registrant ON lobbying_activities(registrant_name);
CREATE INDEX IF NOT EXISTS idx_lobbying_activities_period ON lobbying_activities(reporting_period_start, reporting_period_end);
CREATE INDEX IF NOT EXISTS idx_lobbying_activities_amount ON lobbying_activities(amount_reported DESC);
CREATE INDEX IF NOT EXISTS idx_lobbying_activities_issue ON lobbying_activities(general_issue_area);

-- =======================
-- LOBBYIST-MEMBER CONNECTIONS
-- =======================

-- Track relationships between lobbyists and congress members
CREATE TABLE IF NOT EXISTS lobbyist_member_connections (
    id SERIAL PRIMARY KEY,
    member_id VARCHAR(20) NOT NULL REFERENCES congress_members(id),
    lobbying_activity_id INTEGER NOT NULL REFERENCES lobbying_activities(id),
    
    -- Connection Details
    connection_type VARCHAR(100), -- contacted, former_staff, campaign_contribution, etc
    connection_strength DECIMAL(3, 2) DEFAULT 0.5, -- 0.0 to 1.0 scale
    
    -- Meeting/Contact Information
    contact_date DATE,
    contact_type VARCHAR(50), -- meeting, phone_call, event, etc
    contact_subject VARCHAR(500),
    
    -- Relationship History
    relationship_start_date DATE,
    relationship_end_date DATE,
    
    -- Analysis Fields
    influence_score DECIMAL(3, 2) DEFAULT 0.0,
    frequency_score INTEGER DEFAULT 1,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(member_id, lobbying_activity_id, connection_type)
);

CREATE INDEX IF NOT EXISTS idx_lobbyist_connections_member ON lobbyist_member_connections(member_id);
CREATE INDEX IF NOT EXISTS idx_lobbyist_connections_activity ON lobbyist_member_connections(lobbying_activity_id);
CREATE INDEX IF NOT EXISTS idx_lobbyist_connections_strength ON lobbyist_member_connections(connection_strength DESC);
CREATE INDEX IF NOT EXISTS idx_lobbyist_connections_influence ON lobbyist_member_connections(influence_score DESC);

-- =======================
-- POLITICAL ACTION COMMITTEES (PACs)
-- =======================

-- Track PAC information and activities
CREATE TABLE IF NOT EXISTS political_action_committees (
    id SERIAL PRIMARY KEY,
    
    -- Committee Identification
    committee_id VARCHAR(20) UNIQUE NOT NULL,
    committee_name VARCHAR(500) NOT NULL,
    committee_type VARCHAR(50) NOT NULL, -- PAC, Super PAC, Leadership PAC, etc
    
    -- Registration Information
    designation VARCHAR(50), -- authorized, joint fundraising, etc
    organization_type VARCHAR(50), -- corporation, labor union, membership org, etc
    
    -- Financial Summary
    total_receipts DECIMAL(12, 2) DEFAULT 0,
    total_disbursements DECIMAL(12, 2) DEFAULT 0,
    cash_on_hand DECIMAL(12, 2) DEFAULT 0,
    debts_owed DECIMAL(12, 2) DEFAULT 0,
    
    -- Contact Information
    treasurer_name VARCHAR(200),
    address_line_1 VARCHAR(200),
    address_line_2 VARCHAR(200),
    city VARCHAR(100),
    state VARCHAR(5),
    zip_code VARCHAR(10),
    
    -- Status and Dates
    committee_status VARCHAR(50) DEFAULT 'active',
    registration_date DATE,
    termination_date DATE,
    
    -- Connected Organizations
    connected_org_name VARCHAR(500),
    sponsor_candidate_id VARCHAR(20),
    
    -- Data Tracking
    election_cycles INTEGER[],
    data_source VARCHAR(50) NOT NULL DEFAULT 'FEC',
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pacs_committee_id ON political_action_committees(committee_id);
CREATE INDEX IF NOT EXISTS idx_pacs_name ON political_action_committees(committee_name);
CREATE INDEX IF NOT EXISTS idx_pacs_type ON political_action_committees(committee_type);
CREATE INDEX IF NOT EXISTS idx_pacs_receipts ON political_action_committees(total_receipts DESC);
CREATE INDEX IF NOT EXISTS idx_pacs_status ON political_action_committees(committee_status);

-- =======================
-- EXPENDITURES AND INDEPENDENT SPENDING
-- =======================

-- Track independent expenditures and other political spending
CREATE TABLE IF NOT EXISTS independent_expenditures (
    id SERIAL PRIMARY KEY,
    
    -- Expenditure Details
    expenditure_id VARCHAR(50) UNIQUE NOT NULL,
    committee_id VARCHAR(20),
    committee_name VARCHAR(500),
    
    -- Spending Information
    expenditure_amount DECIMAL(12, 2) NOT NULL,
    expenditure_date DATE NOT NULL,
    expenditure_purpose TEXT,
    
    -- Target Information
    candidate_id VARCHAR(20),
    candidate_name VARCHAR(200),
    candidate_office VARCHAR(20), -- House, Senate, President
    candidate_state VARCHAR(5),
    candidate_district VARCHAR(5),
    
    -- Support/Opposition
    support_oppose_indicator VARCHAR(10) NOT NULL, -- S for support, O for oppose
    
    -- Payee Information
    payee_name VARCHAR(500),
    payee_address_line_1 VARCHAR(200),
    payee_city VARCHAR(100),
    payee_state VARCHAR(5),
    payee_zip VARCHAR(10),
    
    -- Election Information
    election_type VARCHAR(50), -- primary, general, runoff, special
    election_cycle INTEGER NOT NULL,
    
    -- Data Source
    data_source VARCHAR(50) NOT NULL DEFAULT 'FEC',
    filing_form VARCHAR(20), -- 24, 5, etc
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_expenditure_amount CHECK (expenditure_amount >= 0),
    CONSTRAINT valid_support_oppose CHECK (support_oppose_indicator IN ('S', 'O'))
);

CREATE INDEX IF NOT EXISTS idx_independent_exp_candidate ON independent_expenditures(candidate_id);
CREATE INDEX IF NOT EXISTS idx_independent_exp_committee ON independent_expenditures(committee_id);
CREATE INDEX IF NOT EXISTS idx_independent_exp_amount ON independent_expenditures(expenditure_amount DESC);
CREATE INDEX IF NOT EXISTS idx_independent_exp_date ON independent_expenditures(expenditure_date);
CREATE INDEX IF NOT EXISTS idx_independent_exp_cycle ON independent_expenditures(election_cycle);
CREATE INDEX IF NOT EXISTS idx_independent_exp_support_oppose ON independent_expenditures(support_oppose_indicator);

-- =======================
-- FINANCIAL INFLUENCE ANALYSIS
-- =======================

-- Pre-computed analysis table for performance
CREATE TABLE IF NOT EXISTS financial_influence_analysis (
    id SERIAL PRIMARY KEY,
    member_id VARCHAR(20) NOT NULL REFERENCES congress_members(id),
    analysis_period_start DATE NOT NULL,
    analysis_period_end DATE NOT NULL,
    
    -- Contribution Analysis
    total_contributions_received DECIMAL(12, 2) DEFAULT 0,
    total_individual_contributions DECIMAL(12, 2) DEFAULT 0,
    total_pac_contributions DECIMAL(12, 2) DEFAULT 0,
    total_super_pac_support DECIMAL(12, 2) DEFAULT 0,
    
    -- Top Contributing Industries (JSON)
    top_industries JSONB,
    top_contributors JSONB,
    top_sectors JSONB,
    
    -- Lobbying Influence
    lobbying_contacts_count INTEGER DEFAULT 0,
    top_lobbying_clients JSONB,
    lobbying_influence_score DECIMAL(5, 2) DEFAULT 0,
    
    -- Geographic Analysis
    in_state_contribution_pct DECIMAL(5, 2),
    out_state_contribution_pct DECIMAL(5, 2),
    
    -- Influence Metrics
    financial_influence_score DECIMAL(5, 2) DEFAULT 0,
    transparency_score DECIMAL(5, 2) DEFAULT 0,
    independence_score DECIMAL(5, 2) DEFAULT 0,
    
    -- Analysis Metadata
    last_calculated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    calculation_version VARCHAR(20) DEFAULT '1.0'
);

CREATE INDEX IF NOT EXISTS idx_financial_analysis_member ON financial_influence_analysis(member_id);
CREATE INDEX IF NOT EXISTS idx_financial_analysis_period ON financial_influence_analysis(analysis_period_start, analysis_period_end);
CREATE INDEX IF NOT EXISTS idx_financial_analysis_influence_score ON financial_influence_analysis(financial_influence_score DESC);

-- =======================
-- DATA SYNC TRACKING
-- =======================

-- Track data synchronization activities
CREATE TABLE IF NOT EXISTS financial_data_sync_log (
    id SERIAL PRIMARY KEY,
    
    -- Sync Information
    sync_type VARCHAR(50) NOT NULL, -- contributions, lobbying, pacs, expenditures
    data_source VARCHAR(50) NOT NULL, -- FEC, ProPublica, OpenSecrets
    
    -- Sync Details
    sync_start_time TIMESTAMP NOT NULL,
    sync_end_time TIMESTAMP,
    sync_status VARCHAR(20) NOT NULL DEFAULT 'running', -- running, completed, failed
    
    -- Results
    records_processed INTEGER DEFAULT 0,
    records_inserted INTEGER DEFAULT 0,
    records_updated INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    
    -- Error Information
    error_message TEXT,
    error_details JSONB,
    
    -- Metadata
    sync_parameters JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_financial_sync_log_type ON financial_data_sync_log(sync_type);
CREATE INDEX IF NOT EXISTS idx_financial_sync_log_source ON financial_data_sync_log(data_source);
CREATE INDEX IF NOT EXISTS idx_financial_sync_log_status ON financial_data_sync_log(sync_status);
CREATE INDEX IF NOT EXISTS idx_financial_sync_log_time ON financial_data_sync_log(sync_start_time DESC);

-- =======================
-- INDUSTRY CODES LOOKUP
-- =======================

-- Industry classification lookup table
CREATE TABLE IF NOT EXISTS industry_codes (
    code VARCHAR(10) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    sector_code VARCHAR(5),
    sector_name VARCHAR(100),
    description TEXT,
    parent_code VARCHAR(10),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample industry codes (these would come from OpenSecrets/FEC mappings)
INSERT INTO industry_codes (code, name, sector_code, sector_name, description) VALUES
('A01', 'Agriculture', 'A', 'Agriculture', 'Crop production, livestock, forestry'),
('B01', 'Oil & Gas', 'E', 'Energy', 'Oil and gas extraction and refining'),
('C01', 'Construction', 'C', 'Construction', 'Building construction and specialty trades'),
('D01', 'Defense/Military', 'D', 'Defense', 'Defense contractors and military suppliers'),
('F01', 'Finance/Insurance', 'F', 'Finance', 'Banks, insurance companies, investment firms'),
('H01', 'Healthcare', 'H', 'Healthcare', 'Hospitals, pharmaceuticals, medical devices'),
('K01', 'Legal Services', 'L', 'Legal', 'Law firms and legal services'),
('T01', 'Technology', 'T', 'Technology', 'Software, hardware, telecommunications'),
('U01', 'Labor Unions', 'L', 'Labor', 'Trade unions and labor organizations')
ON CONFLICT (code) DO NOTHING;

-- =======================
-- VIEWS FOR ANALYSIS
-- =======================

-- Comprehensive member financial summary view
CREATE OR REPLACE VIEW member_financial_summary AS
SELECT 
    cm.id,
    cm.name,
    cm.party,
    cm.chamber,
    cm.state,
    
    -- Contribution Totals
    COALESCE(SUM(cc.amount), 0) as total_contributions,
    COALESCE(SUM(CASE WHEN cc.contributor_type = 'individual' THEN cc.amount END), 0) as individual_contributions,
    COALESCE(SUM(CASE WHEN cc.contributor_type = 'pac' THEN cc.amount END), 0) as pac_contributions,
    COALESCE(COUNT(cc.id), 0) as contribution_count,
    
    -- Lobbying Connections
    COALESCE(COUNT(DISTINCT lmc.lobbying_activity_id), 0) as lobbying_connections,
    COALESCE(AVG(lmc.influence_score), 0) as avg_lobbying_influence,
    
    -- Top Industry
    (
        SELECT ic.name 
        FROM campaign_contributions cc2 
        JOIN industry_codes ic ON cc2.industry_code = ic.code 
        WHERE cc2.member_id = cm.id 
        GROUP BY ic.name 
        ORDER BY SUM(cc2.amount) DESC 
        LIMIT 1
    ) as top_industry,
    
    -- Recent Activity
    MAX(cc.contribution_date) as last_contribution_date,
    MAX(lmc.contact_date) as last_lobbying_contact
    
FROM congress_members cm
LEFT JOIN campaign_contributions cc ON cm.id = cc.member_id
LEFT JOIN lobbyist_member_connections lmc ON cm.id = lmc.member_id
GROUP BY cm.id, cm.name, cm.party, cm.chamber, cm.state;

-- Industry influence summary view
CREATE OR REPLACE VIEW industry_influence_summary AS
SELECT 
    ic.code,
    ic.name as industry_name,
    ic.sector_name,
    
    -- Contribution Metrics
    COUNT(cc.id) as total_contributions,
    SUM(cc.amount) as total_amount,
    AVG(cc.amount) as avg_contribution_amount,
    
    -- Member Reach
    COUNT(DISTINCT cc.member_id) as members_supported,
    
    -- Party Distribution
    SUM(CASE WHEN cm.party = 'Democratic' THEN cc.amount ELSE 0 END) as democratic_total,
    SUM(CASE WHEN cm.party = 'Republican' THEN cc.amount ELSE 0 END) as republican_total,
    
    -- Recent Activity
    MAX(cc.contribution_date) as latest_contribution
    
FROM industry_codes ic
JOIN campaign_contributions cc ON ic.code = cc.industry_code
JOIN congress_members cm ON cc.member_id = cm.id
WHERE ic.is_active = true
GROUP BY ic.code, ic.name, ic.sector_name
ORDER BY total_amount DESC;

-- =======================
-- TRIGGERS FOR MAINTENANCE
-- =======================

-- Update timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply update triggers to relevant tables
DROP TRIGGER IF EXISTS update_lobbyist_connections_updated_at ON lobbyist_member_connections;
CREATE TRIGGER update_lobbyist_connections_updated_at 
    BEFORE UPDATE ON lobbyist_member_connections 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =======================
-- COMMENTS FOR DOCUMENTATION
-- =======================

COMMENT ON TABLE campaign_contributions IS 'Individual campaign contributions to congress members from various sources';
COMMENT ON TABLE lobbying_activities IS 'Registered lobbying activities and expenditures';
COMMENT ON TABLE lobbyist_member_connections IS 'Connections between lobbyists and congress members';
COMMENT ON TABLE political_action_committees IS 'Political Action Committee information and financials';
COMMENT ON TABLE independent_expenditures IS 'Independent expenditures supporting or opposing candidates';
COMMENT ON TABLE financial_influence_analysis IS 'Pre-computed financial influence analysis for performance';
COMMENT ON TABLE financial_data_sync_log IS 'Log of data synchronization activities with external APIs';
COMMENT ON TABLE industry_codes IS 'Industry classification codes for contribution categorization';

COMMENT ON COLUMN campaign_contributions.contribution_id IS 'Unique identifier from the data source (FEC, etc.)';
COMMENT ON COLUMN campaign_contributions.contributor_type IS 'Type of contributor: individual, pac, super_pac, party_committee';
COMMENT ON COLUMN lobbying_activities.amount_reported IS 'Amount spent on lobbying activities in the reporting period';
COMMENT ON COLUMN lobbyist_member_connections.influence_score IS 'Calculated influence score from 0.0 to 1.0';
COMMENT ON COLUMN financial_influence_analysis.financial_influence_score IS 'Comprehensive financial influence score for the member';