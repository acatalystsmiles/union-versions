import { query } from '../config/database.js';

const searchController = {
    /**
     * Search across all entity types
     */
    searchAll: async (req, res) => {
        const { q: searchQuery, type = 'all', limit = 20, offset = 0 } = req.query;
        const userId = req.user?.id; // Optional user context
        
        const results = [];
        
        // Search congressional members with enhanced full-text search
        if (type === 'all' || type === 'congressional') {
            const congressResults = await query(`
                SELECT 
                    id, name, first_name, last_name, party::text as party, 
                    chamber::text as chamber, state, district, office, 
                    'congressional' as type,
                    position, committees, in_office,
                    CASE 
                        WHEN LOWER(name) = LOWER($1) THEN 100
                        WHEN LOWER(name) LIKE LOWER($1) || '%' THEN 90
                        WHEN LOWER(first_name) LIKE LOWER($1) || '%' OR LOWER(last_name) LIKE LOWER($1) || '%' THEN 80
                        WHEN name ILIKE '%' || $1 || '%' THEN 70
                        WHEN LOWER(state) = LOWER($1) THEN 60
                        WHEN LOWER(party::text) = LOWER($1) THEN 50
                        WHEN office ILIKE '%' || $1 || '%' THEN 40
                        ELSE 30
                    END as relevance_score
                FROM congress_members 
                WHERE (
                    name ILIKE '%' || $1 || '%' OR 
                    first_name ILIKE '%' || $1 || '%' OR
                    last_name ILIKE '%' || $1 || '%' OR
                    party::text ILIKE '%' || $1 || '%' OR 
                    state ILIKE '%' || $1 || '%' OR
                    office ILIKE '%' || $1 || '%' OR
                    chamber::text ILIKE '%' || $1 || '%'
                )
                ORDER BY relevance_score DESC, in_office DESC, name
                LIMIT $2
            `, [searchQuery, Math.floor(limit / 2)]);
            
            results.push(...congressResults.rows.map(row => ({
                ...row,
                relevanceScore: row.relevance_score
            })));
        }
        
        // Search organizations
        if (type === 'all' || type === 'organization') {
            const organizationResults = await query(`
                SELECT id, name, organization_type::text as org_type, description, 'organization' as type
                FROM organizations 
                WHERE name ILIKE $1 OR organization_type::text ILIKE $1 OR description ILIKE $1
                ORDER BY name
                LIMIT $2
            `, [`%${searchQuery}%`, Math.floor(limit / 2)]);
            
            results.push(...organizationResults.rows.map(row => ({
                ...row,
                relevanceScore: calculateRelevance(searchQuery, row.name, row.org_type || '', row.description || '')
            })));
        }
        
        // Sort by relevance
        results.sort((a, b) => b.relevanceScore - a.relevanceScore);
        
        // Apply pagination
        const paginatedResults = results.slice(offset, offset + limit);
        
        // Save search to history if user is authenticated
        if (userId) {
            await saveSearchToHistory(userId, searchQuery, results.length);
        }
        
        res.json({
            success: true,
            data: {
                query: searchQuery,
                results: paginatedResults,
                pagination: {
                    total: results.length,
                    limit,
                    offset,
                    hasMore: offset + limit < results.length
                }
            }
        });
    },
    
    /**
     * Advanced search congressional members with multiple filters
     */
    searchCongress: async (req, res) => {
        const { 
            q: searchQuery = '', 
            party, 
            chamber, 
            state, 
            district,
            inOffice,
            minSeniority,
            maxSeniority,
            votesWithPartyMin,
            votesWithPartyMax,
            committees,
            sortBy = 'relevance',
            sortOrder = 'desc',
            limit = 20,
            offset = 0
        } = req.query;
        
        let queryText = `
            SELECT 
                id, name, party::text as party, chamber::text as chamber, 
                state, district, position, committees, in_office,
                seniority, votes_with_party_pct, votes_against_party_pct,
                office, phone, website, twitter_account,
                total_votes, missed_votes, next_election,
                created_at, updated_at
            FROM congress_members 
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 0;
        
        // Enhanced text search across multiple fields
        if (searchQuery.trim()) {
            queryText += ` AND (
                name ILIKE $${++paramCount} OR 
                first_name ILIKE $${++paramCount} OR
                last_name ILIKE $${++paramCount} OR
                party::text ILIKE $${++paramCount} OR 
                state ILIKE $${++paramCount} OR
                office ILIKE $${++paramCount} OR
                chamber::text ILIKE $${++paramCount}
            )`;
            const searchPattern = `%${searchQuery}%`;
            params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
        }
        
        // Party filter
        if (party) {
            if (Array.isArray(party)) {
                queryText += ` AND party::text = ANY($${++paramCount})`;
                params.push(party);
            } else {
                queryText += ` AND party::text = $${++paramCount}`;
                params.push(party);
            }
        }
        
        // Chamber filter
        if (chamber) {
            if (Array.isArray(chamber)) {
                queryText += ` AND chamber::text = ANY($${++paramCount})`;
                params.push(chamber);
            } else {
                queryText += ` AND chamber::text = $${++paramCount}`;
                params.push(chamber);
            }
        }
        
        // State filter
        if (state) {
            if (Array.isArray(state)) {
                queryText += ` AND state = ANY($${++paramCount})`;
                params.push(state.map(s => s.toUpperCase()));
            } else {
                queryText += ` AND state = $${++paramCount}`;
                params.push(state.toUpperCase());
            }
        }
        
        // District filter (for House members)
        if (district) {
            queryText += ` AND district = $${++paramCount}`;
            params.push(district);
        }
        
        // Office status filter
        if (inOffice !== undefined) {
            queryText += ` AND in_office = $${++paramCount}`;
            params.push(inOffice === 'true');
        }
        
        // Seniority range filters
        if (minSeniority) {
            queryText += ` AND seniority >= $${++paramCount}`;
            params.push(parseInt(minSeniority));
        }
        if (maxSeniority) {
            queryText += ` AND seniority <= $${++paramCount}`;
            params.push(parseInt(maxSeniority));
        }
        
        // Voting with party percentage filters
        if (votesWithPartyMin) {
            queryText += ` AND votes_with_party_pct >= $${++paramCount}`;
            params.push(parseFloat(votesWithPartyMin));
        }
        if (votesWithPartyMax) {
            queryText += ` AND votes_with_party_pct <= $${++paramCount}`;
            params.push(parseFloat(votesWithPartyMax));
        }
        
        // Committee membership filter
        if (committees) {
            queryText += ` AND committees::text ILIKE $${++paramCount}`;
            params.push(`%${committees}%`);
        }
        
        // Sorting
        let orderByClause = '';
        switch (sortBy) {
            case 'name':
                orderByClause = `ORDER BY name ${sortOrder.toUpperCase()}`;
                break;
            case 'party':
                orderByClause = `ORDER BY party::text ${sortOrder.toUpperCase()}, name`;
                break;
            case 'state':
                orderByClause = `ORDER BY state ${sortOrder.toUpperCase()}, name`;
                break;
            case 'seniority':
                orderByClause = `ORDER BY seniority ${sortOrder.toUpperCase()} NULLS LAST, name`;
                break;
            case 'votesWithParty':
                orderByClause = `ORDER BY votes_with_party_pct ${sortOrder.toUpperCase()} NULLS LAST, name`;
                break;
            case 'relevance':
            default:
                if (searchQuery.trim()) {
                    orderByClause = `ORDER BY 
                        CASE 
                            WHEN LOWER(name) = LOWER($${++paramCount}) THEN 1
                            WHEN LOWER(name) LIKE LOWER($${++paramCount}) || '%' THEN 2
                            WHEN LOWER(first_name) LIKE LOWER($${++paramCount}) || '%' OR LOWER(last_name) LIKE LOWER($${++paramCount}) || '%' THEN 3
                            WHEN name ILIKE '%' || $${++paramCount} || '%' THEN 4
                            WHEN LOWER(state) = LOWER($${++paramCount}) THEN 5
                            WHEN LOWER(party::text) = LOWER($${++paramCount}) THEN 6
                            ELSE 7
                        END, in_office DESC, name`;
                    params.push(searchQuery, searchQuery, searchQuery, searchQuery, searchQuery, searchQuery, searchQuery);
                } else {
                    orderByClause = 'ORDER BY in_office DESC, name';
                }
                break;
        }
        
        queryText += ` ${orderByClause} LIMIT $${++paramCount} OFFSET $${++paramCount}`;
        params.push(parseInt(limit), parseInt(offset));
        
        const result = await query(queryText, params);
        
        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) FROM congress_members WHERE 1=1';
        const countParams = [];
        let countParamCount = 0;
        
        // Rebuild where conditions for count query
        if (searchQuery.trim()) {
            countQuery += ` AND (
                name ILIKE $${++countParamCount} OR 
                first_name ILIKE $${++countParamCount} OR
                last_name ILIKE $${++countParamCount} OR
                party::text ILIKE $${++countParamCount} OR 
                state ILIKE $${++countParamCount} OR
                office ILIKE $${++countParamCount} OR
                chamber::text ILIKE $${++countParamCount}
            )`;
            const searchPattern = `%${searchQuery}%`;
            countParams.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
        }
        
        if (party) {
            if (Array.isArray(party)) {
                countQuery += ` AND party::text = ANY($${++countParamCount})`;
                countParams.push(party);
            } else {
                countQuery += ` AND party::text = $${++countParamCount}`;
                countParams.push(party);
            }
        }
        
        if (chamber) {
            if (Array.isArray(chamber)) {
                countQuery += ` AND chamber::text = ANY($${++countParamCount})`;
                countParams.push(chamber);
            } else {
                countQuery += ` AND chamber::text = $${++countParamCount}`;
                countParams.push(chamber);
            }
        }
        
        if (state) {
            if (Array.isArray(state)) {
                countQuery += ` AND state = ANY($${++countParamCount})`;
                countParams.push(state.map(s => s.toUpperCase()));
            } else {
                countQuery += ` AND state = $${++countParamCount}`;
                countParams.push(state.toUpperCase());
            }
        }
        
        if (district) {
            countQuery += ` AND district = $${++countParamCount}`;
            countParams.push(district);
        }
        
        if (inOffice !== undefined) {
            countQuery += ` AND in_office = $${++countParamCount}`;
            countParams.push(inOffice === 'true');
        }
        
        if (minSeniority) {
            countQuery += ` AND seniority >= $${++countParamCount}`;
            countParams.push(parseInt(minSeniority));
        }
        if (maxSeniority) {
            countQuery += ` AND seniority <= $${++countParamCount}`;
            countParams.push(parseInt(maxSeniority));
        }
        
        if (votesWithPartyMin) {
            countQuery += ` AND votes_with_party_pct >= $${++countParamCount}`;
            countParams.push(parseFloat(votesWithPartyMin));
        }
        if (votesWithPartyMax) {
            countQuery += ` AND votes_with_party_pct <= $${++countParamCount}`;
            countParams.push(parseFloat(votesWithPartyMax));
        }
        
        if (committees) {
            countQuery += ` AND committees::text ILIKE $${++countParamCount}`;
            countParams.push(`%${committees}%`);
        }
        
        const countResult = await query(countQuery, countParams);
        const total = parseInt(countResult.rows[0].count);
        
        res.json({
            success: true,
            data: {
                query: searchQuery,
                results: result.rows,
                pagination: {
                    total,
                    limit: parseInt(limit),
                    offset: parseInt(offset),
                    hasMore: offset + limit < total
                },
                filters: {
                    party, chamber, state, district, inOffice,
                    minSeniority, maxSeniority, votesWithPartyMin, votesWithPartyMax,
                    committees, sortBy, sortOrder
                }
            }
        });
    },
    
    /**
     * Search organizations specifically
     */
    searchOrganizations: async (req, res) => {
        const { q: searchQuery, type: orgType, leaning, limit = 20 } = req.query;
        
        let queryText = `
            SELECT id, name, type, leaning, focus_areas, description, members_count,
                   website, founded_date, created_at
            FROM organizations 
            WHERE (name ILIKE $1 OR description ILIKE $1 OR type ILIKE $1)
        `;
        
        const params = [`%${searchQuery}%`];
        let paramCount = 1;
        
        if (orgType) {
            queryText += ` AND type = $${++paramCount}`;
            params.push(orgType);
        }
        
        if (leaning) {
            queryText += ` AND leaning = $${++paramCount}`;
            params.push(leaning);
        }
        
        queryText += `
            ORDER BY 
                CASE 
                    WHEN name ILIKE $${++paramCount} THEN 1 
                    WHEN type ILIKE $${++paramCount} THEN 2 
                    ELSE 3 
                END
            LIMIT $${++paramCount}
        `;
        
        params.push(`${searchQuery}%`, `${searchQuery}%`, limit);
        
        const result = await query(queryText, params);
        
        res.json({
            success: true,
            data: {
                query: searchQuery,
                results: result.rows,
                filters: { type: orgType, leaning }
            }
        });
    },
    
    /**
     * Enhanced autocomplete with multiple suggestion types
     */
    getSearchSuggestions: async (req, res) => {
        const { q: searchQuery, type = 'all', limit = 10 } = req.query;
        
        if (!searchQuery || searchQuery.length < 2) {
            return res.json({
                success: true,
                data: {
                    query: searchQuery,
                    suggestions: []
                }
            });
        }
        
        const suggestions = [];
        const searchLower = searchQuery.toLowerCase();
        
        // Congressional member names
        if (type === 'all' || type === 'members') {
            const nameResults = await query(`
                SELECT 
                    name, 
                    party::text as party, 
                    state, 
                    chamber::text as chamber,
                    in_office
                FROM congress_members 
                WHERE name ILIKE $1 
                ORDER BY 
                    CASE WHEN name ILIKE $2 THEN 0 ELSE 1 END,
                    in_office DESC,
                    name 
                LIMIT $3
            `, [`%${searchQuery}%`, `${searchQuery}%`, Math.floor(limit / 2)]);
            
            suggestions.push(...nameResults.rows.map(row => ({
                type: 'member',
                value: row.name,
                category: 'Congressional Members',
                subtitle: `${row.party} • ${row.chamber} • ${row.state}`,
                inOffice: row.in_office,
                party: row.party,
                state: row.state,
                chamber: row.chamber
            })));
        }
        
        // State suggestions
        if (type === 'all' || type === 'locations') {
            const stateResults = await query(`
                SELECT 
                    state,
                    COUNT(*) as member_count
                FROM congress_members 
                WHERE state ILIKE $1
                GROUP BY state
                ORDER BY state
                LIMIT $2
            `, [`%${searchQuery}%`, Math.floor(limit / 4)]);
            
            suggestions.push(...stateResults.rows.map(row => ({
                type: 'state',
                value: row.state,
                category: 'States',
                subtitle: `${row.member_count} members`,
                memberCount: parseInt(row.member_count)
            })));
        }
        
        // Party suggestions
        if (type === 'all' || type === 'parties') {
            const parties = [
                { name: 'Democratic', shortName: 'D' },
                { name: 'Republican', shortName: 'R' },
                { name: 'Independent', shortName: 'I' }
            ];
            
            const partyMatches = parties.filter(party => 
                party.name.toLowerCase().includes(searchLower) ||
                party.shortName.toLowerCase().includes(searchLower)
            );
            
            // Get member counts for matched parties
            for (const party of partyMatches) {
                const countResult = await query(`
                    SELECT COUNT(*) as count 
                    FROM congress_members 
                    WHERE party::text = $1
                `, [party.name]);
                
                suggestions.push({
                    type: 'party',
                    value: party.name,
                    category: 'Political Parties',
                    subtitle: `${countResult.rows[0].count} members`,
                    memberCount: parseInt(countResult.rows[0].count)
                });
            }
        }
        
        // Chamber suggestions
        if (type === 'all' || type === 'chambers') {
            const chambers = ['House', 'Senate'];
            const chamberMatches = chambers.filter(chamber => 
                chamber.toLowerCase().includes(searchLower)
            );
            
            for (const chamber of chamberMatches) {
                const countResult = await query(`
                    SELECT COUNT(*) as count 
                    FROM congress_members 
                    WHERE chamber::text = $1
                `, [chamber]);
                
                suggestions.push({
                    type: 'chamber',
                    value: chamber,
                    category: 'Chambers',
                    subtitle: `${countResult.rows[0].count} members`,
                    memberCount: parseInt(countResult.rows[0].count)
                });
            }
        }
        
        // Committee suggestions
        if (type === 'all' || type === 'committees') {
            const committeeResults = await query(`
                SELECT
                    committees,
                    COUNT(*) as member_count
                FROM congress_members 
                WHERE committees IS NOT NULL 
                AND committees::text ILIKE $1
                GROUP BY committees
                ORDER BY member_count DESC
                LIMIT $2
            `, [`%${searchQuery}%`, Math.floor(limit / 4)]);
            
            suggestions.push(...committeeResults.rows
                .filter(row => row.committees)
                .map(row => ({
                    type: 'committee',
                    value: row.committees,
                    category: 'Committees',
                    subtitle: `${row.member_count} members`,
                    memberCount: parseInt(row.member_count)
                })));
        }
        
        // Sort suggestions by relevance and type priority
        suggestions.sort((a, b) => {
            const typeOrder = { member: 0, party: 1, state: 2, chamber: 3, committee: 4 };
            const aOrder = typeOrder[a.type] || 5;
            const bOrder = typeOrder[b.type] || 5;
            
            if (aOrder !== bOrder) {
                return aOrder - bOrder;
            }
            
            // Within same type, prioritize exact matches
            const aExact = a.value.toLowerCase().startsWith(searchLower);
            const bExact = b.value.toLowerCase().startsWith(searchLower);
            
            if (aExact && !bExact) return -1;
            if (!aExact && bExact) return 1;
            
            return a.value.localeCompare(b.value);
        });
        
        res.json({
            success: true,
            data: {
                query: searchQuery,
                suggestions: suggestions.slice(0, limit)
            }
        });
    },
    
    /**
     * Get user's search history
     */
    getSearchHistory: async (req, res) => {
        const userId = req.user.id;
        
        const result = await query(`
            SELECT query, result_count, created_at
            FROM user_searches 
            WHERE user_id = $1 
            ORDER BY created_at DESC 
            LIMIT 20
        `, [userId]);
        
        res.json({
            success: true,
            data: {
                history: result.rows
            }
        });
    },
    
    /**
     * Save search to user's history
     */
    saveSearchToHistory: async (req, res) => {
        const userId = req.user.id;
        const { q: searchQuery, resultCount = 0 } = req.query;
        
        await saveSearchToHistory(userId, searchQuery, resultCount);
        
        res.json({
            success: true,
            message: 'Search saved to history'
        });
    },
    
    /**
     * Clear user's search history
     */
    clearSearchHistory: async (req, res) => {
        const userId = req.user.id;
        
        await query(
            'DELETE FROM user_searches WHERE user_id = $1',
            [userId]
        );
        
        res.json({
            success: true,
            message: 'Search history cleared'
        });
    },
    
    /**
     * Search by voting patterns and bill analysis
     */
    searchByVotingPatterns: async (req, res) => {
        const {
            votePosition = 'any', // 'yes', 'no', 'present', 'not_voting', 'any'
            billCategory,
            dateFrom,
            dateTo,
            billKeywords,
            similarToMember,
            votingAlignment = 80, // percentage threshold for alignment
            limit = 20,
            offset = 0
        } = req.query;
        
        // For now, return enhanced mock data with voting analysis
        // This will be replaced with real voting record queries when vote tables are implemented
        
        let members = await query(`
            SELECT 
                id, name, party::text as party, chamber::text as chamber, 
                state, votes_with_party_pct, votes_against_party_pct,
                total_votes, missed_votes, position, committees
            FROM congress_members 
            WHERE total_votes > 0 OR total_votes IS NULL
            ORDER BY votes_with_party_pct DESC NULLS LAST
            LIMIT $1 OFFSET $2
        `, [limit, offset]);
        
        // Simulate voting pattern analysis
        const results = members.rows.map(member => {
            const votingScore = member.votes_with_party_pct || (50 + Math.random() * 50);
            const independenceScore = 100 - votingScore;
            const missedVotesPct = member.missed_votes && member.total_votes ? 
                (member.missed_votes / member.total_votes) * 100 : Math.random() * 10;
            
            return {
                ...member,
                votingAnalysis: {
                    partyLoyaltyScore: Math.round(votingScore),
                    independenceScore: Math.round(independenceScore),
                    missedVotesPercentage: Math.round(missedVotesPct * 100) / 100,
                    estimatedPosition: member.votes_with_party_pct > 75 ? 'Highly Partisan' :
                                     member.votes_with_party_pct > 60 ? 'Mostly Partisan' :
                                     member.votes_with_party_pct > 40 ? 'Moderate' : 'Independent',
                    keyVotingCategories: [
                        { category: 'Healthcare', alignment: Math.round(70 + Math.random() * 30) },
                        { category: 'Infrastructure', alignment: Math.round(60 + Math.random() * 40) },
                        { category: 'Defense', alignment: Math.round(50 + Math.random() * 50) }
                    ]
                }
            };
        });
        
        const total = await query('SELECT COUNT(*) FROM congress_members');
        
        res.json({
            success: true,
            data: {
                results,
                votingCriteria: {
                    votePosition,
                    billCategory,
                    dateFrom,
                    dateTo,
                    votingAlignment
                },
                pagination: {
                    total: parseInt(total.rows[0].count),
                    limit: parseInt(limit),
                    offset: parseInt(offset),
                    hasMore: offset + limit < parseInt(total.rows[0].count)
                }
            }
        });
    },
    
    /**
     * Get filter options for advanced search
     */
    getFilterOptions: async (req, res) => {
        const [parties, states, chambers, committees] = await Promise.all([
            // Get available parties with counts
            query(`
                SELECT 
                    party::text as value, 
                    COUNT(*) as count 
                FROM congress_members 
                GROUP BY party::text 
                ORDER BY count DESC
            `),
            
            // Get available states with counts
            query(`
                SELECT 
                    state as value, 
                    COUNT(*) as count 
                FROM congress_members 
                GROUP BY state 
                ORDER BY state
            `),
            
            // Get available chambers with counts
            query(`
                SELECT 
                    chamber::text as value, 
                    COUNT(*) as count 
                FROM congress_members 
                GROUP BY chamber::text 
                ORDER BY chamber::text
            `),
            
            // Get committee information
            query(`
                SELECT DISTINCT
                    committees::text as value,
                    COUNT(*) as count
                FROM congress_members 
                WHERE committees IS NOT NULL
                GROUP BY committees::text
                ORDER BY count DESC
                LIMIT 20
            `)
        ]);
        
        // Get seniority and voting statistics ranges
        const statsResult = await query(`
            SELECT 
                MIN(seniority) as min_seniority,
                MAX(seniority) as max_seniority,
                MIN(votes_with_party_pct) as min_party_votes,
                MAX(votes_with_party_pct) as max_party_votes,
                COUNT(CASE WHEN in_office = true THEN 1 END) as in_office_count,
                COUNT(CASE WHEN in_office = false THEN 1 END) as out_of_office_count
            FROM congress_members
        `);
        
        const stats = statsResult.rows[0];
        
        res.json({
            success: true,
            data: {
                parties: parties.rows,
                states: states.rows,
                chambers: chambers.rows,
                committees: committees.rows.filter(row => row.value),
                ranges: {
                    seniority: {
                        min: parseInt(stats.min_seniority) || 0,
                        max: parseInt(stats.max_seniority) || 50
                    },
                    votesWithParty: {
                        min: Math.round((stats.min_party_votes || 0) * 100) / 100,
                        max: Math.round((stats.max_party_votes || 100) * 100) / 100
                    }
                },
                counts: {
                    inOffice: parseInt(stats.in_office_count) || 0,
                    outOfOffice: parseInt(stats.out_of_office_count) || 0,
                    total: parseInt(stats.in_office_count) + parseInt(stats.out_of_office_count)
                },
                sortOptions: [
                    { value: 'relevance', label: 'Relevance', default: true },
                    { value: 'name', label: 'Name (A-Z)' },
                    { value: 'party', label: 'Party' },
                    { value: 'state', label: 'State' },
                    { value: 'seniority', label: 'Seniority' },
                    { value: 'votesWithParty', label: 'Party Loyalty' }
                ]
            }
        });
    }
};

// Helper functions
const calculateRelevance = (searchQuery, ...fields) => {
    const query = searchQuery.toLowerCase().trim();
    let score = 0;
    
    if (!query) return 0;
    
    fields.forEach((field, index) => {
        if (!field) return;
        const fieldValue = field.toLowerCase().trim();
        
        // Exact match gets highest score
        if (fieldValue === query) {
            score += 100 - (index * 5);
        }
        // Starts with query gets high score
        else if (fieldValue.startsWith(query)) {
            score += 80 - (index * 4);
        }
        // Word boundary match (e.g., searching "john" matches "John Smith")
        else if (fieldValue.match(new RegExp(`\\b${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'))) {
            score += 60 - (index * 3);
        }
        // Contains query gets lower score
        else if (fieldValue.includes(query)) {
            score += 30 - (index * 2);
        }
        // Fuzzy match for typos (Levenshtein distance)
        else if (calculateLevenshtein(query, fieldValue) <= Math.max(1, Math.floor(query.length / 3))) {
            score += 20 - (index * 2);
        }
    });
    
    return score;
};

// Simple Levenshtein distance calculation for fuzzy matching
const calculateLevenshtein = (str1, str2) => {
    const matrix = [];
    
    if (str1.length === 0) return str2.length;
    if (str2.length === 0) return str1.length;
    
    // Create matrix
    for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
    }
    
    // Fill matrix
    for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
            if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1, // substitution
                    matrix[i][j - 1] + 1,     // insertion
                    matrix[i - 1][j] + 1      // deletion
                );
            }
        }
    }
    
    return matrix[str2.length][str1.length];
};

const saveSearchToHistory = async (userId, searchQuery, resultCount) => {
    try {
        // Remove duplicate searches (keep most recent)
        await query(
            'DELETE FROM user_searches WHERE user_id = $1 AND query = $2',
            [userId, searchQuery]
        );
        
        // Add new search
        await query(`
            INSERT INTO user_searches (user_id, query, result_count, created_at)
            VALUES ($1, $2, $3, NOW())
        `, [userId, searchQuery, resultCount]);
        
        // Keep only last 50 searches per user
        await query(`
            DELETE FROM user_searches 
            WHERE user_id = $1 
            AND created_at < (
                SELECT created_at 
                FROM user_searches 
                WHERE user_id = $1 
                ORDER BY created_at DESC 
                LIMIT 1 OFFSET 49
            )
        `, [userId]);
    } catch (error) {
        console.error('Error saving search to history:', error);
        // Don't throw error - search history is not critical
    }
};

export default searchController;
