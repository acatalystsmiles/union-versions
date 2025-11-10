import { query, transaction } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';
import fetch from 'node-fetch';

class SocialSentimentService {
    constructor() {
        this.sentimentAnalysisAPI = process.env.OPENAI_API_KEY ? 'openai' : 'mock';
        this.platforms = {
            twitter: { id: 1, rateLimitPerHour: 300 },
            reddit: { id: 2, rateLimitPerHour: 600 },
            facebook: { id: 3, rateLimitPerHour: 200 },
            instagram: { id: 4, rateLimitPerHour: 200 },
            tiktok: { id: 5, rateLimitPerHour: 100 },
            youtube: { id: 6, rateLimitPerHour: 1000 },
            linkedin: { id: 7, rateLimitPerHour: 500 }
        };
    }

    // ===== SOCIAL MEDIA DATA COLLECTION =====

    async collectSocialMediaPosts(searchQuery, platforms = ['twitter', 'reddit'], options = {}) {
        const {
            limit = 100,
            sinceDate,
            includeReplies = false,
            languageFilter = 'en',
            locationFilter
        } = options;

        console.log(`🔍 Collecting social media posts for: "${searchQuery}"`);
        
        const results = {
            collected: 0,
            analyzed: 0,
            platforms: {},
            errors: []
        };

        for (const platformName of platforms) {
            try {
                const platformData = await this.collectFromPlatform(
                    platformName, 
                    searchQuery, 
                    { ...options, limit: Math.floor(limit / platforms.length) }
                );
                
                results.platforms[platformName] = platformData;
                results.collected += platformData.collected;
                results.analyzed += platformData.analyzed;
                
            } catch (error) {
                console.error(`Error collecting from ${platformName}:`, error.message);
                results.errors.push({
                    platform: platformName,
                    error: error.message
                });
            }
        }

        return results;
    }

    async collectFromPlatform(platformName, searchQuery, options = {}) {
        const platform = this.platforms[platformName];
        if (!platform) {
            throw new Error(`Unsupported platform: ${platformName}`);
        }

        // Use real API if available, otherwise fallback to mock data
        switch (platformName) {
            case 'twitter':
                return await this.collectFromTwitter(searchQuery, options);
            case 'reddit':
                return await this.collectFromReddit(searchQuery, options);
            default:
                return await this.generateMockSocialData(platform.id, searchQuery, options);
        }
    }

    // ===== TWITTER API INTEGRATION =====

    async collectFromTwitter(searchQuery, options = {}) {
        const { limit = 50, sinceDate, includeReplies = false } = options;
        
        // Check if Twitter API credentials are available
        if (!process.env.TWITTER_BEARER_TOKEN) {
            console.log('🔶 Twitter API credentials not found. Using mock data.');
            return await this.generateMockSocialData(this.platforms.twitter.id, searchQuery, options);
        }

        try {
            console.log(`🐦 Collecting Twitter posts for: "${searchQuery}"`);
            
            // Build Twitter API query
            let query = searchQuery;
            if (!includeReplies) {
                query += ' -is:reply';
            }
            if (sinceDate) {
                query += ` since:${sinceDate}`;
            }

            const url = new URL('https://api.twitter.com/2/tweets/search/recent');
            url.searchParams.append('query', query);
            url.searchParams.append('max_results', Math.min(limit, 100)); // Twitter API limit
            url.searchParams.append('tweet.fields', 'public_metrics,created_at,lang,context_annotations,author_id');
            url.searchParams.append('user.fields', 'verified,public_metrics');
            url.searchParams.append('expansions', 'author_id');

            const response = await fetch(url.toString(), {
                headers: {
                    'Authorization': `Bearer ${process.env.TWITTER_BEARER_TOKEN}`,
                    'User-Agent': 'Union Civic Platform v1.0'
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Twitter API Error:', errorData);
                
                if (response.status === 429) {
                    console.log('🔶 Twitter API rate limit exceeded. Using mock data.');
                    return await this.generateMockSocialData(this.platforms.twitter.id, searchQuery, options);
                }
                
                throw new Error(`Twitter API error: ${response.status} - ${errorData.detail || 'Unknown error'}`);
            }

            const data = await response.json();
            
            if (!data.data || data.data.length === 0) {
                console.log('🔶 No Twitter data found. Using mock data.');
                return await this.generateMockSocialData(this.platforms.twitter.id, searchQuery, options);
            }

            // Transform Twitter API response to our format
            const posts = await this.transformTwitterData(data, searchQuery);
            
            // Store posts in database
            const storedPosts = await this.storeSocialMediaPosts(posts);
            
            console.log(`✅ Collected ${posts.length} Twitter posts`);
            
            return {
                collected: posts.length,
                analyzed: storedPosts.length,
                posts: storedPosts
            };

        } catch (error) {
            console.error('Twitter collection error:', error);
            console.log('🔶 Falling back to mock data due to error.');
            return await this.generateMockSocialData(this.platforms.twitter.id, searchQuery, options);
        }
    }

    async transformTwitterData(twitterResponse, searchQuery) {
        const { data: tweets, includes } = twitterResponse;
        const users = includes?.users || [];
        const userMap = new Map(users.map(user => [user.id, user]));
        
        const posts = [];
        
        for (const tweet of tweets) {
            const user = userMap.get(tweet.author_id) || {};
            
            // Analyze sentiment
            const sentimentScore = await this.analyzeSentiment(tweet.text);
            const sentimentLabel = this.getSentimentLabel(sentimentScore);
            
            // Extract topics and political bias
            const topics = this.extractTopics(tweet.text, searchQuery);
            const politicalBias = this.detectPoliticalBias(tweet.text);
            
            const post = {
                platform_id: this.platforms.twitter.id,
                external_post_id: tweet.id,
                author_username: user.username || `user_${tweet.author_id}`,
                author_display_name: user.name || user.username || `User ${tweet.author_id}`,
                author_followers_count: user.public_metrics?.followers_count || 0,
                author_verified: user.verified || false,
                content: tweet.text,
                hashtags: this.extractHashtags(tweet.text),
                mentions: this.extractMentions(tweet.text),
                post_type: 'tweet',
                like_count: tweet.public_metrics?.like_count || 0,
                retweet_count: tweet.public_metrics?.retweet_count || 0,
                reply_count: tweet.public_metrics?.reply_count || 0,
                view_count: tweet.public_metrics?.impression_count || 0,
                posted_at: new Date(tweet.created_at),
                language: tweet.lang || 'en',
                sentiment_score: sentimentScore,
                sentiment_label: sentimentLabel,
                confidence_score: 0.8,
                topics: topics,
                political_bias: politicalBias.bias,
                bias_confidence: politicalBias.confidence
            };
            
            posts.push(post);
        }
        
        return posts;
    }

    extractHashtags(text) {
        const hashtagRegex = /#[\w]+/g;
        const matches = text.match(hashtagRegex);
        return matches || [];
    }

    extractMentions(text) {
        const mentionRegex = /@[\w]+/g;
        const matches = text.match(mentionRegex);
        return matches || [];
    }

    detectPoliticalBias(text) {
        const liberalKeywords = ['progressive', 'liberal', 'democrat', 'left', 'biden', 'harris', 'equality', 'climate', 'healthcare'];
        const conservativeKeywords = ['conservative', 'republican', 'right', 'trump', 'gop', 'tradition', 'freedom', 'security', 'business'];
        
        const textLower = text.toLowerCase();
        let liberalScore = 0;
        let conservativeScore = 0;
        
        liberalKeywords.forEach(keyword => {
            if (textLower.includes(keyword)) liberalScore++;
        });
        
        conservativeKeywords.forEach(keyword => {
            if (textLower.includes(keyword)) conservativeScore++;
        });
        
        const totalScore = liberalScore + conservativeScore;
        if (totalScore === 0) {
            return { bias: 'neutral', confidence: 0.5 };
        }
        
        const confidence = Math.min(0.9, 0.5 + (totalScore * 0.1));
        
        if (liberalScore > conservativeScore) {
            const intensity = (liberalScore - conservativeScore) / totalScore;
            return {
                bias: intensity > 0.6 ? 'very_liberal' : 'liberal',
                confidence: confidence
            };
        } else if (conservativeScore > liberalScore) {
            const intensity = (conservativeScore - liberalScore) / totalScore;
            return {
                bias: intensity > 0.6 ? 'very_conservative' : 'conservative',
                confidence: confidence
            };
        }
        
        return { bias: 'neutral', confidence: confidence };
    }

    // ===== REDDIT API INTEGRATION =====

    async collectFromReddit(searchQuery, options = {}) {
        const { limit = 50 } = options;
        
        try {
            console.log(`🔴 Collecting Reddit posts for: "${searchQuery}"`);
            
            // Use Reddit's public API (no auth required for basic search)
            const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(searchQuery)}&sort=new&limit=${Math.min(limit, 100)}`;
            
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'Union Civic Platform v1.0'
                }
            });

            if (!response.ok) {
                console.log('🔶 Reddit API error. Using mock data.');
                return await this.generateMockSocialData(this.platforms.reddit.id, searchQuery, options);
            }

            const data = await response.json();
            const posts = await this.transformRedditData(data, searchQuery);
            
            // Store posts in database
            const storedPosts = await this.storeSocialMediaPosts(posts);
            
            console.log(`✅ Collected ${posts.length} Reddit posts`);
            
            return {
                collected: posts.length,
                analyzed: storedPosts.length,
                posts: storedPosts
            };

        } catch (error) {
            console.error('Reddit collection error:', error);
            console.log('🔶 Falling back to mock data due to error.');
            return await this.generateMockSocialData(this.platforms.reddit.id, searchQuery, options);
        }
    }

    async transformRedditData(redditResponse, searchQuery) {
        const posts = [];
        const submissions = redditResponse.data?.children || [];
        
        for (const submission of submissions) {
            const post = submission.data;
            
            // Skip if not a text post or link
            if (!post.title || post.over_18) continue;
            
            const content = post.selftext ? `${post.title}\n\n${post.selftext}` : post.title;
            
            // Analyze sentiment
            const sentimentScore = await this.analyzeSentiment(content);
            const sentimentLabel = this.getSentimentLabel(sentimentScore);
            
            // Extract topics and political bias
            const topics = this.extractTopics(content, searchQuery);
            const politicalBias = this.detectPoliticalBias(content);
            
            const transformedPost = {
                platform_id: this.platforms.reddit.id,
                external_post_id: post.id,
                author_username: post.author,
                author_display_name: post.author,
                author_followers_count: 0, // Reddit doesn't expose follower counts
                author_verified: false,
                content: content,
                hashtags: [], // Reddit doesn't use hashtags
                mentions: this.extractMentions(content),
                post_type: 'post',
                like_count: Math.max(0, post.ups || 0),
                retweet_count: 0, // Reddit doesn't have retweets
                reply_count: post.num_comments || 0,
                view_count: 0, // Reddit doesn't expose view counts in public API
                posted_at: new Date(post.created_utc * 1000),
                language: 'en',
                sentiment_score: sentimentScore,
                sentiment_label: sentimentLabel,
                confidence_score: 0.75,
                topics: topics,
                political_bias: politicalBias.bias,
                bias_confidence: politicalBias.confidence
            };
            
            posts.push(transformedPost);
        }
        
        return posts;
    }

    async generateMockSocialData(platformId, searchQuery, options = {}) {
        const { limit = 50 } = options;
        const posts = [];
        
        const mockAuthors = [
            'PoliticalWatcher2024', 'CitizenVoice', 'PolicyExpert', 'NewsFollower',
            'CongressTracker', 'VoterAlert', 'DemocracyNow', 'PoliticsDaily',
            'CapitolInsider', 'ElectionWatch', 'BillTracker', 'CivicMinded'
        ];

        const contentTemplates = [
            `Just read about ${searchQuery}. This could really impact our community.`,
            `${searchQuery} is trending again. What are your thoughts?`,
            `Strong feelings about ${searchQuery}. We need more discussion on this.`,
            `The latest news on ${searchQuery} is concerning. Time for action!`,
            `Excited to see progress on ${searchQuery}. Finally some good news!`,
            `${searchQuery} debate continues. Both sides make valid points.`,
            `Can't believe the development with ${searchQuery}. Game changer!`,
            `${searchQuery} affects everyone. Why isn't this getting more attention?`,
            `Mixed feelings about ${searchQuery}. Need to see more details.`,
            `${searchQuery} is exactly what we need right now. Great initiative!`
        ];

        const hashtags = [
            ['#Politics', '#Democracy', '#Vote'],
            ['#Policy', '#Government', '#Congress'],
            ['#Election2024', '#Voting', '#Civic'],
            ['#News', '#Breaking', '#Update'],
            ['#Community', '#Together', '#Action']
        ];

        for (let i = 0; i < limit; i++) {
            const author = mockAuthors[Math.floor(Math.random() * mockAuthors.length)];
            const content = contentTemplates[Math.floor(Math.random() * contentTemplates.length)];
            const postHashtags = hashtags[Math.floor(Math.random() * hashtags.length)];
            
            // Generate sentiment based on content keywords
            const sentimentScore = this.calculateMockSentiment(content);
            const sentimentLabel = this.getSentimentLabel(sentimentScore);
            
            const post = {
                platform_id: platformId,
                external_post_id: `mock_${platformId}_${Date.now()}_${i}`,
                author_username: author,
                author_display_name: author.replace(/\d+/g, ''),
                author_followers_count: Math.floor(Math.random() * 50000) + 100,
                author_verified: Math.random() > 0.8,
                content: content,
                hashtags: postHashtags,
                mentions: Math.random() > 0.7 ? ['@Congress', '@SenateGOP', '@HouseDems'][Math.floor(Math.random() * 3)] : [],
                post_type: 'post',
                like_count: Math.floor(Math.random() * 1000),
                retweet_count: Math.floor(Math.random() * 200),
                reply_count: Math.floor(Math.random() * 50),
                view_count: Math.floor(Math.random() * 10000),
                posted_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
                language: 'en',
                sentiment_score: sentimentScore,
                sentiment_label: sentimentLabel,
                confidence_score: 0.7 + Math.random() * 0.3,
                topics: this.extractTopics(content, searchQuery),
                political_bias: this.calculatePoliticalBias(),
                bias_confidence: 0.6 + Math.random() * 0.4
            };

            posts.push(post);
        }

        // Store posts in database
        const storedPosts = await this.storeSocialMediaPosts(posts);
        
        return {
            collected: posts.length,
            analyzed: storedPosts.length,
            posts: storedPosts
        };
    }

    calculateMockSentiment(content) {
        const positiveWords = ['excited', 'great', 'good', 'progress', 'amazing', 'love', 'support', 'excellent'];
        const negativeWords = ['concerning', 'disappointed', 'terrible', 'hate', 'awful', 'worried', 'angry'];
        
        const words = content.toLowerCase().split(' ');
        let score = 0;
        
        words.forEach(word => {
            if (positiveWords.some(pw => word.includes(pw))) score += 0.3;
            if (negativeWords.some(nw => word.includes(nw))) score -= 0.3;
        });
        
        // Add some randomness
        score += (Math.random() - 0.5) * 0.4;
        
        return Math.max(-1, Math.min(1, score));
    }

    getSentimentLabel(score) {
        if (score > 0.6) return 'very_positive';
        if (score > 0.2) return 'positive';
        if (score > -0.2) return 'neutral';
        if (score > -0.6) return 'negative';
        return 'very_negative';
    }

    extractTopics(content, searchQuery) {
        const topics = [searchQuery];
        const politicalTopics = [
            'healthcare', 'climate', 'economy', 'education', 'immigration',
            'defense', 'taxes', 'infrastructure', 'energy', 'technology'
        ];
        
        const contentLower = content.toLowerCase();
        politicalTopics.forEach(topic => {
            if (contentLower.includes(topic) && !topics.includes(topic)) {
                topics.push(topic);
            }
        });
        
        return topics;
    }

    calculatePoliticalBias() {
        const biases = ['very_liberal', 'liberal', 'neutral', 'conservative', 'very_conservative'];
        return biases[Math.floor(Math.random() * biases.length)];
    }

    async storeSocialMediaPosts(posts) {
        return await transaction(async (client) => {
            const storedPosts = [];
            
            for (const post of posts) {
                const result = await client.query(`
                    INSERT INTO social_media_posts (
                        platform_id, external_post_id, author_username, author_display_name,
                        author_followers_count, author_verified, content, hashtags, mentions,
                        post_type, like_count, retweet_count, reply_count, view_count,
                        posted_at, language, sentiment_score, sentiment_label, confidence_score,
                        topics, political_bias, bias_confidence, analyzed_at
                    ) VALUES (
                        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
                        $17, $18, $19, $20, $21, $22, CURRENT_TIMESTAMP
                    )
                    ON CONFLICT (platform_id, external_post_id) DO UPDATE SET
                        like_count = EXCLUDED.like_count,
                        retweet_count = EXCLUDED.retweet_count,
                        reply_count = EXCLUDED.reply_count,
                        view_count = EXCLUDED.view_count
                    RETURNING *
                `, [
                    post.platform_id, post.external_post_id, post.author_username, post.author_display_name,
                    post.author_followers_count, post.author_verified, post.content, post.hashtags, post.mentions,
                    post.post_type, post.like_count, post.retweet_count, post.reply_count, post.view_count,
                    post.posted_at, post.language, post.sentiment_score, post.sentiment_label, post.confidence_score,
                    post.topics, post.political_bias, post.bias_confidence
                ]);
                
                storedPosts.push(result.rows[0]);
            }
            
            return storedPosts;
        });
    }

    // ===== REPRESENTATIVE MENTION TRACKING =====

    async trackRepresentativeMentions(representativeId, platforms = ['twitter', 'reddit'], options = {}) {
        const { timeRange = '7 days', includeIndirect = true } = options;
        
        console.log(`👤 Tracking mentions for representative: ${representativeId}`);
        
        // Get representative info for search terms
        const repInfo = await this.getRepresentativeInfo(representativeId);
        if (!repInfo) {
            throw new Error('Representative not found');
        }
        
        // Create search queries
        const searchQueries = this.buildRepresentativeSearchQueries(repInfo);
        
        const results = {
            representative: repInfo,
            totalMentions: 0,
            sentimentBreakdown: {},
            platforms: {},
            trends: []
        };
        
        for (const query of searchQueries) {
            const posts = await this.collectSocialMediaPosts(query, platforms, {
                sinceDate: new Date(Date.now() - this.parseTimeRange(timeRange)),
                limit: 200
            });
            
            // Analyze mentions in collected posts
            const mentions = await this.extractRepresentativeMentions(posts, representativeId, repInfo);
            
            results.totalMentions += mentions.length;
            this.aggregateSentimentBreakdown(results.sentimentBreakdown, mentions);
        }
        
        // Generate trend analysis
        results.trends = await this.calculateMentionTrends(representativeId, timeRange);
        
        return results;
    }

    buildRepresentativeSearchQueries(repInfo) {
        const queries = [];
        
        // Direct name searches
        queries.push(repInfo.name);
        if (repInfo.first_name && repInfo.last_name) {
            queries.push(`${repInfo.first_name} ${repInfo.last_name}`);
        }
        
        // Title + name combinations
        const title = repInfo.chamber === 'house' ? 'Rep' : 'Sen';
        queries.push(`${title} ${repInfo.last_name}`);
        queries.push(`${title}. ${repInfo.last_name}`);
        
        // Social media handles if available
        if (repInfo.twitter_account) {
            queries.push(`@${repInfo.twitter_account}`);
        }
        
        return queries;
    }

    async extractRepresentativeMentions(collectionResults, representativeId, repInfo) {
        const mentions = [];
        
        for (const platformName in collectionResults.platforms) {
            const platformData = collectionResults.platforms[platformName];
            
            for (const post of platformData.posts) {
                const mentionData = this.analyzePostForMentions(post, representativeId, repInfo);
                
                if (mentionData.length > 0) {
                    for (const mention of mentionData) {
                        const storedMention = await this.storeRepresentativeMention(mention);
                        mentions.push(storedMention);
                    }
                }
            }
        }
        
        return mentions;
    }

    analyzePostForMentions(post, representativeId, repInfo) {
        const mentions = [];
        const content = post.content.toLowerCase();
        const nameVariations = [
            repInfo.name.toLowerCase(),
            `${repInfo.first_name} ${repInfo.last_name}`.toLowerCase(),
            `rep ${repInfo.last_name}`.toLowerCase(),
            `sen ${repInfo.last_name}`.toLowerCase(),
            `senator ${repInfo.last_name}`.toLowerCase(),
            `representative ${repInfo.last_name}`.toLowerCase()
        ];
        
        for (const nameVar of nameVariations) {
            if (content.includes(nameVar)) {
                const contextStart = Math.max(0, content.indexOf(nameVar) - 50);
                const contextEnd = Math.min(content.length, content.indexOf(nameVar) + nameVar.length + 50);
                const context = content.substring(contextStart, contextEnd);
                
                mentions.push({
                    post_id: post.id,
                    representative_id: representativeId,
                    mention_type: this.determineMentionType(post, nameVar),
                    mention_context: context,
                    sentiment_score: post.sentiment_score,
                    sentiment_label: post.sentiment_label,
                    relevance_score: this.calculateRelevanceScore(content, nameVar),
                    is_about_policy: this.detectPolicyDiscussion(content),
                    policy_topics: this.extractPolicyTopics(content)
                });
                break; // Only count one mention per post
            }
        }
        
        return mentions;
    }

    determineMentionType(post, mentionText) {
        if (post.mentions && post.mentions.some(m => m.toLowerCase().includes(mentionText))) {
            return 'direct_mention';
        }
        if (post.hashtags && post.hashtags.some(h => h.toLowerCase().includes(mentionText))) {
            return 'hashtag';
        }
        if (post.post_type === 'reply') {
            return 'reply';
        }
        return 'indirect_reference';
    }

    calculateRelevanceScore(content, mentionText) {
        const mentionPosition = content.indexOf(mentionText);
        const totalLength = content.length;
        
        // Higher relevance for mentions near beginning or end
        const positionScore = mentionPosition < totalLength * 0.3 || mentionPosition > totalLength * 0.7 ? 0.8 : 0.6;
        
        // Higher relevance for policy-related content
        const policyKeywords = ['bill', 'vote', 'policy', 'legislation', 'congress', 'senate', 'house'];
        const policyScore = policyKeywords.some(kw => content.includes(kw)) ? 0.9 : 0.7;
        
        return Math.min(1.0, (positionScore + policyScore) / 2);
    }

    detectPolicyDiscussion(content) {
        const policyIndicators = [
            'bill', 'legislation', 'vote', 'policy', 'law', 'congress', 'senate', 'house',
            'committee', 'hearing', 'amendment', 'budget', 'appropriations'
        ];
        
        return policyIndicators.some(indicator => content.includes(indicator));
    }

    extractPolicyTopics(content) {
        const topics = [];
        const topicKeywords = {
            'healthcare': ['health', 'medical', 'medicare', 'medicaid', 'insurance'],
            'economy': ['economy', 'jobs', 'unemployment', 'inflation', 'budget'],
            'climate': ['climate', 'environment', 'green', 'renewable', 'carbon'],
            'education': ['education', 'school', 'teacher', 'student', 'college'],
            'immigration': ['immigration', 'border', 'visa', 'refugee', 'asylum'],
            'defense': ['defense', 'military', 'security', 'nato', 'army'],
            'technology': ['technology', 'internet', 'privacy', 'data', 'ai']
        };
        
        for (const [topic, keywords] of Object.entries(topicKeywords)) {
            if (keywords.some(keyword => content.includes(keyword))) {
                topics.push(topic);
            }
        }
        
        return topics;
    }

    async storeRepresentativeMention(mentionData) {
        const result = await query(`
            INSERT INTO representative_mentions (
                post_id, representative_id, mention_type, mention_context,
                sentiment_score, sentiment_label, relevance_score, is_about_policy, policy_topics
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `, [
            mentionData.post_id, mentionData.representative_id, mentionData.mention_type,
            mentionData.mention_context, mentionData.sentiment_score, mentionData.sentiment_label,
            mentionData.relevance_score, mentionData.is_about_policy, mentionData.policy_topics
        ]);
        
        return result.rows[0];
    }

    // ===== SENTIMENT ANALYSIS =====

    async analyzeSentiment(text, options = {}) {
        const { includeEmotions = false, detectBias = false } = options;
        
        if (this.sentimentAnalysisAPI === 'openai') {
            return await this.analyzeWithOpenAI(text, options);
        } else {
            return await this.mockSentimentAnalysis(text, options);
        }
    }

    async mockSentimentAnalysis(text, options = {}) {
        const score = this.calculateMockSentiment(text);
        const label = this.getSentimentLabel(score);
        
        const result = {
            sentiment_score: score,
            sentiment_label: label,
            confidence_score: 0.7 + Math.random() * 0.3
        };
        
        if (options.includeEmotions) {
            result.emotions = {
                joy: Math.random() * (score > 0 ? 1 : 0.3),
                anger: Math.random() * (score < -0.3 ? 1 : 0.2),
                fear: Math.random() * (score < 0 ? 0.8 : 0.1),
                surprise: Math.random() * 0.5,
                sadness: Math.random() * (score < -0.2 ? 0.9 : 0.1),
                trust: Math.random() * (score > 0.2 ? 0.9 : 0.3)
            };
        }
        
        if (options.detectBias) {
            result.political_bias = this.calculatePoliticalBias();
            result.bias_confidence = 0.6 + Math.random() * 0.4;
        }
        
        return result;
    }

    // ===== TOPIC SENTIMENT TRACKING =====

    async trackTopicSentiment(topic, platforms = ['twitter', 'reddit'], options = {}) {
        const { timeRange = '24 hours', aggregateBy = 'daily' } = options;
        
        console.log(`📊 Tracking sentiment for topic: "${topic}"`);
        
        // Collect recent posts about the topic
        const posts = await this.collectSocialMediaPosts(topic, platforms, {
            sinceDate: new Date(Date.now() - this.parseTimeRange(timeRange)),
            limit: 500
        });
        
        // Aggregate sentiment data
        const aggregatedData = await this.aggregateTopicSentiment(topic, posts, aggregateBy);
        
        // Store in topic sentiment tracking table
        await this.storeTopicSentiment(topic, aggregatedData, platforms);
        
        return aggregatedData;
    }

    async aggregateTopicSentiment(topic, collectionResults, aggregateBy) {
        const aggregated = {
            topic_name: topic,
            total_posts: 0,
            total_engagement: 0,
            sentiment_distribution: {
                very_positive: 0,
                positive: 0,
                neutral: 0,
                negative: 0,
                very_negative: 0
            },
            average_sentiment: 0,
            top_hashtags: {},
            influential_posts: [],
            platforms: {}
        };
        
        let sentimentSum = 0;
        
        for (const platformName in collectionResults.platforms) {
            const platformData = collectionResults.platforms[platformName];
            aggregated.platforms[platformName] = {
                posts: platformData.posts.length,
                average_sentiment: 0
            };
            
            let platformSentimentSum = 0;
            
            for (const post of platformData.posts) {
                aggregated.total_posts++;
                aggregated.total_engagement += (post.like_count + post.retweet_count + post.reply_count);
                
                // Count sentiment distribution
                if (post.sentiment_label) {
                    aggregated.sentiment_distribution[post.sentiment_label]++;
                }
                
                // Sum for average calculation
                if (post.sentiment_score !== null) {
                    sentimentSum += post.sentiment_score;
                    platformSentimentSum += post.sentiment_score;
                }
                
                // Track hashtags
                if (post.hashtags) {
                    post.hashtags.forEach(hashtag => {
                        aggregated.top_hashtags[hashtag] = (aggregated.top_hashtags[hashtag] || 0) + 1;
                    });
                }
                
                // Track influential posts (high engagement)
                const engagementScore = post.like_count + post.retweet_count * 2 + post.reply_count;
                if (engagementScore > 500) {
                    aggregated.influential_posts.push({
                        id: post.id,
                        engagement_score: engagementScore,
                        sentiment_score: post.sentiment_score,
                        content_preview: post.content.substring(0, 100)
                    });
                }
            }
            
            // Calculate platform average sentiment
            if (platformData.posts.length > 0) {
                aggregated.platforms[platformName].average_sentiment = platformSentimentSum / platformData.posts.length;
            }
        }
        
        // Calculate overall average sentiment
        if (aggregated.total_posts > 0) {
            aggregated.average_sentiment = sentimentSum / aggregated.total_posts;
        }
        
        // Sort hashtags by frequency
        aggregated.top_hashtags = Object.entries(aggregated.top_hashtags)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 10)
            .map(([hashtag, count]) => hashtag);
        
        // Sort influential posts by engagement
        aggregated.influential_posts = aggregated.influential_posts
            .sort((a, b) => b.engagement_score - a.engagement_score)
            .slice(0, 10);
        
        return aggregated;
    }

    async storeTopicSentiment(topic, aggregatedData, platforms) {
        await transaction(async (client) => {
            for (const platformName of platforms) {
                const platformId = this.platforms[platformName]?.id;
                if (!platformId) continue;
                
                await client.query(`
                    INSERT INTO topic_sentiment_tracking (
                        topic_name, topic_category, keywords, date, platform_id,
                        total_posts, total_engagement, average_sentiment, sentiment_distribution,
                        top_hashtags, influential_posts
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                    ON CONFLICT (topic_name, date, platform_id)
                    DO UPDATE SET
                        total_posts = EXCLUDED.total_posts,
                        total_engagement = EXCLUDED.total_engagement,
                        average_sentiment = EXCLUDED.average_sentiment,
                        sentiment_distribution = EXCLUDED.sentiment_distribution,
                        top_hashtags = EXCLUDED.top_hashtags,
                        influential_posts = EXCLUDED.influential_posts
                `, [
                    topic,
                    this.categorizeTopicByKeywords(topic),
                    [topic], // keywords array
                    new Date().toISOString().split('T')[0], // today's date
                    platformId,
                    aggregatedData.platforms[platformName]?.posts || 0,
                    aggregatedData.total_engagement,
                    aggregatedData.average_sentiment,
                    JSON.stringify(aggregatedData.sentiment_distribution),
                    aggregatedData.top_hashtags,
                    aggregatedData.influential_posts.map(p => p.id)
                ]);
            }
        });
    }

    categorizeTopicByKeywords(topic) {
        const categories = {
            'healthcare': ['health', 'medical', 'medicare', 'medicaid'],
            'economy': ['economy', 'jobs', 'unemployment', 'inflation'],
            'climate': ['climate', 'environment', 'green', 'renewable'],
            'education': ['education', 'school', 'teacher', 'student'],
            'immigration': ['immigration', 'border', 'visa', 'refugee'],
            'defense': ['defense', 'military', 'security', 'nato'],
            'technology': ['technology', 'internet', 'privacy', 'data']
        };
        
        const topicLower = topic.toLowerCase();
        for (const [category, keywords] of Object.entries(categories)) {
            if (keywords.some(keyword => topicLower.includes(keyword))) {
                return category;
            }
        }
        
        return 'general';
    }

    // ===== PUBLIC OPINION ANALYSIS =====

    async analyzePublicOpinion(subjectId, subjectType, options = {}) {
        const {
            timePeriod = 'daily',
            platforms = ['twitter', 'reddit'],
            includeInfluencers = true,
            includeDemographics = false
        } = options;
        
        console.log(`🎯 Analyzing public opinion for ${subjectType}: ${subjectId}`);
        
        const analysis = {
            subject_id: subjectId,
            subject_type: subjectType,
            time_period: timePeriod,
            period_start: this.getPeriodStart(timePeriod),
            period_end: new Date(),
            overall_sentiment: 0,
            sentiment_trend: 'stable',
            volume_mentions: 0,
            reach_estimate: 0,
            engagement_total: 0,
            platform_breakdown: {},
            top_positive_themes: [],
            top_negative_themes: [],
            influential_voices: [],
            momentum_score: 0,
            controversy_score: 0,
            authenticity_score: 0.8
        };
        
        // Collect mentions and sentiment data
        if (subjectType === 'representative') {
            const mentionData = await this.trackRepresentativeMentions(subjectId, platforms, {
                timeRange: this.getTimeRangeFromPeriod(timePeriod)
            });
            
            analysis.volume_mentions = mentionData.totalMentions;
            analysis.overall_sentiment = this.calculateAverageSentiment(mentionData.sentimentBreakdown);
            analysis.platform_breakdown = mentionData.platforms;
        }
        
        // Calculate trends and scores
        analysis.sentiment_trend = await this.calculateSentimentTrend(subjectId, subjectType, timePeriod);
        analysis.momentum_score = this.calculateMomentumScore(analysis);
        analysis.controversy_score = this.calculateControversyScore(analysis);
        
        // Extract themes
        const themes = await this.extractOpinionThemes(subjectId, subjectType, platforms);
        analysis.top_positive_themes = themes.positive;
        analysis.top_negative_themes = themes.negative;
        
        // Store analysis
        await this.storePublicOpinionAnalysis(analysis);
        
        return analysis;
    }

    calculateAverageSentiment(sentimentBreakdown) {
        const sentimentValues = {
            'very_positive': 1,
            'positive': 0.5,
            'neutral': 0,
            'negative': -0.5,
            'very_negative': -1
        };
        
        let totalScore = 0;
        let totalCount = 0;
        
        for (const [sentiment, count] of Object.entries(sentimentBreakdown)) {
            if (sentimentValues[sentiment] !== undefined) {
                totalScore += sentimentValues[sentiment] * count;
                totalCount += count;
            }
        }
        
        return totalCount > 0 ? totalScore / totalCount : 0;
    }

    calculateMomentumScore(analysis) {
        // Mock calculation - in practice this would compare recent vs historical data
        const baseScore = Math.abs(analysis.overall_sentiment) * analysis.volume_mentions / 100;
        return Math.min(10, baseScore);
    }

    calculateControversyScore(analysis) {
        // Mock calculation based on sentiment distribution variance
        const distribution = Object.values(analysis.sentiment_distribution || {});
        const variance = this.calculateVariance(distribution);
        return Math.min(10, variance * 2);
    }

    calculateVariance(values) {
        if (values.length === 0) return 0;
        
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
        return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    }

    // ===== SOCIAL ENGAGEMENT METRICS =====

    async calculateSocialEngagementMetrics(subjectId, subjectType, date = null, platforms = ['twitter', 'reddit']) {
        if (!date) {
            date = new Date().toISOString().split('T')[0];
        }
        
        console.log(`📈 Calculating engagement metrics for ${subjectType}: ${subjectId} on ${date}`);
        
        const metrics = {};
        
        for (const platformName of platforms) {
            const platformId = this.platforms[platformName]?.id;
            if (!platformId) continue;
            
            const platformMetrics = await this.calculatePlatformMetrics(
                subjectId, 
                subjectType, 
                date, 
                platformId
            );
            
            metrics[platformName] = platformMetrics;
            
            // Store in database
            await this.storeSocialEngagementMetrics(
                subjectId, 
                subjectType, 
                date, 
                platformId, 
                platformMetrics
            );
        }
        
        return metrics;
    }

    async calculatePlatformMetrics(subjectId, subjectType, date, platformId) {
        // Query posts for the specific subject, date, and platform
        const query = this.buildMetricsQuery(subjectType);
        
        const result = await query(query, [subjectId, date, platformId]);
        
        if (result.rows.length === 0) {
            return this.getEmptyMetrics();
        }
        
        const data = result.rows[0];
        
        return {
            total_posts: parseInt(data.total_posts) || 0,
            total_likes: parseInt(data.total_likes) || 0,
            total_shares: parseInt(data.total_shares) || 0,
            total_comments: parseInt(data.total_comments) || 0,
            total_views: parseInt(data.total_views) || 0,
            unique_authors: parseInt(data.unique_authors) || 0,
            average_engagement_rate: parseFloat(data.average_engagement_rate) || 0,
            viral_posts_count: parseInt(data.viral_posts_count) || 0,
            positive_sentiment_percentage: parseFloat(data.positive_sentiment_percentage) || 0,
            negative_sentiment_percentage: parseFloat(data.negative_sentiment_percentage) || 0,
            neutral_sentiment_percentage: parseFloat(data.neutral_sentiment_percentage) || 0,
            average_sentiment_score: parseFloat(data.average_sentiment_score) || 0,
            peak_activity_hour: parseInt(data.peak_activity_hour) || 12,
            top_hashtags: data.top_hashtags ? data.top_hashtags.split(',').slice(0, 5) : [],
            top_keywords: data.top_keywords ? data.top_keywords.split(',').slice(0, 5) : []
        };
    }

    buildMetricsQuery(subjectType) {
        const baseQuery = `
            SELECT 
                COUNT(*) as total_posts,
                SUM(like_count) as total_likes,
                SUM(retweet_count) as total_shares,
                SUM(reply_count) as total_comments,
                SUM(view_count) as total_views,
                COUNT(DISTINCT author_username) as unique_authors,
                AVG(engagement_rate) as average_engagement_rate,
                COUNT(CASE WHEN (like_count + retweet_count + reply_count) > 1000 THEN 1 END) as viral_posts_count,
                (COUNT(CASE WHEN sentiment_label IN ('positive', 'very_positive') THEN 1 END) * 100.0 / COUNT(*)) as positive_sentiment_percentage,
                (COUNT(CASE WHEN sentiment_label IN ('negative', 'very_negative') THEN 1 END) * 100.0 / COUNT(*)) as negative_sentiment_percentage,
                (COUNT(CASE WHEN sentiment_label = 'neutral' THEN 1 END) * 100.0 / COUNT(*)) as neutral_sentiment_percentage,
                AVG(sentiment_score) as average_sentiment_score,
                EXTRACT(HOUR FROM posted_at) as peak_activity_hour,
                array_to_string(array_agg(DISTINCT unnest(hashtags)), ',') as top_hashtags,
                string_agg(DISTINCT substring(content, 1, 100), ' ') as top_keywords
            FROM social_media_posts smp
        `;
        
        if (subjectType === 'representative') {
            return baseQuery + `
                JOIN representative_mentions rm ON smp.id = rm.post_id
                WHERE rm.representative_id = $1 
                AND DATE(smp.posted_at) = $2 
                AND smp.platform_id = $3
                GROUP BY EXTRACT(HOUR FROM posted_at)
                ORDER BY COUNT(*) DESC
                LIMIT 1
            `;
        }
        
        // Default query for topics or other subjects
        return baseQuery + `
            WHERE $1 = ANY(smp.topics) 
            AND DATE(smp.posted_at) = $2 
            AND smp.platform_id = $3
            GROUP BY EXTRACT(HOUR FROM posted_at)
            ORDER BY COUNT(*) DESC
            LIMIT 1
        `;
    }

    getEmptyMetrics() {
        return {
            total_posts: 0,
            total_likes: 0,
            total_shares: 0,
            total_comments: 0,
            total_views: 0,
            unique_authors: 0,
            average_engagement_rate: 0,
            viral_posts_count: 0,
            positive_sentiment_percentage: 0,
            negative_sentiment_percentage: 0,
            neutral_sentiment_percentage: 0,
            average_sentiment_score: 0,
            peak_activity_hour: 12,
            top_hashtags: [],
            top_keywords: []
        };
    }

    async storeSocialEngagementMetrics(subjectId, subjectType, date, platformId, metrics) {
        await query(`
            INSERT INTO social_engagement_metrics (
                metric_type, subject_id, subject_type, date, platform_id,
                total_posts, total_likes, total_shares, total_comments, total_views,
                unique_authors, average_engagement_rate, viral_posts_count,
                positive_sentiment_percentage, negative_sentiment_percentage, neutral_sentiment_percentage,
                average_sentiment_score, peak_activity_hour, top_hashtags, top_keywords
            ) VALUES (
                'daily_summary', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
            )
            ON CONFLICT (metric_type, subject_id, subject_type, date, platform_id)
            DO UPDATE SET
                total_posts = EXCLUDED.total_posts,
                total_likes = EXCLUDED.total_likes,
                total_shares = EXCLUDED.total_shares,
                total_comments = EXCLUDED.total_comments,
                total_views = EXCLUDED.total_views,
                unique_authors = EXCLUDED.unique_authors,
                average_engagement_rate = EXCLUDED.average_engagement_rate,
                viral_posts_count = EXCLUDED.viral_posts_count,
                positive_sentiment_percentage = EXCLUDED.positive_sentiment_percentage,
                negative_sentiment_percentage = EXCLUDED.negative_sentiment_percentage,
                neutral_sentiment_percentage = EXCLUDED.neutral_sentiment_percentage,
                average_sentiment_score = EXCLUDED.average_sentiment_score,
                peak_activity_hour = EXCLUDED.peak_activity_hour,
                top_hashtags = EXCLUDED.top_hashtags,
                top_keywords = EXCLUDED.top_keywords
        `, [
            subjectId, subjectType, date, platformId,
            metrics.total_posts, metrics.total_likes, metrics.total_shares, 
            metrics.total_comments, metrics.total_views, metrics.unique_authors,
            metrics.average_engagement_rate, metrics.viral_posts_count,
            metrics.positive_sentiment_percentage, metrics.negative_sentiment_percentage,
            metrics.neutral_sentiment_percentage, metrics.average_sentiment_score,
            metrics.peak_activity_hour, metrics.top_hashtags, metrics.top_keywords
        ]);
    }

    // ===== UTILITY FUNCTIONS =====

    parseTimeRange(timeRange) {
        const ranges = {
            '1 hour': 60 * 60 * 1000,
            '24 hours': 24 * 60 * 60 * 1000,
            '7 days': 7 * 24 * 60 * 60 * 1000,
            '30 days': 30 * 24 * 60 * 60 * 1000
        };
        
        return ranges[timeRange] || ranges['24 hours'];
    }

    getPeriodStart(timePeriod) {
        const now = new Date();
        switch (timePeriod) {
            case 'hourly':
                return new Date(now.getTime() - 60 * 60 * 1000);
            case 'daily':
                return new Date(now.getTime() - 24 * 60 * 60 * 1000);
            case 'weekly':
                return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            case 'monthly':
                return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            default:
                return new Date(now.getTime() - 24 * 60 * 60 * 1000);
        }
    }

    getTimeRangeFromPeriod(timePeriod) {
        const ranges = {
            'hourly': '1 hour',
            'daily': '24 hours',
            'weekly': '7 days',
            'monthly': '30 days'
        };
        
        return ranges[timePeriod] || '24 hours';
    }

    async getRepresentativeInfo(representativeId) {
        try {
            const result = await query(`
                SELECT id, name, first_name, last_name, party, chamber, state, district, twitter_account
                FROM congress_members
                WHERE id = $1
            `, [representativeId]);
            
            return result.rows[0] || null;
        } catch (error) {
            console.error('Error fetching representative info:', error);
            return null;
        }
    }

    aggregateSentimentBreakdown(breakdown, mentions) {
        mentions.forEach(mention => {
            if (mention.sentiment_label) {
                breakdown[mention.sentiment_label] = (breakdown[mention.sentiment_label] || 0) + 1;
            }
        });
    }

    async calculateMentionTrends(representativeId, timeRange) {
        // Mock trend calculation - in practice would query historical data
        return [
            { date: '2025-01-01', mentions: 45, sentiment: 0.2 },
            { date: '2025-01-02', mentions: 52, sentiment: 0.1 },
            { date: '2025-01-03', mentions: 38, sentiment: -0.1 },
            { date: '2025-01-04', mentions: 61, sentiment: 0.3 },
            { date: '2025-01-05', mentions: 47, sentiment: 0.0 }
        ];
    }

    async calculateSentimentTrend(subjectId, subjectType, timePeriod) {
        // Mock calculation - would compare recent vs previous period
        const trends = ['improving', 'stable', 'declining'];
        return trends[Math.floor(Math.random() * trends.length)];
    }

    async extractOpinionThemes(subjectId, subjectType, platforms) {
        // Mock theme extraction - would use NLP to extract common themes
        return {
            positive: ['effective leadership', 'policy progress', 'community support'],
            negative: ['lack of transparency', 'controversial decisions', 'partisan politics']
        };
    }

    async storePublicOpinionAnalysis(analysis) {
        await query(`
            INSERT INTO public_opinion_analysis (
                analysis_type, subject_id, subject_type, time_period, period_start, period_end,
                overall_sentiment, sentiment_trend, volume_mentions, reach_estimate, engagement_total,
                platform_breakdown, top_positive_themes, top_negative_themes, influential_voices,
                momentum_score, controversy_score, authenticity_score
            ) VALUES (
                'representative_approval', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
            )
        `, [
            analysis.subject_id, analysis.subject_type, analysis.time_period,
            analysis.period_start, analysis.period_end, analysis.overall_sentiment,
            analysis.sentiment_trend, analysis.volume_mentions, analysis.reach_estimate,
            analysis.engagement_total, JSON.stringify(analysis.platform_breakdown),
            analysis.top_positive_themes, analysis.top_negative_themes, analysis.influential_voices,
            analysis.momentum_score, analysis.controversy_score, analysis.authenticity_score
        ]);
    }

    // ===== SENTIMENT-BASED ALERTS AND NOTIFICATIONS =====

    async setupSentimentAlerts(config) {
        console.log('🚨 Setting up sentiment-based alert system...');
        
        const alertConfig = {
            representative_alerts: config.representatives || [],
            topic_alerts: config.topics || [],
            sentiment_thresholds: {
                extremely_negative: -0.8,
                very_negative: -0.6,
                negative: -0.3,
                neutral_low: -0.1,
                neutral_high: 0.1,
                positive: 0.3,
                very_positive: 0.6,
                extremely_positive: 0.8
            },
            volume_thresholds: {
                low: 10,
                moderate: 50,
                high: 100,
                viral: 500
            },
            notification_channels: config.channels || ['email', 'webhook', 'database'],
            alert_frequency: config.frequency || 'immediate'
        };

        // Store alert configuration
        await this.storeAlertConfiguration(alertConfig);
        
        // Initialize alert monitoring
        this.startAlertMonitoring(alertConfig);
        
        return {
            success: true,
            message: 'Sentiment alert system activated',
            config: alertConfig
        };
    }

    async startAlertMonitoring(config) {
        console.log('👁️ Starting continuous sentiment monitoring for alerts...');
        
        // Monitor representative mentions
        if (config.representative_alerts.length > 0) {
            setInterval(async () => {
                for (const repConfig of config.representative_alerts) {
                    await this.checkRepresentativeAlerts(repConfig, config);
                }
            }, 300000); // Every 5 minutes
        }

        // Monitor topic sentiment changes
        if (config.topic_alerts.length > 0) {
            setInterval(async () => {
                for (const topicConfig of config.topic_alerts) {
                    await this.checkTopicAlerts(topicConfig, config);
                }
            }, 600000); // Every 10 minutes
        }

        // Monitor viral content
        setInterval(async () => {
            await this.checkViralContentAlerts(config);
        }, 900000); // Every 15 minutes
    }

    async checkRepresentativeAlerts(repConfig, alertConfig) {
        try {
            const { representative_id, alert_types } = repConfig;
            
            // Get recent mentions
            const mentions = await this.trackRepresentativeMentions(
                representative_id, 
                ['twitter', 'reddit'], 
                { timeRange: '1 hour', includeIndirect: true }
            );

            for (const alertType of alert_types) {
                switch (alertType) {
                    case 'sentiment_spike':
                        await this.checkSentimentSpike(representative_id, mentions, alertConfig);
                        break;
                    case 'volume_spike':
                        await this.checkVolumeSpike(representative_id, mentions, alertConfig);
                        break;
                    case 'negative_sentiment':
                        await this.checkNegativeSentiment(representative_id, mentions, alertConfig);
                        break;
                    case 'viral_mention':
                        await this.checkViralMentions(representative_id, mentions, alertConfig);
                        break;
                }
            }
        } catch (error) {
            console.error(`Alert check error for rep ${repConfig.representative_id}:`, error);
        }
    }

    async checkTopicAlerts(topicConfig, alertConfig) {
        try {
            const { topic, alert_types } = topicConfig;
            
            // Get recent topic sentiment
            const sentiment = await this.trackTopicSentiment(
                topic, 
                ['twitter', 'reddit'], 
                { timeRange: '1 hour' }
            );

            for (const alertType of alert_types) {
                switch (alertType) {
                    case 'sentiment_shift':
                        await this.checkTopicSentimentShift(topic, sentiment, alertConfig);
                        break;
                    case 'controversy_spike':
                        await this.checkControversySpike(topic, sentiment, alertConfig);
                        break;
                    case 'trending_topic':
                        await this.checkTrendingTopic(topic, sentiment, alertConfig);
                        break;
                }
            }
        } catch (error) {
            console.error(`Topic alert check error for ${topicConfig.topic}:`, error);
        }
    }

    async checkSentimentSpike(representativeId, mentions, config) {
        const avgSentiment = mentions.mentions.reduce((sum, m) => sum + (m.sentiment_score || 0), 0) / mentions.mentions.length;
        
        if (Math.abs(avgSentiment) > 0.7) { // Strong sentiment
            await this.triggerAlert({
                type: 'sentiment_spike',
                subject_type: 'representative',
                subject_id: representativeId,
                severity: Math.abs(avgSentiment) > 0.8 ? 'high' : 'medium',
                message: `Sentiment spike detected: ${avgSentiment > 0 ? 'Very positive' : 'Very negative'} (${avgSentiment.toFixed(2)})`,
                data: {
                    sentiment_score: avgSentiment,
                    mention_count: mentions.mentions.length,
                    platforms: ['twitter', 'reddit']
                },
                config
            });
        }
    }

    async checkVolumeSpike(representativeId, mentions, config) {
        const mentionCount = mentions.mentions.length;
        
        if (mentionCount >= config.volume_thresholds.high) {
            await this.triggerAlert({
                type: 'volume_spike',
                subject_type: 'representative',
                subject_id: representativeId,
                severity: mentionCount >= config.volume_thresholds.viral ? 'high' : 'medium',
                message: `High mention volume detected: ${mentionCount} mentions in the last hour`,
                data: {
                    mention_count: mentionCount,
                    threshold_exceeded: mentionCount >= config.volume_thresholds.viral ? 'viral' : 'high'
                },
                config
            });
        }
    }

    async checkNegativeSentiment(representativeId, mentions, config) {
        const negativeMentions = mentions.mentions.filter(m => m.sentiment_score < config.sentiment_thresholds.negative);
        const negativeRatio = negativeMentions.length / mentions.mentions.length;
        
        if (negativeRatio > 0.7 && mentions.mentions.length > 10) { // Over 70% negative with significant volume
            await this.triggerAlert({
                type: 'negative_sentiment',
                subject_type: 'representative',
                subject_id: representativeId,
                severity: negativeRatio > 0.85 ? 'high' : 'medium',
                message: `High negative sentiment detected: ${(negativeRatio * 100).toFixed(1)}% of mentions are negative`,
                data: {
                    negative_ratio: negativeRatio,
                    total_mentions: mentions.mentions.length,
                    negative_mentions: negativeMentions.length
                },
                config
            });
        }
    }

    async triggerAlert(alert) {
        console.log(`🚨 ALERT TRIGGERED: ${alert.type} - ${alert.message}`);
        
        const alertRecord = {
            id: uuidv4(),
            alert_type: alert.type,
            subject_type: alert.subject_type,
            subject_id: alert.subject_id,
            severity: alert.severity,
            message: alert.message,
            alert_data: JSON.stringify(alert.data),
            triggered_at: new Date(),
            status: 'active'
        };

        // Store alert in database
        await this.storeAlert(alertRecord);

        // Send notifications through configured channels
        for (const channel of alert.config.notification_channels) {
            try {
                switch (channel) {
                    case 'email':
                        await this.sendEmailAlert(alertRecord);
                        break;
                    case 'webhook':
                        await this.sendWebhookAlert(alertRecord);
                        break;
                    case 'database':
                        // Already stored above
                        break;
                    case 'console':
                        console.log('📬 Console Alert:', alertRecord);
                        break;
                }
            } catch (error) {
                console.error(`Failed to send alert via ${channel}:`, error);
            }
        }

        return alertRecord;
    }

    async storeAlert(alertRecord) {
        await query(`
            INSERT INTO sentiment_alerts (
                id, alert_type, subject_type, subject_id, severity, message, 
                alert_data, triggered_at, status
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
            alertRecord.id, alertRecord.alert_type, alertRecord.subject_type,
            alertRecord.subject_id, alertRecord.severity, alertRecord.message,
            alertRecord.alert_data, alertRecord.triggered_at, alertRecord.status
        ]);
    }

    async sendEmailAlert(alert) {
        // Mock email sending - in production would use actual email service
        console.log('📧 Email Alert Sent:', {
            to: 'alerts@unioncivicplatform.com',
            subject: `Sentiment Alert: ${alert.alert_type}`,
            body: `${alert.message}\n\nTriggered at: ${alert.triggered_at}`
        });
    }

    async sendWebhookAlert(alert) {
        // Mock webhook - in production would POST to actual webhook URL
        console.log('🪝 Webhook Alert Sent:', {
            webhook_url: 'https://api.unioncivicplatform.com/webhooks/sentiment-alerts',
            payload: alert
        });
    }

    async storeAlertConfiguration(config) {
        await query(`
            INSERT INTO alert_configurations (
                config_name, configuration, created_at, active
            ) VALUES ($1, $2, $3, $4)
            ON CONFLICT (config_name) DO UPDATE SET
                configuration = EXCLUDED.configuration,
                updated_at = NOW()
        `, [
            'sentiment_alerts',
            JSON.stringify(config),
            new Date(),
            true
        ]);
    }

    async getActiveAlerts(filters = {}) {
        const { subject_type, severity, status = 'active', limit = 50 } = filters;
        
        let query = `
            SELECT * FROM sentiment_alerts 
            WHERE status = $1
        `;
        let params = [status];
        let paramCount = 1;

        if (subject_type) {
            query += ` AND subject_type = $${++paramCount}`;
            params.push(subject_type);
        }

        if (severity) {
            query += ` AND severity = $${++paramCount}`;
            params.push(severity);
        }

        query += ` ORDER BY triggered_at DESC LIMIT $${++paramCount}`;
        params.push(limit);

        const result = await query(query, params);
        return result.rows;
    }

    async acknowledgeAlert(alertId, userId) {
        await query(`
            UPDATE sentiment_alerts 
            SET status = 'acknowledged', 
                acknowledged_by = $2, 
                acknowledged_at = NOW()
            WHERE id = $1
        `, [alertId, userId]);
        
        console.log(`✅ Alert ${alertId} acknowledged by user ${userId}`);
    }

    // Mock method to demonstrate alert system capabilities
    async demonstrateAlertSystem() {
        console.log('🎭 Demonstrating Sentiment Alert System...');
        
        const demoConfig = {
            representatives: [
                { 
                    representative_id: '1', 
                    alert_types: ['sentiment_spike', 'volume_spike', 'negative_sentiment'] 
                }
            ],
            topics: [
                { 
                    topic: 'healthcare', 
                    alert_types: ['sentiment_shift', 'controversy_spike'] 
                }
            ],
            channels: ['console', 'database'],
            frequency: 'immediate'
        };

        // Setup alert system
        const setup = await this.setupSentimentAlerts(demoConfig);
        
        // Simulate some alerts
        await this.triggerAlert({
            type: 'demo_alert',
            subject_type: 'representative',
            subject_id: '1',
            severity: 'medium',
            message: 'Demo: Sentiment spike detected in healthcare discussions',
            data: { demo: true, sentiment_score: -0.75 },
            config: demoConfig
        });

        return {
            success: true,
            message: 'Alert system demonstration complete',
            setup: setup
        };
    }
}

export default new SocialSentimentService();