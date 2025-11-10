-- ProPublica API Integration Schema Extensions
-- Add additional fields to support full ProPublica Congress API data

-- Add ProPublica-specific fields to congress_members table
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS propublica_id VARCHAR(50) UNIQUE;
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS suffix VARCHAR(20);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS gender VARCHAR(10);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS url VARCHAR(500);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS rss_url VARCHAR(500);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS votes_with_party_pct DECIMAL(5,2);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS votes_against_party_pct DECIMAL(5,2);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS fax VARCHAR(20);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS leadership_role VARCHAR(100);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS senate_class VARCHAR(10);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS state_rank VARCHAR(20);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS lis_id VARCHAR(50);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS ocd_id VARCHAR(100);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS crp_id VARCHAR(50);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS google_entity_id VARCHAR(100);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS govtrack_id VARCHAR(50);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS cspan_id VARCHAR(50);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS votesmart_id VARCHAR(50);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS ballotpedia_id VARCHAR(100);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS washington_post_id VARCHAR(50);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS icpsr_id VARCHAR(50);
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS api_source VARCHAR(50) DEFAULT 'propublica';
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS most_recent_vote_date DATE;
ALTER TABLE congress_members ADD COLUMN IF NOT EXISTS most_recent_vote_description TEXT;

-- Update the position column to be more specific for 3D positioning
COMMENT ON COLUMN congress_members.position IS 'Array of [x, y, z] coordinates for 3D visualization positioning';

-- Create table for ProPublica vote data
CREATE TABLE IF NOT EXISTS propublica_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    congress INTEGER NOT NULL,
    chamber chamber_type NOT NULL,
    session INTEGER NOT NULL,
    roll_call INTEGER NOT NULL,
    bill_id VARCHAR(50),
    bill_number VARCHAR(50),
    bill_title TEXT,
    question TEXT,
    description TEXT,
    vote_type VARCHAR(50),
    date DATE NOT NULL,
    time TIME,
    result VARCHAR(50),
    total_yes INTEGER DEFAULT 0,
    total_no INTEGER DEFAULT 0,
    total_not_voting INTEGER DEFAULT 0,
    total_present INTEGER DEFAULT 0,
    total_absent INTEGER DEFAULT 0,
    democratic_yes INTEGER DEFAULT 0,
    democratic_no INTEGER DEFAULT 0,
    democratic_not_voting INTEGER DEFAULT 0,
    democratic_majority_position VARCHAR(10),
    republican_yes INTEGER DEFAULT 0,
    republican_no INTEGER DEFAULT 0,
    republican_not_voting INTEGER DEFAULT 0,
    republican_majority_position VARCHAR(10),
    independent_yes INTEGER DEFAULT 0,
    independent_no INTEGER DEFAULT 0,
    independent_not_voting INTEGER DEFAULT 0,
    api_source VARCHAR(50) DEFAULT 'propublica',
    propublica_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(congress, chamber, session, roll_call)
);

-- Create table for individual member votes on specific measures
CREATE TABLE IF NOT EXISTS member_vote_positions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vote_id UUID REFERENCES propublica_votes(id) ON DELETE CASCADE,
    member_id VARCHAR(50) REFERENCES congress_members(id) ON DELETE CASCADE,
    member_name VARCHAR(255),
    member_party VARCHAR(20),
    member_state VARCHAR(2),
    position VARCHAR(20), -- 'Yes', 'No', 'Not Voting', 'Present'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(vote_id, member_id)
);

-- Create table for ProPublica bill data
CREATE TABLE IF NOT EXISTS propublica_bills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    congress INTEGER NOT NULL,
    bill_id VARCHAR(50) UNIQUE NOT NULL,
    bill_type VARCHAR(10) NOT NULL,
    number VARCHAR(20) NOT NULL,
    title TEXT,
    short_title VARCHAR(500),
    sponsor_id VARCHAR(50),
    sponsor_name VARCHAR(255),
    sponsor_title VARCHAR(50),
    sponsor_party VARCHAR(20),
    sponsor_state VARCHAR(2),
    introduced_date DATE,
    latest_major_action_date DATE,
    latest_major_action TEXT,
    house_passage DATE,
    senate_passage DATE,
    enacted DATE,
    vetoed DATE,
    primary_subject VARCHAR(255),
    summary TEXT,
    summary_short TEXT,
    committees JSONB DEFAULT '[]',
    api_source VARCHAR(50) DEFAULT 'propublica',
    propublica_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for ProPublica data
CREATE INDEX IF NOT EXISTS idx_congress_members_propublica_id ON congress_members(propublica_id);
CREATE INDEX IF NOT EXISTS idx_congress_members_api_source ON congress_members(api_source);
CREATE INDEX IF NOT EXISTS idx_propublica_votes_date ON propublica_votes(date DESC);
CREATE INDEX IF NOT EXISTS idx_propublica_votes_chamber ON propublica_votes(chamber);
CREATE INDEX IF NOT EXISTS idx_propublica_votes_congress ON propublica_votes(congress);
CREATE INDEX IF NOT EXISTS idx_member_vote_positions_member ON member_vote_positions(member_id);
CREATE INDEX IF NOT EXISTS idx_member_vote_positions_vote ON member_vote_positions(vote_id);
CREATE INDEX IF NOT EXISTS idx_propublica_bills_congress ON propublica_bills(congress);
CREATE INDEX IF NOT EXISTS idx_propublica_bills_introduced ON propublica_bills(introduced_date DESC);
CREATE INDEX IF NOT EXISTS idx_propublica_bills_sponsor ON propublica_bills(sponsor_id);

-- Create view for member statistics with ProPublica data
CREATE OR REPLACE VIEW member_statistics AS
SELECT 
    cm.id,
    cm.name,
    cm.party,
    cm.chamber,
    cm.state,
    cm.district,
    cm.total_votes,
    cm.missed_votes,
    cm.votes_with_party_pct,
    cm.votes_against_party_pct,
    cm.leadership_role,
    cm.seniority,
    CASE 
        WHEN cm.total_votes > 0 THEN ROUND((cm.missed_votes::DECIMAL / cm.total_votes * 100), 2)
        ELSE 0 
    END as missed_vote_percentage,
    COUNT(DISTINCT mvp.id) as tracked_votes,
    COUNT(DISTINCT pb.id) as sponsored_bills
FROM congress_members cm
LEFT JOIN member_vote_positions mvp ON cm.id = mvp.member_id
LEFT JOIN propublica_bills pb ON cm.propublica_id = pb.sponsor_id
WHERE cm.in_office = true
GROUP BY cm.id, cm.name, cm.party, cm.chamber, cm.state, cm.district, 
         cm.total_votes, cm.missed_votes, cm.votes_with_party_pct, 
         cm.votes_against_party_pct, cm.leadership_role, cm.seniority;

-- Add triggers for the new tables
CREATE TRIGGER update_propublica_votes_updated_at 
    BEFORE UPDATE ON propublica_votes 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_propublica_bills_updated_at 
    BEFORE UPDATE ON propublica_bills 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE propublica_votes IS 'Congressional votes from ProPublica API with full roll call data';
COMMENT ON TABLE member_vote_positions IS 'Individual member positions on specific votes';
COMMENT ON TABLE propublica_bills IS 'Congressional bills from ProPublica API with sponsor and status information';

COMMENT ON COLUMN congress_members.propublica_id IS 'ProPublica unique member identifier for API correlation';
COMMENT ON COLUMN congress_members.api_source IS 'Source of member data (propublica, manual, etc.)';
COMMENT ON COLUMN congress_members.votes_with_party_pct IS 'Percentage of votes cast with party majority';
COMMENT ON COLUMN congress_members.votes_against_party_pct IS 'Percentage of votes cast against party majority';