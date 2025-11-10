-- ========================================
-- Campaign Finance and Lobbying Database Schema
-- Federal Election Commission (FEC) and Lobbying Data Integration
-- ========================================

-- =================
-- CAMPAIGN COMMITTEES
-- =================
CREATE TABLE IF NOT EXISTS campaign_committees (
    id SERIAL PRIMARY KEY,
    fec_committee_id VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    committee_type VARCHAR(10), -- PAC, Party, Candidate Committee, etc.
    designation VARCHAR(10), -- P (Principal), A (Authorized), J (Joint), etc.
    committee_type_full VARCHAR(100),
    party VARCHAR(10), -- DEM, REP, etc.
    filing_frequency VARCHAR(10), -- A (Annually), Q (Quarterly), M (Monthly)
    organization_type VARCHAR(10), -- C (Corporation), L (Labor), T (Trade), etc.
    treasurer_name VARCHAR(255),
    
    -- Address information
    street_1 VARCHAR(255),
    street_2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(2),
    zip_code VARCHAR(10),
    
    -- Financial summaries
    total_receipts DECIMAL(15,2) DEFAULT 0,
    total_disbursements DECIMAL(15,2) DEFAULT 0,
    cash_on_hand DECIMAL(15,2) DEFAULT 0,
    debts_owed DECIMAL(15,2) DEFAULT 0,
    
    -- Metadata
    registration_date DATE,
    first_file_date DATE,
    last_file_date DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =================
-- CAMPAIGN CONTRIBUTIONS (Schedule A)
-- =================
CREATE TABLE IF NOT EXISTS campaign_contributions (
    id SERIAL PRIMARY KEY,
    filing_id BIGINT, -- FEC filing ID
    committee_id VARCHAR(20) NOT NULL,
    amendment_indicator VARCHAR(1), -- A for amendment
    report_type VARCHAR(10),
    
    -- Contributor information
    contributor_name VARCHAR(255) NOT NULL,
    contributor_first_name VARCHAR(100),
    contributor_last_name VARCHAR(100),
    contributor_middle_name VARCHAR(100),
    contributor_prefix VARCHAR(10),
    contributor_suffix VARCHAR(10),
    
    -- Contributor address
    contributor_street_1 VARCHAR(255),
    contributor_street_2 VARCHAR(255),
    contributor_city VARCHAR(100),
    contributor_state VARCHAR(2),
    contributor_zip VARCHAR(10),
    
    -- Employment information
    contributor_employer VARCHAR(255),
    contributor_occupation VARCHAR(255),
    
    -- Contribution details
    contribution_receipt_date DATE NOT NULL,
    contribution_receipt_amount DECIMAL(10,2) NOT NULL,
    contribution_aggregate_ytd DECIMAL(10,2),
    
    -- Transaction details
    transaction_id VARCHAR(100),
    receipt_type VARCHAR(10), -- Individual, PAC, etc.
    receipt_type_full VARCHAR(100),
    memo_code VARCHAR(10),
    memo_text TEXT,
    
    -- Reference to congressional member (if applicable)
    congress_member_id VARCHAR(50),
    
    -- Processing metadata
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Indexes for performance
    CONSTRAINT fk_contributions_committee 
        FOREIGN KEY (committee_id) REFERENCES campaign_committees(fec_committee_id),
    CONSTRAINT fk_contributions_member 
        FOREIGN KEY (congress_member_id) REFERENCES congress_members(id)
);

-- =================
-- CAMPAIGN EXPENDITURES (Schedule B)
-- =================
CREATE TABLE IF NOT EXISTS campaign_expenditures (
    id SERIAL PRIMARY KEY,
    filing_id BIGINT,
    committee_id VARCHAR(20) NOT NULL,
    amendment_indicator VARCHAR(1),
    
    -- Payee information
    recipient_name VARCHAR(255) NOT NULL,
    recipient_street_1 VARCHAR(255),
    recipient_street_2 VARCHAR(255),
    recipient_city VARCHAR(100),
    recipient_state VARCHAR(2),
    recipient_zip VARCHAR(10),
    
    -- Expenditure details
    disbursement_date DATE NOT NULL,
    disbursement_amount DECIMAL(10,2) NOT NULL,
    purpose_code VARCHAR(10),
    disbursement_description TEXT,
    
    -- Transaction details
    transaction_id VARCHAR(100),
    memo_code VARCHAR(10),
    memo_text TEXT,
    
    -- Reference links
    congress_member_id VARCHAR(50),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_expenditures_committee 
        FOREIGN KEY (committee_id) REFERENCES campaign_committees(fec_committee_id),
    CONSTRAINT fk_expenditures_member 
        FOREIGN KEY (congress_member_id) REFERENCES congress_members(id)
);

-- =================
-- LOBBYING CLIENTS
-- =================
CREATE TABLE IF NOT EXISTS lobbying_clients (
    id SERIAL PRIMARY KEY,
    client_name VARCHAR(255) NOT NULL,
    client_raw_name VARCHAR(255), -- Original name before standardization
    
    -- Client details
    client_general_description TEXT,
    client_self_filer BOOLEAN DEFAULT FALSE,
    
    -- Address information
    client_address VARCHAR(255),
    client_city VARCHAR(100),
    client_state VARCHAR(2),
    client_zip VARCHAR(10),
    client_country VARCHAR(100),
    
    -- Classification
    client_sector VARCHAR(100),
    client_industry VARCHAR(100),
    
    -- Metadata
    first_appearance_date DATE,
    last_activity_date DATE,
    total_spending DECIMAL(15,2) DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =================
-- LOBBYING REGISTRATIONS
-- =================
CREATE TABLE IF NOT EXISTS lobbying_registrations (
    id SERIAL PRIMARY KEY,
    filing_id VARCHAR(50) UNIQUE NOT NULL,
    filing_type VARCHAR(20), -- Registration, Report, Amendment
    filing_year INTEGER NOT NULL,
    filing_period VARCHAR(10), -- Q1, Q2, Q3, Q4, MidYear
    
    -- Client information
    client_id INTEGER,
    client_name VARCHAR(255) NOT NULL,
    
    -- Registrant (lobbying firm) information  
    registrant_name VARCHAR(255) NOT NULL,
    registrant_business_address VARCHAR(255),
    registrant_city VARCHAR(100),
    registrant_state VARCHAR(2),
    registrant_zip VARCHAR(10),
    registrant_country VARCHAR(100),
    
    -- Financial information
    income_amount DECIMAL(12,2), -- Amount received by lobbying firm
    expense_amount DECIMAL(12,2), -- Amount spent on lobbying activities
    
    -- Lobbying details
    lobbying_issues TEXT[], -- Array of issue codes
    specific_lobbying_issues TEXT,
    
    -- Government entities contacted
    government_entities TEXT[],
    
    -- Filing dates
    filing_date DATE,
    effective_date DATE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_lobbying_client 
        FOREIGN KEY (client_id) REFERENCES lobbying_clients(id)
);

-- =================
-- LOBBYISTS
-- =================
CREATE TABLE IF NOT EXISTS lobbyists (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    suffix VARCHAR(10),
    
    -- Employment
    registrant_name VARCHAR(255), -- Lobbying firm name
    
    -- Government positions (revolving door tracking)
    former_government_positions TEXT[],
    government_positions_years TEXT[],
    
    -- Activity tracking
    first_activity_date DATE,
    last_activity_date DATE,
    total_clients INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =================
-- LOBBYING ACTIVITIES (Junction table)
-- =================
CREATE TABLE IF NOT EXISTS lobbying_activities (
    id SERIAL PRIMARY KEY,
    registration_id INTEGER NOT NULL,
    lobbyist_id INTEGER NOT NULL,
    
    -- Activity details
    lobbying_contact_date DATE,
    contacted_office VARCHAR(255),
    contacted_official VARCHAR(255),
    issue_area VARCHAR(100),
    specific_issue TEXT,
    
    -- Link to congressional members if applicable
    congress_member_id VARCHAR(50),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_activity_registration 
        FOREIGN KEY (registration_id) REFERENCES lobbying_registrations(id),
    CONSTRAINT fk_activity_lobbyist 
        FOREIGN KEY (lobbyist_id) REFERENCES lobbyists(id),
    CONSTRAINT fk_activity_member 
        FOREIGN KEY (congress_member_id) REFERENCES congress_members(id)
);

-- =================
-- POLITICAL ACTION COMMITTEES (PACs)
-- =================
CREATE TABLE IF NOT EXISTS political_action_committees (
    id SERIAL PRIMARY KEY,
    committee_id VARCHAR(20) UNIQUE NOT NULL,
    pac_name VARCHAR(255) NOT NULL,
    pac_type VARCHAR(50), -- Traditional PAC, Super PAC, Leadership PAC
    
    -- Classification
    connected_organization VARCHAR(255),
    organization_type VARCHAR(100), -- Corporation, Labor Union, Trade Association
    
    -- Financial totals
    total_receipts DECIMAL(15,2) DEFAULT 0,
    total_disbursements DECIMAL(15,2) DEFAULT 0,
    independent_expenditures DECIMAL(15,2) DEFAULT 0,
    
    -- Activity period
    cycle_year INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_pac_committee 
        FOREIGN KEY (committee_id) REFERENCES campaign_committees(fec_committee_id)
);

-- =================
-- INDEPENDENT EXPENDITURES
-- =================
CREATE TABLE IF NOT EXISTS independent_expenditures (
    id SERIAL PRIMARY KEY,
    filing_id BIGINT,
    committee_id VARCHAR(20) NOT NULL,
    
    -- Expenditure details
    expenditure_date DATE NOT NULL,
    expenditure_amount DECIMAL(12,2) NOT NULL,
    expenditure_description TEXT,
    support_oppose_indicator VARCHAR(1), -- S for Support, O for Oppose
    
    -- Candidate information
    candidate_id VARCHAR(20),
    candidate_name VARCHAR(255),
    candidate_office VARCHAR(10), -- H, S, P
    candidate_district VARCHAR(10),
    candidate_state VARCHAR(2),
    candidate_party VARCHAR(10),
    
    -- Payee information
    payee_name VARCHAR(255),
    payee_street VARCHAR(255),
    payee_city VARCHAR(100),
    payee_state VARCHAR(2),
    payee_zip VARCHAR(10),
    
    -- Election information
    election_type VARCHAR(10), -- P (Primary), G (General)
    election_cycle INTEGER,
    
    congress_member_id VARCHAR(50),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_indexp_committee 
        FOREIGN KEY (committee_id) REFERENCES campaign_committees(fec_committee_id),
    CONSTRAINT fk_indexp_member 
        FOREIGN KEY (congress_member_id) REFERENCES congress_members(id)
);

-- =================
-- MEMBER FINANCIAL PROFILES (Aggregated Data)
-- =================
CREATE TABLE IF NOT EXISTS member_financial_profiles (
    id SERIAL PRIMARY KEY,
    congress_member_id VARCHAR(50) UNIQUE NOT NULL,
    
    -- Contribution totals by cycle
    cycle_year INTEGER NOT NULL,
    total_contributions_received DECIMAL(15,2) DEFAULT 0,
    individual_contributions DECIMAL(15,2) DEFAULT 0,
    pac_contributions DECIMAL(15,2) DEFAULT 0,
    party_contributions DECIMAL(15,2) DEFAULT 0,
    
    -- Top contributing industries
    top_industry_1 VARCHAR(100),
    top_industry_1_amount DECIMAL(12,2),
    top_industry_2 VARCHAR(100),
    top_industry_2_amount DECIMAL(12,2),
    top_industry_3 VARCHAR(100),
    top_industry_3_amount DECIMAL(12,2),
    
    -- Geographic contribution analysis
    in_state_contributions DECIMAL(12,2) DEFAULT 0,
    out_of_state_contributions DECIMAL(12,2) DEFAULT 0,
    
    -- Lobbying influence
    lobbying_contacts_count INTEGER DEFAULT 0,
    top_lobbying_client VARCHAR(255),
    top_lobbying_issue VARCHAR(100),
    
    -- Independent expenditures
    supporting_expenditures DECIMAL(12,2) DEFAULT 0,
    opposing_expenditures DECIMAL(12,2) DEFAULT 0,
    
    -- Analysis timestamps
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    data_through_date DATE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_financial_member 
        FOREIGN KEY (congress_member_id) REFERENCES congress_members(id),
    UNIQUE(congress_member_id, cycle_year)
);

-- =================
-- INDUSTRY CLASSIFICATIONS
-- =================
CREATE TABLE IF NOT EXISTS industry_classifications (
    id SERIAL PRIMARY KEY,
    industry_code VARCHAR(20) UNIQUE NOT NULL,
    industry_name VARCHAR(255) NOT NULL,
    sector_name VARCHAR(100),
    sector_long_name VARCHAR(255),
    
    -- OpenSecrets categorization
    opensecrets_code VARCHAR(10),
    opensecrets_name VARCHAR(255),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =================
-- FINANCIAL INFLUENCE NETWORKS
-- =================
CREATE TABLE IF NOT EXISTS financial_influence_networks (
    id SERIAL PRIMARY KEY,
    member_id VARCHAR(50) NOT NULL,
    influencer_type VARCHAR(50), -- 'donor', 'lobbyist', 'pac', 'industry'
    influencer_id VARCHAR(100), -- Could reference various entities
    influencer_name VARCHAR(255) NOT NULL,
    
    -- Influence metrics
    total_amount DECIMAL(12,2) NOT NULL,
    interaction_count INTEGER DEFAULT 1,
    influence_score DECIMAL(8,4), -- Calculated influence ranking
    
    -- Time period
    cycle_year INTEGER NOT NULL,
    first_interaction_date DATE,
    last_interaction_date DATE,
    
    -- Network analysis
    centrality_score DECIMAL(8,4), -- Network centrality measure
    connection_strength DECIMAL(8,4), -- Relationship strength
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_influence_member 
        FOREIGN KEY (member_id) REFERENCES congress_members(id)
);

-- =================
-- INDEXES FOR PERFORMANCE
-- =================

-- Campaign Contributions indexes
CREATE INDEX IF NOT EXISTS idx_contributions_committee ON campaign_contributions(committee_id);
CREATE INDEX IF NOT EXISTS idx_contributions_member ON campaign_contributions(congress_member_id);
CREATE INDEX IF NOT EXISTS idx_contributions_date ON campaign_contributions(contribution_receipt_date);
CREATE INDEX IF NOT EXISTS idx_contributions_amount ON campaign_contributions(contribution_receipt_amount DESC);
CREATE INDEX IF NOT EXISTS idx_contributions_contributor ON campaign_contributions(contributor_name);

-- Campaign Expenditures indexes
CREATE INDEX IF NOT EXISTS idx_expenditures_committee ON campaign_expenditures(committee_id);
CREATE INDEX IF NOT EXISTS idx_expenditures_date ON campaign_expenditures(disbursement_date);
CREATE INDEX IF NOT EXISTS idx_expenditures_amount ON campaign_expenditures(disbursement_amount DESC);

-- Lobbying indexes
CREATE INDEX IF NOT EXISTS idx_lobbying_client ON lobbying_registrations(client_id);
CREATE INDEX IF NOT EXISTS idx_lobbying_year ON lobbying_registrations(filing_year);
CREATE INDEX IF NOT EXISTS idx_lobbying_amount ON lobbying_registrations(income_amount DESC);

-- Financial profiles indexes
CREATE INDEX IF NOT EXISTS idx_financial_member_cycle ON member_financial_profiles(congress_member_id, cycle_year);
CREATE INDEX IF NOT EXISTS idx_financial_total_contrib ON member_financial_profiles(total_contributions_received DESC);

-- Financial networks indexes
CREATE INDEX IF NOT EXISTS idx_influence_member ON financial_influence_networks(member_id);
CREATE INDEX IF NOT EXISTS idx_influence_type ON financial_influence_networks(influencer_type);
CREATE INDEX IF NOT EXISTS idx_influence_score ON financial_influence_networks(influence_score DESC);
CREATE INDEX IF NOT EXISTS idx_influence_amount ON financial_influence_networks(total_amount DESC);

-- =================
-- SAMPLE REFERENCE DATA
-- =================

-- Insert common industry classifications
INSERT INTO industry_classifications (industry_code, industry_name, sector_name, opensecrets_code, opensecrets_name) VALUES
('A01', 'Agriculture/Forestry/Fishing', 'Agriculture', 'A', 'Agribusiness'),
('B01', 'Mining/Oil/Gas', 'Energy', 'E', 'Energy & Natural Resources'),
('C01', 'Construction', 'Construction', 'K', 'Construction'),
('D01', 'Manufacturing', 'Labor', 'P', 'Labor'),
('F01', 'Finance/Insurance/Real Estate', 'Finance', 'F', 'Finance/Insurance/Real Estate'),
('H01', 'Health Care', 'Health', 'H', 'Health'),
('I01', 'Information Technology', 'Business', 'N', 'Communications/Electronics'),
('K01', 'Legal Services', 'Lawyers', 'W', 'Lawyers & Lobbyists'),
('L01', 'Defense/Aerospace', 'Defense', 'D', 'Defense'),
('M01', 'Transportation', 'Transportation', 'M', 'Transportation')
ON CONFLICT (industry_code) DO NOTHING;

-- =================
-- TRIGGERS FOR AUTOMATIC UPDATES
-- =================

-- Update member financial profiles when contributions are added
CREATE OR REPLACE FUNCTION update_member_financial_profile()
RETURNS TRIGGER AS $$
BEGIN
    -- Update or insert financial profile record
    INSERT INTO member_financial_profiles (
        congress_member_id, 
        cycle_year, 
        individual_contributions,
        last_updated
    )
    VALUES (
        NEW.congress_member_id,
        EXTRACT(YEAR FROM NEW.contribution_receipt_date),
        NEW.contribution_receipt_amount,
        CURRENT_TIMESTAMP
    )
    ON CONFLICT (congress_member_id, cycle_year) 
    DO UPDATE SET
        individual_contributions = member_financial_profiles.individual_contributions + NEW.contribution_receipt_amount,
        total_contributions_received = member_financial_profiles.total_contributions_received + NEW.contribution_receipt_amount,
        last_updated = CURRENT_TIMESTAMP;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_financial_profile
    AFTER INSERT ON campaign_contributions
    FOR EACH ROW
    WHEN (NEW.congress_member_id IS NOT NULL)
    EXECUTE FUNCTION update_member_financial_profile();

-- Update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_campaign_committees_updated_at 
    BEFORE UPDATE ON campaign_committees
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaign_contributions_updated_at 
    BEFORE UPDATE ON campaign_contributions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaign_expenditures_updated_at 
    BEFORE UPDATE ON campaign_expenditures
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lobbying_clients_updated_at 
    BEFORE UPDATE ON lobbying_clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lobbying_registrations_updated_at 
    BEFORE UPDATE ON lobbying_registrations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_member_financial_profiles_updated_at 
    BEFORE UPDATE ON member_financial_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Success message
SELECT 'Campaign finance and lobbying database schema created successfully!' as status;