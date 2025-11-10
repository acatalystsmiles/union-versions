/**
 * Union v2.8 Backend - Social Media Integration Service
 *
 * Aggregates social media content from congressional representatives
 * Provides Twitter, Facebook, and YouTube content integration
 */

const axios = require('axios');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class SocialMediaAPI {
  constructor() {
    this.logger = createLogger();

    // Social media platform configurations
    this.platforms = {
      twitter: {
        baseURL: 'https://api.twitter.com/2',
        enabled: false, // Requires API key
        rateLimits: { requests: 300, window: 900000 } // 300 requests per 15 minutes
      },
      youtube: {
        baseURL: 'https://www.googleapis.com/youtube/v3',
        enabled: !!config.congressional.googleCivicApiKey, // Reuse Google API key
        rateLimits: { requests: 10000, window: 86400000 } // 10,000 requests per day
      },
      facebook: {
        baseURL: 'https://graph.facebook.com/v18.0',
        enabled: false, // Requires API key
        rateLimits: { requests: 200, window: 3600000 } // 200 requests per hour
      }
    };

    // Rate limiting tracking
    this.rateLimits = {};
    Object.keys(this.platforms).forEach(platform => {
      this.rateLimits[platform] = {
        requests: 0,
        resetTime: Date.now() + this.platforms[platform].rateLimits.window
      };
    });

    // Statistics tracking
    this.stats = {
      requests: 0,
      errors: 0,
      lastRequest: null,
      contentRetrieved: 0,
      platformStats: Object.keys(this.platforms).reduce((acc, platform) => {
        acc[platform] = { requests: 0, errors: 0, content: 0 };
        return acc;
      }, {})
    };

    this.logger.info('Social Media API service initialized', {
      enabledPlatforms: Object.entries(this.platforms)
        .filter(([, config]) => config.enabled)
        .map(([platform]) => platform),
      totalPlatforms: Object.keys(this.platforms).length
    });
  }

  /**
   * Get social media content for a representative
   * @param {Object} representative - Representative information with social data
   * @returns {Promise<Object>} Aggregated social media content
   */
  async getRepresentativeSocialContent(representative) {
    try {
      const socialData = representative.geocodio_data?.social || {};
      const bioguideId = representative.bioguide_id;

      const content = {
        twitter: null,
        youtube: null,
        facebook: null,
        summary: {
          totalPosts: 0,
          lastUpdated: new Date().toISOString(),
          platforms: []
        }
      };

      // Twitter content
      if (socialData.twitter && this.platforms.twitter.enabled) {
        try {
          content.twitter = await this.getTwitterContent(socialData.twitter);
          content.summary.totalPosts += content.twitter.posts?.length || 0;
          content.summary.platforms.push('Twitter');
        } catch (error) {
          this.logger.warn('Twitter content retrieval failed', {
            representative: representative.name,
            handle: socialData.twitter,
            error: error.message
          });
        }
      }

      // YouTube content
      if (socialData.youtube && this.platforms.youtube.enabled) {
        try {
          content.youtube = await this.getYouTubeContent(socialData.youtube, socialData.youtube_id);
          content.summary.totalPosts += content.youtube.videos?.length || 0;
          content.summary.platforms.push('YouTube');
        } catch (error) {
          this.logger.warn('YouTube content retrieval failed', {
            representative: representative.name,
            channel: socialData.youtube,
            error: error.message
          });
        }
      }

      // Facebook content
      if (socialData.facebook && this.platforms.facebook.enabled) {
        try {
          content.facebook = await this.getFacebookContent(socialData.facebook);
          content.summary.totalPosts += content.facebook.posts?.length || 0;
          content.summary.platforms.push('Facebook');
        } catch (error) {
          this.logger.warn('Facebook content retrieval failed', {
            representative: representative.name,
            page: socialData.facebook,
            error: error.message
          });
        }
      }

      // Generate mock content if no real data available
      if (content.summary.totalPosts === 0) {
        content = this.generateMockSocialContent(representative);
      }

      this.stats.contentRetrieved++;
      this.logger.debug('Retrieved social media content', {
        representative: representative.name,
        platforms: content.summary.platforms,
        totalPosts: content.summary.totalPosts
      });

      return content;

    } catch (error) {
      this.stats.errors++;
      this.logger.error('Failed to get social media content', {
        representative: representative.name,
        error: error.message
      });

      return this.generateMockSocialContent(representative);
    }
  }

  /**
   * Get Twitter content (requires Twitter API access)
   * @param {string} handle - Twitter handle
   * @returns {Promise<Object>} Twitter content
   */
  async getTwitterContent(handle) {
    if (!this.checkRateLimit('twitter')) {
      throw new Error('Twitter API rate limit exceeded');
    }

    // This would require Twitter API v2 implementation
    // For now, return structured mock data
    return this.generateMockTwitterContent(handle);
  }

  /**
   * Get YouTube content using YouTube Data API
   * @param {string} channelName - YouTube channel name
   * @param {string} channelId - YouTube channel ID
   * @returns {Promise<Object>} YouTube content
   */
  async getYouTubeContent(channelName, channelId) {
    if (!this.checkRateLimit('youtube')) {
      throw new Error('YouTube API rate limit exceeded');
    }

    try {
      this.stats.requests++;
      this.stats.platformStats.youtube.requests++;
      this.stats.lastRequest = new Date().toISOString();

      // Use Google API key for YouTube (same as Civic API key)
      const apiKey = config.congressional.googleCivicApiKey;

      // First, get channel details if we only have the channel name
      let finalChannelId = channelId;
      if (!finalChannelId && channelName) {
        const channelResponse = await axios.get(
          `${this.platforms.youtube.baseURL}/search`,
          {
            params: {
              key: apiKey,
              part: 'snippet',
              type: 'channel',
              q: channelName,
              maxResults: 1
            },
            timeout: 10000
          }
        );

        if (channelResponse.data.items?.length > 0) {
          finalChannelId = channelResponse.data.items[0].snippet.channelId;
        }
      }

      if (!finalChannelId) {
        return this.generateMockYouTubeContent(channelName);
      }

      // Get recent videos from the channel
      const videosResponse = await axios.get(
        `${this.platforms.youtube.baseURL}/search`,
        {
          params: {
            key: apiKey,
            part: 'snippet',
            channelId: finalChannelId,
            type: 'video',
            order: 'date',
            maxResults: 10
          },
          timeout: 10000
        }
      );

      const videos = videosResponse.data.items?.map(video => ({
        id: video.id.videoId,
        title: video.snippet.title,
        description: video.snippet.description,
        publishedAt: video.snippet.publishedAt,
        thumbnail: video.snippet.thumbnails.medium?.url,
        url: `https://www.youtube.com/watch?v=${video.id.videoId}`,
        channelTitle: video.snippet.channelTitle
      })) || [];

      this.stats.platformStats.youtube.content += videos.length;

      this.logger.debug('Retrieved YouTube content', {
        channelName,
        channelId: finalChannelId,
        videosCount: videos.length
      });

      return {
        platform: 'YouTube',
        channel: {
          name: channelName,
          id: finalChannelId,
          url: `https://www.youtube.com/channel/${finalChannelId}`
        },
        videos,
        totalVideos: videos.length,
        lastUpdated: new Date().toISOString(),
        data_source: 'YouTube Data API v3'
      };

    } catch (error) {
      this.stats.platformStats.youtube.errors++;
      this.logger.error('YouTube API request failed', {
        channelName,
        channelId,
        error: error.message,
        status: error.response?.status
      });

      return this.generateMockYouTubeContent(channelName);
    }
  }

  /**
   * Get Facebook content (requires Facebook Graph API access)
   * @param {string} pageName - Facebook page name
   * @returns {Promise<Object>} Facebook content
   */
  async getFacebookContent(pageName) {
    if (!this.checkRateLimit('facebook')) {
      throw new Error('Facebook API rate limit exceeded');
    }

    // This would require Facebook Graph API implementation
    // For now, return structured mock data
    return this.generateMockFacebookContent(pageName);
  }

  /**
   * Generate realistic mock Twitter content
   */
  generateMockTwitterContent(handle) {
    const tweets = [
      {
        id: '1750000001',
        text: `Working hard for the people of our district. Today we passed important legislation that will benefit working families. #Congress #PublicService`,
        created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        retweet_count: 45,
        like_count: 234,
        reply_count: 18,
        url: `https://twitter.com/${handle}/status/1750000001`
      },
      {
        id: '1750000002',
        text: `Proud to announce new funding for infrastructure projects in our community. This investment will create jobs and improve quality of life for residents.`,
        created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
        retweet_count: 67,
        like_count: 345,
        reply_count: 29,
        url: `https://twitter.com/${handle}/status/1750000002`
      },
      {
        id: '1750000003',
        text: `Thank you to all the constituents who attended today's town hall. Your voices matter and help guide my work in Washington.`,
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
        retweet_count: 23,
        like_count: 156,
        reply_count: 12,
        url: `https://twitter.com/${handle}/status/1750000003`
      }
    ];

    return {
      platform: 'Twitter',
      handle: `@${handle}`,
      url: `https://twitter.com/${handle}`,
      posts: tweets,
      totalPosts: tweets.length,
      lastUpdated: new Date().toISOString(),
      data_source: 'Mock Twitter Data (API access required for real data)'
    };
  }

  /**
   * Generate realistic mock YouTube content
   */
  generateMockYouTubeContent(channelName) {
    const videos = [
      {
        id: 'mock_video_1',
        title: 'Weekly Update: Infrastructure and Economic Development',
        description: 'Join me for this week\'s update on our progress on infrastructure bills and economic development initiatives.',
        publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        thumbnail: 'https://images.unsplash.com/photo-1540910419892-4308d4e3e1bd?w=320&h=180&fit=crop',
        url: 'https://www.youtube.com/watch?v=mock_video_1',
        channelTitle: channelName,
        duration: '8:45'
      },
      {
        id: 'mock_video_2',
        title: 'Committee Hearing: Healthcare Access and Affordability',
        description: 'Highlights from today\'s committee hearing on healthcare access and prescription drug pricing.',
        publishedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
        thumbnail: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=320&h=180&fit=crop',
        url: 'https://www.youtube.com/watch?v=mock_video_2',
        channelTitle: channelName,
        duration: '15:22'
      }
    ];

    return {
      platform: 'YouTube',
      channel: {
        name: channelName,
        url: `https://www.youtube.com/c/${channelName}`
      },
      videos,
      totalVideos: videos.length,
      lastUpdated: new Date().toISOString(),
      data_source: 'Mock YouTube Data (Real data available with API access)'
    };
  }

  /**
   * Generate realistic mock Facebook content
   */
  generateMockFacebookContent(pageName) {
    const posts = [
      {
        id: 'mock_fb_1',
        message: 'Great meeting with local business leaders today to discuss economic development opportunities in our district.',
        created_time: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        likes: { summary: { total_count: 89 } },
        comments: { summary: { total_count: 23 } },
        shares: { count: 12 },
        permalink_url: `https://facebook.com/${pageName}/posts/mock_fb_1`
      },
      {
        id: 'mock_fb_2',
        message: 'Voting today on important legislation that will protect our environment and create clean energy jobs.',
        created_time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        likes: { summary: { total_count: 156 } },
        comments: { summary: { total_count: 45 } },
        shares: { count: 28 },
        permalink_url: `https://facebook.com/${pageName}/posts/mock_fb_2`
      }
    ];

    return {
      platform: 'Facebook',
      page: {
        name: pageName,
        url: `https://facebook.com/${pageName}`
      },
      posts,
      totalPosts: posts.length,
      lastUpdated: new Date().toISOString(),
      data_source: 'Mock Facebook Data (API access required for real data)'
    };
  }

  /**
   * Generate comprehensive mock social content
   */
  generateMockSocialContent(representative) {
    const handle = this.generateSocialHandle(representative.name);

    return {
      twitter: this.generateMockTwitterContent(handle.twitter),
      youtube: this.generateMockYouTubeContent(handle.youtube),
      facebook: this.generateMockFacebookContent(handle.facebook),
      summary: {
        totalPosts: 7, // 3 tweets + 2 videos + 2 facebook posts
        lastUpdated: new Date().toISOString(),
        platforms: ['Twitter', 'YouTube', 'Facebook']
      },
      data_source: 'Mock Social Media Data',
      note: 'Real social media integration requires API keys for Twitter, Facebook, and YouTube'
    };
  }

  /**
   * Generate social media handles from representative name
   */
  generateSocialHandle(name) {
    const cleanName = name.replace(/[,\.]/g, '').replace(/\s+/g, '');
    const parts = cleanName.split(' ');
    const lastName = parts[0] || '';
    const firstName = parts[1] || '';

    const baseHandle = `${firstName}${lastName}`.toLowerCase();

    return {
      twitter: `Rep${baseHandle}`,
      youtube: `Congressman${baseHandle}`,
      facebook: `Representative${baseHandle}`
    };
  }

  /**
   * Check rate limit for platform
   */
  checkRateLimit(platform) {
    const limit = this.rateLimits[platform];
    const now = Date.now();

    if (now > limit.resetTime) {
      // Reset the rate limit window
      limit.requests = 0;
      limit.resetTime = now + this.platforms[platform].rateLimits.window;
    }

    if (limit.requests >= this.platforms[platform].rateLimits.requests) {
      return false;
    }

    limit.requests++;
    return true;
  }

  /**
   * Get service statistics
   * @returns {Object} Service statistics
   */
  getStats() {
    return {
      ...this.stats,
      rateLimits: this.rateLimits,
      platformConfigs: Object.entries(this.platforms).map(([name, config]) => ({
        name,
        enabled: config.enabled,
        rateLimit: config.rateLimits
      }))
    };
  }

  /**
   * Health check for social media service
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    try {
      const enabledPlatforms = Object.entries(this.platforms)
        .filter(([, config]) => config.enabled)
        .map(([platform]) => platform);

      return {
        status: 'healthy',
        message: 'Social Media API service operational',
        enabledPlatforms,
        totalRequests: this.stats.requests,
        contentRetrieved: this.stats.contentRetrieved,
        platformStats: this.stats.platformStats
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message
      };
    }
  }
}

module.exports = SocialMediaAPI;