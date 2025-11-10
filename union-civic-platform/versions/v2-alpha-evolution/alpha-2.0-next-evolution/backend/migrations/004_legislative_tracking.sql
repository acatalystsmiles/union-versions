-- Migration: Add Legislative Tracking Tables
-- This migration adds support for bill tracking, legislative analysis, and sponsor networks

-- Table for tracking congressional bills
CREATE TABLE IF NOT EXISTS tracked_bills (
    id SERIAL PRIMARY KEY,
    bill_id VARCHAR(50) UNIQUE NOT NULL,
    congress VARCHAR(10) NOT NULL,
    bill_slug VARCHAR(100),
    bill_type VARCHAR(10) NOT NULL, -- hr, s, hjres, sjres
    number INTEGER NOT NULL,
    title TEXT NOT NULL,
    
    -- Sponsor information
    sponsor_id VARCHAR(50),
    sponsor_name VARCHAR(200),
    sponsor_party VARCHAR(50),
    sponsor_state VARCHAR(5),
    
    -- Bill dates and status
    introduced_date DATE,
    committees JSONB, -- Array of committees handling the bill
    latest_action TEXT,
    latest_action_date DATE,
    house_passage_date DATE,
    senate_passage_date DATE,
    enacted_date DATE,
    
    -- Additional metadata
    summary TEXT,
    subject VARCHAR(100),
    policy_area VARCHAR(100),
    
    -- Tracking metadata
    track_count INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table for user-specific bill tracking
CREATE TABLE IF NOT EXISTS user_tracked_bills (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    bill_id VARCHAR(50) NOT NULL,
    
    -- User tracking preferences
    notify_updates BOOLEAN DEFAULT TRUE,
    priority_level INTEGER DEFAULT 1 CHECK (priority_level >= 1 AND priority_level <= 5),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, bill_id)
);

-- Table for bill status updates and timeline
CREATE TABLE IF NOT EXISTS bill_status_updates (
    id SERIAL PRIMARY KEY,
    bill_id VARCHAR(50) REFERENCES tracked_bills(bill_id) ON DELETE CASCADE,
    
    update_date DATE NOT NULL,
    action_description TEXT NOT NULL,
    chamber VARCHAR(20), -- House, Senate, or null for joint actions
    result VARCHAR(50), -- passed, failed, amended, etc.
    vote_details JSONB, -- vote counts and details if available
    details TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table for co-sponsorship tracking (for network analysis)
CREATE TABLE IF NOT EXISTS bill_cosponsors (
    id SERIAL PRIMARY KEY,
    bill_id VARCHAR(50) REFERENCES tracked_bills(bill_id) ON DELETE CASCADE,
    member_id VARCHAR(50) NOT NULL,
    member_name VARCHAR(200),
    member_party VARCHAR(50),
    member_state VARCHAR(5),
    date_cosponsored DATE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(bill_id, member_id)
);

-- Table for bill-to-bill relationships (similar bills, companion bills, etc.)
CREATE TABLE IF NOT EXISTS bill_relationships (
    id SERIAL PRIMARY KEY,
    bill_id_a VARCHAR(50) REFERENCES tracked_bills(bill_id) ON DELETE CASCADE,
    bill_id_b VARCHAR(50) REFERENCES tracked_bills(bill_id) ON DELETE CASCADE,
    relationship_type VARCHAR(50) NOT NULL, -- companion, similar, superseded, etc.
    similarity_score DECIMAL(3,2), -- 0.00 to 1.00 for similar bills
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CHECK (bill_id_a != bill_id_b)
);

-- Table for committee information (enhanced from existing schema)
CREATE TABLE IF NOT EXISTS committees_enhanced (
    id SERIAL PRIMARY KEY,
    committee_code VARCHAR(20) UNIQUE NOT NULL,
    chamber VARCHAR(20) NOT NULL, -- House, Senate, Joint
    committee_name VARCHAR(200) NOT NULL,
    parent_committee_code VARCHAR(20), -- for subcommittees
    jurisdiction TEXT,
    
    -- Committee leadership
    chair_member_id VARCHAR(50),
    ranking_member_id VARCHAR(50),
    
    -- Metadata
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_tracked_bills_bill_id ON tracked_bills(bill_id);
CREATE INDEX IF NOT EXISTS idx_tracked_bills_introduced_date ON tracked_bills(introduced_date);
CREATE INDEX IF NOT EXISTS idx_tracked_bills_sponsor_party ON tracked_bills(sponsor_party);
CREATE INDEX IF NOT EXISTS idx_tracked_bills_latest_action_date ON tracked_bills(latest_action_date);

CREATE INDEX IF NOT EXISTS idx_user_tracked_bills_user_id ON user_tracked_bills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tracked_bills_bill_id ON user_tracked_bills(bill_id);

CREATE INDEX IF NOT EXISTS idx_bill_status_updates_bill_id ON bill_status_updates(bill_id);
CREATE INDEX IF NOT EXISTS idx_bill_status_updates_date ON bill_status_updates(update_date);

CREATE INDEX IF NOT EXISTS idx_bill_cosponsors_bill_id ON bill_cosponsors(bill_id);
CREATE INDEX IF NOT EXISTS idx_bill_cosponsors_member_id ON bill_cosponsors(member_id);

CREATE INDEX IF NOT EXISTS idx_bill_relationships_bill_a ON bill_relationships(bill_id_a);
CREATE INDEX IF NOT EXISTS idx_bill_relationships_bill_b ON bill_relationships(bill_id_b);

-- Create stored procedures for common operations
CREATE OR REPLACE FUNCTION update_bill_tracking_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE tracked_bills 
        SET track_count = track_count + 1 
        WHERE bill_id = NEW.bill_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE tracked_bills 
        SET track_count = GREATEST(track_count - 1, 0)
        WHERE bill_id = OLD.bill_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_update_bill_tracking_count ON user_tracked_bills;
CREATE TRIGGER trigger_update_bill_tracking_count
    AFTER INSERT OR DELETE ON user_tracked_bills
    FOR EACH ROW EXECUTE FUNCTION update_bill_tracking_count();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply timestamp trigger to relevant tables
DROP TRIGGER IF EXISTS update_tracked_bills_modtime ON tracked_bills;
CREATE TRIGGER update_tracked_bills_modtime
    BEFORE UPDATE ON tracked_bills
    FOR EACH ROW EXECUTE FUNCTION update_modified_column();

DROP TRIGGER IF EXISTS update_committees_enhanced_modtime ON committees_enhanced;
CREATE TRIGGER update_committees_enhanced_modtime
    BEFORE UPDATE ON committees_enhanced
    FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- Insert sample committee data
INSERT INTO committees_enhanced (committee_code, chamber, committee_name, jurisdiction) VALUES
    ('HSJU', 'House', 'Committee on the Judiciary', 'Constitutional law, civil rights, immigration'),
    ('HSIF', 'House', 'Committee on Energy and Commerce', 'Energy, healthcare, telecommunications, consumer protection'),
    ('HSWM', 'House', 'Committee on Ways and Means', 'Taxation, trade, Social Security, unemployment insurance'),
    ('SSJU', 'Senate', 'Committee on the Judiciary', 'Constitutional law, federal courts, civil rights'),
    ('SSHR', 'Senate', 'Committee on Health, Education, Labor and Pensions', 'Health, education, labor policy'),
    ('SSFN', 'Senate', 'Committee on Finance', 'Taxation, trade, healthcare financing, Social Security')
ON CONFLICT (committee_code) DO NOTHING;

-- Insert sample tracked bills (for testing)
INSERT INTO tracked_bills (
    bill_id, congress, bill_type, number, title, sponsor_name, sponsor_party, sponsor_state,
    introduced_date, committees, latest_action, latest_action_date, summary
) VALUES
    ('hr1234', '118', 'hr', 1234, 'Healthcare Reform Enhancement Act of 2024', 
     'Rep. Healthcare Advocate', 'Democratic', 'CA',
     '2024-01-15', '["Committee on Energy and Commerce", "Committee on Ways and Means"]',
     'Referred to Committee on Energy and Commerce', '2024-01-16',
     'A bill to improve healthcare access and reduce costs through comprehensive reforms.'),
     
    ('s5678', '118', 's', 5678, 'Infrastructure Investment and Jobs Enhancement Act',
     'Sen. Infrastructure Leader', 'Republican', 'TX', 
     '2024-02-01', '["Committee on Environment and Public Works", "Committee on Finance"]',
     'Committee consideration scheduled', '2024-02-15',
     'A bill to enhance infrastructure investment and create jobs through targeted federal spending.'),
     
    ('hr9999', '118', 'hr', 9999, 'Climate Action and Innovation Act',
     'Rep. Green Future', 'Democratic', 'WA',
     '2024-03-01', '["Committee on Energy and Commerce", "Committee on Science, Space, and Technology"]',
     'Markup session completed', '2024-03-20',
     'A bill to address climate change through innovative technologies and clean energy investments.')
ON CONFLICT (bill_id) DO NOTHING;