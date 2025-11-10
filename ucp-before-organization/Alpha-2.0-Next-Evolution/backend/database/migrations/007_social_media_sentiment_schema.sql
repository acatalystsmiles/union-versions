-- 007_social_media_sentiment_schema.sql
-- Social media sentiment and engagement analysis schema
-- Adds public opinion dimension to political analysis

-- Enable UUID extension for compatibility across PostgreSQL versions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS sentiment_trends CASCADE;
DROP TABLE IF EXISTS social_engagement_metrics CASCADE;
DROP TABLE IF EXISTS public_opinion_analysis CASCADE;
DROP TABLE IF EXISTS representative_mentions CASCADE;
DROP TABLE IF EXISTS social_media_posts CASCADE;
DROP TABLE IF EXISTS sentiment_analysis_jobs CASCADE;
DROP TABLE IF EXISTS social_media_platforms CASCADE;
DROP TABLE IF EXISTS topic_sentiment_tracking CASCADE;
DROP TABLE IF EXISTS hashtag_analytics CASCADE;
DROP TABLE IF EXISTS influencer_tracking CASCADE;

-- Create social media platforms reference table
CREATE TABLE IF NOT EXISTS social_media_platforms (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    api_endpoint VARCHAR(255),
    api_version VARCHAR(20),
    rate_limit_per_hour INTEGER,
    requires_authentication BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert supported platforms
INSERT INTO social_media_platforms (name, api_endpoint, api_version, rate_limit_per_hour, requires_authentication) VALUES
('Twitter/X', 'https://api.twitter.com/2/', 'v2', 300, true),
('Reddit', 'https://www.reddit.com/api/v1/', 'v1', 600, false),
('Facebook', 'https://graph.facebook.com/', 'v18.0', 200, true),
('Instagram', 'https://graph.instagram.com/', 'v18.0', 200, true),
('TikTok', 'https://open-api.tiktok.com/', 'v1.3', 100, true),
('YouTube', 'https://www.googleapis.com/youtube/v3/', 'v3', 1000, true),
('LinkedIn', 'https://api.linkedin.com/', 'v2', 500, true)
ON CONFLICT (name) DO NOTHING;

-- Create social media posts table for raw data storage
CREATE TABLE IF NOT EXISTS social_media_posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    platform_id INTEGER NOT NULL REFERENCES social_media_platforms(id),
    external_post_id VARCHAR(255) NOT NULL, -- Platform-specific post ID
    author_username VARCHAR(100),
    author_display_name VARCHAR(255),
    author_followers_count INTEGER DEFAULT 0,
    author_verified BOOLEAN DEFAULT false,
    content TEXT NOT NULL,
    hashtags TEXT[], -- Array of hashtags
    mentions TEXT[], -- Array of mentioned usernames
    post_type VARCHAR(50) DEFAULT 'post' CHECK (post_type IN ('post', 'reply', 'retweet', 'quote', 'comment', 'video', 'image')),
    like_count INTEGER DEFAULT 0,
    retweet_count INTEGER DEFAULT 0,
    reply_count INTEGER DEFAULT 0,
    view_count INTEGER DEFAULT 0,
    engagement_rate DECIMAL(5,4) DEFAULT 0, -- Calculated engagement percentage
    posted_at TIMESTAMP WITH TIME ZONE NOT NULL,
    collected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    language VARCHAR(10) DEFAULT 'en',
    location VARCHAR(255),
    -- Sentiment analysis results
    sentiment_score DECIMAL(3,2), -- -1 to 1 scale
    sentiment_label VARCHAR(20) CHECK (sentiment_label IN ('very_negative', 'negative', 'neutral', 'positive', 'very_positive')),
    confidence_score DECIMAL(3,2), -- 0 to 1 confidence in sentiment
    emotions JSONB, -- Detailed emotion analysis
    analyzed_at TIMESTAMP WITH TIME ZONE,
    -- Topic and entity extraction
    topics TEXT[], -- Array of detected topics
    entities TEXT[], -- Array of detected entities (people, organizations, etc.)
    political_bias VARCHAR(20) CHECK (political_bias IN ('very_liberal', 'liberal', 'neutral', 'conservative', 'very_conservative')),
    bias_confidence DECIMAL(3,2),
    UNIQUE(platform_id, external_post_id)
);

-- Create representative mentions tracking table
CREATE TABLE IF NOT EXISTS representative_mentions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES social_media_posts(id) ON DELETE CASCADE,
    representative_id VARCHAR(50) NOT NULL, -- References congress_members.id
    mention_type VARCHAR(50) NOT NULL CHECK (mention_type IN ('direct_mention', 'indirect_reference', 'hashtag', 'reply')),
    mention_context TEXT, -- Surrounding context of the mention
    sentiment_score DECIMAL(3,2), -- Specific sentiment about this representative
    sentiment_label VARCHAR(20) CHECK (sentiment_label IN ('very_negative', 'negative', 'neutral', 'positive', 'very_positive')),
    relevance_score DECIMAL(3,2) DEFAULT 1.0, -- How relevant is this mention (0-1)
    is_about_policy BOOLEAN DEFAULT false,
    policy_topics TEXT[], -- Related policy areas
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create topic sentiment tracking table
CREATE TABLE IF NOT EXISTS topic_sentiment_tracking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    topic_name VARCHAR(255) NOT NULL,
    topic_category VARCHAR(100), -- e.g., 'healthcare', 'economy', 'immigration'
    keywords TEXT[] NOT NULL, -- Keywords associated with this topic
    date DATE NOT NULL,
    platform_id INTEGER NOT NULL REFERENCES social_media_platforms(id),
    -- Aggregated metrics for the day
    total_posts INTEGER DEFAULT 0,
    total_engagement INTEGER DEFAULT 0,
    average_sentiment DECIMAL(3,2), -- -1 to 1 scale
    sentiment_distribution JSONB, -- Distribution of sentiment labels
    top_hashtags TEXT[],
    influential_posts UUID[], -- Array of post IDs with high engagement
    geographic_distribution JSONB, -- Geographic breakdown if available
    demographic_insights JSONB, -- Age, gender insights if available
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(topic_name, date, platform_id)
);

-- Create hashtag analytics table
CREATE TABLE IF NOT EXISTS hashtag_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hashtag VARCHAR(100) NOT NULL,
    date DATE NOT NULL,
    platform_id INTEGER NOT NULL REFERENCES social_media_platforms(id),
    usage_count INTEGER DEFAULT 0,
    reach INTEGER DEFAULT 0, -- Total potential audience
    impressions BIGINT DEFAULT 0,
    engagement_count INTEGER DEFAULT 0,
    average_sentiment DECIMAL(3,2),
    trending_score DECIMAL(5,2), -- Custom trending algorithm score
    related_hashtags TEXT[], -- Frequently co-occurring hashtags
    top_posts UUID[], -- Most engaging posts with this hashtag
    political_lean VARCHAR(20) CHECK (political_lean IN ('liberal', 'conservative', 'neutral', 'mixed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(hashtag, date, platform_id)
);

-- Create influencer tracking table
CREATE TABLE IF NOT EXISTS influencer_tracking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    platform_id INTEGER NOT NULL REFERENCES social_media_platforms(id),
    username VARCHAR(100) NOT NULL,
    display_name VARCHAR(255),
    follower_count INTEGER DEFAULT 0,
    following_count INTEGER DEFAULT 0,
    posts_count INTEGER DEFAULT 0,
    verification_status BOOLEAN DEFAULT false,
    account_type VARCHAR(50) DEFAULT 'individual' CHECK (account_type IN ('individual', 'organization', 'media', 'politician', 'celebrity')),
    political_lean VARCHAR(20) CHECK (political_lean IN ('very_liberal', 'liberal', 'neutral', 'conservative', 'very_conservative')),
    influence_score DECIMAL(5,2), -- Custom influence score
    engagement_rate DECIMAL(5,4), -- Average engagement rate
    topics_of_interest TEXT[], -- Topics they frequently discuss
    last_active TIMESTAMP WITH TIME ZONE,
    bio TEXT,
    location VARCHAR(255),
    website VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(platform_id, username)
);

-- Create sentiment analysis jobs table for processing tracking
CREATE TABLE IF NOT EXISTS sentiment_analysis_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_type VARCHAR(100) NOT NULL CHECK (job_type IN ('real_time', 'batch', 'historical', 'trending_topics')),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
    platform_id INTEGER REFERENCES social_media_platforms(id),
    search_query TEXT,
    search_params JSONB, -- Additional search parameters
    posts_collected INTEGER DEFAULT 0,
    posts_analyzed INTEGER DEFAULT 0,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create public opinion analysis table for aggregated insights
CREATE TABLE IF NOT EXISTS public_opinion_analysis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    analysis_type VARCHAR(100) NOT NULL CHECK (analysis_type IN ('representative_approval', 'policy_sentiment', 'topic_trending', 'election_prediction')),
    subject_id VARCHAR(255) NOT NULL, -- Representative ID, bill ID, or topic name
    subject_type VARCHAR(50) NOT NULL CHECK (subject_type IN ('representative', 'bill', 'policy', 'topic', 'event')),
    time_period VARCHAR(50) NOT NULL CHECK (time_period IN ('hourly', 'daily', 'weekly', 'monthly')),
    period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    -- Opinion metrics
    overall_sentiment DECIMAL(3,2), -- -1 to 1
    sentiment_trend VARCHAR(20) CHECK (sentiment_trend IN ('improving', 'stable', 'declining')),
    volume_mentions INTEGER DEFAULT 0,
    reach_estimate BIGINT DEFAULT 0,
    engagement_total INTEGER DEFAULT 0,
    -- Demographic and geographic breakdowns
    demographic_breakdown JSONB,
    geographic_breakdown JSONB,
    platform_breakdown JSONB,
    -- Key insights
    top_positive_themes TEXT[],
    top_negative_themes TEXT[],
    influential_voices TEXT[], -- Top influencers discussing this subject
    viral_content UUID[], -- Post IDs that went viral
    -- Predictive scores
    momentum_score DECIMAL(5,2), -- Measure of growing/declining interest
    controversy_score DECIMAL(5,2), -- Measure of polarization
    authenticity_score DECIMAL(5,2), -- Bot detection score
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create social engagement metrics table for platform analytics
CREATE TABLE IF NOT EXISTS social_engagement_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_type VARCHAR(100) NOT NULL, -- 'platform_summary', 'representative_performance', etc.
    subject_id VARCHAR(255),
    subject_type VARCHAR(50) CHECK (subject_type IN ('platform', 'representative', 'topic', 'campaign', 'overall')),
    date DATE NOT NULL,
    platform_id INTEGER REFERENCES social_media_platforms(id),
    -- Engagement metrics
    total_posts INTEGER DEFAULT 0,
    total_likes BIGINT DEFAULT 0,
    total_shares BIGINT DEFAULT 0,
    total_comments BIGINT DEFAULT 0,
    total_views BIGINT DEFAULT 0,
    unique_authors INTEGER DEFAULT 0,
    average_engagement_rate DECIMAL(5,4),
    viral_posts_count INTEGER DEFAULT 0, -- Posts with >10x normal engagement
    -- Sentiment metrics
    positive_sentiment_percentage DECIMAL(5,2),
    negative_sentiment_percentage DECIMAL(5,2),
    neutral_sentiment_percentage DECIMAL(5,2),
    average_sentiment_score DECIMAL(3,2),
    -- Activity patterns
    peak_activity_hour INTEGER, -- Hour of day with most activity (0-23)
    top_hashtags TEXT[],
    top_keywords TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(metric_type, subject_id, subject_type, date, platform_id)
);

-- Create sentiment trends table for time-series analysis
CREATE TABLE IF NOT EXISTS sentiment_trends (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id VARCHAR(255) NOT NULL,
    subject_type VARCHAR(50) NOT NULL CHECK (subject_type IN ('representative', 'bill', 'topic', 'party', 'policy')),
    platform_id INTEGER NOT NULL REFERENCES social_media_platforms(id),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    sentiment_score DECIMAL(3,2) NOT NULL, -- -1 to 1
    volume INTEGER DEFAULT 0, -- Number of mentions in this time period
    confidence DECIMAL(3,2) DEFAULT 1.0,
    moving_average_7d DECIMAL(3,2), -- 7-day moving average
    moving_average_30d DECIMAL(3,2), -- 30-day moving average
    volatility DECIMAL(3,2), -- Measure of sentiment volatility
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(subject_id, subject_type, platform_id, timestamp)
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_social_media_posts_platform_date ON social_media_posts(platform_id, posted_at);
CREATE INDEX IF NOT EXISTS idx_social_media_posts_sentiment ON social_media_posts(sentiment_label, sentiment_score);
CREATE INDEX IF NOT EXISTS idx_social_media_posts_hashtags ON social_media_posts USING GIN(hashtags);
CREATE INDEX IF NOT EXISTS idx_social_media_posts_topics ON social_media_posts USING GIN(topics);
CREATE INDEX IF NOT EXISTS idx_social_media_posts_content_fts ON social_media_posts USING GIN(to_tsvector('english', content));

CREATE INDEX IF NOT EXISTS idx_representative_mentions_rep_id ON representative_mentions(representative_id);
CREATE INDEX IF NOT EXISTS idx_representative_mentions_sentiment ON representative_mentions(sentiment_label, sentiment_score);
CREATE INDEX IF NOT EXISTS idx_representative_mentions_date ON representative_mentions(created_at);

CREATE INDEX IF NOT EXISTS idx_topic_sentiment_date_platform ON topic_sentiment_tracking(date, platform_id);
CREATE INDEX IF NOT EXISTS idx_topic_sentiment_category ON topic_sentiment_tracking(topic_category);
CREATE INDEX IF NOT EXISTS idx_topic_sentiment_keywords ON topic_sentiment_tracking USING GIN(keywords);

CREATE INDEX IF NOT EXISTS idx_hashtag_analytics_date_platform ON hashtag_analytics(date, platform_id);
CREATE INDEX IF NOT EXISTS idx_hashtag_analytics_trending ON hashtag_analytics(trending_score DESC);
CREATE INDEX IF NOT EXISTS idx_hashtag_analytics_hashtag ON hashtag_analytics(hashtag);

CREATE INDEX IF NOT EXISTS idx_influencer_tracking_platform ON influencer_tracking(platform_id);
CREATE INDEX IF NOT EXISTS idx_influencer_tracking_influence ON influencer_tracking(influence_score DESC);
CREATE INDEX IF NOT EXISTS idx_influencer_tracking_topics ON influencer_tracking USING GIN(topics_of_interest);

CREATE INDEX IF NOT EXISTS idx_public_opinion_subject ON public_opinion_analysis(subject_type, subject_id);
CREATE INDEX IF NOT EXISTS idx_public_opinion_period ON public_opinion_analysis(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_public_opinion_sentiment ON public_opinion_analysis(overall_sentiment);

CREATE INDEX IF NOT EXISTS idx_social_engagement_metrics_date ON social_engagement_metrics(date, platform_id);
CREATE INDEX IF NOT EXISTS idx_social_engagement_metrics_subject ON social_engagement_metrics(subject_type, subject_id);

CREATE INDEX IF NOT EXISTS idx_sentiment_trends_subject ON sentiment_trends(subject_type, subject_id);
CREATE INDEX IF NOT EXISTS idx_sentiment_trends_time ON sentiment_trends(platform_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_sentiment_trends_score ON sentiment_trends(sentiment_score);

-- Create triggers for automatically updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to tables with updated_at columns
DROP TRIGGER IF EXISTS update_social_media_platforms_updated_at ON social_media_platforms;
CREATE TRIGGER update_social_media_platforms_updated_at BEFORE UPDATE ON social_media_platforms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_influencer_tracking_updated_at ON influencer_tracking;
CREATE TRIGGER update_influencer_tracking_updated_at BEFORE UPDATE ON influencer_tracking FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to calculate engagement rate
CREATE OR REPLACE FUNCTION calculate_engagement_rate(likes INTEGER, retweets INTEGER, replies INTEGER, followers INTEGER)
RETURNS DECIMAL(5,4) AS $$
BEGIN
    IF followers = 0 THEN
        RETURN 0;
    END IF;
    RETURN LEAST(((likes + retweets + replies)::DECIMAL / followers), 1.0);
END;
$$ LANGUAGE plpgsql;

-- Create function to update sentiment trends
CREATE OR REPLACE FUNCTION update_sentiment_trends()
RETURNS TRIGGER AS $$
BEGIN
    -- Update or insert sentiment trend data
    INSERT INTO sentiment_trends (subject_id, subject_type, platform_id, timestamp, sentiment_score, volume)
    VALUES (
        NEW.representative_id, 
        'representative', 
        (SELECT platform_id FROM social_media_posts WHERE id = NEW.post_id), 
        DATE_TRUNC('hour', CURRENT_TIMESTAMP),
        NEW.sentiment_score,
        1
    )
    ON CONFLICT (subject_id, subject_type, platform_id, timestamp) 
    DO UPDATE SET 
        sentiment_score = ((sentiment_trends.sentiment_score * sentiment_trends.volume) + NEW.sentiment_score) / (sentiment_trends.volume + 1),
        volume = sentiment_trends.volume + 1,
        updated_at = CURRENT_TIMESTAMP;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply sentiment trend trigger
DROP TRIGGER IF EXISTS update_representative_sentiment_trends ON representative_mentions;
CREATE TRIGGER update_representative_sentiment_trends 
    AFTER INSERT ON representative_mentions 
    FOR EACH ROW EXECUTE FUNCTION update_sentiment_trends();

-- Create function for automatic topic extraction (simplified)
CREATE OR REPLACE FUNCTION extract_topics_from_content(content TEXT)
RETURNS TEXT[] AS $$
DECLARE
    topics TEXT[] := ARRAY[]::TEXT[];
    political_keywords TEXT[] := ARRAY[
        'healthcare', 'medicare', 'medicaid', 'insurance',
        'climate', 'environment', 'green', 'renewable',
        'economy', 'jobs', 'unemployment', 'inflation',
        'education', 'schools', 'teachers', 'college',
        'immigration', 'border', 'visa', 'refugee',
        'gun', 'violence', 'safety', 'crime',
        'tax', 'budget', 'spending', 'deficit',
        'election', 'voting', 'democracy', 'rights'
    ];
    keyword TEXT;
BEGIN
    content := lower(content);
    
    FOREACH keyword IN ARRAY political_keywords
    LOOP
        IF position(keyword IN content) > 0 THEN
            topics := array_append(topics, keyword);
        END IF;
    END LOOP;
    
    RETURN topics;
END;
$$ LANGUAGE plpgsql;

-- Insert sample data for testing
INSERT INTO social_media_posts (
    platform_id, external_post_id, author_username, content, posted_at,
    sentiment_score, sentiment_label, topics, hashtags
) SELECT 
    1, -- Twitter
    'tweet_' || uuid_generate_v4(),
    'user_' || (random() * 1000)::int,
    CASE (random() * 4)::int
        WHEN 0 THEN 'Great work on healthcare reform! #HealthcareForAll'
        WHEN 1 THEN 'Disappointed with the new climate policy. We need stronger action! #ClimateAction'
        WHEN 2 THEN 'The economy is showing positive signs under current leadership'
        WHEN 3 THEN 'Education funding cuts are hurting our schools #SaveOurSchools'
        ELSE 'Mixed feelings about the new immigration bill'
    END,
    CURRENT_TIMESTAMP - (random() * interval '30 days'),
    (random() * 2 - 1)::decimal(3,2),
    CASE 
        WHEN (random() * 2 - 1) > 0.5 THEN 'positive'
        WHEN (random() * 2 - 1) < -0.5 THEN 'negative'
        ELSE 'neutral'
    END,
    ARRAY['healthcare', 'climate', 'economy', 'education', 'immigration'][(random() * 4 + 1)::int:(random() * 4 + 1)::int],
    ARRAY['#HealthcareForAll', '#ClimateAction', '#SaveOurSchools', '#Immigration'][(random() * 3 + 1)::int:(random() * 3 + 1)::int]
FROM generate_series(1, 100);

-- Insert sample representative mentions
INSERT INTO representative_mentions (
    post_id, representative_id, mention_type, sentiment_score, sentiment_label
) SELECT 
    smp.id,
    'H001080', -- Sample representative ID
    'direct_mention',
    (random() * 2 - 1)::decimal(3,2),
    CASE 
        WHEN (random() * 2 - 1) > 0.3 THEN 'positive'
        WHEN (random() * 2 - 1) < -0.3 THEN 'negative'
        ELSE 'neutral'
    END
FROM social_media_posts smp
LIMIT 50;

COMMENT ON TABLE social_media_posts IS 'Raw social media posts with sentiment analysis results';
COMMENT ON TABLE representative_mentions IS 'Tracking mentions of representatives across social media';
COMMENT ON TABLE topic_sentiment_tracking IS 'Daily aggregated sentiment analysis for political topics';
COMMENT ON TABLE hashtag_analytics IS 'Analytics and trending data for hashtags';
COMMENT ON TABLE influencer_tracking IS 'Political influencers and their impact metrics';
COMMENT ON TABLE public_opinion_analysis IS 'Aggregated public opinion insights and predictions';
COMMENT ON TABLE social_engagement_metrics IS 'Platform-wide and subject-specific engagement metrics';
COMMENT ON TABLE sentiment_trends IS 'Time-series sentiment data for trend analysis';

-- Success message
SELECT 'Social media sentiment and engagement analysis schema created successfully! Added public opinion dimension to political analysis.' AS status;