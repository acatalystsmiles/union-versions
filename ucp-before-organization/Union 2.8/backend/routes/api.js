/**
 * Union v2.8 Backend - API Routes
 *
 * Express routes for congressional representative data
 * Handles ZIP code queries and serves federal representative information
 */

const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');
const {
  ValidationError,
  NotFoundError,
  asyncHandler,
  createZipCodeValidationError
} = require('../middleware/error-handler');

// Services
const CongressionalService = require('../services/congressional-service');
const CongressAPIService = require('../services/congress-api-service');
const ZipCodeService = require('../services/zip-code-service');

const router = express.Router();
const logger = createLogger();

// Initialize services
const congressionalService = new CongressionalService();
const congressAPI = new CongressAPIService();
const zipCodeService = new ZipCodeService();

// Get performance monitor instance (passed from server)
let performanceMonitor = null;

// Function to set performance monitor (called from server.js)
function setPerformanceMonitor(monitor) {
  performanceMonitor = monitor;
}

// Validation middleware
const validateZipCode = [
  query('zip')
    .isLength({ min: 5, max: 5 })
    .withMessage('ZIP code must be exactly 5 digits')
    .isNumeric()
    .withMessage('ZIP code must contain only numbers')
    .notEmpty()
    .withMessage('ZIP code is required'),
];

// Handle validation errors
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const firstError = errors.array()[0];
    throw createZipCodeValidationError(req.query.zip || 'invalid');
  }
  next();
}

// Handle campaign finance validation errors
function handleCampaignFinanceValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => error.msg);
    throw new ValidationError(errorMessages.join(', '));
  }
  next();
}

// API Documentation endpoint
router.get('/', (req, res) => {
  res.json({
    name: 'Union v2.8 Congressional Representatives API',
    version: '2.8.0',
    description: 'Provides federal representative information by ZIP code',
    endpoints: {
      '/api/representatives': {
        method: 'GET',
        parameters: {
          chamber: 'Filter by chamber: house, senate, or both (default: both)',
          state: 'Filter by state code (e.g., MA, CA)',
          party: 'Filter by party affiliation',
          name: 'Search by representative name',
          limit: 'Number of results (default: 50, max: 250)',
          offset: 'Results offset for pagination'
        },
        description: 'Get all federal representatives with filtering options',
        example: '/api/representatives?chamber=senate&state=MA&limit=10'
      },
      '/api/representatives/:bioguideId': {
        method: 'GET',
        parameters: {
          enhanced: 'Set to "true" for comprehensive biographical data, legislative activity, and career history'
        },
        description: 'Get detailed profile for a specific representative by Bioguide ID',
        examples: {
          basic: '/api/representatives/B000944',
          enhanced: '/api/representatives/B000944?enhanced=true'
        }
      },
      '/api/representatives/zip/:zipCode': {
        method: 'GET',
        parameters: {
          zipCode: 'Required 5-digit ZIP code'
        },
        description: 'Get federal representatives for a specific ZIP code',
        example: '/api/representatives/zip/02101'
      },
      '/api/campaign-finance': {
        method: 'GET',
        parameters: {
          name: 'Required representative name',
          party: 'Political party (optional)',
          fec_id: 'FEC ID (optional)'
        },
        description: 'Get campaign finance data for a representative',
        example: '/api/campaign-finance?name=Nadler,%20Jerrold&party=Democrat'
      },
      '/api/health': {
        method: 'GET',
        description: 'API health check',
        example: '/api/health'
      },
      '/api/status': {
        method: 'GET',
        description: 'Service status and statistics',
        example: '/api/status'
      }
    },
    documentation: 'https://union.gov/api/docs'
  });
});

// Get all representatives
router.get('/representatives', asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const {
    chamber = 'both',
    state,
    party,
    name,
    limit = 50,
    offset = 0
  } = req.query;

  logger.info('All representatives request', {
    chamber, state, party, name, limit, offset,
    ip: req.ip
  });

  try {
    let representatives;

    // Use real Congress.gov API when enabled
    if (process.env.ENABLE_REAL_APIS === 'true') {
      if (state) {
        representatives = await congressAPI.getMembersByState(state, chamber);
      } else if (name) {
        representatives = await congressAPI.searchMembersByName(name);
      } else {
        representatives = await congressAPI.getAllMembers({ chamber, limit, offset });
      }
    } else {
      // Fallback to existing service
      representatives = await congressionalService.getAllRepresentatives({
        chamber, state, party, name, limit, offset
      });
    }

    // Apply client-side filtering for additional parameters
    if (party) {
      representatives = representatives.filter(rep =>
        rep.party.toLowerCase().includes(party.toLowerCase())
      );
    }

    const duration = Date.now() - startTime;

    logger.info('Representatives response', {
      count: representatives.length,
      duration: `${duration}ms`,
      dataSource: process.env.ENABLE_REAL_APIS === 'true' ? 'Congress.gov API' : 'Fallback Service'
    });

    // Group representatives by chamber for ProPublica-compatible format
    const senators = representatives.filter(rep =>
      rep.role === 'Senator' || rep.chamber === 'senate' || rep.title?.includes('Senator')
    );
    const houseMembers = representatives.filter(rep =>
      rep.role === 'Representative' || rep.chamber === 'house' || rep.title?.includes('Representative')
    );

    // ProPublica-compatible format
    const results = [];

    if (chamber === 'senate' || chamber === 'both') {
      results.push({
        chamber: 'Senate',
        num_results: senators.length,
        members: senators.map(rep => ({
          id: rep.bioguideId || rep.id,
          first_name: rep.firstName || rep.first_name || '',
          last_name: rep.lastName || rep.last_name || '',
          full_name: rep.fullName || `${rep.firstName} ${rep.lastName}` || '',
          party: rep.party,
          state: rep.state,
          district: rep.district || null,
          title: rep.title || 'Senator',
          office: rep.office || rep.contactInfo?.office || null,
          phone: rep.phone || rep.contactInfo?.phone || null,
          url: rep.url || rep.website || null,
          contact_form: rep.contactForm || rep.contactInfo?.contactForm || null,
          twitter_id: rep.twitterId || rep.twitter || rep.socialMedia?.twitter || null,
          facebook_account: rep.facebookAccount || rep.facebook || rep.socialMedia?.facebook || null,
          youtube_account: rep.youtubeAccount || rep.youtube || rep.socialMedia?.youtube || null,
          seniority: rep.seniority || 0,
          next_election: rep.nextElection || new Date().getFullYear() + 2,
          in_office: rep.inOffice !== undefined ? rep.inOffice : true,
          bio_guide: rep.bioguideId || rep.bioGuide || rep.id,
          // External resource IDs
          opensecrets_id: rep.opensecrets_id || rep.crp_id || null,
          govtrack_id: rep.govtrack_id || null,
          ballotpedia_id: rep.ballotpedia_id || rep.fullName || null,
          wikipedia_id: rep.wikipedia_id || rep.fullName || null
        }))
      });
    }

    if (chamber === 'house' || chamber === 'both') {
      results.push({
        chamber: 'House',
        num_results: houseMembers.length,
        members: houseMembers.map(rep => ({
          id: rep.bioguideId || rep.id,
          first_name: rep.firstName || rep.first_name || '',
          last_name: rep.lastName || rep.last_name || '',
          full_name: rep.fullName || `${rep.firstName} ${rep.lastName}` || '',
          party: rep.party,
          state: rep.state,
          district: rep.district || null,
          title: rep.title || 'Representative',
          office: rep.office || rep.contactInfo?.office || null,
          phone: rep.phone || rep.contactInfo?.phone || null,
          url: rep.url || rep.website || null,
          contact_form: rep.contactForm || rep.contactInfo?.contactForm || null,
          twitter_id: rep.twitterId || rep.twitter || rep.socialMedia?.twitter || null,
          facebook_account: rep.facebookAccount || rep.facebook || rep.socialMedia?.facebook || null,
          youtube_account: rep.youtubeAccount || rep.youtube || rep.socialMedia?.youtube || null,
          seniority: rep.seniority || 0,
          next_election: rep.nextElection || new Date().getFullYear() + 2,
          in_office: rep.inOffice !== undefined ? rep.inOffice : true,
          bio_guide: rep.bioguideId || rep.bioGuide || rep.id,
          // External resource IDs
          opensecrets_id: rep.opensecrets_id || rep.crp_id || null,
          govtrack_id: rep.govtrack_id || null,
          ballotpedia_id: rep.ballotpedia_id || rep.fullName || null,
          wikipedia_id: rep.wikipedia_id || rep.fullName || null
        }))
      });
    }

    // Return ProPublica-compatible format
    res.json({
      status: 'OK',
      copyright: 'Union v2.9 Congressional API',
      results: results,
      // Also include original format for backward compatibility
      _metadata: {
        count: representatives.length,
        dataSource: process.env.ENABLE_REAL_APIS === 'true' ? 'Congress.gov API' : 'Fallback Service',
        responseTime: `${duration}ms`,
        filters: { chamber, state, party, name },
        pagination: {
          page: Math.floor(offset / limit) + 1,
          limit: parseInt(limit),
          offset: parseInt(offset),
          total: representatives.length
        }
      }
    });

  } catch (error) {
    logger.error('Representatives request failed', {
      error: error.message,
      duration: `${Date.now() - startTime}ms`
    });
    throw error;
  }
}));

// Get all current members (535 total: 100 Senators + 435 House members)
router.get('/representatives/all', asyncHandler(async (req, res) => {
  const startTime = Date.now();

  logger.info('All current members request', {
    ip: req.ip
  });

  try {
    // Fetch all 535 current members from Congress.gov API
    const allMembers = await congressionalService.fetchAllCurrentMembers();

    const duration = Date.now() - startTime;

    logger.info('All current members response', {
      senators: allMembers.filter(m => m.role === 'Senator').length,
      representatives: allMembers.filter(m => m.role === 'Representative').length,
      total: allMembers.length,
      duration: `${duration}ms`,
      dataSource: 'Congress.gov API'
    });

    res.json({
      success: true,
      data: {
        members: allMembers,
        summary: {
          total: allMembers.length,
          senators: allMembers.filter(m => m.role === 'Senator').length,
          representatives: allMembers.filter(m => m.role === 'Representative').length,
          byChamber: {
            senate: allMembers.filter(m => m.role === 'Senator').length,
            house: allMembers.filter(m => m.role === 'Representative').length
          },
          byParty: {
            democrat: allMembers.filter(m => m.party === 'Democrat').length,
            republican: allMembers.filter(m => m.party === 'Republican').length,
            independent: allMembers.filter(m => m.party === 'Independent').length
          }
        },
        metadata: {
          dataSource: 'Congress.gov API (Library of Congress)',
          responseTime: `${duration}ms`,
          cached: allMembers[0]?.cached || false,
          lastUpdated: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    logger.error('All current members request failed', {
      error: error.message,
      duration: `${Date.now() - startTime}ms`
    });
    throw error;
  }
}));

// Get representatives by ZIP code
router.get('/representatives/zip/:zipCode', asyncHandler(async (req, res) => {
  const { zipCode } = req.params;
  const startTime = Date.now();

  // Validate ZIP code format
  if (!/^\d{5}(-\d{4})?$/.test(zipCode)) {
    throw new ValidationError('Invalid ZIP code format');
  }

  logger.info('ZIP code representatives request', {
    zipCode,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  try {
    let result;

    // Get district info from ZIP code service
    const districtInfo = zipCodeService.getLocationFromZip(zipCode);

    // Use congressional service to get representatives
    const representatives = await congressionalService.getRepresentativesByZip(zipCode);

    result = {
      zipCode,
      representatives: representatives || [],
      district: districtInfo,
      dataSource: 'Congress.gov API (Library of Congress)'
    };

    const duration = Date.now() - startTime;

    logger.info('ZIP representatives response', {
      zipCode,
      count: result.representatives.length,
      duration: `${duration}ms`,
      dataSource: result.dataSource
    });

    res.json({
      success: true,
      data: {
        zipCode: result.zipCode,
        representatives: result.representatives,
        district: result.district,
        metadata: {
          count: result.representatives.length,
          dataSource: result.dataSource,
          responseTime: `${duration}ms`
        }
      }
    });

  } catch (error) {
    logger.error('ZIP representatives request failed', {
      zipCode,
      error: error.message,
      duration: `${Date.now() - startTime}ms`
    });
    throw error;
  }
}));

// Get specific representative by Bioguide ID
router.get('/representatives/:bioguideId', asyncHandler(async (req, res) => {
  const { bioguideId } = req.params;
  const { enhanced = 'false' } = req.query;
  const startTime = Date.now();

  logger.info('Representative details request', { bioguideId, enhanced, ip: req.ip });

  try {
    let representative = null;

    // Use real Congress.gov API when enabled
    if (process.env.ENABLE_REAL_APIS === 'true') {
      representative = await congressAPI.getMemberByBioguideId(bioguideId);

      // Fetch additional data for enhanced profiles
      if (representative && enhanced === 'true') {
        const [committees, sponsoredLegislation, cosponsoredLegislation] = await Promise.allSettled([
          congressAPI.getMemberCommittees(bioguideId),
          congressAPI.getMemberSponsoredLegislation(bioguideId, 10),
          congressAPI.getMemberCosponsoredLegislation(bioguideId, 10)
        ]);

        representative.committees = committees.status === 'fulfilled' ? committees.value : [];
        representative.legislativeActivity.recentSponsoredBills = sponsoredLegislation.status === 'fulfilled' ? sponsoredLegislation.value : [];
        representative.legislativeActivity.recentCosponsoredBills = cosponsoredLegislation.status === 'fulfilled' ? cosponsoredLegislation.value : [];
      } else if (representative) {
        // Basic profile - just committees
        representative.committees = await congressAPI.getMemberCommittees(bioguideId);
      }
    } else {
      // Fallback to existing service
      representative = await congressionalService.getRepresentativeById(bioguideId);
    }

    if (!representative) {
      throw new NotFoundError(`Representative with Bioguide ID ${bioguideId} not found`);
    }

    const duration = Date.now() - startTime;

    res.json({
      success: true,
      data: {
        representative,
        metadata: {
          profileType: enhanced === 'true' ? 'enhanced' : 'basic',
          dataSource: process.env.ENABLE_REAL_APIS === 'true' ? 'Congress.gov API' : 'Fallback Service',
          responseTime: `${duration}ms`,
          lastUpdated: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    logger.error('Representative details request failed', {
      bioguideId,
      enhanced,
      error: error.message,
      duration: `${Date.now() - startTime}ms`
    });
    throw error;
  }
}));

// Committee Assignments Endpoint
router.get('/representatives/:bioguideId/committees', asyncHandler(async (req, res) => {
  const { bioguideId } = req.params;
  const startTime = Date.now();

  logger.info('Committee assignments request', {
    bioguideId,
    ip: req.ip
  });

  try {
    // Fetch committee assignments
    const committees = await congressionalService.getCommitteeAssignments(bioguideId);

    const duration = Date.now() - startTime;

    logger.info('Committee assignments response', {
      bioguideId,
      count: committees.length,
      duration: `${duration}ms`
    });

    res.json({
      success: true,
      data: {
        bioguideId,
        committees,
        count: committees.length,
        metadata: {
          dataSource: 'Congress.gov API (Library of Congress)',
          responseTime: `${duration}ms`,
          cached: committees[0]?.cached || false
        }
      }
    });

  } catch (error) {
    logger.error('Committee assignments request failed', {
      bioguideId,
      error: error.message,
      duration: `${Date.now() - startTime}ms`
    });
    throw error;
  }
}));

// Legislation Endpoint
router.get('/representatives/:bioguideId/legislation', asyncHandler(async (req, res) => {
  const { bioguideId } = req.params;
  const { type = 'all', limit } = req.query;
  const startTime = Date.now();

  logger.info('Legislation request', {
    bioguideId,
    type,
    limit,
    ip: req.ip
  });

  try {
    let result;

    // Parse limits
    const sponsoredLimit = parseInt(limit) || 10;
    const cosponsoredLimit = parseInt(limit) || 5;

    // Fetch based on type
    if (type === 'sponsored') {
      const sponsored = await congressionalService.getSponsoredLegislation(bioguideId, sponsoredLimit);
      result = {
        bioguideId,
        type: 'sponsored',
        bills: sponsored.bills,
        count: sponsored.count,
        metadata: {
          dataSource: 'Congress.gov API (Library of Congress)',
          cached: sponsored.cached || false
        }
      };
    } else if (type === 'cosponsored') {
      const cosponsored = await congressionalService.getCosponsoredLegislation(bioguideId, cosponsoredLimit);
      result = {
        bioguideId,
        type: 'cosponsored',
        bills: cosponsored.bills,
        count: cosponsored.count,
        metadata: {
          dataSource: 'Congress.gov API (Library of Congress)',
          cached: cosponsored.cached || false
        }
      };
    } else {
      // type === 'all' or default
      const allLegislation = await congressionalService.getAllLegislation(bioguideId, sponsoredLimit, cosponsoredLimit);
      result = {
        bioguideId,
        type: 'all',
        sponsored: allLegislation.sponsored.bills,
        cosponsored: allLegislation.cosponsored.bills,
        summary: allLegislation.summary,
        metadata: {
          dataSource: 'Congress.gov API (Library of Congress)',
          cached: allLegislation.sponsored.cached || false
        }
      };
    }

    const duration = Date.now() - startTime;

    logger.info('Legislation response', {
      bioguideId,
      type,
      duration: `${duration}ms`
    });

    res.json({
      success: true,
      data: {
        ...result,
        responseTime: `${duration}ms`
      }
    });

  } catch (error) {
    logger.error('Legislation request failed', {
      bioguideId,
      type,
      error: error.message,
      duration: `${Date.now() - startTime}ms`
    });
    throw error;
  }
}));

// Voting Record Endpoint
router.get('/representatives/:bioguideId/voting-record', asyncHandler(async (req, res) => {
  const { bioguideId } = req.params;
  const { congress = 119 } = req.query;
  const startTime = Date.now();

  logger.info('Voting record request', {
    bioguideId,
    congress,
    ip: req.ip
  });

  try {
    const votingRecord = await congressionalService.getVotingRecord(bioguideId, parseInt(congress));
    const duration = Date.now() - startTime;

    logger.info('Voting record response', {
      bioguideId,
      congress,
      participationRate: `${votingRecord.participationRate}%`,
      duration: `${duration}ms`
    });

    res.json({
      success: true,
      data: {
        bioguideId,
        ...votingRecord,
        metadata: {
          dataSource: 'Congress.gov API (Library of Congress)',
          responseTime: `${duration}ms`,
          cached: votingRecord.cached || false
        }
      }
    });

  } catch (error) {
    logger.error('Voting record request failed', {
      bioguideId,
      congress,
      error: error.message,
      duration: `${Date.now() - startTime}ms`
    });
    throw error;
  }
}));

// Legislative Activity Endpoints

// Get comprehensive legislative activity for a representative
router.get('/representatives/:bioguideId/activity',
  param('bioguideId')
    .isLength({ min: 7, max: 7 })
    .matches(/^[A-Z]\d{6}$/)
    .withMessage('Invalid bioguide ID format'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('congress')
    .optional()
    .isInt({ min: 100, max: 125 })
    .withMessage('Congress must be a valid number'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid request parameters'
      });
    }

    const { bioguideId } = req.params;
    const {
      limit = 10,
      congress = null,
      includeSponsored = 'true',
      includeCosponsored = 'true'
    } = req.query;
    const startTime = Date.now();

    logger.info('Legislative activity request', {
      bioguideId,
      limit,
      congress,
      ip: req.ip
    });

    try {
      if (process.env.ENABLE_REAL_APIS === 'true') {
        const activity = await congressAPI.getMemberLegislativeActivity(bioguideId, {
          limit: parseInt(limit),
          congress: congress ? parseInt(congress) : null,
          includeSponsored: includeSponsored === 'true',
          includeCosponsored: includeCosponsored === 'true'
        });

        res.json({
          success: true,
          data: activity,
          source: 'Congress.gov API (Library of Congress)',
          cached: false,
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      } else {
        // Mock legislative activity data for development
        res.json({
          success: true,
          data: {
            member: { bioguideId },
            congress: congress || 118,
            timestamp: new Date().toISOString(),
            sponsored: {
              legislation: [
                {
                  title: "Sample Healthcare Reform Act",
                  number: "H.R.1234",
                  congress: 118,
                  type: "HR",
                  introducedDate: "2024-03-15",
                  latestAction: "Referred to Committee on Energy and Commerce"
                }
              ],
              count: 1
            },
            cosponsored: {
              legislation: [
                {
                  title: "Infrastructure Investment and Jobs Act Amendment",
                  number: "S.567",
                  congress: 118,
                  type: "S",
                  introducedDate: "2024-02-10",
                  sponsor: "Sen. Jane Doe",
                  latestAction: "Passed Senate"
                }
              ],
              count: 1
            },
            summary: {
              totalLegislation: 2,
              sponsored: 1,
              cosponsored: 1,
              primaryRole: 'sponsor',
              legislativeEffectiveness: 'low'
            }
          },
          source: 'Mock Data (Development)',
          cached: false,
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Legislative activity request failed', {
        bioguideId,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Get bills for current congress
router.get('/bills',
  query('congress')
    .optional()
    .isInt({ min: 100, max: 125 })
    .withMessage('Congress must be a valid number'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('billType')
    .optional()
    .isIn(['hr', 'hres', 'hjres', 'hconres', 's', 'sres', 'sjres', 'sconres'])
    .withMessage('Invalid bill type'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid request parameters'
      });
    }

    const { congress = 118, limit = 20, billType = null, sort = 'updateDate+desc' } = req.query;
    const startTime = Date.now();

    logger.info('Bills request', { congress, limit, billType, sort, ip: req.ip });

    try {
      if (process.env.ENABLE_REAL_APIS === 'true') {
        const billsData = await congressAPI.getBills({
          congress: parseInt(congress),
          limit: parseInt(limit),
          billType,
          sort
        });

        res.json({
          success: true,
          data: billsData,
          source: 'Congress.gov API (Library of Congress)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      } else {
        // Mock bills data
        res.json({
          success: true,
          data: {
            bills: [
              {
                congress: parseInt(congress),
                number: "1234",
                type: "HR",
                title: "Sample Climate Action Act of 2024",
                introducedDate: "2024-03-15",
                updateDate: "2024-09-20",
                sponsor: {
                  name: "Rep. John Smith",
                  party: "Democratic",
                  state: "CA"
                },
                latestAction: {
                  date: "2024-09-20",
                  text: "Passed House"
                }
              }
            ],
            count: 1,
            congress: parseInt(congress)
          },
          source: 'Mock Data (Development)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Bills request failed', {
        congress,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Search bills by keyword
router.get('/bills/search',
  query('q')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ min: 2 })
    .withMessage('Search query must be at least 2 characters'),
  query('congress')
    .optional()
    .isInt({ min: 100, max: 125 })
    .withMessage('Congress must be a valid number'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid request parameters'
      });
    }

    const { q, congress = 118, limit = 20 } = req.query;
    const startTime = Date.now();

    logger.info('Bill search request', { query: q, congress, limit, ip: req.ip });

    try {
      if (process.env.ENABLE_REAL_APIS === 'true') {
        const searchResults = await congressAPI.searchBills(q, {
          congress: parseInt(congress),
          limit: parseInt(limit)
        });

        res.json({
          success: true,
          data: searchResults,
          source: 'Congress.gov API (Library of Congress)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      } else {
        // Mock search results
        res.json({
          success: true,
          data: {
            bills: [
              {
                congress: parseInt(congress),
                number: "5678",
                type: "S",
                title: `Sample ${q} Reform Act of 2024`,
                introducedDate: "2024-04-01",
                sponsor: {
                  name: "Sen. Jane Doe",
                  party: "Republican",
                  state: "TX"
                }
              }
            ],
            query: q,
            count: 1,
            congress: parseInt(congress)
          },
          source: 'Mock Data (Development)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Bill search request failed', {
        query: q,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Congressional Districts & Mapping Endpoints

// Get all districts for a specific state
router.get('/districts/state/:stateCode',
  param('stateCode')
    .isLength({ min: 2, max: 2 })
    .isAlpha()
    .withMessage('State code must be 2 letters'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid state code'
      });
    }

    const { stateCode } = req.params;
    const startTime = Date.now();

    logger.info('Districts by state request', { stateCode, ip: req.ip });

    try {
      const districts = zipCodeService.getDistrictsByState(stateCode);

      if (districts.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'State not found or no districts available',
          stateCode: stateCode.toUpperCase()
        });
      }

      res.json({
        success: true,
        data: {
          stateCode: stateCode.toUpperCase(),
          state: districts[0].state,
          region: districts[0].region,
          totalDistricts: districts.length,
          districts: districts
        },
        responseTime: `${Date.now() - startTime}ms`,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Districts by state request failed', {
        stateCode,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Get districts by region
router.get('/districts/region/:region',
  param('region')
    .notEmpty()
    .withMessage('Region is required')
    .isIn(['Northeast', 'Southeast', 'South', 'Midwest', 'West', 'Southwest'])
    .withMessage('Invalid region'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid region'
      });
    }

    const { region } = req.params;
    const startTime = Date.now();

    logger.info('Districts by region request', { region, ip: req.ip });

    try {
      const districts = zipCodeService.getDistrictsByRegion(region);

      res.json({
        success: true,
        data: {
          region: region,
          totalDistricts: districts.length,
          states: [...new Set(districts.map(d => d.state))].length,
          districts: districts
        },
        responseTime: `${Date.now() - startTime}ms`,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Districts by region request failed', {
        region,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Search districts with filters
router.get('/districts/search',
  query('state')
    .optional()
    .isLength({ min: 2 })
    .withMessage('State must be at least 2 characters'),
  query('region')
    .optional()
    .isIn(['Northeast', 'Southeast', 'South', 'Midwest', 'West', 'Southwest'])
    .withMessage('Invalid region'),
  query('district')
    .optional()
    .isInt({ min: 1, max: 53 })
    .withMessage('District number must be between 1 and 53'),
  query('includeAtLarge')
    .optional()
    .isBoolean()
    .withMessage('includeAtLarge must be true or false'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid search parameters'
      });
    }

    const {
      state,
      region,
      district,
      includeAtLarge = 'true'
    } = req.query;
    const startTime = Date.now();

    logger.info('Districts search request', {
      state,
      region,
      district,
      includeAtLarge,
      ip: req.ip
    });

    try {
      const searchCriteria = {
        state,
        region,
        districtNumber: district ? parseInt(district) : null,
        includeAtLarge: includeAtLarge === 'true'
      };

      const results = zipCodeService.searchDistricts(searchCriteria);

      res.json({
        success: true,
        data: {
          searchCriteria,
          totalResults: results.length,
          districts: results
        },
        responseTime: `${Date.now() - startTime}ms`,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Districts search request failed', {
        searchCriteria: { state, region, district, includeAtLarge },
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Get detailed district information
router.get('/districts/:stateCode/:district',
  param('stateCode')
    .isLength({ min: 2, max: 2 })
    .isAlpha()
    .withMessage('State code must be 2 letters'),
  param('district')
    .isInt({ min: 1, max: 53 })
    .withMessage('District number must be between 1 and 53'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid district parameters'
      });
    }

    const { stateCode, district } = req.params;
    const startTime = Date.now();

    logger.info('District details request', {
      stateCode,
      district,
      ip: req.ip
    });

    try {
      const districtDetails = zipCodeService.getDistrictDetails(stateCode, district);

      if (!districtDetails) {
        return res.status(404).json({
          success: false,
          message: 'District not found',
          stateCode: stateCode.toUpperCase(),
          district: parseInt(district)
        });
      }

      res.json({
        success: true,
        data: districtDetails,
        responseTime: `${Date.now() - startTime}ms`,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('District details request failed', {
        stateCode,
        district,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Get mapping statistics
router.get('/districts/statistics',
  asyncHandler(async (req, res) => {
    const startTime = Date.now();

    logger.info('District mapping statistics request', { ip: req.ip });

    try {
      const statistics = zipCodeService.getMappingStatistics();

      res.json({
        success: true,
        data: statistics,
        responseTime: `${Date.now() - startTime}ms`,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('District mapping statistics request failed', {
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Voting Records & Positions Analysis Endpoints

// Get roll call votes for congress/chamber
router.get('/votes',
  query('congress')
    .optional()
    .isInt({ min: 100, max: 125 })
    .withMessage('Congress must be a valid number'),
  query('chamber')
    .optional()
    .isIn(['house', 'senate', 'both'])
    .withMessage('Chamber must be house, senate, or both'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid request parameters'
      });
    }

    const {
      congress = 118,
      chamber = 'both',
      limit = 20,
      sort = 'date+desc'
    } = req.query;
    const startTime = Date.now();

    logger.info('Roll call votes request', {
      congress,
      chamber,
      limit,
      sort,
      ip: req.ip
    });

    try {
      if (process.env.ENABLE_REAL_APIS === 'true') {
        const votesData = await congressAPI.getRollCallVotes({
          congress: parseInt(congress),
          chamber,
          limit: parseInt(limit),
          sort
        });

        res.json({
          success: true,
          data: votesData,
          source: 'Congress.gov API (Library of Congress)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      } else {
        // Mock roll call votes data
        res.json({
          success: true,
          data: {
            votes: [
              {
                rollCall: '123',
                date: '2024-09-20',
                description: 'On Passage of H.R. 1234 - Healthcare Reform Act',
                result: 'Passed',
                chamber: chamber === 'both' ? 'House' : chamber,
                congress: parseInt(congress),
                yesCount: 225,
                noCount: 210,
                presentCount: 0,
                notVotingCount: 0
              },
              {
                rollCall: '122',
                date: '2024-09-19',
                description: 'On Amendment to S. 567 - Infrastructure Bill',
                result: 'Failed',
                chamber: chamber === 'both' ? 'Senate' : chamber,
                congress: parseInt(congress),
                yesCount: 45,
                noCount: 55,
                presentCount: 0,
                notVotingCount: 0
              }
            ],
            congress: parseInt(congress),
            chamber,
            count: 2
          },
          source: 'Mock Data (Development)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Roll call votes request failed', {
        congress,
        chamber,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Get detailed vote information
router.get('/votes/:congress/:chamber/:rollCall',
  param('congress')
    .isInt({ min: 100, max: 125 })
    .withMessage('Congress must be a valid number'),
  param('chamber')
    .isIn(['house', 'senate'])
    .withMessage('Chamber must be house or senate'),
  param('rollCall')
    .notEmpty()
    .withMessage('Roll call number is required'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid vote parameters'
      });
    }

    const { congress, chamber, rollCall } = req.params;
    const startTime = Date.now();

    logger.info('Vote details request', {
      congress,
      chamber,
      rollCall,
      ip: req.ip
    });

    try {
      if (process.env.ENABLE_REAL_APIS === 'true') {
        const voteDetails = await congressAPI.getRollCallVoteDetails(
          parseInt(congress),
          chamber,
          rollCall
        );

        if (!voteDetails) {
          return res.status(404).json({
            success: false,
            message: 'Vote not found',
            congress: parseInt(congress),
            chamber,
            rollCall
          });
        }

        res.json({
          success: true,
          data: voteDetails,
          source: 'Congress.gov API (Library of Congress)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      } else {
        // Mock detailed vote data
        res.json({
          success: true,
          data: {
            rollCall,
            date: '2024-09-20',
            description: 'On Passage of H.R. 1234 - Healthcare Reform Act',
            result: 'Passed',
            chamber,
            congress: parseInt(congress),
            yesCount: 225,
            noCount: 210,
            presentCount: 0,
            notVotingCount: 0,
            question: 'On Passage',
            voteType: 'Final Passage',
            members: [
              {
                bioguideId: 'M001218',
                name: 'Richard McCormick',
                position: 'Yea',
                party: 'Republican',
                state: 'GA'
              }
            ],
            summary: {
              totalMembers: 435,
              byParty: {
                Republican: { yea: 0, nay: 210, present: 0, not_voting: 0 },
                Democratic: { yea: 225, nay: 0, present: 0, not_voting: 0 }
              }
            }
          },
          source: 'Mock Data (Development)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Vote details request failed', {
        congress,
        chamber,
        rollCall,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Get member voting record
router.get('/representatives/:bioguideId/voting-record',
  param('bioguideId')
    .isLength({ min: 7, max: 7 })
    .matches(/^[A-Z]\d{6}$/)
    .withMessage('Invalid bioguide ID format'),
  query('congress')
    .optional()
    .isInt({ min: 100, max: 125 })
    .withMessage('Congress must be a valid number'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid request parameters'
      });
    }

    const { bioguideId } = req.params;
    const {
      congress = 118,
      limit = 50,
      chamber = null
    } = req.query;
    const startTime = Date.now();

    logger.info('Member voting record request', {
      bioguideId,
      congress,
      limit,
      chamber,
      ip: req.ip
    });

    try {
      if (process.env.ENABLE_REAL_APIS === 'true') {
        const votingRecord = await congressAPI.getMemberVotingRecord(bioguideId, {
          congress: parseInt(congress),
          limit: parseInt(limit),
          chamber
        });

        res.json({
          success: true,
          data: votingRecord,
          source: 'Congress.gov API (Library of Congress)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      } else {
        // Mock voting record data
        res.json({
          success: true,
          data: {
            member: { bioguideId },
            congress: parseInt(congress),
            votingRecord: [
              {
                rollCall: '123',
                date: '2024-09-20',
                description: 'On Passage of H.R. 1234',
                result: 'Passed',
                memberPosition: 'Yea',
                memberPresent: true
              },
              {
                rollCall: '122',
                date: '2024-09-19',
                description: 'On Amendment to S. 567',
                result: 'Failed',
                memberPosition: 'Nay',
                memberPresent: true
              }
            ],
            summary: {
              totalVotes: 50,
              votesWithPosition: 48,
              yesVotes: 28,
              noVotes: 20,
              notVoting: 2,
              present: 0,
              participationRate: 96
            },
            analysis: {
              alignment: 'generally-supportive',
              consistency: 0.72,
              keyVoteParticipation: 96,
              bipartisanship: 'engaged',
              votingTrends: {
                recentActivity: 9,
                consistencyScore: 72
              }
            }
          },
          source: 'Mock Data (Development)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Member voting record request failed', {
        bioguideId,
        congress,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Get member positions on key issues
router.get('/representatives/:bioguideId/positions',
  param('bioguideId')
    .isLength({ min: 7, max: 7 })
    .matches(/^[A-Z]\d{6}$/)
    .withMessage('Invalid bioguide ID format'),
  query('topics')
    .optional()
    .custom((value) => {
      if (!value) return true;
      const topics = value.split(',');
      const validTopics = ['healthcare', 'economy', 'environment', 'defense', 'education', 'immigration'];
      return topics.every(topic => validTopics.includes(topic.trim()));
    })
    .withMessage('Invalid topic(s). Valid topics: healthcare, economy, environment, defense, education, immigration'),
  query('congress')
    .optional()
    .isInt({ min: 100, max: 125 })
    .withMessage('Congress must be a valid number'),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
        message: 'Invalid request parameters'
      });
    }

    const { bioguideId } = req.params;
    const {
      topics: topicsQuery = 'healthcare,economy,environment,defense',
      congress = 118,
      limit = 20
    } = req.query;
    const startTime = Date.now();

    const topics = topicsQuery.split(',').map(t => t.trim());

    logger.info('Member positions request', {
      bioguideId,
      topics,
      congress,
      ip: req.ip
    });

    try {
      if (process.env.ENABLE_REAL_APIS === 'true') {
        const positions = await congressAPI.getVotingPositions(bioguideId, {
          topics,
          congress: parseInt(congress),
          limit: parseInt(limit)
        });

        res.json({
          success: true,
          data: positions,
          source: 'Congress.gov API (Library of Congress)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      } else {
        // Mock positions data
        const mockPositions = {};
        topics.forEach(topic => {
          mockPositions[topic] = {
            topic,
            totalVotes: 8,
            positions: [
              {
                rollCall: '1',
                date: '2024-09-15',
                description: `${topic.charAt(0).toUpperCase() + topic.slice(1)} Related Vote 1`,
                result: 'Passed',
                memberPosition: Math.random() > 0.5 ? 'Yea' : 'Nay'
              }
            ],
            analysis: {
              supportiveVotes: 5,
              opposingVotes: 3,
              stance: 'generally-supportive',
              consistency: 0.75
            }
          };
        });

        res.json({
          success: true,
          data: {
            member: { bioguideId },
            congress: parseInt(congress),
            positions: mockPositions,
            summary: {
              topicsAnalyzed: topics.length,
              averageParticipation: 8,
              strongestPositions: [
                {
                  topic: topics[0],
                  stance: 'generally-supportive',
                  consistency: 0.75
                }
              ],
              mostConsistent: topics[0]
            }
          },
          source: 'Mock Data (Development)',
          responseTime: `${Date.now() - startTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Member positions request failed', {
        bioguideId,
        topics,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });
      throw error;
    }
  })
);

// Health check endpoint
router.get('/health', asyncHandler(async (req, res) => {
  const serviceHealth = await congressionalService.getServiceHealth();

  // Check Congress.gov API health
  const congressAPIHealth = await congressAPI.healthCheck();

  // Check ZIP code service health
  const zipCodeHealth = await zipCodeService.healthCheck();

  const healthCheck = {
    status: serviceHealth.status,
    timestamp: serviceHealth.timestamp,
    version: '2.8.0',
    environment: config.server.env,
    uptime: Math.floor(process.uptime()),
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      external: Math.round(process.memoryUsage().external / 1024 / 1024)
    },
    services: {
      database: 'not_applicable', // We don't use a database yet
      cache: serviceHealth.services.cache,
      congressional_api: await congressionalService.getAPIHealthStatus(),
      congress_gov_api: congressAPIHealth,
      zip_code_service: zipCodeHealth,
      circuit_breakers: serviceHealth.services.circuitBreakers,
      rate_limiting: serviceHealth.services.rateLimiting
    },
    degradations: serviceHealth.degradations,
    recommendations: serviceHealth.recommendations,
    realAPIsEnabled: process.env.ENABLE_REAL_APIS === 'true'
  };

  // Add warning if running on mock data
  if (config.development.enableMockData || process.env.ENABLE_REAL_APIS !== 'true') {
    healthCheck.warnings = ['Running with fallback data - some external APIs not configured'];
  }

  res.json(healthCheck);
}));

// Service status and statistics
router.get('/status', asyncHandler(async (req, res) => {
  const cacheStats = await congressionalService.getCacheStats();
  const apiStats = await congressionalService.getAPIStats();

  const status = {
    service: 'Union v2.8 Congressional API',
    version: '2.8.0',
    environment: config.server.env,
    timestamp: new Date().toISOString(),
    uptime: {
      seconds: Math.floor(process.uptime()),
      formatted: formatUptime(process.uptime())
    },
    configuration: {
      mockDataEnabled: config.development.enableMockData,
      cacheEnabled: true,
      cacheTTL: `${config.cache.ttl} seconds`,
      rateLimit: `${config.congressional.rateLimit} requests per hour`
    },
    cache: cacheStats,
    api: apiStats,
    performance: {
      averageResponseTime: '< 500ms',
      cacheHitRate: cacheStats.hitRate || 'N/A',
      requestsLastHour: apiStats.requestsLastHour || 0
    }
  };

  res.json(status);
}));

// ZIP code validation endpoint (utility)
router.get('/validate/zip/:zipCode',
  param('zipCode').isLength({ min: 5, max: 5 }).isNumeric(),
  (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      res.json({
        valid: false,
        zipCode: req.params.zipCode,
        errors: errors.array().map(err => err.msg)
      });
    } else {
      res.json({
        valid: true,
        zipCode: req.params.zipCode,
        message: 'Valid ZIP code format'
      });
    }
  }
);

// Campaign Finance endpoint
router.get('/campaign-finance',
  query('name')
    .notEmpty()
    .withMessage('Representative name is required')
    .isLength({ min: 2 })
    .withMessage('Representative name must be at least 2 characters'),
  query('party')
    .optional()
    .isIn(['Democrat', 'Republican', 'Independent'])
    .withMessage('Party must be Democrat, Republican, or Independent'),
  query('fec_id')
    .optional()
    .isLength({ min: 4, max: 10 })
    .withMessage('FEC ID must be between 4 and 10 characters'),
  handleCampaignFinanceValidationErrors,
  asyncHandler(async (req, res) => {
    const { name, party, fec_id } = req.query;
    const startTime = Date.now();

    logger.info('Campaign finance request', {
      name,
      party,
      fecId: fec_id,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    try {
      // Get campaign finance data from congressional service
      const financeData = await congressionalService.getCampaignFinanceData(name, party, fec_id);

      if (!financeData) {
        throw new NotFoundError(`No campaign finance data found for ${name}`);
      }

      const duration = Date.now() - startTime;

      logger.info('Campaign finance response', {
        name,
        party,
        fecId: fec_id,
        duration: `${duration}ms`,
        dataSource: financeData.transparency?.data_source || 'Unknown'
      });

      // Success response with metadata
      res.json({
        success: true,
        representative: name,
        party,
        fec_id,
        finance_data: financeData,
        metadata: {
          dataSource: financeData.transparency?.data_source || 'Campaign Finance API',
          lastUpdated: financeData.transparency?.last_updated || new Date().toISOString(),
          responseTime: `${duration}ms`,
          coverage: financeData.transparency?.coverage_period || 'Current Election Cycle'
        }
      });

    } catch (error) {
      logger.error('Campaign finance request failed', {
        name,
        party,
        fecId: fec_id,
        error: error.message,
        duration: `${Date.now() - startTime}ms`
      });

      throw error;
    }
  })
);

// Circuit breaker status endpoint
router.get('/monitoring/circuit-breakers', asyncHandler(async (req, res) => {
  const circuitBreakerStatus = await congressionalService.getCircuitBreakerStatus();

  res.json({
    service: 'Union v2.8 Circuit Breaker Monitoring',
    timestamp: new Date().toISOString(),
    ...circuitBreakerStatus
  });
}));

// Rate limiting status endpoint
router.get('/monitoring/rate-limits', asyncHandler(async (req, res) => {
  const rateLimitStatus = await congressionalService.getRateLimitStatus();

  res.json({
    service: 'Union v2.8 Rate Limiting Monitoring',
    ...rateLimitStatus
  });
}));

// Comprehensive service health endpoint
router.get('/monitoring/health', asyncHandler(async (req, res) => {
  const serviceHealth = await congressionalService.getServiceHealth();

  res.json({
    service: 'Union v2.8 Service Health Monitoring',
    ...serviceHealth
  });
}));

// =============================================================================
// Real-Time Congressional Activity Feed Endpoints
// =============================================================================

/**
 * Get recent congressional activities across all types
 * GET /api/activity/recent
 * Query params:
 * - limit: Number of activities to return (default: 20, max: 100)
 * - timeframe: Time window (1h, 6h, 12h, 1d, 3d, 7d, 30d - default: 7d)
 * - types: Comma-separated activity types (bills,votes,committee-reports,floor-actions)
 * - chambers: Comma-separated chambers (house,senate - default: both)
 */
router.get('/activity/recent', [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('timeframe')
    .optional()
    .isIn(['1h', '6h', '12h', '1d', '3d', '7d', '30d'])
    .withMessage('Invalid timeframe'),
  query('types')
    .optional()
    .custom((value) => {
      const validTypes = ['bills', 'votes', 'committee-reports', 'floor-actions'];
      const types = value.split(',').map(t => t.trim());
      const allValid = types.every(type => validTypes.includes(type));
      if (!allValid) {
        throw new Error('Invalid activity types');
      }
      return true;
    }),
  query('chambers')
    .optional()
    .custom((value) => {
      const validChambers = ['house', 'senate'];
      const chambers = value.split(',').map(c => c.trim());
      const allValid = chambers.every(chamber => validChambers.includes(chamber));
      if (!allValid) {
        throw new Error('Invalid chambers');
      }
      return true;
    })
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid query parameters', errors.array());
  }

  const startTime = Date.now();

  const options = {
    limit: parseInt(req.query.limit) || 20,
    timeframe: req.query.timeframe || '7d',
    activityTypes: req.query.types ? req.query.types.split(',').map(t => t.trim()) : ['bills', 'votes', 'committee-reports', 'floor-actions'],
    chambers: req.query.chambers ? req.query.chambers.split(',').map(c => c.trim()) : ['house', 'senate']
  };

  logger.info('Fetching recent congressional activity', { options });

  const data = await congressAPI.getRecentActivity(options);
  const responseTime = Date.now() - startTime;

  // if (performanceMonitor) {
  //   performanceMonitor.recordRequest('/api/activity/recent', responseTime, data.error ? 'error' : 'success');
  // }

  res.json({
    success: !data.error,
    data,
    source: 'Congress.gov API (Library of Congress)',
    responseTime: `${responseTime}ms`,
    timestamp: new Date().toISOString()
  });
}));

/**
 * Get live congressional session updates
 * GET /api/activity/live-sessions
 * Query params:
 * - chamber: Chamber to monitor (house, senate, both - default: both)
 */
router.get('/activity/live-sessions', [
  query('chamber')
    .optional()
    .isIn(['house', 'senate', 'both'])
    .withMessage('Chamber must be house, senate, or both')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid query parameters', errors.array());
  }

  const startTime = Date.now();
  const chamber = req.query.chamber || 'both';

  logger.info('Fetching live session updates', { chamber });

  const data = await congressAPI.getLiveSessionUpdates(chamber);
  const responseTime = Date.now() - startTime;

  // if (performanceMonitor) {
  //   performanceMonitor.recordRequest('/api/activity/recent', responseTime, data.error ? 'error' : 'success');
  // }

  res.json({
    success: !data.error,
    data,
    source: 'Congress.gov API (Library of Congress)',
    responseTime: `${responseTime}ms`,
    timestamp: new Date().toISOString()
  });
}));

/**
 * Get trending congressional topics and issues
 * GET /api/activity/trending
 * Query params:
 * - timeframe: Time window for trending analysis (1h, 6h, 12h, 24h - default: 24h)
 * - limit: Number of topics to return (default: 10, max: 20)
 * - include_metrics: Include detailed metrics (true/false - default: true)
 */
router.get('/activity/trending', [
  query('timeframe')
    .optional()
    .isIn(['1h', '6h', '12h', '24h'])
    .withMessage('Invalid timeframe for trending'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Limit must be between 1 and 20'),
  query('include_metrics')
    .optional()
    .isBoolean()
    .withMessage('include_metrics must be true or false')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid query parameters', errors.array());
  }

  const startTime = Date.now();

  const options = {
    timeframe: req.query.timeframe || '24h',
    limit: parseInt(req.query.limit) || 10,
    includeMetrics: req.query.include_metrics !== 'false'
  };

  logger.info('Fetching trending congressional topics', { options });

  const data = await congressAPI.getTrendingTopics(options);
  const responseTime = Date.now() - startTime;

  // if (performanceMonitor) {
  //   performanceMonitor.recordRequest('/api/activity/recent', responseTime, data.error ? 'error' : 'success');
  // }

  res.json({
    success: !data.error,
    data,
    source: 'Congress.gov API (Library of Congress)',
    responseTime: `${responseTime}ms`,
    timestamp: new Date().toISOString()
  });
}));

/**
 * Get activity alerts for specific members
 * POST /api/activity/alerts
 * Body:
 * - bioguideIds: Array of bioguide IDs to monitor
 * - alertTypes: Array of alert types (votes, bills, statements, committee-activity)
 * - timeframe: Time window for alerts (1h, 6h, 12h, 24h - default: 24h)
 */
router.post('/activity/alerts', [
  body('bioguideIds')
    .isArray({ min: 1, max: 10 })
    .withMessage('bioguideIds must be an array with 1-10 members'),
  body('bioguideIds.*')
    .matches(/^[A-Z]\d{6}$/)
    .withMessage('Each bioguideId must match format: Letter followed by 6 digits'),
  body('alertTypes')
    .optional()
    .isArray()
    .withMessage('alertTypes must be an array'),
  body('alertTypes.*')
    .optional()
    .isIn(['votes', 'bills', 'statements', 'committee-activity'])
    .withMessage('Invalid alert type'),
  body('timeframe')
    .optional()
    .isIn(['1h', '6h', '12h', '24h'])
    .withMessage('Invalid timeframe for alerts')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid request body', errors.array());
  }

  const startTime = Date.now();

  const options = {
    alertTypes: req.body.alertTypes || ['votes', 'bills', 'statements', 'committee-activity'],
    timeframe: req.body.timeframe || '24h'
  };

  logger.info('Fetching member activity alerts', {
    members: req.body.bioguideIds.length,
    options
  });

  const data = await congressAPI.getMemberActivityAlerts(req.body.bioguideIds, options);
  const responseTime = Date.now() - startTime;

  // if (performanceMonitor) {
  //   performanceMonitor.recordRequest('/api/activity/recent', responseTime, data.error ? 'error' : 'success');
  // }

  res.json({
    success: !data.error,
    data,
    source: 'Congress.gov API (Library of Congress)',
    responseTime: `${responseTime}ms`,
    timestamp: new Date().toISOString()
  });
}));

/**
 * Get comprehensive activity feed (combines multiple feeds)
 * GET /api/activity/feed
 * Query params:
 * - include: Comma-separated feed types (recent,trending,sessions - default: all)
 * - limit: Items per feed type (default: 10)
 * - timeframe: Time window (1h, 6h, 12h, 1d, 3d, 7d - default: 1d)
 */
router.get('/activity/feed', [
  query('include')
    .optional()
    .custom((value) => {
      const validIncludes = ['recent', 'trending', 'sessions'];
      const includes = value.split(',').map(i => i.trim());
      const allValid = includes.every(include => validIncludes.includes(include));
      if (!allValid) {
        throw new Error('Invalid include types');
      }
      return true;
    }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('timeframe')
    .optional()
    .isIn(['1h', '6h', '12h', '1d', '3d', '7d'])
    .withMessage('Invalid timeframe')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid query parameters', errors.array());
  }

  const startTime = Date.now();

  const includes = req.query.include ?
    req.query.include.split(',').map(i => i.trim()) :
    ['recent', 'trending', 'sessions'];

  const limit = parseInt(req.query.limit) || 10;
  const timeframe = req.query.timeframe || '1d';

  logger.info('Fetching comprehensive activity feed', { includes, limit, timeframe });

  // Fetch different feed types in parallel
  const promises = [];
  const feedData = {};

  if (includes.includes('recent')) {
    promises.push(
      congressAPI.getRecentActivity({
        limit,
        timeframe,
        activityTypes: ['bills', 'votes', 'committee-reports', 'floor-actions'],
        chambers: ['house', 'senate']
      }).then(data => { feedData.recent = data; })
    );
  }

  if (includes.includes('trending')) {
    promises.push(
      congressAPI.getTrendingTopics({
        timeframe: timeframe === '1h' || timeframe === '6h' || timeframe === '12h' ? '24h' : '24h',
        limit: Math.min(limit, 10),
        includeMetrics: true
      }).then(data => { feedData.trending = data; })
    );
  }

  if (includes.includes('sessions')) {
    promises.push(
      congressAPI.getLiveSessionUpdates('both').then(data => { feedData.sessions = data; })
    );
  }

  await Promise.all(promises);

  const responseTime = Date.now() - startTime;

  // if (performanceMonitor) {
  //   performanceMonitor.recordRequest('/api/activity/feed', responseTime, 'success');
  // }

  res.json({
    success: true,
    data: {
      feed: feedData,
      metadata: {
        includes,
        timeframe,
        limit,
        lastUpdated: new Date().toISOString(),
        refreshRecommended: '5m'
      }
    },
    source: 'Congress.gov API (Library of Congress)',
    responseTime: `${responseTime}ms`,
    timestamp: new Date().toISOString()
  });
}));

// Performance metrics endpoint
router.get('/performance', asyncHandler(async (req, res) => {
  if (!performanceMonitor) {
    return res.status(503).json({
      error: 'Performance monitoring not available'
    });
  }

  const metrics = performanceMonitor.getMetrics();
  const circuitBreakerStatus = await congressionalService.getCircuitBreakerStatus();
  const rateLimitStatus = await congressionalService.getRateLimitStatus();

  res.json({
    service: 'Union v2.8 Congressional API',
    version: '2.8.0',
    timestamp: new Date().toISOString(),
    performance: metrics,
    reliability: {
      circuitBreakers: circuitBreakerStatus.summary,
      rateLimiting: {
        activeServices: Object.keys(rateLimitStatus.limiters).length,
        status: 'operational'
      }
    }
  });
}));

// Utility function to format uptime
function formatUptime(uptime) {
  const days = Math.floor(uptime / 86400);
  const hours = Math.floor((uptime % 86400) / 3600);
  const minutes = Math.floor((uptime % 3600) / 60);
  const seconds = Math.floor(uptime % 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

  return parts.join(' ');
}

// Error handling for this router
router.use((error, req, res, next) => {
  logger.error('API route error', {
    error: error.message,
    stack: error.stack,
    url: req.originalUrl,
    method: req.method
  });

  next(error);
});

module.exports = { router, setPerformanceMonitor };