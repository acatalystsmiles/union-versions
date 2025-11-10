-- 006_civic_engagement_schema.sql
-- Comprehensive civic engagement platform schema
-- Transforms from analysis tool to engagement platform

-- Drop existing tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS user_engagement_history CASCADE;
DROP TABLE IF EXISTS civic_action_recommendations CASCADE;
DROP TABLE IF EXISTS notification_subscriptions CASCADE;
DROP TABLE IF EXISTS representative_contacts CASCADE;
DROP TABLE IF EXISTS petition_signatures CASCADE;
DROP TABLE IF EXISTS campaign_updates CASCADE;
DROP TABLE IF EXISTS petitions CASCADE;
DROP TABLE IF EXISTS civic_campaigns CASCADE;
DROP TABLE IF EXISTS user_interests CASCADE;
DROP TABLE IF EXISTS notification_types CASCADE;
DROP TABLE IF EXISTS engagement_metrics CASCADE;

-- Create notification types table
CREATE TABLE IF NOT EXISTS notification_types (
    id SERIAL PRIMARY KEY,
    type_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    default_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert default notification types
INSERT INTO notification_types (type_name, description, default_enabled) VALUES
('bill_updates', 'Notifications for bill status changes', true),
('voting_alerts', 'Alerts for upcoming votes', true),
('campaign_milestones', 'Campaign progress notifications', true),
('petition_updates', 'Petition milestone notifications', true),
('representative_responses', 'Representative response notifications', true),
('civic_reminders', 'Civic action reminders', false)
ON CONFLICT (type_name) DO NOTHING;

-- Create user interests table for personalized recommendations
CREATE TABLE IF NOT EXISTS user_interests (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(100) NOT NULL, -- e.g., 'Healthcare', 'Education', 'Environment'
    subcategory VARCHAR(100), -- e.g., 'Climate Change', 'Public Schools'
    interest_level INTEGER DEFAULT 5 CHECK (interest_level >= 1 AND interest_level <= 10),
    keywords TEXT[], -- Array of keywords for matching
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, category, subcategory)
);

-- Create civic campaigns table for campaign creation and management
CREATE TABLE IF NOT EXISTS civic_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    campaign_type VARCHAR(50) NOT NULL CHECK (campaign_type IN ('petition', 'awareness', 'fundraising', 'advocacy')),
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('draft', 'active', 'completed', 'suspended')),
    target_signatures INTEGER,
    current_signatures INTEGER DEFAULT 0,
    target_date DATE,
    tags TEXT[], -- Array of tags for categorization
    related_bills TEXT[], -- Array of related bill IDs
    target_representatives TEXT[], -- Array of representative IDs being targeted
    media_urls TEXT[], -- Array of media URLs (images, videos)
    contact_info JSONB, -- Contact information for campaign organizers
    geographic_scope VARCHAR(50) DEFAULT 'national' CHECK (geographic_scope IN ('local', 'state', 'national')),
    target_states TEXT[], -- Array of state codes if applicable
    target_districts TEXT[], -- Array of district codes if applicable
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Create petitions table (subset of campaigns specifically for petitions)
CREATE TABLE IF NOT EXISTS petitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES civic_campaigns(id) ON DELETE CASCADE,
    petition_text TEXT NOT NULL,
    target_entity VARCHAR(255) NOT NULL, -- Who the petition is directed to
    target_entity_type VARCHAR(50) NOT NULL CHECK (target_entity_type IN ('representative', 'committee', 'agency', 'organization')),
    minimum_signatures INTEGER DEFAULT 100,
    verification_required BOOLEAN DEFAULT false,
    allow_anonymous BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create petition signatures table for user engagement tracking
CREATE TABLE IF NOT EXISTS petition_signatures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Allow anonymous signatures
    signature_name VARCHAR(255) NOT NULL, -- Display name for signature
    email VARCHAR(255), -- Optional for anonymous signatures
    zip_code VARCHAR(10), -- For geographic analysis
    comments TEXT, -- Optional user comments
    is_verified BOOLEAN DEFAULT false,
    verification_token VARCHAR(255),
    is_anonymous BOOLEAN DEFAULT false,
    signed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    verified_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(petition_id, user_id), -- Prevent duplicate signatures from same user
    UNIQUE(petition_id, email) -- Prevent duplicate signatures from same email
);

-- Create campaign updates table for tracking campaign progress
CREATE TABLE IF NOT EXISTS campaign_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES civic_campaigns(id) ON DELETE CASCADE,
    update_type VARCHAR(50) NOT NULL CHECK (update_type IN ('milestone', 'news', 'progress', 'urgent')),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    is_published BOOLEAN DEFAULT true,
    publish_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create representative contacts table for user-to-representative communication
CREATE TABLE IF NOT EXISTS representative_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    representative_id VARCHAR(50) NOT NULL, -- References congress_members.id
    contact_type VARCHAR(50) NOT NULL CHECK (contact_type IN ('email', 'phone', 'form', 'letter', 'meeting')),
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    contact_method_used VARCHAR(100), -- Specific method (e.g., official website, phone number)
    status VARCHAR(50) DEFAULT 'sent' CHECK (status IN ('draft', 'sent', 'delivered', 'responded', 'failed')),
    response_received BOOLEAN DEFAULT false,
    response_content TEXT,
    response_date TIMESTAMP WITH TIME ZONE,
    campaign_id UUID REFERENCES civic_campaigns(id), -- Optional link to campaign
    bill_id VARCHAR(100), -- Optional link to specific bill
    follow_up_needed BOOLEAN DEFAULT false,
    follow_up_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create notification subscriptions table
CREATE TABLE IF NOT EXISTS notification_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type_id INTEGER NOT NULL REFERENCES notification_types(id) ON DELETE CASCADE,
    entity_type VARCHAR(100), -- 'bill', 'member', 'campaign', 'keyword'
    entity_id VARCHAR(255), -- ID of the specific entity
    keywords TEXT[], -- Array of keywords to watch for
    is_active BOOLEAN DEFAULT true,
    delivery_method VARCHAR(50) DEFAULT 'email' CHECK (delivery_method IN ('email', 'sms', 'push', 'in_app')),
    frequency VARCHAR(50) DEFAULT 'immediate' CHECK (frequency IN ('immediate', 'daily', 'weekly')),
    last_notification_sent TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, notification_type_id, entity_type, entity_id)
);

-- Create civic action recommendations table
CREATE TABLE IF NOT EXISTS civic_action_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recommendation_type VARCHAR(100) NOT NULL CHECK (recommendation_type IN ('contact_rep', 'sign_petition', 'join_campaign', 'attend_event', 'vote_reminder')),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    action_url VARCHAR(500), -- URL for the recommended action
    priority INTEGER DEFAULT 5 CHECK (priority >= 1 AND priority <= 10),
    relevance_score DECIMAL(3,2) CHECK (relevance_score >= 0 AND relevance_score <= 1),
    related_entity_type VARCHAR(100), -- 'bill', 'member', 'campaign', 'issue'
    related_entity_id VARCHAR(255),
    expires_at TIMESTAMP WITH TIME ZONE,
    is_dismissed BOOLEAN DEFAULT false,
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create user engagement history table for tracking user actions
CREATE TABLE IF NOT EXISTS user_engagement_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action_type VARCHAR(100) NOT NULL, -- 'sign_petition', 'create_campaign', 'contact_rep', etc.
    entity_type VARCHAR(100), -- 'petition', 'campaign', 'bill', 'member'
    entity_id VARCHAR(255),
    metadata JSONB, -- Additional action-specific data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create engagement metrics table for analytics
CREATE TABLE IF NOT EXISTS engagement_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_type VARCHAR(100) NOT NULL, -- 'daily_signups', 'campaign_completion_rate', etc.
    metric_category VARCHAR(100) NOT NULL, -- 'user_growth', 'campaign_performance', etc.
    value DECIMAL(15,2) NOT NULL,
    metadata JSONB,
    date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(metric_type, date)
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_user_interests_user_id ON user_interests(user_id);
CREATE INDEX IF NOT EXISTS idx_user_interests_category ON user_interests(category);
CREATE INDEX IF NOT EXISTS idx_civic_campaigns_creator_id ON civic_campaigns(creator_id);
CREATE INDEX IF NOT EXISTS idx_civic_campaigns_status ON civic_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_civic_campaigns_type ON civic_campaigns(campaign_type);
CREATE INDEX IF NOT EXISTS idx_civic_campaigns_tags ON civic_campaigns USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_petition_signatures_petition_id ON petition_signatures(petition_id);
CREATE INDEX IF NOT EXISTS idx_petition_signatures_user_id ON petition_signatures(user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_updates_campaign_id ON campaign_updates(campaign_id);
CREATE INDEX IF NOT EXISTS idx_representative_contacts_user_id ON representative_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_representative_contacts_rep_id ON representative_contacts(representative_id);
CREATE INDEX IF NOT EXISTS idx_notification_subscriptions_user_id ON notification_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_subscriptions_entity ON notification_subscriptions(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_civic_recommendations_user_id ON civic_action_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_civic_recommendations_type ON civic_action_recommendations(recommendation_type);
CREATE INDEX IF NOT EXISTS idx_user_engagement_user_id ON user_engagement_history(user_id);
CREATE INDEX IF NOT EXISTS idx_user_engagement_action_type ON user_engagement_history(action_type);
CREATE INDEX IF NOT EXISTS idx_engagement_metrics_type ON engagement_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_engagement_metrics_date ON engagement_metrics(date);

-- Create triggers for automatically updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to tables with updated_at columns
DROP TRIGGER IF EXISTS update_user_interests_updated_at ON user_interests;
CREATE TRIGGER update_user_interests_updated_at BEFORE UPDATE ON user_interests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_civic_campaigns_updated_at ON civic_campaigns;
CREATE TRIGGER update_civic_campaigns_updated_at BEFORE UPDATE ON civic_campaigns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_representative_contacts_updated_at ON representative_contacts;
CREATE TRIGGER update_representative_contacts_updated_at BEFORE UPDATE ON representative_contacts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_notification_subscriptions_updated_at ON notification_subscriptions;
CREATE TRIGGER update_notification_subscriptions_updated_at BEFORE UPDATE ON notification_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_civic_recommendations_updated_at ON civic_action_recommendations;
CREATE TRIGGER update_civic_recommendations_updated_at BEFORE UPDATE ON civic_action_recommendations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to update campaign signature count
CREATE OR REPLACE FUNCTION update_campaign_signature_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE civic_campaigns 
        SET current_signatures = current_signatures + 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = (SELECT campaign_id FROM petitions WHERE id = NEW.petition_id);
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE civic_campaigns 
        SET current_signatures = GREATEST(current_signatures - 1, 0),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = (SELECT campaign_id FROM petitions WHERE id = OLD.petition_id);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

-- Apply signature count trigger
DROP TRIGGER IF EXISTS update_signature_count ON petition_signatures;
CREATE TRIGGER update_signature_count 
    AFTER INSERT OR DELETE ON petition_signatures 
    FOR EACH ROW EXECUTE FUNCTION update_campaign_signature_count();

-- Create function to log user engagement
CREATE OR REPLACE FUNCTION log_user_engagement()
RETURNS TRIGGER AS $$
BEGIN
    -- Log petition signature
    IF TG_TABLE_NAME = 'petition_signatures' AND TG_OP = 'INSERT' AND NEW.user_id IS NOT NULL THEN
        INSERT INTO user_engagement_history (user_id, action_type, entity_type, entity_id, metadata)
        VALUES (NEW.user_id, 'sign_petition', 'petition', NEW.petition_id::text, 
                jsonb_build_object('signature_id', NEW.id, 'is_anonymous', NEW.is_anonymous));
    END IF;
    
    -- Log campaign creation
    IF TG_TABLE_NAME = 'civic_campaigns' AND TG_OP = 'INSERT' THEN
        INSERT INTO user_engagement_history (user_id, action_type, entity_type, entity_id, metadata)
        VALUES (NEW.creator_id, 'create_campaign', 'campaign', NEW.id::text,
                jsonb_build_object('campaign_type', NEW.campaign_type, 'title', NEW.title));
    END IF;
    
    -- Log representative contact
    IF TG_TABLE_NAME = 'representative_contacts' AND TG_OP = 'INSERT' THEN
        INSERT INTO user_engagement_history (user_id, action_type, entity_type, entity_id, metadata)
        VALUES (NEW.user_id, 'contact_representative', 'member', NEW.representative_id,
                jsonb_build_object('contact_type', NEW.contact_type, 'subject', NEW.subject));
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Apply engagement logging triggers
DROP TRIGGER IF EXISTS log_petition_signature ON petition_signatures;
CREATE TRIGGER log_petition_signature AFTER INSERT ON petition_signatures FOR EACH ROW EXECUTE FUNCTION log_user_engagement();

DROP TRIGGER IF EXISTS log_campaign_creation ON civic_campaigns;
CREATE TRIGGER log_campaign_creation AFTER INSERT ON civic_campaigns FOR EACH ROW EXECUTE FUNCTION log_user_engagement();

DROP TRIGGER IF EXISTS log_representative_contact ON representative_contacts;
CREATE TRIGGER log_representative_contact AFTER INSERT ON representative_contacts FOR EACH ROW EXECUTE FUNCTION log_user_engagement();

-- Insert sample data for testing and demonstration
INSERT INTO user_interests (user_id, category, subcategory, interest_level, keywords) 
SELECT 
    (SELECT id FROM users ORDER BY created_at LIMIT 1),
    category,
    subcategory,
    interest_level,
    keywords
FROM (VALUES
    ('Healthcare', 'Medicare', 8, ARRAY['medicare', 'healthcare', 'insurance']),
    ('Environment', 'Climate Change', 9, ARRAY['climate', 'environment', 'carbon']),
    ('Education', 'Public Schools', 7, ARRAY['education', 'schools', 'teachers']),
    ('Economy', 'Tax Policy', 6, ARRAY['taxes', 'economy', 'budget']),
    ('Technology', 'Privacy Rights', 8, ARRAY['privacy', 'data', 'surveillance'])
) AS interests(category, subcategory, interest_level, keywords)
WHERE EXISTS (SELECT 1 FROM users);

-- Create sample campaigns and petitions
INSERT INTO civic_campaigns (creator_id, title, description, campaign_type, target_signatures, tags, geographic_scope)
SELECT 
    (SELECT id FROM users ORDER BY created_at LIMIT 1),
    title,
    description,
    campaign_type,
    target_signatures,
    tags,
    geographic_scope
FROM (VALUES
    ('Save Medicare Expansion', 'Petition to preserve and expand Medicare benefits for all Americans', 'petition', 10000, ARRAY['healthcare', 'medicare', 'seniors'], 'national'),
    ('Climate Action Now', 'Demand immediate action on climate change legislation', 'advocacy', 50000, ARRAY['climate', 'environment', 'green-new-deal'], 'national'),
    ('Fund Public Education', 'Increase federal funding for public schools and teacher salaries', 'petition', 25000, ARRAY['education', 'schools', 'teachers'], 'national')
) AS campaigns(title, description, campaign_type, target_signatures, tags, geographic_scope)
WHERE EXISTS (SELECT 1 FROM users);

-- Create petitions for the campaigns
INSERT INTO petitions (campaign_id, petition_text, target_entity, target_entity_type, minimum_signatures)
SELECT 
    c.id,
    CASE 
        WHEN c.title = 'Save Medicare Expansion' THEN 'We petition Congress to preserve and expand Medicare benefits, ensuring healthcare access for all Americans.'
        WHEN c.title = 'Climate Action Now' THEN 'We demand immediate legislative action to address climate change and transition to renewable energy.'
        WHEN c.title = 'Fund Public Education' THEN 'We petition for increased federal funding to support public schools and fair compensation for teachers.'
    END,
    CASE 
        WHEN c.title = 'Save Medicare Expansion' THEN 'U.S. House of Representatives'
        WHEN c.title = 'Climate Action Now' THEN 'U.S. Senate'
        WHEN c.title = 'Fund Public Education' THEN 'Department of Education'
    END,
    CASE 
        WHEN c.title = 'Save Medicare Expansion' THEN 'representative'
        WHEN c.title = 'Climate Action Now' THEN 'representative'
        WHEN c.title = 'Fund Public Education' THEN 'agency'
    END,
    CASE 
        WHEN c.title = 'Save Medicare Expansion' THEN 1000
        WHEN c.title = 'Climate Action Now' THEN 5000
        WHEN c.title = 'Fund Public Education' THEN 2500
    END
FROM civic_campaigns c
WHERE c.campaign_type = 'petition';

COMMENT ON TABLE civic_campaigns IS 'Main campaigns table for petition/advocacy campaign creation and management';
COMMENT ON TABLE petitions IS 'Specific petition details linked to campaigns';
COMMENT ON TABLE petition_signatures IS 'User signatures on petitions with engagement tracking';
COMMENT ON TABLE representative_contacts IS 'User-to-representative communication tracking';
COMMENT ON TABLE notification_subscriptions IS 'User notification preferences for bills, campaigns, and civic actions';
COMMENT ON TABLE civic_action_recommendations IS 'Personalized civic action recommendations based on user interests';
COMMENT ON TABLE user_engagement_history IS 'Complete history of user civic engagement actions';
COMMENT ON TABLE engagement_metrics IS 'Platform-wide engagement analytics and metrics';

-- Success message
SELECT 'Civic engagement schema created successfully! Platform transformed from analysis tool to engagement platform.' AS status;