import express from 'express';
import { query } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import searchController from '../controllers/searchController.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/search
 * Search across all entity types
 */
router.get('/', 
    [
        query('q').notEmpty().withMessage('Search query is required'),
        query('type').optional().isIn(['all', 'congressional', 'organization', 'campaign']),
        query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt()
    ],
    handleValidationErrors,
    optionalAuth, // Allow both authenticated and anonymous searches
    asyncHandler(searchController.searchAll)
);

/**
 * GET /api/search/congress
 * Advanced search congressional members with multiple filters
 */
router.get('/congress', 
    [
        query('q').optional().isString(),
        query('party').optional().isString(),
        query('chamber').optional().isString(),
        query('state').optional().isString(),
        query('district').optional().isString(),
        query('inOffice').optional().isBoolean(),
        query('minSeniority').optional().isInt({ min: 0 }),
        query('maxSeniority').optional().isInt({ min: 0 }),
        query('votesWithPartyMin').optional().isFloat({ min: 0, max: 100 }),
        query('votesWithPartyMax').optional().isFloat({ min: 0, max: 100 }),
        query('committees').optional().isString(),
        query('sortBy').optional().isIn(['relevance', 'name', 'party', 'state', 'seniority', 'votesWithParty']),
        query('sortOrder').optional().isIn(['asc', 'desc']),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(searchController.searchCongress)
);

/**
 * GET /api/search/organizations
 * Search organizations specifically
 */
router.get('/organizations', 
    [
        query('q').notEmpty().withMessage('Search query is required'),
        query('focus').optional().isString(),
        query('limit').optional().isInt({ min: 1, max: 50 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(searchController.searchOrganizations)
);

/**
 * GET /api/search/suggestions
 * Enhanced autocomplete with multiple suggestion types
 */
router.get('/suggestions', 
    [
        query('q').isLength({ min: 2 }).withMessage('Query must be at least 2 characters'),
        query('type').optional().isIn(['all', 'members', 'locations', 'parties', 'chambers', 'committees']),
        query('limit').optional().isInt({ min: 1, max: 20 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(searchController.getSearchSuggestions)
);

/**
 * GET /api/search/history
 * Get user's search history (requires authentication)
 */
router.get('/history', 
    authenticateToken,
    asyncHandler(searchController.getSearchHistory)
);

/**
 * POST /api/search/history
 * Save search to user's history (requires authentication)
 */
router.post('/history', 
    authenticateToken,
    [
        query('q').notEmpty().withMessage('Search query is required'),
        query('resultCount').optional().isInt({ min: 0 })
    ],
    handleValidationErrors,
    asyncHandler(searchController.saveSearchToHistory)
);

/**
 * DELETE /api/search/history
 * Clear user's search history (requires authentication)
 */
router.delete('/history', 
    authenticateToken,
    asyncHandler(searchController.clearSearchHistory)
);

/**
 * GET /api/search/voting-patterns
 * Search by voting patterns and bill analysis
 */
router.get('/voting-patterns',
    [
        query('votePosition').optional().isIn(['yes', 'no', 'present', 'not_voting', 'any']),
        query('billCategory').optional().isString(),
        query('dateFrom').optional().isISO8601(),
        query('dateTo').optional().isISO8601(),
        query('billKeywords').optional().isString(),
        query('similarToMember').optional().isString(),
        query('votingAlignment').optional().isInt({ min: 0, max: 100 }),
        query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt()
    ],
    handleValidationErrors,
    asyncHandler(searchController.searchByVotingPatterns)
);

/**
 * GET /api/search/filter-options
 * Get available filter options for advanced search
 */
router.get('/filter-options',
    asyncHandler(searchController.getFilterOptions)
);

export default router;