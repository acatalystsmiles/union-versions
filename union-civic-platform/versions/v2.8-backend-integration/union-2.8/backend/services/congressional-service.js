/**
 * Union v2.8 Backend - Congressional Service
 *
 * Service layer for fetching and processing congressional representative data
 * Integrates with ProPublica Congress API and provides caching
 * Enhanced version of the frontend data integration layer
 */

const axios = require('axios');
const NodeCache = require('node-cache');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');
const { ExternalAPIError, createCongressionalAPIError } = require('../middleware/error-handler');
const PhotoService = require('./photo-service');
const CongressGovAPI = require('./congress-gov-api');
const GoogleCivicAPI = require('./google-civic-api');
const GeocodioAPI = require('./geocodio-api');
const ProPublicaCampaignFinanceAPI = require('./propublica-campaign-finance-api');
const ZipCodeService = require('./zip-code-service');
const AICongressionalService = require('./ai-congressional-service');
const CongressBillsAPI = require('./congress-bills-api');
const AICampaignFinanceService = require('./ai-campaign-finance');
const SocialMediaAPI = require('./social-media-api');
const { circuitBreakerManager, CircuitBreakerOpenError } = require('../middleware/circuit-breaker');
const { rateLimitManager } = require('../middleware/rate-limiter');

class CongressionalService {
  constructor() {
    this.logger = createLogger();
    this.cache = new NodeCache({
      stdTTL: config.cache.ttl,
      checkperiod: config.cache.checkPeriod,
      useClones: false
    });

    // Initialize photo service
    this.photoService = new PhotoService();

    // Initialize Congress.gov API
    this.congressGovAPI = new CongressGovAPI();

    // Initialize Google Civic API (deprecated)
    this.googleCivicAPI = new GoogleCivicAPI();

    // Initialize Geocodio API (primary ZIP code mapping)
    this.geocodioAPI = new GeocodioAPI();

    // Initialize ProPublica Campaign Finance API
    this.campaignFinanceAPI = new ProPublicaCampaignFinanceAPI();

    // Initialize ZIP Code Service for universal ZIP code support
    this.zipCodeService = new ZipCodeService();

    // Initialize AI Congressional Service for data supplementation
    this.aiService = new AICongressionalService();

    // Initialize Congress Bills API for legislative tracking
    this.billsAPI = new CongressBillsAPI();

    // Initialize AI Campaign Finance Service for campaign data analysis
    this.aiCampaignFinance = new AICampaignFinanceService();

    // Initialize Social Media API for representative content
    this.socialMediaAPI = new SocialMediaAPI();

    // Initialize circuit breakers for external services
    this.congressGovBreaker = circuitBreakerManager.getBreaker('congress-gov', {
      failureThreshold: 5,
      resetTimeout: 60000,
      monitoringPeriod: 10000
    });

    this.googleCivicBreaker = circuitBreakerManager.getBreaker('google-civic', {
      failureThreshold: 3,
      resetTimeout: 30000,
      monitoringPeriod: 10000
    });

    this.geocodioBreaker = circuitBreakerManager.getBreaker('geocodio', {
      failureThreshold: 3,
      resetTimeout: 30000,
      monitoringPeriod: 10000
    });

    this.propublicaBreaker = circuitBreakerManager.getBreaker('propublica', {
      failureThreshold: 5,
      resetTimeout: 60000,
      monitoringPeriod: 10000
    });

    // Configure rate limiters for each service
    rateLimitManager.createLimiter('congress-gov', {
      capacity: 50,
      refillRate: 5,
      refillPeriod: 1000,
      windowMs: 60000,
      maxRequests: 60,
      adaptive: true,
      baseLimit: 50,
      adaptiveOptions: {
        minLimit: 10,
        maxLimit: 100,
        adjustmentFactor: 0.15
      }
    });

    rateLimitManager.createLimiter('google-civic', {
      capacity: 100,
      refillRate: 10,
      refillPeriod: 1000,
      windowMs: 60000,
      maxRequests: 100,
      adaptive: true,
      baseLimit: 100
    });

    rateLimitManager.createLimiter('geocodio', {
      capacity: 200,
      refillRate: 20,
      refillPeriod: 1000,
      windowMs: 60000,
      maxRequests: 200,
      adaptive: true,
      baseLimit: 200
    });

    rateLimitManager.createLimiter('propublica', {
      capacity: 30,
      refillRate: 3,
      refillPeriod: 1000,
      windowMs: 60000,
      maxRequests: 30,
      adaptive: true,
      baseLimit: 30
    });

    // Statistics tracking
    this.stats = {
      apiCalls: 0,
      cacheHits: 0,
      cacheMisses: 0,
      errors: 0,
      lastError: null,
      startTime: Date.now()
    };

    // Configure axios for Congressional API
    this.apiClient = axios.create({
      baseURL: config.congressional.propublicaBaseUrl,
      timeout: config.congressional.timeout,
      headers: {
        'X-API-Key': config.congressional.propublicaApiKey || '',
        'User-Agent': 'Union-v2.8-Civic-Platform/2.8.0'
      }
    });

    this.logger.info('Congressional Service initialized', {
      mockDataEnabled: config.development.enableMockData,
      cacheTTL: config.cache.ttl,
      apiConfigured: !!config.congressional.propublicaApiKey,
      circuitBreakers: ['congress-gov', 'google-civic', 'geocodio', 'propublica'],
      rateLimiters: ['congress-gov', 'google-civic', 'geocodio', 'propublica']
    });
  }

  /**
   * Get representatives by ZIP code
   * Main method called by API routes
   */
  async getRepresentativesByZip(zipCode) {
    const cacheKey = `zip_${zipCode}`;

    try {
      // Check cache first
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.stats.cacheHits++;
        this.logger.logCacheOperation('get', cacheKey, true);

        // Mark as cached for response metadata
        return cached.map(rep => ({ ...rep, cached: true }));
      }

      this.stats.cacheMisses++;
      this.logger.logCacheOperation('get', cacheKey, false);

      let representatives;

      // Try comprehensive approach: Congress.gov with AI supplementation
      if (config.congressional.congressGovApiKey && !config.development.enableMockData) {
        try {
          representatives = await this.fetchEnhancedRepresentatives(zipCode);
          this.logger.info('Fetched enhanced representatives (API + AI)', { zipCode, count: representatives.length });
        } catch (error) {
          this.logger.warn('Enhanced API failed, falling back to AI only', { zipCode, error: error.message });
          representatives = await this.aiService.getRepresentativesByZip(zipCode);
          this.logger.info('Using AI-only representatives (fallback)', { zipCode, count: representatives.length });
        }
      } else {
        representatives = await this.generateMockRepresentatives(zipCode);
        this.logger.info('Using enhanced mock data for representatives', { zipCode });
      }

      // Cache the results
      this.cache.set(cacheKey, representatives, config.cache.ttl);
      this.logger.logCacheOperation('set', cacheKey, null, config.cache.ttl);

      return representatives;

    } catch (error) {
      this.stats.errors++;
      this.stats.lastError = {
        message: error.message,
        timestamp: new Date().toISOString(),
        zipCode
      };

      this.logger.error('Failed to get representatives', {
        zipCode,
        error: error.message,
        stack: error.stack
      });

      // Use enhanced degradation handling
      try {
        return await this.handleServiceDegradation(zipCode, 'primary', error);
      } catch (degradationError) {
        this.logger.error('All fallback mechanisms failed', {
          zipCode,
          originalError: error.message,
          degradationError: degradationError.message
        });
        throw createCongressionalAPIError(error, 'fetch representatives');
      }
    }
  }

  /**
   * Fetch enhanced representatives using Geocodio + Congress.gov APIs with AI supplementation
   * This combines precise ZIP code mapping with official API data and AI knowledge for complete coverage
   */
  async fetchEnhancedRepresentatives(zipCode) {
    const startTime = Date.now();

    try {
      // First try Geocodio API for precise ZIP-to-district mapping
      if (config.congressional.geocodioApiKey) {
        try {
          const geocodioData = await this.fetchGeocodioRepresentatives(zipCode);

          this.logger.info('Retrieved representatives via Geocodio + Congress.gov approach', {
            zipCode,
            count: geocodioData.length,
            duration: Date.now() - startTime
          });

          return geocodioData;
        } catch (geocodioError) {
          this.logger.warn('Geocodio approach failed, falling back to Google Civic', {
            zipCode,
            error: geocodioError.message
          });

          // Fallback to Google Civic if available
          if (config.congressional.googleCivicApiKey) {
            try {
              const hybridData = await this.fetchHybridRepresentatives(zipCode);

              this.logger.info('Retrieved representatives via Google Civic fallback', {
                zipCode,
                count: hybridData.length,
                duration: Date.now() - startTime
              });

              return hybridData;
            } catch (hybridError) {
              this.logger.warn('Google Civic hybrid approach also failed, falling back to Congress.gov only', {
                zipCode,
                error: hybridError.message
              });
            }
          }
        }
      }

      // Fallback to Congress.gov with algorithmic ZIP mapping
      const congressData = await this.fetchCongressGovRepresentatives(zipCode);

      // If we got incomplete data (missing senators), supplement with AI
      if (congressData.length < 3) {
        this.logger.info('Congress.gov data incomplete, supplementing with AI', {
          zipCode,
          foundCount: congressData.length
        });

        const aiData = await this.aiService.getRepresentativesByZip(zipCode);
        const enhancedData = this.mergeAPIandAIData(congressData, aiData, zipCode);

        this.logger.info('Enhanced data with AI supplementation', {
          zipCode,
          originalCount: congressData.length,
          finalCount: enhancedData.length,
          duration: Date.now() - startTime
        });

        return enhancedData;
      }

      return congressData;

    } catch (error) {
      this.logger.error('Enhanced representatives fetch failed', {
        zipCode,
        error: error.message,
        duration: Date.now() - startTime
      });

      // Fall back to AI-only
      return await this.aiService.getRepresentativesByZip(zipCode);
    }
  }

  /**
   * Merge Congress.gov API data with AI supplementation intelligently
   * @param {Array} apiData - Data from Congress.gov API
   * @param {Array} aiData - Data from AI service
   * @param {string} zipCode - ZIP code for context
   * @returns {Array} Merged representative data
   */
  mergeAPIandAIData(apiData, aiData, zipCode) {
    const merged = [...apiData];

    // Identify what's missing
    const hasHouseRep = apiData.some(rep => rep.role === 'Representative');
    const senatorCount = apiData.filter(rep => rep.role === 'Senator').length;

    // Add missing senators from AI data
    if (senatorCount < 2) {
      const aiSenators = aiData.filter(rep => rep.role === 'Senator');
      const neededSenators = 2 - senatorCount;

      for (let i = 0; i < neededSenators && i < aiSenators.length; i++) {
        merged.push({
          ...aiSenators[i],
          data_source: 'AI Congressional Knowledge (API supplemented)',
          supplemented_reason: 'Congress.gov API incomplete'
        });
      }
    }

    // Add missing house representative from AI data if needed
    if (!hasHouseRep) {
      const aiHouseRep = aiData.find(rep => rep.role === 'Representative');
      if (aiHouseRep) {
        merged.push({
          ...aiHouseRep,
          data_source: 'AI Congressional Knowledge (API supplemented)',
          supplemented_reason: 'Congress.gov API incomplete'
        });
      }
    }

    this.logger.debug('Merged API and AI data', {
      zipCode,
      originalAPI: apiData.length,
      addedAI: merged.length - apiData.length,
      final: merged.length
    });

    return merged.slice(0, 3); // Ensure exactly 3 representatives
  }

  /**
   * Fetch live representatives from ProPublica API
   * This is a placeholder - real implementation would need ZIP-to-district mapping
   */
  async fetchLiveRepresentatives(zipCode) {
    const startTime = Date.now();

    try {
      this.stats.apiCalls++;

      // Note: ProPublica API doesn't directly support ZIP code lookup
      // In production, we'd need a ZIP-to-district mapping service
      // For now, we'll simulate the API call structure

      const response = await this.apiClient.get('/members/house/current.json');

      const duration = Date.now() - startTime;
      this.logger.logApiCall('ProPublica', 'GET', '/members/house/current.json', 200, duration);

      // This is a placeholder - we'd actually process the response
      // and map it to the ZIP code's congressional district
      return await this.generateMockRepresentatives(zipCode);

    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.logApiCall(
        'ProPublica',
        'GET',
        '/members/house/current.json',
        error.response?.status || 0,
        duration,
        { error: error.message }
      );

      throw error;
    }
  }

  /**
   * Fetch representatives from Congress.gov API
   * @param {string} zipCode - ZIP code to lookup
   * @returns {Promise<Array>} Array of representatives
   */
  async fetchCongressGovRepresentatives(zipCode) {
    const startTime = Date.now();
    const requestId = `congress-gov-${zipCode}-${Date.now()}`;

    try {
      // Check rate limit first
      const rateLimitResult = rateLimitManager.checkLimit('congress-gov', requestId, 'adaptive');
      if (!rateLimitResult.allowed) {
        throw new Error(`Rate limit exceeded for Congress.gov API. Try again in ${Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000)} seconds.`);
      }

      this.stats.apiCalls++;

      // Get location info for the ZIP code
      const location = this.getLocationFromZip(zipCode);
      if (!location) {
        throw new Error('Invalid or unsupported ZIP code');
      }

      const { state, stateCode, district } = location;

      // Wrap API calls in circuit breaker
      const senators = await this.congressGovBreaker.execute(async () => {
        return await this.congressGovAPI.getMembersByState(stateCode, 'senate');
      });

      const houseReps = await this.congressGovBreaker.execute(async () => {
        return await this.congressGovAPI.getMembersByDistrict(stateCode, district);
      });

      // Combine senators and house reps
      const allMembers = [...senators, ...houseReps];

      // Transform to Union format
      const representatives = allMembers.map(member => {
        const transformed = this.congressGovAPI.transformMemberData(member);

        // Enhanced with our photo service for better photos when available
        const enhancedPhotoUrl = this.photoService.getPhotoUrl(
          transformed.name,
          transformed.role.toLowerCase() === 'senator' ? 'senate' : 'house',
          transformed.district || 1,
          transformed.bioguide_id
        );

        // Prioritize GovTrack photos when available, otherwise use Congress.gov photo
        const realPhotoUrl = this.photoService.getRealPhoto(transformed.name);
        if (realPhotoUrl) {
          transformed.photo_url = realPhotoUrl;
        } else if (!transformed.photo_url || transformed.photo_url.includes('unsplash')) {
          transformed.photo_url = enhancedPhotoUrl;
        }

        return transformed;
      });

      const duration = Date.now() - startTime;

      // Update metrics for adaptive rate limiting
      rateLimitManager.updateMetrics('congress-gov', duration, false);

      this.logger.info('Retrieved representatives from Congress.gov API', {
        zipCode,
        state: stateCode,
        district,
        senators: senators.length,
        houseReps: houseReps.length,
        total: representatives.length,
        duration: `${duration}ms`,
        rateLimitStatus: rateLimitResult.strategy
      });

      return representatives;

    } catch (error) {
      const duration = Date.now() - startTime;

      // Update metrics for failures
      const isCircuitBreakerError = error instanceof CircuitBreakerOpenError;
      rateLimitManager.updateMetrics('congress-gov', duration, true);

      this.logger.error('Congress.gov API request failed', {
        zipCode,
        error: error.message,
        errorType: isCircuitBreakerError ? 'CircuitBreaker' : 'API',
        duration: `${duration}ms`
      });

      // Fallback to mock data if Congress.gov API fails
      this.logger.warn('Falling back to mock data due to API failure', { zipCode });
      return this.generateMockRepresentatives(zipCode);
    }
  }

  /**
   * Fetch representatives using hybrid Google Civic + Congress.gov approach
   * Uses Google Civic API for ZIP-to-district mapping, then Congress.gov for detailed data
   * @param {string} zipCode - ZIP code to lookup
   * @returns {Promise<Array>} Array of representatives
   */
  async fetchHybridRepresentatives(zipCode) {
    const startTime = Date.now();
    const requestId = `hybrid-${zipCode}-${Date.now()}`;

    try {
      // Check rate limits for both services
      const googleRateLimit = rateLimitManager.checkLimit('google-civic', requestId, 'adaptive');
      const congressRateLimit = rateLimitManager.checkLimit('congress-gov', requestId, 'adaptive');

      if (!googleRateLimit.allowed) {
        throw new Error(`Rate limit exceeded for Google Civic API. Try again in ${Math.ceil((googleRateLimit.resetTime - Date.now()) / 1000)} seconds.`);
      }

      if (!congressRateLimit.allowed) {
        throw new Error(`Rate limit exceeded for Congress.gov API. Try again in ${Math.ceil((congressRateLimit.resetTime - Date.now()) / 1000)} seconds.`);
      }

      this.stats.apiCalls++;

      // Step 1: Use Google Civic API to map ZIP code to congressional district (with circuit breaker)
      const civicData = await this.googleCivicBreaker.execute(async () => {
        return await this.googleCivicAPI.getDistrictsByZip(zipCode);
      });

      if (!civicData.stateCode || !civicData.congressionalDistrict) {
        throw new Error('Could not determine congressional district for ZIP code');
      }

      const { stateCode, congressionalDistrict, state } = civicData;

      // Step 2: Use Congress.gov API to get detailed representative data (with circuit breaker)
      // Get senators for the state
      const senators = await this.congressGovBreaker.execute(async () => {
        return await this.congressGovAPI.getMembersByState(stateCode, 'senate');
      });

      // Get house representative for the district
      const houseReps = await this.congressGovBreaker.execute(async () => {
        return await this.congressGovAPI.getMembersByDistrict(stateCode, congressionalDistrict);
      });

      // Combine senators and house reps
      const allMembers = [...senators, ...houseReps];

      // Transform to Union format with enhanced photos
      const representatives = allMembers.map(member => {
        const transformed = this.congressGovAPI.transformMemberData(member);

        // Enhanced with our photo service for better photos when available
        const enhancedPhotoUrl = this.photoService.getPhotoUrl(
          transformed.name,
          transformed.role.toLowerCase() === 'senator' ? 'senate' : 'house',
          transformed.district || 1,
          transformed.bioguide_id
        );

        // Prioritize GovTrack photos when available, otherwise use Congress.gov photo
        const realPhotoUrl = this.photoService.getRealPhoto(transformed.name);
        if (realPhotoUrl) {
          transformed.photo_url = realPhotoUrl;
        } else if (!transformed.photo_url || transformed.photo_url.includes('unsplash')) {
          transformed.photo_url = enhancedPhotoUrl;
        }

        // Add hybrid data source attribution
        transformed.data_source = 'Hybrid: Google Civic + Congress.gov APIs';
        transformed.district_source = 'Google Civic Information API';
        transformed.representative_source = 'Congress.gov API (Library of Congress)';

        return transformed;
      });

      const duration = Date.now() - startTime;

      // Update metrics for both services
      rateLimitManager.updateMetrics('google-civic', duration / 2, false);
      rateLimitManager.updateMetrics('congress-gov', duration / 2, false);

      this.logger.info('Retrieved representatives via hybrid API approach', {
        zipCode,
        state: state,
        stateCode: stateCode,
        district: congressionalDistrict,
        senators: representatives.filter(r => r.role === 'Senator').length,
        houseReps: representatives.filter(r => r.role === 'Representative').length,
        total: representatives.length,
        duration: `${duration}ms`,
        rateLimitStatus: {
          google: googleRateLimit.strategy,
          congress: congressRateLimit.strategy
        }
      });

      return representatives;

    } catch (error) {
      const duration = Date.now() - startTime;

      // Update metrics for failures
      const isCircuitBreakerError = error instanceof CircuitBreakerOpenError;
      rateLimitManager.updateMetrics('google-civic', duration / 2, true);
      rateLimitManager.updateMetrics('congress-gov', duration / 2, true);

      this.logger.error('Hybrid API request failed', {
        zipCode,
        error: error.message,
        errorType: isCircuitBreakerError ? 'CircuitBreaker' : 'API',
        duration: `${duration}ms`
      });

      throw error;
    }
  }

  /**
   * Fetch representatives using Geocodio API complete data
   * Uses Geocodio API for both ZIP-to-district mapping and representative details
   * @param {string} zipCode - ZIP code to lookup
   * @returns {Promise<Array>} Array of representatives
   */
  async fetchGeocodioRepresentatives(zipCode) {
    const startTime = Date.now();
    const requestId = `geocodio-${zipCode}-${Date.now()}`;

    try {
      // Check rate limit for Geocodio API
      const geocodioRateLimit = rateLimitManager.checkLimit('geocodio', requestId, 'adaptive');
      if (!geocodioRateLimit.allowed) {
        throw new Error(`Rate limit exceeded for Geocodio API. Try again in ${Math.ceil((geocodioRateLimit.resetTime - Date.now()) / 1000)} seconds.`);
      }

      this.stats.apiCalls++;

      // Use Geocodio API to get complete representative data (with circuit breaker)
      const representatives = await this.geocodioBreaker.execute(async () => {
        return await this.geocodioAPI.getRepresentativesByZip(zipCode);
      });

      if (!representatives || representatives.length === 0) {
        throw new Error('No representatives found for ZIP code');
      }

      // Enhance photos using our photo service (optional, Geocodio already provides photos)
      const enhancedRepresentatives = representatives.map(rep => {
        // Check if we have a better photo in our photo service
        const realPhotoUrl = this.photoService.getRealPhoto(rep.name);
        if (realPhotoUrl && !rep.photo_url.includes('congress.gov')) {
          rep.photo_url = realPhotoUrl;
        }

        return rep;
      });

      const duration = Date.now() - startTime;

      // Update metrics for Geocodio service
      rateLimitManager.updateMetrics('geocodio', duration, false);

      // Extract district info for logging
      const districtInfo = representatives[0]?.geocodio_data;

      this.logger.info('Retrieved representatives via Geocodio API (complete data)', {
        zipCode,
        senators: representatives.filter(r => r.role === 'Senator').length,
        houseReps: representatives.filter(r => r.role === 'Representative').length,
        total: representatives.length,
        duration: `${duration}ms`,
        geocodioConfidence: representatives[0]?.confidence,
        geocodioAccuracy: districtInfo?.accuracy,
        rateLimitStatus: geocodioRateLimit.strategy,
        congressNumber: districtInfo?.congress_number,
        congressYears: districtInfo?.congress_years
      });

      return enhancedRepresentatives;

    } catch (error) {
      const duration = Date.now() - startTime;

      // Update metrics for failures
      const isCircuitBreakerError = error instanceof CircuitBreakerOpenError;
      rateLimitManager.updateMetrics('geocodio', duration, true);

      this.logger.error('Geocodio API request failed', {
        zipCode,
        error: error.message,
        errorType: isCircuitBreakerError ? 'CircuitBreaker' : 'API',
        duration: `${duration}ms`
      });

      throw error;
    }
  }

  /**
   * Fetch all current members from Congress.gov API
   * Retrieves all 100 Senators + 435 House members for searchable database
   * @returns {Promise<Array>} Array of all current congressional members
   */
  async fetchAllCurrentMembers() {
    const startTime = Date.now();
    const cacheKey = 'all_current_members';

    try {
      // Check cache first (24-hour TTL)
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.stats.cacheHits++;
        this.logger.logCacheOperation('get', cacheKey, true);
        this.logger.info('Retrieved all members from cache', {
          count: cached.length,
          duration: `${Date.now() - startTime}ms`
        });
        return cached.map(member => ({ ...member, cached: true }));
      }

      this.stats.cacheMisses++;
      this.logger.logCacheOperation('get', cacheKey, false);

      this.logger.info('Fetching all current members from Congress.gov API');

      // Fetch Senate members (100 total)
      this.logger.debug('Fetching Senate members');
      const senateMembers = await this.congressGovAPI.getAllCurrentMembers('senate');

      // Fetch House members (435 total, may need pagination)
      this.logger.debug('Fetching House members');
      const houseMembers = await this.congressGovAPI.getAllCurrentMembers('house');

      // Combine all members
      const allMembers = [...senateMembers, ...houseMembers];

      // Transform to Union format with enhanced photos
      const representatives = allMembers.map(member => {
        const transformed = this.congressGovAPI.transformMemberData(member);

        // Enhanced with our photo service for better photos when available
        const enhancedPhotoUrl = this.photoService.getPhotoUrl(
          transformed.name,
          transformed.role.toLowerCase() === 'senator' ? 'senate' : 'house',
          transformed.district || 1,
          transformed.bioguide_id
        );

        // Prioritize GovTrack photos when available, otherwise use Congress.gov photo
        const realPhotoUrl = this.photoService.getRealPhoto(transformed.name);
        if (realPhotoUrl) {
          transformed.photo_url = realPhotoUrl;
        } else if (!transformed.photo_url || transformed.photo_url.includes('unsplash')) {
          transformed.photo_url = enhancedPhotoUrl;
        }

        return transformed;
      });

      const duration = Date.now() - startTime;

      this.logger.info('Retrieved all current members from Congress.gov API', {
        senators: senateMembers.length,
        houseReps: houseMembers.length,
        total: representatives.length,
        duration: `${duration}ms`
      });

      // Cache the results with 24-hour TTL
      this.cache.set(cacheKey, representatives, config.cache.ttl);
      this.logger.logCacheOperation('set', cacheKey, null, config.cache.ttl);

      return representatives;

    } catch (error) {
      const duration = Date.now() - startTime;

      this.logger.error('Failed to fetch all current members', {
        error: error.message,
        duration: `${duration}ms`,
        stack: error.stack
      });

      throw new Error(`Failed to fetch all congressional members: ${error.message}`);
    }
  }

  /**
   * Get committee assignments for a representative
   * @param {string} bioguideId - Bioguide ID of the representative
   * @returns {Promise<Array>} Committee assignments with descriptions
   */
  async getCommitteeAssignments(bioguideId) {
    const startTime = Date.now();
    const cacheKey = `committees_${bioguideId}`;

    try {
      // Check cache first (7-day TTL for committees)
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.stats.cacheHits++;
        this.logger.logCacheOperation('get', cacheKey, true);
        this.logger.info('Retrieved committee assignments from cache', {
          bioguideId,
          count: cached.length,
          duration: `${Date.now() - startTime}ms`
        });
        return cached.map(c => ({ ...c, cached: true }));
      }

      this.stats.cacheMisses++;
      this.logger.logCacheOperation('get', cacheKey, false);

      this.logger.info('Fetching committee assignments from Congress.gov API', { bioguideId });

      // Fetch from Congress.gov API
      const response = await this.congressGovAPI.getMemberCommittees(bioguideId);

      const duration = Date.now() - startTime;

      this.logger.info('Retrieved committee assignments from Congress.gov API', {
        bioguideId,
        count: response.length,
        duration: `${duration}ms`
      });

      // Cache with 7-day TTL (committees don't change often)
      const sevenDaysInSeconds = 7 * 24 * 60 * 60;
      this.cache.set(cacheKey, response, sevenDaysInSeconds);
      this.logger.logCacheOperation('set', cacheKey, null, sevenDaysInSeconds);

      return response;

    } catch (error) {
      const duration = Date.now() - startTime;

      this.logger.error('Failed to fetch committee assignments', {
        bioguideId,
        error: error.message,
        duration: `${duration}ms`,
        stack: error.stack
      });

      // Return empty array on error rather than throwing
      return [];
    }
  }

  /**
   * Get sponsored legislation for a member
   * @param {string} bioguideId - Bioguide ID of the member
   * @param {number} limit - Number of bills to retrieve (default 10)
   * @returns {Promise<Object>} Legislation data with bills and summary
   */
  async getSponsoredLegislation(bioguideId, limit = 10) {
    const startTime = Date.now();
    const cacheKey = `legislation_sponsored_${bioguideId}_${limit}`;

    try {
      // Check cache first (24-hour TTL for legislation)
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.stats.cacheHits++;
        this.logger.logCacheOperation('get', cacheKey, true);
        this.logger.info('Retrieved sponsored legislation from cache', {
          bioguideId,
          count: cached.bills?.length || 0,
          duration: `${Date.now() - startTime}ms`
        });
        return { ...cached, cached: true };
      }

      this.stats.cacheMisses++;
      this.logger.logCacheOperation('get', cacheKey, false);

      this.logger.info('Fetching sponsored legislation from Congress.gov API', { bioguideId, limit });

      // Fetch from Congress.gov API
      const bills = await this.congressGovAPI.getSponsoredLegislation(bioguideId, limit);

      const duration = Date.now() - startTime;

      const result = {
        bioguideId,
        type: 'sponsored',
        bills,
        count: bills.length,
        limit
      };

      this.logger.info('Retrieved sponsored legislation from Congress.gov API', {
        bioguideId,
        count: bills.length,
        duration: `${duration}ms`
      });

      // Cache with 24-hour TTL
      const twentyFourHoursInSeconds = 24 * 60 * 60;
      this.cache.set(cacheKey, result, twentyFourHoursInSeconds);
      this.logger.logCacheOperation('set', cacheKey, null, twentyFourHoursInSeconds);

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;

      this.logger.error('Failed to fetch sponsored legislation', {
        bioguideId,
        error: error.message,
        duration: `${duration}ms`,
        stack: error.stack
      });

      // Return empty result on error rather than throwing
      return {
        bioguideId,
        type: 'sponsored',
        bills: [],
        count: 0,
        limit,
        error: true
      };
    }
  }

  /**
   * Get cosponsored legislation for a member
   * @param {string} bioguideId - Bioguide ID of the member
   * @param {number} limit - Number of bills to retrieve (default 5)
   * @returns {Promise<Object>} Legislation data with bills and summary
   */
  async getCosponsoredLegislation(bioguideId, limit = 5) {
    const startTime = Date.now();
    const cacheKey = `legislation_cosponsored_${bioguideId}_${limit}`;

    try {
      // Check cache first (24-hour TTL for legislation)
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.stats.cacheHits++;
        this.logger.logCacheOperation('get', cacheKey, true);
        this.logger.info('Retrieved cosponsored legislation from cache', {
          bioguideId,
          count: cached.bills?.length || 0,
          duration: `${Date.now() - startTime}ms`
        });
        return { ...cached, cached: true };
      }

      this.stats.cacheMisses++;
      this.logger.logCacheOperation('get', cacheKey, false);

      this.logger.info('Fetching cosponsored legislation from Congress.gov API', { bioguideId, limit });

      // Fetch from Congress.gov API
      const bills = await this.congressGovAPI.getCosponsoredLegislation(bioguideId, limit);

      const duration = Date.now() - startTime;

      const result = {
        bioguideId,
        type: 'cosponsored',
        bills,
        count: bills.length,
        limit
      };

      this.logger.info('Retrieved cosponsored legislation from Congress.gov API', {
        bioguideId,
        count: bills.length,
        duration: `${duration}ms`
      });

      // Cache with 24-hour TTL
      const twentyFourHoursInSeconds = 24 * 60 * 60;
      this.cache.set(cacheKey, result, twentyFourHoursInSeconds);
      this.logger.logCacheOperation('set', cacheKey, null, twentyFourHoursInSeconds);

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;

      this.logger.error('Failed to fetch cosponsored legislation', {
        bioguideId,
        error: error.message,
        duration: `${duration}ms`,
        stack: error.stack
      });

      // Return empty result on error rather than throwing
      return {
        bioguideId,
        type: 'cosponsored',
        bills: [],
        count: 0,
        limit,
        error: true
      };
    }
  }

  /**
   * Get all legislation (both sponsored and cosponsored) for a member
   * @param {string} bioguideId - Bioguide ID of the member
   * @param {number} sponsoredLimit - Number of sponsored bills (default 10)
   * @param {number} cosponsoredLimit - Number of cosponsored bills (default 5)
   * @returns {Promise<Object>} Combined legislation data
   */
  async getAllLegislation(bioguideId, sponsoredLimit = 10, cosponsoredLimit = 5) {
    const startTime = Date.now();

    try {
      this.logger.info('Fetching all legislation', { bioguideId, sponsoredLimit, cosponsoredLimit });

      // Fetch both types in parallel
      const [sponsored, cosponsored] = await Promise.all([
        this.getSponsoredLegislation(bioguideId, sponsoredLimit),
        this.getCosponsoredLegislation(bioguideId, cosponsoredLimit)
      ]);

      const duration = Date.now() - startTime;

      const result = {
        bioguideId,
        sponsored,
        cosponsored,
        summary: {
          totalSponsored: sponsored.count,
          totalCosponsored: cosponsored.count,
          totalBills: sponsored.count + cosponsored.count
        }
      };

      this.logger.info('Retrieved all legislation', {
        bioguideId,
        sponsoredCount: sponsored.count,
        cosponsoredCount: cosponsored.count,
        duration: `${duration}ms`
      });

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;

      this.logger.error('Failed to fetch all legislation', {
        bioguideId,
        error: error.message,
        duration: `${duration}ms`
      });

      throw error;
    }
  }

  /**
   * Get voting record for a member
   * @param {string} bioguideId - Bioguide ID of the member
   * @param {number} congress - Congress number (default 119)
   * @returns {Promise<Object>} Voting record data
   */
  async getVotingRecord(bioguideId, congress = 119) {
    const startTime = Date.now();
    const cacheKey = `voting_record_${bioguideId}_${congress}`;

    try {
      // Check cache first (24-hour TTL)
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.stats.cacheHits++;
        this.logger.logCacheOperation('get', cacheKey, true);
        this.logger.info('Retrieved voting record from cache', {
          bioguideId,
          congress,
          participationRate: `${cached.participationRate}%`,
          duration: `${Date.now() - startTime}ms`
        });
        return { ...cached, cached: true };
      }

      this.stats.cacheMisses++;
      this.logger.logCacheOperation('get', cacheKey, false);

      this.logger.info('Fetching voting record from Congress.gov API', { bioguideId, congress });

      // Fetch from Congress.gov API
      const votingRecord = await this.congressGovAPI.getVotingRecord(bioguideId, congress);

      const duration = Date.now() - startTime;

      this.logger.info('Retrieved voting record from Congress.gov API', {
        bioguideId,
        congress,
        participationRate: `${votingRecord.participationRate}%`,
        totalVotes: votingRecord.totalVotes,
        duration: `${duration}ms`
      });

      // Cache with 24-hour TTL
      const twentyFourHoursInSeconds = 24 * 60 * 60;
      this.cache.set(cacheKey, votingRecord, twentyFourHoursInSeconds);
      this.logger.logCacheOperation('set', cacheKey, null, twentyFourHoursInSeconds);

      return votingRecord;

    } catch (error) {
      const duration = Date.now() - startTime;

      this.logger.error('Failed to fetch voting record', {
        bioguideId,
        congress,
        error: error.message,
        duration: `${duration}ms`,
        stack: error.stack
      });

      // Return default empty record on error
      return {
        congress,
        totalVotes: 0,
        votedCount: 0,
        notVotingCount: 0,
        participationRate: 0,
        breakdown: {
          yesVotes: 0,
          noVotes: 0,
          presentVotes: 0
        },
        error: true
      };
    }
  }

  /**
   * Get campaign finance data for a representative
   * @param {string} representativeName - Name of the representative
   * @param {string} party - Political party
   * @param {string} fecId - FEC ID if available
   * @returns {Promise<Object>} Campaign finance data
   */
  async getCampaignFinanceData(representativeName, party, fecId = null) {
    const startTime = Date.now();
    const cacheKey = `finance_${representativeName.replace(/[^a-zA-Z0-9]/g, '_')}`;
    const requestId = `finance-${representativeName}-${Date.now()}`;

    try {
      // Check cache first
      const cached = this.cache.get(cacheKey);
      if (cached) {
        this.stats.cacheHits++;
        this.logger.logCacheOperation('get', cacheKey, true);
        return { ...cached, cached: true };
      }

      this.stats.cacheMisses++;
      this.logger.logCacheOperation('get', cacheKey, false);

      let financialData;

      // Try to get real data if FEC ID is provided and API key is available
      if (fecId && config.congressional.propublicaCampaignFinanceApiKey) {
        try {
          // Check rate limit for ProPublica API
          const rateLimitResult = rateLimitManager.checkLimit('propublica', requestId, 'adaptive');
          if (!rateLimitResult.allowed) {
            throw new Error(`Rate limit exceeded for ProPublica API. Try again in ${Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000)} seconds.`);
          }

          // Use circuit breaker for ProPublica API call
          const rawData = await this.propublicaBreaker.execute(async () => {
            return await this.campaignFinanceAPI.getCandidateFinancials(fecId);
          });

          financialData = this.campaignFinanceAPI.transformFinancialData(rawData, representativeName, party);

          // Update metrics on success
          const duration = Date.now() - startTime;
          rateLimitManager.updateMetrics('propublica', duration, false);

        } catch (error) {
          const duration = Date.now() - startTime;
          const isCircuitBreakerError = error instanceof CircuitBreakerOpenError;

          // Update metrics on failure
          rateLimitManager.updateMetrics('propublica', duration, true);

          this.logger.warn('Failed to fetch real campaign finance data, using mock data', {
            representativeName,
            fecId,
            error: error.message,
            errorType: isCircuitBreakerError ? 'CircuitBreaker' : 'API'
          });
          financialData = this.campaignFinanceAPI.generateMockFinancialData(representativeName, party);
        }
      } else {
        // Generate realistic mock data
        financialData = this.campaignFinanceAPI.generateMockFinancialData(representativeName, party);
        this.logger.debug('Using mock campaign finance data', { representativeName });
      }

      const duration = Date.now() - startTime;

      this.logger.info('Retrieved campaign finance data', {
        representativeName,
        party,
        totalReceipts: this.campaignFinanceAPI.formatCurrency(financialData.candidate?.total_receipts),
        dataSource: financialData.transparency?.data_source,
        duration: `${duration}ms`,
        cached: false
      });

      // Cache the results
      this.cache.set(cacheKey, financialData, config.cache.ttl);
      this.logger.logCacheOperation('set', cacheKey, null, config.cache.ttl);

      return financialData;

    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error('Failed to get campaign finance data', {
        representativeName,
        error: error.message,
        duration: `${duration}ms`
      });

      // Return minimal mock data on error
      return this.campaignFinanceAPI.generateMockFinancialData(representativeName, party);
    }
  }

  /**
   * Generate mock representatives (enhanced version from frontend)
   * Maintains compatibility with existing frontend expectations
   */
  async generateMockRepresentatives(zipCode) {
    // Simulate API delay
    await this.delay(200 + Math.random() * 300);

    const location = this.getLocationFromZip(zipCode);
    if (!location) {
      throw new Error('Invalid or unsupported ZIP code');
    }

    const { state, stateCode, district } = location;

    // Generate senators (always 2 per state)
    const senators = [
      {
        id: `sen_${stateCode.toLowerCase()}_1`,
        name: this.generateSenatorName(state, 1),
        role: 'Senator',
        state: stateCode,
        district: null,
        party: this.generateParty(),
        photo_url: this.photoService.getPhotoUrl(this.generateSenatorName(state, 1), 'senate', 1),
        contact: {
          phone: '(202) 224-' + this.generatePhoneDigits(),
          email: `senator@${stateCode.toLowerCase()}.senate.gov`,
          office: this.generateSenateOffice()
        },
        term: {
          start: '2019-01-03',
          end: '2025-01-03',
          length: 6
        },
        committees: this.generateCommittees('senate'),
        data_source: 'Union Mock Data API (Backend)',
        last_updated: new Date().toISOString(),
        confidence: 0.95
      },
      {
        id: `sen_${stateCode.toLowerCase()}_2`,
        name: this.generateSenatorName(state, 2),
        role: 'Senator',
        state: stateCode,
        district: null,
        party: this.generateParty(),
        photo_url: this.photoService.getPhotoUrl(this.generateSenatorName(state, 2), 'senate', 2),
        contact: {
          phone: '(202) 224-' + this.generatePhoneDigits(),
          email: `senator@${stateCode.toLowerCase()}.senate.gov`,
          office: this.generateSenateOffice()
        },
        term: {
          start: '2021-01-03',
          end: '2027-01-03',
          length: 6
        },
        committees: this.generateCommittees('senate'),
        data_source: 'Union Mock Data API (Backend)',
        last_updated: new Date().toISOString(),
        confidence: 0.95
      }
    ];

    // Generate house representative
    const houseRep = {
      id: `rep_${stateCode.toLowerCase()}_${district}`,
      name: this.generateHouseRepName(state, district),
      role: 'Representative',
      state: stateCode,
      district: district,
      party: this.generateParty(),
      photo_url: this.photoService.getPhotoUrl(this.generateHouseRepName(state, district), 'house', district),
      contact: {
        phone: '(202) 225-' + this.generatePhoneDigits(),
        email: `rep@${stateCode.toLowerCase()}${district}.house.gov`,
        office: this.generateHouseOffice()
      },
      term: {
        start: '2023-01-03',
        end: '2025-01-03',
        length: 2
      },
      committees: this.generateCommittees('house'),
      data_source: 'Union Mock Data API (Backend)',
      last_updated: new Date().toISOString(),
      confidence: 0.95
    };

    return [...senators, houseRep];
  }

  // All the helper methods from the frontend (maintaining compatibility)
  getLocationFromZip(zipCode) {
    const zipMappings = {
      // Massachusetts
      '02101': { state: 'Massachusetts', stateCode: 'MA', district: 8 },
      '02108': { state: 'Massachusetts', stateCode: 'MA', district: 8 },
      '02134': { state: 'Massachusetts', stateCode: 'MA', district: 7 },
      '02138': { state: 'Massachusetts', stateCode: 'MA', district: 5 },

      // California
      '90210': { state: 'California', stateCode: 'CA', district: 33 },
      '94102': { state: 'California', stateCode: 'CA', district: 11 },
      '90012': { state: 'California', stateCode: 'CA', district: 34 },
      '91501': { state: 'California', stateCode: 'CA', district: 28 }, // Burbank
      '92101': { state: 'California', stateCode: 'CA', district: 51 }, // San Diego
      '95101': { state: 'California', stateCode: 'CA', district: 16 }, // San Jose

      // New York
      '10001': { state: 'New York', stateCode: 'NY', district: 12 },
      '10021': { state: 'New York', stateCode: 'NY', district: 12 },
      '11201': { state: 'New York', stateCode: 'NY', district: 10 },
      '11354': { state: 'New York', stateCode: 'NY', district: 6 }, // Queens
      '10451': { state: 'New York', stateCode: 'NY', district: 15 }, // Bronx
      '10301': { state: 'New York', stateCode: 'NY', district: 11 }, // Staten Island

      // Texas
      '77001': { state: 'Texas', stateCode: 'TX', district: 18 },
      '73301': { state: 'Texas', stateCode: 'TX', district: 25 },
      '75201': { state: 'Texas', stateCode: 'TX', district: 32 },
      '78701': { state: 'Texas', stateCode: 'TX', district: 25 }, // Austin
      '76101': { state: 'Texas', stateCode: 'TX', district: 12 }, // Fort Worth
      '79901': { state: 'Texas', stateCode: 'TX', district: 23 }, // El Paso

      // Florida
      '33101': { state: 'Florida', stateCode: 'FL', district: 27 },
      '32801': { state: 'Florida', stateCode: 'FL', district: 10 },
      '33601': { state: 'Florida', stateCode: 'FL', district: 14 }, // Tampa
      '32301': { state: 'Florida', stateCode: 'FL', district: 2 },  // Tallahassee
      '33401': { state: 'Florida', stateCode: 'FL', district: 22 }, // West Palm Beach

      // Illinois
      '60601': { state: 'Illinois', stateCode: 'IL', district: 5 },  // Chicago Loop
      '60614': { state: 'Illinois', stateCode: 'IL', district: 5 },  // Lincoln Park
      '60607': { state: 'Illinois', stateCode: 'IL', district: 7 },  // Chicago West Side

      // Washington
      '98101': { state: 'Washington', stateCode: 'WA', district: 7 }, // Seattle
      '98501': { state: 'Washington', stateCode: 'WA', district: 10 }, // Olympia
      '99201': { state: 'Washington', stateCode: 'WA', district: 5 }, // Spokane

      // Georgia
      '30301': { state: 'Georgia', stateCode: 'GA', district: 5 },   // Atlanta
      '31401': { state: 'Georgia', stateCode: 'GA', district: 1 },   // Savannah
      '30901': { state: 'Georgia', stateCode: 'GA', district: 10 },  // Augusta

      // Pennsylvania
      '19101': { state: 'Pennsylvania', stateCode: 'PA', district: 3 }, // Philadelphia
      '15201': { state: 'Pennsylvania', stateCode: 'PA', district: 12 }, // Pittsburgh
      '17101': { state: 'Pennsylvania', stateCode: 'PA', district: 10 }, // Harrisburg

      // Ohio
      '44101': { state: 'Ohio', stateCode: 'OH', district: 11 },    // Cleveland
      '43201': { state: 'Ohio', stateCode: 'OH', district: 3 },     // Columbus
      '45201': { state: 'Ohio', stateCode: 'OH', district: 1 },     // Cincinnati

      // North Carolina
      '28201': { state: 'North Carolina', stateCode: 'NC', district: 12 }, // Charlotte
      '27601': { state: 'North Carolina', stateCode: 'NC', district: 2 },  // Raleigh
      '28401': { state: 'North Carolina', stateCode: 'NC', district: 7 },  // Wilmington

      // Colorado
      '80201': { state: 'Colorado', stateCode: 'CO', district: 1 },  // Denver
      '80901': { state: 'Colorado', stateCode: 'CO', district: 5 },  // Colorado Springs
      '80501': { state: 'Colorado', stateCode: 'CO', district: 2 },  // Boulder

      // Arizona
      '85001': { state: 'Arizona', stateCode: 'AZ', district: 3 },   // Phoenix
      '85701': { state: 'Arizona', stateCode: 'AZ', district: 2 },   // Tucson
      '86001': { state: 'Arizona', stateCode: 'AZ', district: 1 },   // Flagstaff

      // Nevada
      '89101': { state: 'Nevada', stateCode: 'NV', district: 1 },    // Las Vegas
      '89501': { state: 'Nevada', stateCode: 'NV', district: 2 },    // Reno

      // Oregon
      '97201': { state: 'Oregon', stateCode: 'OR', district: 1 },    // Portland
      '97301': { state: 'Oregon', stateCode: 'OR', district: 5 },    // Salem

      // Default for any unlisted ZIP
      'default': { state: 'Generic State', stateCode: 'GS', district: 1 }
    };

    // Use the new universal ZIP code service for all US ZIP codes
    return this.zipCodeService.getLocationFromZip(zipCode);
  }

  generateSenatorName(state, position) {
    const senatorNames = {
      'Massachusetts': ['Elizabeth Warren', 'Edward Markey'],
      'California': ['Dianne Feinstein', 'Alex Padilla'],
      'New York': ['Chuck Schumer', 'Kirsten Gillibrand'],
      'Texas': ['John Cornyn', 'Ted Cruz'],
      'Florida': ['Marco Rubio', 'Rick Scott'],
      'Illinois': ['Dick Durbin', 'Tammy Duckworth'],
      'Washington': ['Patty Murray', 'Maria Cantwell'],
      'Georgia': ['Jon Ossoff', 'Raphael Warnock'],
      'Pennsylvania': ['Bob Casey Jr.', 'John Fetterman'],
      'Ohio': ['Sherrod Brown', 'J.D. Vance'],
      'North Carolina': ['Thom Tillis', 'Ted Budd'],
      'Colorado': ['Michael Bennet', 'John Hickenlooper'],
      'Arizona': ['Mark Kelly', 'Kyrsten Sinema'],
      'Nevada': ['Jacky Rosen', 'Catherine Cortez Masto'],
      'Oregon': ['Ron Wyden', 'Jeff Merkley'],
      'Generic State': ['Senator Smith', 'Senator Johnson']
    };

    const names = senatorNames[state] || senatorNames['Generic State'];
    return names[position - 1] || `Senator ${position}`;
  }

  generateHouseRepName(state, district) {
    const houseNames = [
      'Sarah Thompson', 'Michael Rodriguez', 'Jennifer Chen',
      'David Williams', 'Maria Garcia', 'James Wilson',
      'Ashley Davis', 'Robert Martinez', 'Lisa Anderson',
      'Christopher Taylor', 'Amanda Johnson', 'Daniel Brown'
    ];

    const index = (state.length + district) % houseNames.length;
    return houseNames[index];
  }

  generateParty() {
    const parties = ['Democrat', 'Republican', 'Independent'];
    const weights = [0.48, 0.48, 0.04];

    const random = Math.random();
    let cumulative = 0;

    for (let i = 0; i < parties.length; i++) {
      cumulative += weights[i];
      if (random <= cumulative) {
        return parties[i];
      }
    }

    return 'Democrat';
  }

  generatePhotoUrl(chamber, position) {
    const baseUrl = 'https://images.unsplash.com/photo-';
    const photoIds = [
      '1507003211169-0a1dd7bf7b1c',
      '1560250097-0b93528c311a',
      '1573496359142-b8d87734a5a2',
      '1580407196906-991eaa5dd84a',
      '1571019613454-1cb2f99b2d8b',
      '1594736797933-d0501ba2fe65'
    ];

    const photoId = photoIds[position % photoIds.length];
    return `${baseUrl}${photoId}?w=400&h=400&fit=crop&crop=face`;
  }

  generateSenateOffice() {
    const buildings = ['Hart', 'Dirksen', 'Russell'];
    const building = buildings[Math.floor(Math.random() * buildings.length)];
    const room = Math.floor(Math.random() * 500) + 100;
    return `${room} ${building} Senate Office Building`;
  }

  generateHouseOffice() {
    const buildings = ['Cannon', 'Longworth', 'Rayburn'];
    const building = buildings[Math.floor(Math.random() * buildings.length)];
    const room = Math.floor(Math.random() * 400) + 100;
    return `${room} ${building} House Office Building`;
  }

  generatePhoneDigits() {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  generateCommittees(chamber) {
    const senateCommittees = [
      'Judiciary', 'Banking, Housing, and Urban Affairs',
      'Armed Services', 'Foreign Relations', 'Finance',
      'Health, Education, Labor and Pensions', 'Environment and Public Works'
    ];

    const houseCommittees = [
      'Ways and Means', 'Energy and Commerce', 'Financial Services',
      'Judiciary', 'Armed Services', 'Education and Labor',
      'Transportation and Infrastructure', 'Foreign Affairs'
    ];

    const committees = chamber === 'senate' ? senateCommittees : houseCommittees;
    const numCommittees = Math.floor(Math.random() * 3) + 1;
    const selected = [];

    for (let i = 0; i < numCommittees; i++) {
      const committee = committees[Math.floor(Math.random() * committees.length)];
      if (!selected.find(c => c.name === committee)) {
        selected.push({
          name: committee,
          role: Math.random() < 0.1 ? 'Chair' : 'Member'
        });
      }
    }

    return selected;
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Service management methods
  async getCacheStatus() {
    const stats = this.cache.getStats();
    return {
      status: 'healthy',
      keys: stats.keys,
      hits: stats.hits,
      misses: stats.misses,
      hitRate: stats.hits + stats.misses > 0 ? (stats.hits / (stats.hits + stats.misses) * 100).toFixed(1) + '%' : 'N/A'
    };
  }

  /**
   * Get circuit breaker status for all services
   * @returns {Object} Circuit breaker status
   */
  async getCircuitBreakerStatus() {
    return {
      status: 'operational',
      services: {
        congressGov: this.congressGovBreaker.getStatus(),
        googleCivic: this.googleCivicBreaker.getStatus(),
        propublica: this.propublicaBreaker.getStatus()
      },
      summary: circuitBreakerManager.getHealthCheck()
    };
  }

  /**
   * Get rate limiting status for all services
   * @returns {Object} Rate limiting status
   */
  async getRateLimitStatus() {
    return {
      status: 'operational',
      limiters: rateLimitManager.getStatus(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get comprehensive service health status
   * @returns {Object} Complete health check
   */
  async getServiceHealth() {
    const circuitBreakers = await this.getCircuitBreakerStatus();
    const rateLimits = await this.getRateLimitStatus();
    const cache = await this.getCacheStatus();
    const api = await this.getAPIStats();

    const unhealthyServices = [];
    if (circuitBreakers.summary.overall === 'degraded') {
      unhealthyServices.push('circuit-breakers');
    }

    const overallHealth = unhealthyServices.length === 0 ? 'healthy' : 'degraded';

    return {
      status: overallHealth,
      timestamp: new Date().toISOString(),
      services: {
        cache,
        api,
        circuitBreakers: circuitBreakers.summary,
        rateLimiting: {
          status: 'operational',
          activeServices: Object.keys(rateLimits.limiters).length
        }
      },
      degradations: unhealthyServices,
      recommendations: this.generateHealthRecommendations(circuitBreakers, rateLimits)
    };
  }

  /**
   * Generate health recommendations based on current status
   */
  generateHealthRecommendations(circuitBreakers, rateLimits) {
    const recommendations = [];

    // Check for circuit breaker issues
    if (circuitBreakers.summary.unhealthyServices > 0) {
      recommendations.push({
        type: 'circuit-breaker',
        severity: 'warning',
        message: `${circuitBreakers.summary.unhealthyServices} service(s) have circuit breakers open`,
        action: 'Monitor external service health and consider increasing timeout values'
      });
    }

    // Check rate limiting utilization
    Object.entries(rateLimits.limiters).forEach(([service, limiter]) => {
      if (limiter.tokenBucket.utilizationPercent > 80) {
        recommendations.push({
          type: 'rate-limiting',
          severity: 'info',
          message: `${service} API approaching rate limit (${limiter.tokenBucket.utilizationPercent}% utilized)`,
          action: 'Consider implementing request queuing or increasing rate limits'
        });
      }
    });

    return recommendations;
  }

  async getCacheStats() {
    const stats = this.cache.getStats();
    return {
      totalKeys: stats.keys,
      hits: this.stats.cacheHits,
      misses: this.stats.cacheMisses,
      hitRate: this.stats.cacheHits + this.stats.cacheMisses > 0 ?
        ((this.stats.cacheHits / (this.stats.cacheHits + this.stats.cacheMisses)) * 100).toFixed(1) + '%' : 'N/A',
      ttl: config.cache.ttl
    };
  }

  async getAPIHealthStatus() {
    if (config.development.enableMockData) {
      return 'mock_mode';
    }

    if (!config.congressional.propublicaApiKey) {
      return 'not_configured';
    }

    // In production, we'd make a test API call here
    return 'healthy';
  }

  async getAPIStats() {
    const uptime = Date.now() - this.stats.startTime;
    return {
      totalCalls: this.stats.apiCalls,
      errors: this.stats.errors,
      lastError: this.stats.lastError,
      uptime: Math.floor(uptime / 1000),
      requestsLastHour: this.stats.apiCalls, // Simplified for now
      mockMode: config.development.enableMockData,
      errorRate: this.stats.apiCalls > 0 ? ((this.stats.errors / this.stats.apiCalls) * 100).toFixed(2) + '%' : '0%',
      avgResponseTime: 'N/A' // Would need to track in production
    };
  }

  /**
   * Enhanced fallback mechanism with progressive degradation
   * @param {string} zipCode - ZIP code for fallback data
   * @param {string} service - Service that failed
   * @param {Error} error - Original error
   * @returns {Promise<Array>} Fallback representatives data
   */
  async handleServiceDegradation(zipCode, service, error) {
    this.logger.warn('Initiating service degradation handling', {
      zipCode,
      failedService: service,
      error: error.message
    });

    // Progressive fallback strategy:
    // 1. Try cached data (even if stale)
    // 2. Try alternative service if available
    // 3. Use enhanced mock data with real photos when possible
    // 4. Use basic mock data as last resort

    const cacheKey = `zip_${zipCode}`;

    // Step 1: Try stale cache data
    const staleCache = this.cache.get(cacheKey);
    if (staleCache) {
      this.logger.info('Using stale cached data for service degradation', { zipCode, age: 'stale' });
      return staleCache.map(rep => ({
        ...rep,
        cached: true,
        stale: true,
        degradation_notice: `Data may be outdated due to ${service} service issues`
      }));
    }

    // Step 2: Try alternative service approach
    if (service === 'hybrid' && config.congressional.congressGovApiKey) {
      try {
        this.logger.info('Attempting Congress.gov fallback after hybrid failure', { zipCode });
        const fallbackReps = await this.fetchCongressGovRepresentatives(zipCode);
        return fallbackReps.map(rep => ({
          ...rep,
          degradation_notice: 'Using Congress.gov API due to Google Civic service issues'
        }));
      } catch (fallbackError) {
        this.logger.warn('Fallback to Congress.gov also failed', {
          zipCode,
          error: fallbackError.message
        });
      }
    }

    // Step 3: Enhanced mock data with real photos
    this.logger.info('Using enhanced mock data with photo integration', { zipCode });
    const mockReps = await this.generateMockRepresentatives(zipCode);
    return mockReps.map(rep => ({
      ...rep,
      degradation_notice: `Mock data provided due to ${service} service unavailability`,
      enhanced_features: 'Includes real photos when available'
    }));
  }

  /**
   * Get bills and legislative data
   * @param {Object} options - Query options for bills
   * @returns {Promise<Object>} Bills and legislative data
   */
  async getBills(options = {}) {
    try {
      this.logger.info('Fetching bills data', { options });

      // Get bills from Congress.gov
      const billsData = await this.billsAPI.getBills(options);

      this.logger.info('Retrieved bills data', {
        count: billsData.bills?.length || 0,
        congress: billsData.metadata?.congress
      });

      return billsData;

    } catch (error) {
      this.logger.error('Failed to fetch bills data', {
        error: error.message,
        options
      });

      throw new Error(`Bills data retrieval failed: ${error.message}`);
    }
  }

  /**
   * Get specific bill details
   * @param {number} congress - Congress number
   * @param {string} billType - Bill type
   * @param {number} billNumber - Bill number
   * @returns {Promise<Object>} Detailed bill information
   */
  async getBill(congress, billType, billNumber) {
    try {
      this.logger.info('Fetching bill details', { congress, billType, billNumber });

      const billData = await this.billsAPI.getBill(congress, billType, billNumber);

      this.logger.info('Retrieved bill details', {
        congress,
        billType,
        billNumber,
        title: billData.title?.slice(0, 100)
      });

      return billData;

    } catch (error) {
      this.logger.error('Failed to fetch bill details', {
        congress,
        billType,
        billNumber,
        error: error.message
      });

      throw new Error(`Bill details retrieval failed: ${error.message}`);
    }
  }

  /**
   * Get recent votes by chamber
   * @param {string} chamber - 'house' or 'senate'
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Recent votes
   */
  async getRecentVotes(chamber, options = {}) {
    try {
      this.logger.info('Fetching recent votes', { chamber, options });

      const votesData = await this.billsAPI.getRecentVotes(
        chamber,
        options.congress || 119,
        options.limit || 20
      );

      this.logger.info('Retrieved recent votes', {
        chamber,
        count: votesData?.length || 0
      });

      return votesData;

    } catch (error) {
      this.logger.error('Failed to fetch recent votes', {
        chamber,
        error: error.message
      });

      throw new Error(`Recent votes retrieval failed: ${error.message}`);
    }
  }

  /**
   * Get campaign finance data for a representative
   * @param {Object} representative - Representative information
   * @returns {Promise<Object>} Campaign finance data
   */
  async getCampaignFinanceData(representative) {
    try {
      this.logger.info('Generating campaign finance data', {
        representative: representative.name
      });

      // Use AI-powered campaign finance analysis
      const financeData = this.aiCampaignFinance.generateCampaignFinance(representative);

      this.logger.info('Generated campaign finance data', {
        representative: representative.name,
        totalRaised: financeData.totalRaised?.toLocaleString()
      });

      return financeData;

    } catch (error) {
      this.logger.error('Failed to generate campaign finance data', {
        representative: representative.name,
        error: error.message
      });

      return {
        error: 'Campaign finance data unavailable',
        message: error.message,
        data_source: 'AI Campaign Finance Analysis (Error)'
      };
    }
  }

  /**
   * Get voting prediction for a representative on a specific bill category
   * @param {Object} representative - Representative information
   * @param {string} billCategory - Category of bill
   * @returns {Promise<Object>} Voting prediction
   */
  async getVotingPrediction(representative, billCategory = 'economic') {
    try {
      this.logger.info('Generating voting prediction', {
        representative: representative.name,
        category: billCategory
      });

      const prediction = this.aiCampaignFinance.generateVotingPrediction(
        representative,
        billCategory
      );

      this.logger.info('Generated voting prediction', {
        representative: representative.name,
        category: billCategory,
        position: prediction.votePosition,
        confidence: prediction.confidence
      });

      return prediction;

    } catch (error) {
      this.logger.error('Failed to generate voting prediction', {
        representative: representative.name,
        category: billCategory,
        error: error.message
      });

      return {
        error: 'Voting prediction unavailable',
        message: error.message,
        data_source: 'AI Voting Prediction Model (Error)'
      };
    }
  }

  /**
   * Get social media content for a representative
   * @param {Object} representative - Representative information
   * @returns {Promise<Object>} Social media content
   */
  async getSocialMediaContent(representative) {
    try {
      this.logger.info('Fetching social media content', {
        representative: representative.name
      });

      const socialContent = await this.socialMediaAPI.getRepresentativeSocialContent(representative);

      this.logger.info('Retrieved social media content', {
        representative: representative.name,
        platforms: socialContent.summary?.platforms || [],
        totalPosts: socialContent.summary?.totalPosts || 0
      });

      return socialContent;

    } catch (error) {
      this.logger.error('Failed to fetch social media content', {
        representative: representative.name,
        error: error.message
      });

      return {
        error: 'Social media content unavailable',
        message: error.message,
        summary: {
          totalPosts: 0,
          platforms: [],
          lastUpdated: new Date().toISOString()
        },
        data_source: 'Social Media API (Error)'
      };
    }
  }

  /**
   * Get comprehensive representative profile with all integrated data
   * @param {string} bioguideId - Representative's bioguide ID
   * @returns {Promise<Object>} Complete representative profile
   */
  async getRepresentativeProfile(bioguideId) {
    try {
      this.logger.info('Fetching comprehensive representative profile', { bioguideId });

      // First get basic representative data (from existing methods)
      const representative = await this.congressGovAPI.getMember(bioguideId);
      const transformedRep = this.congressGovAPI.transformMemberData(representative);

      // Get additional data in parallel
      const [campaignFinance, socialContent] = await Promise.all([
        this.getCampaignFinanceData(transformedRep).catch(error => ({
          error: 'Campaign finance data unavailable',
          message: error.message
        })),
        this.getSocialMediaContent(transformedRep).catch(error => ({
          error: 'Social media content unavailable',
          message: error.message
        }))
      ]);

      const profile = {
        ...transformedRep,
        campaignFinance,
        socialMedia: socialContent,
        profile: {
          lastUpdated: new Date().toISOString(),
          dataCompleteness: this.calculateDataCompleteness(transformedRep, campaignFinance, socialContent),
          sources: [
            'Congress.gov API',
            'AI Campaign Finance Analysis',
            'Social Media Integration'
          ]
        }
      };

      this.logger.info('Generated comprehensive representative profile', {
        representative: transformedRep.name,
        dataCompleteness: profile.profile.dataCompleteness
      });

      return profile;

    } catch (error) {
      this.logger.error('Failed to generate comprehensive profile', {
        bioguideId,
        error: error.message
      });

      throw new Error(`Representative profile generation failed: ${error.message}`);
    }
  }

  /**
   * Calculate data completeness percentage
   */
  calculateDataCompleteness(representative, campaignFinance, socialContent) {
    let score = 0;
    const maxScore = 10;

    // Basic data (4 points)
    if (representative.name) score += 1;
    if (representative.photo_url) score += 1;
    if (representative.contact?.phone) score += 1;
    if (representative.party) score += 1;

    // Campaign finance (3 points)
    if (campaignFinance && !campaignFinance.error) {
      score += 1;
      if (campaignFinance.totalRaised > 0) score += 1;
      if (campaignFinance.industryContributions?.length > 0) score += 1;
    }

    // Social media (3 points)
    if (socialContent && !socialContent.error) {
      score += 1;
      if (socialContent.summary?.totalPosts > 0) score += 1;
      if (socialContent.summary?.platforms?.length > 0) score += 1;
    }

    return Math.round((score / maxScore) * 100);
  }
}

module.exports = CongressionalService;