-- ========================================
-- 008_phase4_component_integration.sql
-- Phase 4 Cross-Component Integration Schema
-- Connects Campaign Finance, Civic Engagement, and Social Media Sentiment
-- ========================================

-- Enable UUID extension for compatibility
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- 1. CAMPAIGN FINANCE ↔ SOCIAL MEDIA SENTIMENT INTEGRATION
-- ========================================

-- Add cross-reference columns to existing tables
ALTER TABLE representative_mentions 
ADD COLUMN IF NOT EXISTS campaign_finance_influence_id INTEGER REFERENCES financial_influence_networks(id),
ADD COLUMN IF NOT EXISTS financial_context_detected BOOLEAN DEFAULT false;

ALTER TABLE social_media_posts
ADD COLUMN IF NOT EXISTS related_campaign_committee_id VARCHAR(20) REFERENCES campaign_committees(fec_committee_id),
ADD COLUMN IF NOT EXISTS related_pac_mention BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS financial_context JSONB;

-- Campaign Finance - Sentiment Correlation Analysis
CREATE TABLE IF NOT EXISTS campaign_finance_sentiment_correlation (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    representative_id VARCHAR(50) NOT NULL REFERENCES congress_members(id),
    committee_id VARCHAR(20) REFERENCES campaign_committees(fec_committee_id),
    influence_network_id INTEGER REFERENCES financial_influence_networks(id),
    sentiment_post_id UUID REFERENCES social_media_posts(id),
    
    -- Correlation metrics
    correlation_strength DECIMAL(5,4) CHECK (correlation_strength >= -1 AND correlation_strength <= 1),
    correlation_type VARCHAR(50) CHECK (correlation_type IN ('positive', 'negative', 'neutral', 'inverse')),
    confidence_level DECIMAL(3,2) CHECK (confidence_level >= 0 AND confidence_level <= 1),
    
    -- Time analysis
    time_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    time_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    lag_hours INTEGER DEFAULT 0, -- Hours between financial event and sentiment change
    
    -- Context
    correlation_context TEXT, -- Description of what caused correlation
    financial_event_type VARCHAR(100), -- 'major_donation', 'lobbying_payment', 'pac_endorsement'
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 2. CIVIC ENGAGEMENT ↔ CAMPAIGN FINANCE INTEGRATION
-- ========================================

-- Add cross-reference columns to civic engagement tables
ALTER TABLE civic_campaigns
ADD COLUMN IF NOT EXISTS related_campaign_committee_id VARCHAR(20) REFERENCES campaign_committees(fec_committee_id),
ADD COLUMN IF NOT EXISTS funding_transparency_focus BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS targeted_financial_interests TEXT[],
ADD COLUMN IF NOT EXISTS financial_reform_goals JSONB;

ALTER TABLE representative_contacts
ADD COLUMN IF NOT EXISTS related_contribution_concern BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS financial_transparency_request BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS lobbying_influence_concern BOOLEAN DEFAULT false;

-- Civic Campaign Finance Transparency Tracking
CREATE TABLE IF NOT EXISTS civic_campaign_finance_tracking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    civic_campaign_id UUID NOT NULL REFERENCES civic_campaigns(id) ON DELETE CASCADE,
    
    -- Target financial entities
    target_committee_id VARCHAR(20) REFERENCES campaign_committees(fec_committee_id),
    target_contributor_name VARCHAR(255),
    target_lobbying_firm VARCHAR(255),
    opposition_contributor_name VARCHAR(255),
    
    -- Campaign goals
    financial_transparency_goal TEXT,
    target_disclosure_amount DECIMAL(15,2),
    transparency_disclosure_level INTEGER CHECK (transparency_disclosure_level >= 1 AND transparency_disclosure_level <= 5),
    
    -- Progress tracking
    representatives_contacted INTEGER DEFAULT 0,
    transparency_responses_received INTEGER DEFAULT 0,
    financial_disclosures_obtained INTEGER DEFAULT 0,
    media_coverage_generated INTEGER DEFAULT 0,
    
    -- Success metrics
    goal_achievement_percentage DECIMAL(5,2) DEFAULT 0,
    public_awareness_increase DECIMAL(5,2) DEFAULT 0,
    policy_change_triggered BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 3. CIVIC ENGAGEMENT ↔ SOCIAL MEDIA SENTIMENT INTEGRATION
-- ========================================

-- Add social media tracking to civic campaigns
ALTER TABLE civic_campaigns
ADD COLUMN IF NOT EXISTS social_media_hashtags TEXT[],
ADD COLUMN IF NOT EXISTS sentiment_tracking_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS viral_content_threshold INTEGER DEFAULT 1000,
ADD COLUMN IF NOT EXISTS target_social_sentiment DECIMAL(3,2) DEFAULT 0.2;

-- Link representative mentions to civic campaigns
ALTER TABLE representative_mentions
ADD COLUMN IF NOT EXISTS related_civic_campaign_id UUID REFERENCES civic_campaigns(id),
ADD COLUMN IF NOT EXISTS petition_context_id UUID REFERENCES petitions(id),
ADD COLUMN IF NOT EXISTS civic_action_triggered BOOLEAN DEFAULT false;

-- Civic Campaign Social Media Performance Tracking
CREATE TABLE IF NOT EXISTS civic_campaign_social_tracking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    civic_campaign_id UUID NOT NULL REFERENCES civic_campaigns(id) ON DELETE CASCADE,
    social_media_post_id UUID NOT NULL REFERENCES social_media_posts(id) ON DELETE CASCADE,
    
    -- Engagement contribution metrics
    engagement_contribution DECIMAL(5,4) DEFAULT 0, -- How much this post contributed to campaign
    sentiment_impact DECIMAL(3,2) DEFAULT 0, -- Sentiment impact score (-1 to 1)
    reach_multiplier DECIMAL(5,2) DEFAULT 1.0, -- Viral reach multiplier
    signature_conversions INTEGER DEFAULT 0, -- Signatures generated from this post
    
    -- Content analysis
    message_alignment_score DECIMAL(3,2) DEFAULT 0, -- How well post aligns with campaign message
    hashtag_performance JSONB, -- Performance of campaign hashtags in this post
    influencer_amplification BOOLEAN DEFAULT false,
    
    -- Time tracking
    time_to_engagement INTERVAL, -- Time from post to first engagement
    peak_engagement_time TIMESTAMP WITH TIME ZONE,
    engagement_duration INTERVAL,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 4. THREE-WAY INTEGRATION: PUBLIC INFLUENCE ANALYSIS
-- ========================================

-- Comprehensive Public Influence Correlation Matrix
CREATE TABLE IF NOT EXISTS public_influence_correlation_matrix (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    representative_id VARCHAR(50) NOT NULL REFERENCES congress_members(id),
    analysis_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    analysis_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Financial influence metrics
    campaign_finance_influence_score DECIMAL(8,4) DEFAULT 0,
    top_financial_influencer VARCHAR(255),
    financial_influence_amount DECIMAL(15,2) DEFAULT 0,
    lobbying_pressure_score DECIMAL(5,2) DEFAULT 0,
    pac_support_level DECIMAL(5,2) DEFAULT 0,
    
    -- Social sentiment metrics
    social_sentiment_score DECIMAL(3,2) DEFAULT 0,
    social_mention_volume INTEGER DEFAULT 0,
    viral_content_count INTEGER DEFAULT 0,
    controversy_level DECIMAL(5,2) DEFAULT 0,
    public_approval_trend VARCHAR(20) CHECK (public_approval_trend IN ('improving', 'stable', 'declining')),
    
    -- Civic engagement metrics
    civic_campaigns_targeting INTEGER DEFAULT 0,
    representative_contacts_received INTEGER DEFAULT 0,
    petition_signatures_related INTEGER DEFAULT 0,
    transparency_requests INTEGER DEFAULT 0,
    accountability_demands INTEGER DEFAULT 0,
    
    -- Cross-correlations (-1 to 1)
    finance_sentiment_correlation DECIMAL(5,4) DEFAULT 0,
    finance_civic_correlation DECIMAL(5,4) DEFAULT 0,
    sentiment_civic_correlation DECIMAL(5,4) DEFAULT 0,
    
    -- Overall influence metrics (0 to 10 scale)
    public_pressure_index DECIMAL(8,4) DEFAULT 0,
    transparency_demand_level INTEGER DEFAULT 1 CHECK (transparency_demand_level >= 1 AND transparency_demand_level <= 10),
    accountability_score DECIMAL(5,4) DEFAULT 0,
    democratic_health_contribution DECIMAL(5,4) DEFAULT 0,
    
    -- Predictive metrics
    re_election_risk_factor DECIMAL(5,4) DEFAULT 0,
    policy_change_pressure DECIMAL(5,4) DEFAULT 0,
    media_attention_likelihood DECIMAL(5,4) DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(representative_id, analysis_period_start, analysis_period_end)
);

-- Cross-Component Political Events Tracking
CREATE TABLE IF NOT EXISTS political_influence_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(100) NOT NULL CHECK (event_type IN 
        ('major_donation', 'viral_controversy', 'campaign_launch', 'lobbying_surge', 'petition_milestone', 
         'transparency_revelation', 'public_pressure_campaign', 'financial_scandal', 'civic_victory')),
    representative_id VARCHAR(50) REFERENCES congress_members(id),
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    event_severity VARCHAR(20) DEFAULT 'medium' CHECK (event_severity IN ('low', 'medium', 'high', 'critical')),
    
    -- Component references (nullable - not all events touch all components)
    campaign_finance_event_id INTEGER,
    social_media_event_id UUID REFERENCES social_media_posts(id),
    civic_engagement_event_id UUID REFERENCES civic_campaigns(id),
    
    -- Impact measurements
    social_sentiment_change DECIMAL(3,2) DEFAULT 0,
    civic_engagement_change INTEGER DEFAULT 0,
    financial_transparency_impact DECIMAL(5,4) DEFAULT 0,
    media_coverage_generated BOOLEAN DEFAULT false,
    policy_response_triggered BOOLEAN DEFAULT false,
    
    -- Metadata and context
    impact_description TEXT,
    related_bill_id VARCHAR(100),
    related_vote_id VARCHAR(100),
    media_coverage_urls TEXT[],
    public_response_summary TEXT,
    
    -- Follow-up tracking
    follow_up_required BOOLEAN DEFAULT false,
    resolution_status VARCHAR(50) DEFAULT 'ongoing' CHECK (resolution_status IN ('ongoing', 'resolved', 'escalated', 'dismissed')),
    long_term_impact_score DECIMAL(5,4),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 5. ENHANCED REPRESENTATIVE INTEGRATION PROFILES
-- ========================================

-- Comprehensive Representative Integration Profiles
CREATE TABLE IF NOT EXISTS representative_integrated_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    representative_id VARCHAR(50) UNIQUE NOT NULL REFERENCES congress_members(id),
    profile_version INTEGER DEFAULT 1,
    
    -- Campaign finance summary
    latest_financial_profile_id INTEGER REFERENCES member_financial_profiles(id),
    transparency_grade VARCHAR(2) DEFAULT 'C', -- A+ to F rating
    financial_complexity_score DECIMAL(5,2) DEFAULT 0,
    top_donor_influence_score DECIMAL(8,4) DEFAULT 0,
    lobbying_susceptibility_index DECIMAL(5,2) DEFAULT 0,
    
    -- Social media presence and sentiment
    social_media_influence_score DECIMAL(8,4) DEFAULT 0,
    average_sentiment DECIMAL(3,2) DEFAULT 0,
    controversy_level DECIMAL(5,2) DEFAULT 0,
    viral_content_count INTEGER DEFAULT 0,
    public_engagement_rate DECIMAL(5,4) DEFAULT 0,
    sentiment_volatility DECIMAL(5,2) DEFAULT 0,
    
    -- Civic engagement responsiveness
    contact_response_rate DECIMAL(5,4) DEFAULT 0,
    campaign_engagement_score DECIMAL(8,4) DEFAULT 0,
    public_accountability_rating DECIMAL(3,2) DEFAULT 0,
    transparency_compliance_score DECIMAL(5,4) DEFAULT 0,
    constituent_service_rating DECIMAL(3,2) DEFAULT 0,
    
    -- Integration-specific metrics
    constituent_pressure_index DECIMAL(8,4) DEFAULT 0, -- Combined social + civic pressure
    financial_transparency_demand DECIMAL(5,2) DEFAULT 0, -- Civic campaigns for transparency
    social_financial_contradiction_score DECIMAL(5,2) DEFAULT 0, -- Conflicts between positions and funding
    public_private_alignment_score DECIMAL(5,4) DEFAULT 0, -- How well public positions align with funding
    
    -- Democratic health contributions
    democratic_participation_facilitation DECIMAL(5,4) DEFAULT 0,
    government_transparency_advancement DECIMAL(5,4) DEFAULT 0,
    civic_education_contribution DECIMAL(5,4) DEFAULT 0,
    public_trust_impact DECIMAL(5,4) DEFAULT 0,
    
    -- Predictive analytics
    re_election_vulnerability DECIMAL(5,4) DEFAULT 0,
    policy_influence_prediction DECIMAL(5,4) DEFAULT 0,
    scandal_risk_assessment DECIMAL(5,4) DEFAULT 0,
    public_pressure_responsiveness DECIMAL(5,4) DEFAULT 0,
    
    last_calculated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 6. CROSS-COMPONENT ANALYTICS AND REPORTING
-- ========================================

-- Integrated Trending Topics Analysis
CREATE TABLE IF NOT EXISTS integrated_trending_analysis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    topic_name VARCHAR(255) NOT NULL,
    topic_category VARCHAR(100), -- 'healthcare', 'environment', 'economy', etc.
    analysis_date DATE NOT NULL,
    
    -- Social media metrics
    social_mention_count INTEGER DEFAULT 0,
    average_social_sentiment DECIMAL(3,2) DEFAULT 0,
    viral_threshold_exceeded BOOLEAN DEFAULT false,
    trending_hashtags TEXT[],
    influencer_engagement_count INTEGER DEFAULT 0,
    
    -- Civic engagement metrics
    related_campaigns_count INTEGER DEFAULT 0,
    petition_signatures_generated INTEGER DEFAULT 0,
    representative_contacts_generated INTEGER DEFAULT 0,
    civic_action_conversion_rate DECIMAL(5,4) DEFAULT 0,
    
    -- Campaign finance context
    related_lobbying_spending DECIMAL(15,2) DEFAULT 0,
    influenced_representatives_count INTEGER DEFAULT 0,
    financial_interest_conflicts TEXT[],
    pac_involvement_level VARCHAR(20) DEFAULT 'none' CHECK (pac_involvement_level IN ('none', 'low', 'medium', 'high')),
    
    -- Cross-component correlations
    social_civic_correlation DECIMAL(5,4) DEFAULT 0,
    social_finance_correlation DECIMAL(5,4) DEFAULT 0,
    civic_finance_correlation DECIMAL(5,4) DEFAULT 0,
    
    -- Predictive analytics
    momentum_score DECIMAL(5,2) DEFAULT 0,
    public_action_probability DECIMAL(3,2) DEFAULT 0,
    policy_change_likelihood DECIMAL(3,2) DEFAULT 0,
    media_attention_prediction DECIMAL(3,2) DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(topic_name, analysis_date)
);

-- Public Accountability System Metrics
CREATE TABLE IF NOT EXISTS public_accountability_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_date DATE NOT NULL UNIQUE,
    
    -- System-wide transparency metrics
    total_transparency_requests INTEGER DEFAULT 0,
    transparency_requests_fulfilled INTEGER DEFAULT 0,
    financial_disclosure_completeness_rate DECIMAL(5,4) DEFAULT 0,
    average_response_time_hours DECIMAL(8,2) DEFAULT 0,
    
    -- Democratic health indicators
    social_sentiment_democratic_health_score DECIMAL(5,2) DEFAULT 0,
    civic_engagement_participation_rate DECIMAL(5,4) DEFAULT 0,
    public_trust_index DECIMAL(5,2) DEFAULT 0,
    government_accessibility_score DECIMAL(5,2) DEFAULT 0,
    
    -- Cross-component effectiveness metrics
    money_sentiment_correlation DECIMAL(5,4) DEFAULT 0, -- Financial influence vs public sentiment
    civic_action_effectiveness_rate DECIMAL(5,4) DEFAULT 0, -- Success rate of civic campaigns
    social_pressure_response_rate DECIMAL(5,4) DEFAULT 0, -- Response rate to social pressure
    transparency_campaign_success_rate DECIMAL(5,4) DEFAULT 0,
    
    -- Public engagement quality
    informed_participation_index DECIMAL(5,4) DEFAULT 0,
    constructive_discourse_percentage DECIMAL(5,2) DEFAULT 0,
    fact_based_discussion_rate DECIMAL(5,4) DEFAULT 0,
    cross_party_collaboration_index DECIMAL(5,4) DEFAULT 0,
    
    -- System integrity measures
    disinformation_detection_rate DECIMAL(5,4) DEFAULT 0,
    astroturfing_identification_percentage DECIMAL(5,2) DEFAULT 0,
    authentic_grassroots_engagement_rate DECIMAL(5,4) DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 7. INDEXES FOR PERFORMANCE OPTIMIZATION
-- ========================================

-- Campaign Finance - Sentiment Correlation indexes
CREATE INDEX IF NOT EXISTS idx_cf_sentiment_corr_rep ON campaign_finance_sentiment_correlation(representative_id);
CREATE INDEX IF NOT EXISTS idx_cf_sentiment_corr_period ON campaign_finance_sentiment_correlation(time_period_start, time_period_end);
CREATE INDEX IF NOT EXISTS idx_cf_sentiment_corr_strength ON campaign_finance_sentiment_correlation(correlation_strength DESC);

-- Civic Campaign Finance Tracking indexes
CREATE INDEX IF NOT EXISTS idx_civic_cf_tracking_campaign ON civic_campaign_finance_tracking(civic_campaign_id);
CREATE INDEX IF NOT EXISTS idx_civic_cf_tracking_committee ON civic_campaign_finance_tracking(target_committee_id);
CREATE INDEX IF NOT EXISTS idx_civic_cf_tracking_achievement ON civic_campaign_finance_tracking(goal_achievement_percentage DESC);

-- Civic Campaign Social Tracking indexes
CREATE INDEX IF NOT EXISTS idx_civic_social_tracking_campaign ON civic_campaign_social_tracking(civic_campaign_id);
CREATE INDEX IF NOT EXISTS idx_civic_social_tracking_post ON civic_campaign_social_tracking(social_media_post_id);
CREATE INDEX IF NOT EXISTS idx_civic_social_tracking_impact ON civic_campaign_social_tracking(sentiment_impact DESC);

-- Public Influence Matrix indexes
CREATE INDEX IF NOT EXISTS idx_influence_matrix_rep ON public_influence_correlation_matrix(representative_id);
CREATE INDEX IF NOT EXISTS idx_influence_matrix_period ON public_influence_correlation_matrix(analysis_period_start, analysis_period_end);
CREATE INDEX IF NOT EXISTS idx_influence_matrix_pressure ON public_influence_correlation_matrix(public_pressure_index DESC);

-- Political Events indexes
CREATE INDEX IF NOT EXISTS idx_political_events_rep ON political_influence_events(representative_id);
CREATE INDEX IF NOT EXISTS idx_political_events_date ON political_influence_events(event_date DESC);
CREATE INDEX IF NOT EXISTS idx_political_events_type ON political_influence_events(event_type);
CREATE INDEX IF NOT EXISTS idx_political_events_severity ON political_influence_events(event_severity);

-- Representative Integrated Profiles indexes
CREATE INDEX IF NOT EXISTS idx_rep_profiles_transparency ON representative_integrated_profiles(transparency_grade);
CREATE INDEX IF NOT EXISTS idx_rep_profiles_pressure ON representative_integrated_profiles(constituent_pressure_index DESC);
CREATE INDEX IF NOT EXISTS idx_rep_profiles_accountability ON representative_integrated_profiles(public_accountability_rating DESC);

-- Trending Analysis indexes
CREATE INDEX IF NOT EXISTS idx_trending_analysis_date ON integrated_trending_analysis(analysis_date DESC);
CREATE INDEX IF NOT EXISTS idx_trending_analysis_category ON integrated_trending_analysis(topic_category);
CREATE INDEX IF NOT EXISTS idx_trending_analysis_momentum ON integrated_trending_analysis(momentum_score DESC);

-- Accountability Metrics indexes
CREATE INDEX IF NOT EXISTS idx_accountability_metrics_date ON public_accountability_metrics(metric_date DESC);

-- ========================================
-- 8. VIEWS FOR COMMON INTEGRATION QUERIES
-- ========================================

-- Comprehensive Representative Dashboard View
CREATE OR REPLACE VIEW representative_dashboard_integrated AS
SELECT 
    cm.id as representative_id,
    cm.name,
    cm.party,
    cm.state,
    cm.chamber,
    
    -- Financial metrics
    rip.transparency_grade,
    rip.financial_complexity_score,
    rip.top_donor_influence_score,
    
    -- Social sentiment metrics
    rip.average_sentiment,
    rip.social_media_influence_score,
    rip.controversy_level,
    
    -- Civic engagement metrics
    rip.contact_response_rate,
    rip.public_accountability_rating,
    rip.constituent_pressure_index,
    
    -- Integration metrics
    rip.social_financial_contradiction_score,
    rip.democratic_participation_facilitation,
    rip.public_trust_impact,
    
    -- Recent activity counts
    COALESCE(recent_mentions.mention_count, 0) as recent_social_mentions,
    COALESCE(recent_campaigns.campaign_count, 0) as recent_civic_campaigns,
    COALESCE(recent_contacts.contact_count, 0) as recent_contacts,
    
    rip.last_calculated,
    rip.updated_at

FROM congress_members cm
LEFT JOIN representative_integrated_profiles rip ON cm.id = rip.representative_id
LEFT JOIN (
    SELECT representative_id, COUNT(*) as mention_count
    FROM representative_mentions
    WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
    GROUP BY representative_id
) recent_mentions ON cm.id = recent_mentions.representative_id
LEFT JOIN (
    SELECT cc.targeted_representative_id, COUNT(*) as campaign_count
    FROM civic_campaigns cc
    WHERE cc.created_at >= CURRENT_DATE - INTERVAL '30 days'
    GROUP BY cc.targeted_representative_id
) recent_campaigns ON cm.id = recent_campaigns.targeted_representative_id
LEFT JOIN (
    SELECT representative_id, COUNT(*) as contact_count
    FROM representative_contacts
    WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
    GROUP BY representative_id
) recent_contacts ON cm.id = recent_contacts.representative_id;

-- Cross-Component Trending Topics View
CREATE OR REPLACE VIEW trending_topics_integrated AS
SELECT 
    ita.topic_name,
    ita.topic_category,
    ita.analysis_date,
    ita.social_mention_count,
    ita.average_social_sentiment,
    ita.related_campaigns_count,
    ita.petition_signatures_generated,
    ita.related_lobbying_spending,
    ita.momentum_score,
    ita.policy_change_likelihood,
    
    -- Calculate composite engagement score
    (
        (ita.social_mention_count::decimal / 1000) * 0.3 +
        (ita.petition_signatures_generated::decimal / 1000) * 0.4 +
        (ita.related_lobbying_spending::decimal / 100000) * 0.3
    ) as composite_engagement_score,
    
    -- Risk/opportunity assessment
    CASE 
        WHEN ita.momentum_score > 7 AND ita.policy_change_likelihood > 0.7 THEN 'High Impact Opportunity'
        WHEN ita.momentum_score > 5 AND ita.controversy_level > 7 THEN 'High Risk Issue'
        WHEN ita.social_civic_correlation > 0.8 THEN 'Strong Cross-Platform Movement'
        ELSE 'Standard Monitoring'
    END as strategic_assessment

FROM integrated_trending_analysis ita
WHERE ita.analysis_date >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY ita.momentum_score DESC, ita.social_mention_count DESC;

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

SELECT 'Phase 4 Component Integration Schema created successfully! 
✅ Campaign Finance ↔ Social Sentiment Integration
✅ Civic Engagement ↔ Campaign Finance Integration  
✅ Civic Engagement ↔ Social Sentiment Integration
✅ Three-way Public Influence Analysis
✅ Enhanced Representative Integration Profiles
✅ Cross-Component Analytics and Reporting
✅ Performance Indexes and Views

The Union Civic Platform now has comprehensive cross-component integration enabling:
- Financial influence correlation with public sentiment
- Civic campaign effectiveness tracking across all channels
- Representative accountability scoring using all data sources
- Democratic health monitoring and transparency analytics
- Predictive modeling for public engagement and policy outcomes

Ready for advanced civic democracy analysis!' AS integration_status;