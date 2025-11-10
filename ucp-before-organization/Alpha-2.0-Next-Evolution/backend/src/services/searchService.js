import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

class SearchService {
    constructor() {
        this.client = new pg.Client({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            database: process.env.DB_NAME || 'union_civic_platform'
        });
        
        this.isConnected = false;
    }

    async connect() {
        if (!this.isConnected) {
            await this.client.connect();
            this.isConnected = true;
            console.log('✅ SearchService connected to database');
        }
    }

    /**
     * Main search function with comprehensive filtering and ranking
     */
    async search(options = {}) {
        await this.connect();
        
        const {
            query = '',
            type = 'all', // 'members', 'organizations', 'campaigns', 'all'
            filters = {},
            limit = 20,
            offset = 0,
            sortBy = 'relevance', // 'relevance', 'name', 'party', 'state'
            includeInactive = false
        } = options;

        const results = {
            query: query,
            total: 0,
            results: [],
            suggestions: [],
            filters: this.getAvailableFilters(),
            facets: {}
        };

        if (!query || query.trim().length === 0) {
            // Return popular/featured results for empty query
            return await this.getPopularResults(type, limit, filters);
        }

        // Search congressional members
        if (type === 'all' || type === 'members') {
            const memberResults = await this.searchCongressMembers(query, {
                filters,
                limit: type === 'members' ? limit : Math.floor(limit * 0.7),
                offset,
                sortBy,
                includeInactive
            });
            
            results.results = results.results.concat(
                memberResults.results.map(r => ({ ...r, type: 'member' }))
            );
            results.total += memberResults.total;
            results.facets.members = memberResults.facets;
        }

        // Search organizations
        if (type === 'all' || type === 'organizations') {
            const orgResults = await this.searchOrganizations(query, {
                filters,
                limit: type === 'organizations' ? limit : Math.floor(limit * 0.2),
                offset
            });
            
            results.results = results.results.concat(
                orgResults.results.map(r => ({ ...r, type: 'organization' }))
            );
            results.total += orgResults.total;
            results.facets.organizations = orgResults.facets;
        }

        // Search campaigns
        if (type === 'all' || type === 'campaigns') {
            const campaignResults = await this.searchCampaigns(query, {
                filters,
                limit: type === 'campaigns' ? limit : Math.floor(limit * 0.1),
                offset
            });
            
            results.results = results.results.concat(
                campaignResults.results.map(r => ({ ...r, type: 'campaign' }))
            );
            results.total += campaignResults.total;
            results.facets.campaigns = campaignResults.facets;
        }

        // Sort combined results by relevance
        if (sortBy === 'relevance') {
            results.results.sort((a, b) => (b.relevance_score || 0) - (a.relevance_score || 0));
        }

        // Generate search suggestions
        results.suggestions = await this.generateSuggestions(query);

        // Limit final results
        results.results = results.results.slice(0, limit);

        return results;
    }

    /**
     * Search congressional members with advanced full-text search
     */
    async searchCongressMembers(query, options = {}) {
        const {
            filters = {},
            limit = 20,
            offset = 0,
            sortBy = 'relevance',
            includeInactive = false
        } = options;

        let whereClause = includeInactive ? '' : 'WHERE in_office = true';
        const params = [];
        let paramIndex = 1;

        // Build search conditions
        const searchConditions = [];
        
        if (query && query.trim()) {
            // Full-text search across multiple fields with ranking
            searchConditions.push(`
                (
                    to_tsvector('english', COALESCE(name, '') || ' ' || 
                                         COALESCE(first_name, '') || ' ' || 
                                         COALESCE(last_name, '') || ' ' || 
                                         COALESCE(state, '') || ' ' || 
                                         COALESCE(title, '') || ' ' ||
                                         COALESCE(party::text, ''))
                    @@ plainto_tsquery('english', $${paramIndex})
                    OR name ILIKE $${paramIndex + 1}
                    OR first_name ILIKE $${paramIndex + 1}
                    OR last_name ILIKE $${paramIndex + 1}
                    OR state ILIKE $${paramIndex + 1}
                    OR district ILIKE $${paramIndex + 1}
                )
            `);
            params.push(query, `%${query}%`);
            paramIndex += 2;
        }

        // Apply filters
        if (filters.party) {
            searchConditions.push(`party = $${paramIndex++}`);
            params.push(filters.party);
        }

        if (filters.state) {
            searchConditions.push(`state = $${paramIndex++}`);
            params.push(filters.state);
        }

        if (filters.chamber) {
            searchConditions.push(`chamber = $${paramIndex++}`);
            params.push(filters.chamber);
        }

        if (filters.district) {
            searchConditions.push(`district = $${paramIndex++}`);
            params.push(filters.district);
        }

        // Combine conditions
        if (searchConditions.length > 0) {
            const searchWhere = searchConditions.join(' AND ');
            whereClause = whereClause ? `${whereClause} AND (${searchWhere})` : `WHERE (${searchWhere})`;
        }

        // Build relevance score
        let relevanceScore = '1';
        if (query && query.trim()) {
            relevanceScore = `
                (
                    CASE 
                        WHEN name ILIKE $${params.indexOf(`%${query}%`) + 1} THEN 100
                        WHEN first_name ILIKE $${params.indexOf(`%${query}%`) + 1} OR last_name ILIKE $${params.indexOf(`%${query}%`) + 1} THEN 90
                        WHEN state = $${params.indexOf(query) + 1} THEN 80
                        WHEN party::text ILIKE $${params.indexOf(`%${query}%`) + 1} THEN 70
                        ELSE ts_rank(
                            to_tsvector('english', COALESCE(name, '') || ' ' || COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')), 
                            plainto_tsquery('english', $${params.indexOf(query) + 1})
                        ) * 60
                    END
                ) + 
                (CASE WHEN in_office = true THEN 10 ELSE 0 END) +
                (CASE WHEN total_votes > 0 THEN (LEAST(total_votes, 1000) / 100) ELSE 0 END)
            `;
        }

        // Build ORDER BY clause
        let orderBy = '';
        switch (sortBy) {
            case 'name':
                orderBy = 'ORDER BY name ASC';
                break;
            case 'party':
                orderBy = 'ORDER BY party ASC, name ASC';
                break;
            case 'state':
                orderBy = 'ORDER BY state ASC, name ASC';
                break;
            case 'relevance':
            default:
                orderBy = `ORDER BY (${relevanceScore}) DESC, name ASC`;
                break;
        }

        const searchQuery = `
            SELECT 
                id,
                name,
                first_name,
                last_name,
                party,
                chamber,
                state,
                district,
                title,
                short_title,
                website,
                phone,
                twitter_account,
                facebook_account,
                in_office,
                total_votes,
                missed_votes,
                position,
                (${relevanceScore}) as relevance_score,
                'member' as result_type
            FROM congress_members 
            ${whereClause}
            ${orderBy}
            LIMIT $${paramIndex++} OFFSET $${paramIndex}
        `;

        params.push(limit, offset);

        try {
            const searchResult = await this.client.query(searchQuery, params);

            // Get total count
            const countQuery = `
                SELECT COUNT(*) as total 
                FROM congress_members 
                ${whereClause}
            `;
            const countResult = await this.client.query(countQuery, params.slice(0, -2));

            // Get facets
            const facets = await this.getCongressMemberFacets(query, whereClause, params.slice(0, -2));

            return {
                results: searchResult.rows,
                total: parseInt(countResult.rows[0].total),
                facets: facets
            };

        } catch (error) {
            console.error('Congressional member search error:', error);
            return { results: [], total: 0, facets: {} };
        }
    }

    /**
     * Search organizations
     */
    async searchOrganizations(query, options = {}) {
        const { filters = {}, limit = 10, offset = 0 } = options;

        let whereClause = 'WHERE is_active = true';
        const params = [];
        let paramIndex = 1;

        if (query && query.trim()) {
            whereClause += ` AND (
                name ILIKE $${paramIndex} OR 
                description ILIKE $${paramIndex} OR
                organization_type::text ILIKE $${paramIndex}
            )`;
            params.push(`%${query}%`);
            paramIndex++;
        }

        // Apply filters
        if (filters.organization_type) {
            whereClause += ` AND organization_type = $${paramIndex++}`;
            params.push(filters.organization_type);
        }

        const searchQuery = `
            SELECT 
                id,
                name,
                organization_type,
                description,
                website,
                headquarters_location,
                member_count,
                annual_budget,
                verified,
                CASE 
                    WHEN name ILIKE $1 THEN 100
                    WHEN description ILIKE $1 THEN 80
                    ELSE 60
                END as relevance_score,
                'organization' as result_type
            FROM organizations 
            ${whereClause}
            ORDER BY relevance_score DESC, name ASC
            LIMIT $${paramIndex++} OFFSET $${paramIndex}
        `;

        params.push(limit, offset);

        try {
            const result = await this.client.query(searchQuery, params);
            
            const countQuery = `SELECT COUNT(*) as total FROM organizations ${whereClause}`;
            const countResult = await this.client.query(countQuery, params.slice(0, -2));

            return {
                results: result.rows,
                total: parseInt(countResult.rows[0].total),
                facets: {}
            };
        } catch (error) {
            console.error('Organization search error:', error);
            return { results: [], total: 0, facets: {} };
        }
    }

    /**
     * Search campaigns
     */
    async searchCampaigns(query, options = {}) {
        const { filters = {}, limit = 5, offset = 0 } = options;

        let whereClause = "WHERE status = 'active'";
        const params = [];
        let paramIndex = 1;

        if (query && query.trim()) {
            whereClause += ` AND (
                title ILIKE $${paramIndex} OR 
                description ILIKE $${paramIndex} OR
                petition_text ILIKE $${paramIndex}
            )`;
            params.push(`%${query}%`);
            paramIndex++;
        }

        const searchQuery = `
            SELECT 
                id,
                title,
                description,
                creator_name,
                current_signatures,
                goal_signatures,
                start_date,
                end_date,
                external_url,
                CASE 
                    WHEN title ILIKE $1 THEN 100
                    WHEN description ILIKE $1 THEN 80
                    ELSE 60
                END as relevance_score,
                'campaign' as result_type
            FROM campaigns 
            ${whereClause}
            ORDER BY relevance_score DESC, current_signatures DESC
            LIMIT $${paramIndex++} OFFSET $${paramIndex}
        `;

        params.push(limit, offset);

        try {
            const result = await this.client.query(searchQuery, params);
            
            const countQuery = `SELECT COUNT(*) as total FROM campaigns ${whereClause}`;
            const countResult = await this.client.query(countQuery, params.slice(0, -2));

            return {
                results: result.rows,
                total: parseInt(countResult.rows[0].total),
                facets: {}
            };
        } catch (error) {
            console.error('Campaign search error:', error);
            return { results: [], total: 0, facets: {} };
        }
    }

    /**
     * Get facets for congressional members
     */
    async getCongressMemberFacets(query, whereClause, params) {
        try {
            const facetQueries = [
                `SELECT party as value, COUNT(*) as count FROM congress_members ${whereClause} GROUP BY party ORDER BY count DESC`,
                `SELECT chamber as value, COUNT(*) as count FROM congress_members ${whereClause} GROUP BY chamber ORDER BY count DESC`,
                `SELECT state as value, COUNT(*) as count FROM congress_members ${whereClause} GROUP BY state ORDER BY count DESC LIMIT 10`,
                `SELECT CASE WHEN in_office THEN 'In Office' ELSE 'Former' END as value, COUNT(*) as count FROM congress_members ${whereClause} GROUP BY in_office ORDER BY count DESC`
            ];

            const [partyResult, chamberResult, stateResult, statusResult] = await Promise.all(
                facetQueries.map(q => this.client.query(q, params))
            );

            return {
                party: partyResult.rows,
                chamber: chamberResult.rows,
                state: stateResult.rows,
                status: statusResult.rows
            };
        } catch (error) {
            console.error('Facet generation error:', error);
            return {};
        }
    }

    /**
     * Generate search suggestions based on query
     */
    async generateSuggestions(query) {
        if (!query || query.length < 2) return [];

        try {
            const suggestionQueries = [
                // Member names
                `SELECT DISTINCT name as suggestion, 'member' as type, 'name' as category 
                 FROM congress_members 
                 WHERE name ILIKE $1 AND in_office = true 
                 ORDER BY name LIMIT 5`,
                
                // States
                `SELECT DISTINCT state as suggestion, 'location' as type, 'state' as category 
                 FROM congress_members 
                 WHERE state ILIKE $1 AND in_office = true 
                 ORDER BY state LIMIT 3`,
                
                // Parties
                `SELECT DISTINCT party::text as suggestion, 'filter' as type, 'party' as category 
                 FROM congress_members 
                 WHERE party::text ILIKE $1 AND in_office = true 
                 ORDER BY party LIMIT 3`
            ];

            const results = await Promise.all(
                suggestionQueries.map(q => this.client.query(q, [`${query}%`]))
            );

            const suggestions = [];
            results.forEach(result => {
                suggestions.push(...result.rows);
            });

            return suggestions.slice(0, 8);
        } catch (error) {
            console.error('Suggestion generation error:', error);
            return [];
        }
    }

    /**
     * Get popular/featured results for empty queries
     */
    async getPopularResults(type, limit, filters = {}) {
        await this.connect();

        if (type === 'members' || type === 'all') {
            try {
                const popularQuery = `
                    SELECT 
                        id, name, first_name, last_name, party, chamber, state, district,
                        title, website, phone, twitter_account, in_office, total_votes,
                        position, 100 as relevance_score, 'member' as result_type
                    FROM congress_members 
                    WHERE in_office = true
                    ORDER BY 
                        CASE 
                            WHEN title LIKE '%Leader%' OR title LIKE '%Speaker%' OR title LIKE '%Chair%' THEN 1
                            WHEN total_votes > 1000 THEN 2
                            ELSE 3
                        END,
                        total_votes DESC,
                        name ASC
                    LIMIT $1
                `;

                const result = await this.client.query(popularQuery, [limit]);
                
                return {
                    query: '',
                    total: result.rows.length,
                    results: result.rows,
                    suggestions: await this.getPopularSuggestions(),
                    filters: this.getAvailableFilters(),
                    facets: await this.getCongressMemberFacets('', 'WHERE in_office = true', [])
                };
            } catch (error) {
                console.error('Popular results error:', error);
                return { query: '', total: 0, results: [], suggestions: [], filters: {}, facets: {} };
            }
        }

        return { query: '', total: 0, results: [], suggestions: [], filters: {}, facets: {} };
    }

    /**
     * Get popular search suggestions
     */
    async getPopularSuggestions() {
        try {
            const suggestions = [
                { suggestion: 'Bernie Sanders', type: 'member', category: 'popular' },
                { suggestion: 'Alexandria Ocasio-Cortez', type: 'member', category: 'popular' },
                { suggestion: 'Democratic', type: 'filter', category: 'party' },
                { suggestion: 'Republican', type: 'filter', category: 'party' },
                { suggestion: 'California', type: 'location', category: 'state' },
                { suggestion: 'Texas', type: 'location', category: 'state' },
                { suggestion: 'Senate', type: 'filter', category: 'chamber' },
                { suggestion: 'House', type: 'filter', category: 'chamber' }
            ];

            return suggestions;
        } catch (error) {
            return [];
        }
    }

    /**
     * Get available filters for faceted search
     */
    getAvailableFilters() {
        return {
            party: ['Democratic', 'Republican', 'Independent'],
            chamber: ['House', 'Senate'],
            status: ['In Office', 'Former'],
            organization_type: ['advocacy', 'political', 'nonprofit', 'campaign', 'pac'],
            campaign_status: ['active', 'completed', 'paused']
        };
    }

    /**
     * Get autocomplete suggestions for real-time search
     */
    async autocomplete(query, limit = 10) {
        if (!query || query.length < 2) return [];

        await this.connect();

        try {
            const autocompleteQuery = `
                SELECT DISTINCT name as text, 'member' as type, id, party, state, chamber
                FROM congress_members 
                WHERE (
                    name ILIKE $1 OR 
                    first_name ILIKE $1 OR 
                    last_name ILIKE $1
                ) AND in_office = true
                ORDER BY 
                    CASE 
                        WHEN name ILIKE $2 THEN 1
                        WHEN first_name ILIKE $2 OR last_name ILIKE $2 THEN 2
                        ELSE 3
                    END,
                    name ASC
                LIMIT $3
            `;

            const result = await this.client.query(autocompleteQuery, [
                `${query}%`, 
                `${query}%`, 
                limit
            ]);

            return result.rows.map(row => ({
                text: row.text,
                type: row.type,
                id: row.id,
                subtitle: `${row.party} - ${row.state} ${row.chamber}`,
                party: row.party,
                state: row.state,
                chamber: row.chamber
            }));
        } catch (error) {
            console.error('Autocomplete error:', error);
            return [];
        }
    }

    /**
     * Close database connection
     */
    async close() {
        if (this.isConnected) {
            await this.client.end();
            this.isConnected = false;
        }
    }
}

export default new SearchService();