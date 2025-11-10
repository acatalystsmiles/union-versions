import cacheService from './cacheService.js';
import { pool } from '../config/database.js';

class ProgressiveLoadingService {
    constructor() {
        this.loadingStrategies = {
            infinite: 'infinite-scroll',
            pagination: 'pagination',
            virtual: 'virtual-scrolling',
            lazy: 'lazy-loading',
            skeleton: 'skeleton-placeholder'
        };

        this.optimizedQueries = new Map();
        this.prefetchCache = new Map();
        this.intersectionObservers = new Map();
        
        this.initializeService();
    }

    initializeService() {
        console.log('🚀 Initializing progressive loading service...');
        this.setupQueryOptimizations();
        console.log('✅ Progressive loading service ready');
    }

    // ===== QUERY OPTIMIZATION FOR LARGE DATASETS =====

    setupQueryOptimizations() {
        // Pre-define optimized queries for large datasets
        this.optimizedQueries.set('congress_members_paginated', {
            baseQuery: `
                SELECT id, name, first_name, last_name, party, chamber, state, district, 
                       office, phone, email, twitter_account, created_at
                FROM congress_members 
                WHERE active = true
            `,
            countQuery: `SELECT COUNT(*) FROM congress_members WHERE active = true`,
            orderBy: 'ORDER BY state, last_name, first_name',
            searchableFields: ['first_name', 'last_name', 'state', 'party'],
            indexHint: 'idx_congress_members_state_party'
        });

        this.optimizedQueries.set('bills_paginated', {
            baseQuery: `
                SELECT b.id, b.bill_number, b.title, b.introduced_date, b.status,
                       b.chamber, b.session_year, cm.name as sponsor_name
                FROM bills b
                LEFT JOIN congress_members cm ON b.sponsor_id = cm.id
                WHERE b.session_year >= $1
            `,
            countQuery: `SELECT COUNT(*) FROM bills WHERE session_year >= $1`,
            orderBy: 'ORDER BY b.introduced_date DESC, b.id DESC',
            searchableFields: ['title', 'bill_number', 'status'],
            indexHint: 'idx_bills_session_date'
        });

        this.optimizedQueries.set('campaign_donations_paginated', {
            baseQuery: `
                SELECT cd.id, cd.amount, cd.donation_date, cd.candidate_id,
                       di.donor_name, di.donor_city, di.donor_state,
                       cm.name as candidate_name
                FROM campaign_donations cd
                JOIN donor_information di ON cd.donor_id = di.id
                LEFT JOIN congress_members cm ON cd.candidate_id = cm.id
                WHERE cd.cycle = $1 AND cd.amount >= $2
            `,
            countQuery: `SELECT COUNT(*) FROM campaign_donations WHERE cycle = $1 AND amount >= $2`,
            orderBy: 'ORDER BY cd.donation_date DESC, cd.amount DESC',
            searchableFields: ['donor_name', 'candidate_name'],
            indexHint: 'idx_campaign_donations_cycle_amount'
        });

        this.optimizedQueries.set('social_posts_paginated', {
            baseQuery: `
                SELECT smp.id, smp.content, smp.sentiment_score, smp.sentiment_label,
                       smp.like_count, smp.retweet_count, smp.created_at,
                       p.platform_name, smp.author_username
                FROM social_media_posts smp
                JOIN platforms p ON smp.platform_id = p.id
                WHERE smp.created_at >= $1
            `,
            countQuery: `SELECT COUNT(*) FROM social_media_posts WHERE created_at >= $1`,
            orderBy: 'ORDER BY smp.created_at DESC',
            searchableFields: ['content', 'author_username'],
            indexHint: 'idx_social_posts_date_sentiment'
        });
    }

    // ===== PAGINATION SERVICE =====

    async getPaginatedData(queryKey, params = [], options = {}) {
        const {
            page = 1,
            limit = 20,
            sort = null,
            search = null,
            filters = {},
            includeTotal = true
        } = options;

        const offset = (page - 1) * limit;
        const cacheKey = this.generatePaginationCacheKey(queryKey, params, options);

        // Try to get from cache first
        const cachedResult = await cacheService.get(cacheKey);
        if (cachedResult && !search) { // Don't cache search results
            return cachedResult;
        }

        const queryConfig = this.optimizedQueries.get(queryKey);
        if (!queryConfig) {
            throw new Error(`Query configuration not found: ${queryKey}`);
        }

        try {
            // Build the query with filters and search
            let query = queryConfig.baseQuery;
            let countQuery = queryConfig.countQuery;
            let queryParams = [...params];
            let countParams = [...params];

            // Add search functionality
            if (search && queryConfig.searchableFields.length > 0) {
                const searchCondition = this.buildSearchCondition(search, queryConfig.searchableFields);
                query += ` AND (${searchCondition})`;
                countQuery += ` AND (${searchCondition})`;
                
                // Add search parameters (one for each searchable field)
                const searchParams = queryConfig.searchableFields.map(() => `%${search}%`);
                queryParams.push(...searchParams);
                countParams.push(...searchParams);
            }

            // Add filters
            if (Object.keys(filters).length > 0) {
                const filterConditions = this.buildFilterConditions(filters);
                if (filterConditions.conditions) {
                    query += ` AND ${filterConditions.conditions}`;
                    countQuery += ` AND ${filterConditions.conditions}`;
                    queryParams.push(...filterConditions.params);
                    countParams.push(...filterConditions.params);
                }
            }

            // Add sorting
            if (sort) {
                query += ` ORDER BY ${this.buildSortClause(sort)}`;
            } else {
                query += ` ${queryConfig.orderBy}`;
            }

            // Add pagination
            query += ` LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
            queryParams.push(limit, offset);

            // Execute queries in parallel for better performance
            const promises = [pool.query(query, queryParams)];
            if (includeTotal) {
                promises.push(pool.query(countQuery, countParams));
            }

            const [dataResult, totalResult] = await Promise.all(promises);

            const result = {
                data: dataResult.rows,
                pagination: {
                    page,
                    limit,
                    total: includeTotal ? parseInt(totalResult.rows[0].count) : null,
                    totalPages: includeTotal ? Math.ceil(parseInt(totalResult.rows[0].count) / limit) : null,
                    hasNext: dataResult.rows.length === limit,
                    hasPrev: page > 1
                },
                metadata: {
                    queryTime: dataResult.duration || 0,
                    cached: false,
                    searchTerm: search,
                    appliedFilters: filters
                }
            };

            // Cache the result (but not search results)
            if (!search) {
                await cacheService.set(cacheKey, result, cacheService.ttl.short);
            }

            return result;

        } catch (error) {
            console.error('Pagination query error:', error);
            throw error;
        }
    }

    // ===== INFINITE SCROLL SERVICE =====

    async getInfiniteScrollData(queryKey, cursor = null, params = [], options = {}) {
        const {
            limit = 20,
            sort = 'created_at DESC',
            search = null,
            filters = {}
        } = options;

        const cacheKey = this.generateInfiniteScrollCacheKey(queryKey, cursor, params, options);

        // Check cache for this specific cursor
        const cachedResult = await cacheService.get(cacheKey);
        if (cachedResult && !search) {
            return cachedResult;
        }

        const queryConfig = this.optimizedQueries.get(queryKey);
        if (!queryConfig) {
            throw new Error(`Query configuration not found: ${queryKey}`);
        }

        try {
            let query = queryConfig.baseQuery;
            let queryParams = [...params];

            // Add cursor condition for infinite scroll
            if (cursor) {
                const cursorCondition = this.buildCursorCondition(cursor, sort);
                query += ` AND ${cursorCondition}`;
                queryParams.push(cursor);
            }

            // Add search
            if (search && queryConfig.searchableFields.length > 0) {
                const searchCondition = this.buildSearchCondition(search, queryConfig.searchableFields);
                query += ` AND (${searchCondition})`;
                queryParams.push(...queryConfig.searchableFields.map(() => `%${search}%`));
            }

            // Add filters
            if (Object.keys(filters).length > 0) {
                const filterConditions = this.buildFilterConditions(filters);
                if (filterConditions.conditions) {
                    query += ` AND ${filterConditions.conditions}`;
                    queryParams.push(...filterConditions.params);
                }
            }

            // Add sorting and limit
            query += ` ORDER BY ${sort} LIMIT $${queryParams.length + 1}`;
            queryParams.push(limit + 1); // Get one extra to determine if there's more

            const result = await pool.query(query, queryParams);
            const hasMore = result.rows.length > limit;
            const data = hasMore ? result.rows.slice(0, -1) : result.rows;
            
            const nextCursor = data.length > 0 ? this.extractCursorValue(data[data.length - 1], sort) : null;

            const response = {
                data,
                cursor: {
                    next: hasMore ? nextCursor : null,
                    hasMore
                },
                metadata: {
                    queryTime: result.duration || 0,
                    cached: false,
                    searchTerm: search,
                    appliedFilters: filters
                }
            };

            // Cache the result
            if (!search) {
                await cacheService.set(cacheKey, response, cacheService.ttl.short);
            }

            return response;

        } catch (error) {
            console.error('Infinite scroll query error:', error);
            throw error;
        }
    }

    // ===== VIRTUAL SCROLLING SERVICE =====

    async getVirtualScrollData(queryKey, startIndex, endIndex, params = [], options = {}) {
        const {
            search = null,
            filters = {},
            sort = null
        } = options;

        const limit = endIndex - startIndex + 1;
        const offset = startIndex;

        const cacheKey = this.generateVirtualScrollCacheKey(queryKey, startIndex, endIndex, params, options);

        // Check cache
        const cachedResult = await cacheService.get(cacheKey);
        if (cachedResult && !search) {
            return cachedResult;
        }

        const queryConfig = this.optimizedQueries.get(queryKey);
        if (!queryConfig) {
            throw new Error(`Query configuration not found: ${queryKey}`);
        }

        try {
            let query = queryConfig.baseQuery;
            let queryParams = [...params];

            // Add search
            if (search && queryConfig.searchableFields.length > 0) {
                const searchCondition = this.buildSearchCondition(search, queryConfig.searchableFields);
                query += ` AND (${searchCondition})`;
                queryParams.push(...queryConfig.searchableFields.map(() => `%${search}%`));
            }

            // Add filters
            if (Object.keys(filters).length > 0) {
                const filterConditions = this.buildFilterConditions(filters);
                if (filterConditions.conditions) {
                    query += ` AND ${filterConditions.conditions}`;
                    queryParams.push(...filterConditions.params);
                }
            }

            // Add sorting
            if (sort) {
                query += ` ORDER BY ${this.buildSortClause(sort)}`;
            } else {
                query += ` ${queryConfig.orderBy}`;
            }

            // Add virtual scroll window
            query += ` LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
            queryParams.push(limit, offset);

            const result = await pool.query(query, queryParams);

            const response = {
                data: result.rows,
                startIndex,
                endIndex: startIndex + result.rows.length - 1,
                totalEstimate: await this.getEstimatedCount(queryKey, params, { search, filters }),
                metadata: {
                    queryTime: result.duration || 0,
                    cached: false,
                    searchTerm: search,
                    appliedFilters: filters
                }
            };

            // Cache the result
            if (!search) {
                await cacheService.set(cacheKey, response, cacheService.ttl.short);
            }

            return response;

        } catch (error) {
            console.error('Virtual scroll query error:', error);
            throw error;
        }
    }

    // ===== LAZY LOADING SERVICE =====

    async getLazyLoadedChunk(queryKey, chunkIndex, chunkSize = 50, params = [], options = {}) {
        const startIndex = chunkIndex * chunkSize;
        const endIndex = startIndex + chunkSize - 1;

        return await this.getVirtualScrollData(queryKey, startIndex, endIndex, params, options);
    }

    async preloadNextChunks(queryKey, currentChunkIndex, preloadCount = 2, chunkSize = 50, params = [], options = {}) {
        const preloadPromises = [];

        for (let i = 1; i <= preloadCount; i++) {
            const nextChunkIndex = currentChunkIndex + i;
            const cacheKey = this.generateVirtualScrollCacheKey(
                queryKey, 
                nextChunkIndex * chunkSize, 
                (nextChunkIndex + 1) * chunkSize - 1, 
                params, 
                options
            );

            // Only preload if not already cached
            const cached = await cacheService.get(cacheKey);
            if (!cached) {
                preloadPromises.push(this.getLazyLoadedChunk(queryKey, nextChunkIndex, chunkSize, params, options));
            }
        }

        // Execute preloading in background
        if (preloadPromises.length > 0) {
            Promise.all(preloadPromises).catch(error => {
                console.log('Preload error (non-critical):', error.message);
            });
        }
    }

    // ===== SKELETON PLACEHOLDER SERVICE =====

    getSkeletonData(queryKey, count = 10) {
        const skeletonStructures = {
            congress_members_paginated: {
                id: null,
                name: '████████████',
                party: '████',
                chamber: '██████',
                state: '██',
                loading: true
            },
            bills_paginated: {
                id: null,
                bill_number: '██████',
                title: '████████████████████████████████',
                introduced_date: null,
                status: '████████',
                loading: true
            },
            campaign_donations_paginated: {
                id: null,
                amount: null,
                donor_name: '████████████',
                candidate_name: '████████████',
                donation_date: null,
                loading: true
            },
            social_posts_paginated: {
                id: null,
                content: '████████████████████████████████████████████',
                author_username: '████████',
                created_at: null,
                sentiment_score: null,
                loading: true
            }
        };

        const template = skeletonStructures[queryKey];
        if (!template) {
            return [];
        }

        return Array(count).fill(null).map((_, index) => ({
            ...template,
            id: `skeleton-${index}`,
            skeletonIndex: index
        }));
    }

    // ===== HELPER METHODS =====

    buildSearchCondition(searchTerm, searchableFields) {
        return searchableFields
            .map(field => `${field} ILIKE $${searchableFields.indexOf(field) + 1}`)
            .join(' OR ');
    }

    buildFilterConditions(filters) {
        const conditions = [];
        const params = [];

        for (const [field, value] of Object.entries(filters)) {
            if (value !== null && value !== undefined && value !== '') {
                if (Array.isArray(value)) {
                    conditions.push(`${field} = ANY($${params.length + 1})`);
                    params.push(value);
                } else if (typeof value === 'object' && value.operator) {
                    conditions.push(`${field} ${value.operator} $${params.length + 1}`);
                    params.push(value.value);
                } else {
                    conditions.push(`${field} = $${params.length + 1}`);
                    params.push(value);
                }
            }
        }

        return {
            conditions: conditions.join(' AND '),
            params
        };
    }

    buildSortClause(sort) {
        if (typeof sort === 'string') {
            return sort;
        }
        
        if (typeof sort === 'object') {
            const { field, direction = 'ASC' } = sort;
            return `${field} ${direction.toUpperCase()}`;
        }

        return 'id ASC';
    }

    buildCursorCondition(cursor, sort) {
        // Simple cursor-based pagination - assumes sorting by a single timestamp field
        const direction = sort.toLowerCase().includes('desc') ? '<' : '>';
        const field = sort.split(' ')[0];
        return `${field} ${direction} $${1}`;
    }

    extractCursorValue(row, sort) {
        const field = sort.split(' ')[0];
        return row[field];
    }

    async getEstimatedCount(queryKey, params = [], options = {}) {
        const { search = null, filters = {} } = options;
        const cacheKey = `estimated_count:${queryKey}:${JSON.stringify({ params, search, filters })}`;

        // Try cache first
        const cached = await cacheService.get(cacheKey);
        if (cached) {
            return cached;
        }

        const queryConfig = this.optimizedQueries.get(queryKey);
        if (!queryConfig) {
            return 0;
        }

        try {
            let countQuery = queryConfig.countQuery;
            let countParams = [...params];

            // Add search
            if (search && queryConfig.searchableFields.length > 0) {
                const searchCondition = this.buildSearchCondition(search, queryConfig.searchableFields);
                countQuery += ` AND (${searchCondition})`;
                countParams.push(...queryConfig.searchableFields.map(() => `%${search}%`));
            }

            // Add filters
            if (Object.keys(filters).length > 0) {
                const filterConditions = this.buildFilterConditions(filters);
                if (filterConditions.conditions) {
                    countQuery += ` AND ${filterConditions.conditions}`;
                    countParams.push(...filterConditions.params);
                }
            }

            const result = await pool.query(countQuery, countParams);
            const count = parseInt(result.rows[0].count);

            // Cache the count
            await cacheService.set(cacheKey, count, cacheService.ttl.medium);

            return count;

        } catch (error) {
            console.error('Count estimation error:', error);
            return 0;
        }
    }

    // ===== CACHE KEY GENERATION =====

    generatePaginationCacheKey(queryKey, params, options) {
        const keyData = { queryKey, params, options };
        return `pagination:${this.hashObject(keyData)}`;
    }

    generateInfiniteScrollCacheKey(queryKey, cursor, params, options) {
        const keyData = { queryKey, cursor, params, options };
        return `infinite:${this.hashObject(keyData)}`;
    }

    generateVirtualScrollCacheKey(queryKey, startIndex, endIndex, params, options) {
        const keyData = { queryKey, startIndex, endIndex, params, options };
        return `virtual:${this.hashObject(keyData)}`;
    }

    hashObject(obj) {
        const crypto = require('crypto');
        return crypto.createHash('md5').update(JSON.stringify(obj)).digest('hex');
    }

    // ===== PERFORMANCE OPTIMIZATION =====

    async optimizeForDataset(queryKey, sampleSize = 1000) {
        console.log(`🎯 Optimizing progressive loading for: ${queryKey}`);

        const queryConfig = this.optimizedQueries.get(queryKey);
        if (!queryConfig) {
            return;
        }

        try {
            // Test different page sizes to find optimal performance
            const pageSizes = [10, 20, 50, 100];
            const results = [];

            for (const pageSize of pageSizes) {
                const startTime = performance.now();
                await this.getPaginatedData(queryKey, [], { page: 1, limit: pageSize, includeTotal: false });
                const endTime = performance.now();
                
                results.push({
                    pageSize,
                    responseTime: endTime - startTime
                });
            }

            // Find optimal page size (best response time)
            const optimal = results.reduce((prev, current) => 
                prev.responseTime < current.responseTime ? prev : current
            );

            console.log(`📊 Optimal page size for ${queryKey}: ${optimal.pageSize} (${optimal.responseTime.toFixed(2)}ms)`);

            return {
                queryKey,
                recommendedPageSize: optimal.pageSize,
                performanceResults: results
            };

        } catch (error) {
            console.error('Optimization error:', error);
        }
    }

    // ===== METRICS AND MONITORING =====

    getLoadingMetrics() {
        return {
            optimizedQueries: this.optimizedQueries.size,
            cacheHitRate: this.calculateCacheHitRate(),
            averageQueryTime: this.calculateAverageQueryTime(),
            prefetchCacheSize: this.prefetchCache.size
        };
    }

    calculateCacheHitRate() {
        // Mock implementation - would track actual cache hits/misses
        return 0.85; // 85% cache hit rate
    }

    calculateAverageQueryTime() {
        // Mock implementation - would track actual query times
        return 45; // 45ms average query time
    }

    clearCache() {
        this.prefetchCache.clear();
        console.log('🗑️ Progressive loading cache cleared');
    }
}

export default new ProgressiveLoadingService();