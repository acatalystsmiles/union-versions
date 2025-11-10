import { query } from '../config/database.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import dataSyncService from '../services/dataSyncService.js';
import propublicaService from '../services/propublicaService.js';

const congressController = {
    /**
     * Get all congress members
     */
    getAllMembers: async (req, res) => {
        const { party, chamber, state, limit = 50, offset = 0 } = req.query;
        
        let queryText = `
            SELECT id, name, party, chamber, state, position, committees, created_at, updated_at
            FROM congress_members
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 0;
        
        if (party) {
            queryText += ` AND party = $${++paramCount}`;
            params.push(party);
        }
        
        if (chamber) {
            queryText += ` AND chamber = $${++paramCount}`;
            params.push(chamber);
        }
        
        if (state) {
            queryText += ` AND state = $${++paramCount}`;
            params.push(state.toUpperCase());
        }
        
        queryText += ` ORDER BY name LIMIT $${++paramCount} OFFSET $${++paramCount}`;
        params.push(limit, offset);
        
        const result = await query(queryText, params);
        
        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) FROM congress_members WHERE 1=1';
        const countParams = [];
        let countParamCount = 0;
        
        if (party) {
            countQuery += ` AND party = $${++countParamCount}`;
            countParams.push(party);
        }
        if (chamber) {
            countQuery += ` AND chamber = $${++countParamCount}`;
            countParams.push(chamber);
        }
        if (state) {
            countQuery += ` AND state = $${++countParamCount}`;
            countParams.push(state.toUpperCase());
        }
        
        const countResult = await query(countQuery, countParams);
        const total = parseInt(countResult.rows[0].count);
        
        res.json({
            success: true,
            data: {
                members: result.rows,
                pagination: {
                    total,
                    limit,
                    offset,
                    hasMore: offset + limit < total
                }
            }
        });
    },
    
    /**
     * Get comprehensive congress member profile by ID
     */
    getMemberById: async (req, res) => {
        const { id } = req.params;
        const { includeVotes = true, includeStats = true } = req.query;
        
        // Get complete member information (only selecting existing columns)
        const memberResult = await query(
            `SELECT *
             FROM congress_members 
             WHERE id = $1`,
            [id]
        );
        
        if (memberResult.rows.length === 0) {
            throw new NotFoundError('Congress member');
        }
        
        const member = memberResult.rows[0];
        
        // Calculate voting statistics
        let votingStats = null;
        if (includeStats === 'true' || includeStats === true) {
            votingStats = calculateVotingStats(member);
        }
        
        // Get recent voting records (mock for now)
        let recentVotes = [];
        if (includeVotes === 'true' || includeVotes === true) {
            recentVotes = generateRecentVotes(member, 10);
        }
        
        // Get member's committee information (enhanced)
        const committeeInfo = Array.isArray(member.committees) ? member.committees : [];
        
        // Calculate member positioning and comparisons
        const memberAnalysis = {
            partyAlignment: member.votes_with_party_pct || calculateMockPartyAlignment(member),
            independence: member.votes_against_party_pct || (100 - (member.votes_with_party_pct || 75)),
            attendance: member.total_votes ? 
                ((member.total_votes - (member.missed_votes || 0)) / member.total_votes) * 100 : 95,
            effectiveness: calculateEffectivenessScore(member),
            influence: calculateInfluenceScore(member)
        };
        
        // Get similar members based on voting patterns
        const similarMembers = await findSimilarMembers(member.id, member.party, member.chamber);
        
        res.json({
            success: true,
            data: {
                member: {
                    ...member,
                    committees: committeeInfo,
                    analysis: memberAnalysis,
                    statistics: votingStats,
                    recentVotes,
                    similarMembers: similarMembers.rows || []
                }
            }
        });
    },
    
    /**
     * Get voting records for specific member
     */
    getMemberVotes: async (req, res) => {
        const { id } = req.params;
        const { limit = 50, offset = 0, startDate, endDate } = req.query;
        
        // First check if member exists
        const memberCheck = await query(
            'SELECT id FROM congress_members WHERE id = $1',
            [id]
        );
        
        if (memberCheck.rows.length === 0) {
            throw new NotFoundError('Congress member');
        }
        
        // For now, return mock voting data since we don't have vote tables yet
        const mockVotes = [
            {
                id: 'vote1',
                bill: 'H.R. 1234 - Healthcare Act',
                vote: 'Yes',
                date: '2024-01-15',
                category: 'Healthcare'
            },
            {
                id: 'vote2',
                bill: 'S. 567 - Infrastructure Bill',
                vote: 'No', 
                date: '2024-01-10',
                category: 'Infrastructure'
            }
        ];
        
        res.json({
            success: true,
            data: {
                memberId: id,
                votes: mockVotes.slice(offset, offset + limit),
                pagination: {
                    total: mockVotes.length,
                    limit,
                    offset,
                    hasMore: offset + limit < mockVotes.length
                }
            }
        });
    },

    /**
     * Compare multiple congress members
     */
    compareMembers: async (req, res) => {
        const { memberIds } = req.query;
        
        if (!memberIds) {
            return res.status(400).json({
                success: false,
                message: 'Member IDs are required for comparison'
            });
        }
        
        const ids = Array.isArray(memberIds) ? memberIds : memberIds.split(',');
        
        if (ids.length < 2 || ids.length > 5) {
            return res.status(400).json({
                success: false,
                message: 'Please provide between 2 and 5 member IDs for comparison'
            });
        }
        
        // Get all members data
        const members = [];
        const memberData = [];
        
        for (const id of ids) {
            const result = await query(
                'SELECT * FROM congress_members WHERE id = $1',
                [id.trim()]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: `Member with ID ${id} not found`
                });
            }
            
            const member = result.rows[0];
            members.push(member);
            
            // Calculate analysis for each member
            const memberAnalysis = {
                id: member.id,
                name: member.name,
                party: member.party,
                chamber: member.chamber,
                state: member.state,
                analysis: {
                    partyAlignment: member.votes_with_party_pct || calculateMockPartyAlignment(member),
                    independence: member.votes_against_party_pct || (100 - (member.votes_with_party_pct || 75)),
                    attendance: member.total_votes ? 
                        ((member.total_votes - (member.missed_votes || 0)) / member.total_votes) * 100 : 95,
                    effectiveness: calculateEffectivenessScore(member),
                    influence: calculateInfluenceScore(member)
                },
                statistics: calculateVotingStats(member),
                recentVotes: generateRecentVotes(member, 5)
            };
            
            memberData.push(memberAnalysis);
        }
        
        // Calculate comparison metrics
        const comparison = {
            partyAlignmentComparison: memberData.map(m => ({
                id: m.id,
                name: m.name,
                score: m.analysis.partyAlignment,
                rank: 0 // Will be calculated
            })),
            effectivenessComparison: memberData.map(m => ({
                id: m.id,
                name: m.name,
                score: m.analysis.effectiveness,
                rank: 0
            })),
            influenceComparison: memberData.map(m => ({
                id: m.id,
                name: m.name,
                score: m.analysis.influence,
                rank: 0
            })),
            attendanceComparison: memberData.map(m => ({
                id: m.id,
                name: m.name,
                score: m.analysis.attendance,
                rank: 0
            }))
        };
        
        // Rank members in each category
        Object.keys(comparison).forEach(key => {
            comparison[key].sort((a, b) => b.score - a.score);
            comparison[key].forEach((member, index) => {
                member.rank = index + 1;
            });
        });
        
        // Find common ground and differences
        const partisanshipAnalysis = analyzePartisanshipDifferences(memberData);
        const votingPatterns = analyzeVotingPatternSimilarity(memberData);
        
        res.json({
            success: true,
            data: {
                members: memberData,
                comparison,
                analysis: {
                    partisanshipSpread: partisanshipAnalysis,
                    votingSimilarity: votingPatterns,
                    diversity: {
                        partyDiversity: new Set(memberData.map(m => m.party)).size,
                        chamberDiversity: new Set(memberData.map(m => m.chamber)).size,
                        stateDiversity: new Set(memberData.map(m => m.state)).size
                    }
                }
            }
        });
    },
    
    /**
     * Get congressional statistics
     */
    getCongressionalStats: async (req, res) => {
        const stats = await query(`
            SELECT 
                COUNT(*) as total_members,
                COUNT(CASE WHEN party = 'Democratic' THEN 1 END) as democrats,
                COUNT(CASE WHEN party = 'Republican' THEN 1 END) as republicans,
                COUNT(CASE WHEN party = 'Independent' THEN 1 END) as independents,
                COUNT(CASE WHEN chamber = 'House' THEN 1 END) as house_members,
                COUNT(CASE WHEN chamber = 'Senate' THEN 1 END) as senate_members,
                COUNT(CASE WHEN api_source = 'propublica' THEN 1 END) as propublica_sourced,
                COUNT(CASE WHEN api_source = 'fallback' THEN 1 END) as fallback_sourced
            FROM congress_members
        `);
        
        // Get sync status
        const syncStatus = dataSyncService.getStatus();
        
        res.json({
            success: true,
            data: {
                stats: stats.rows[0],
                sync: {
                    lastSync: syncStatus.lastSyncTime,
                    apiConfigured: syncStatus.apiConfigured,
                    syncInProgress: syncStatus.syncInProgress
                }
            }
        });
    },

    /**
     * Trigger data sync from ProPublica API
     */
    syncData: async (req, res) => {
        try {
            const { force = false } = req.query;
            
            // Check if sync is already in progress
            const status = dataSyncService.getStatus();
            if (status.syncInProgress && !force) {
                return res.status(409).json({
                    success: false,
                    message: 'Sync already in progress'
                });
            }
            
            // Start sync process
            console.log('🔄 Manual sync triggered via API');
            const syncResults = await dataSyncService.syncAllData({
                includeVotes: false, // Skip votes for now
                includeBills: false  // Skip bills for now
            });
            
            res.json({
                success: true,
                message: 'Data sync completed successfully',
                data: syncResults
            });
            
        } catch (error) {
            console.error('Sync error:', error.message);
            res.status(500).json({
                success: false,
                message: `Sync failed: ${error.message}`,
                data: dataSyncService.getSyncSummary()
            });
        }
    },

    /**
     * Get sync status
     */
    getSyncStatus: async (req, res) => {
        const status = dataSyncService.getStatus();
        
        res.json({
            success: true,
            data: {
                ...status,
                propublicaConfigured: propublicaService.isConfigured(),
                propublicaApiAvailable: propublicaService.isConfigured() ? 'yes' : 'no - set PROPUBLICA_API_KEY in .env'
            }
        });
    },

    /**
     * Test ProPublica API connection
     */
    testProPublicaConnection: async (req, res) => {
        try {
            const testResult = await propublicaService.testConnection();
            
            res.json({
                success: testResult.success,
                message: testResult.message,
                data: {
                    congress: testResult.congress,
                    configured: propublicaService.isConfigured()
                }
            });
            
        } catch (error) {
            res.status(500).json({
                success: false,
                message: `Connection test failed: ${error.message}`,
                data: {
                    configured: propublicaService.isConfigured()
                }
            });
        }
    }
};

// Helper functions for member analysis

/**
 * Calculate comprehensive voting statistics for a member
 */
const calculateVotingStats = (member) => {
    const totalVotes = member.total_votes || 0;
    const missedVotes = member.missed_votes || 0;
    const presentVotes = member.total_present || 0;
    const partyVotes = member.votes_with_party_pct || 0;
    
    return {
        voting: {
            totalVotes,
            missedVotes,
            presentVotes,
            attendanceRate: totalVotes ? ((totalVotes - missedVotes) / totalVotes) * 100 : 0,
            missedVoteRate: totalVotes ? (missedVotes / totalVotes) * 100 : 0
        },
        partisanship: {
            partyLoyaltyPct: partyVotes,
            independencePct: 100 - partyVotes,
            classification: partyVotes > 90 ? 'Highly Partisan' :
                          partyVotes > 75 ? 'Mostly Partisan' :
                          partyVotes > 60 ? 'Moderate Partisan' :
                          partyVotes > 40 ? 'Independent Leaning' : 'Highly Independent'
        },
        trends: {
            // Mock trending data - replace with real analysis later
            recentTrend: Math.random() > 0.5 ? 'increasing_partisanship' : 'increasing_independence',
            keyIssuePositions: [
                { issue: 'Healthcare', position: 'Progressive', confidence: 85 },
                { issue: 'Economy', position: 'Moderate', confidence: 72 },
                { issue: 'Environment', position: 'Progressive', confidence: 91 }
            ]
        }
    };
};

/**
 * Generate recent voting records (mock data for now)
 */
const generateRecentVotes = (member, limit = 10) => {
    const bills = [
        { id: 'HR1234', title: 'Infrastructure Investment Act', category: 'Infrastructure' },
        { id: 'S567', title: 'Healthcare Reform Bill', category: 'Healthcare' },
        { id: 'HR890', title: 'Climate Action Framework', category: 'Environment' },
        { id: 'S234', title: 'Economic Recovery Package', category: 'Economy' },
        { id: 'HR456', title: 'Education Funding Bill', category: 'Education' },
        { id: 'S789', title: 'Defense Authorization Act', category: 'Defense' },
        { id: 'HR321', title: 'Immigration Reform Act', category: 'Immigration' },
        { id: 'S456', title: 'Tax Policy Changes', category: 'Tax Policy' }
    ];
    
    const votes = [];
    const partyBias = member.party === 'Democratic' ? 0.7 : member.party === 'Republican' ? 0.3 : 0.5;
    
    for (let i = 0; i < limit && i < bills.length; i++) {
        const bill = bills[i];
        const vote = Math.random() < partyBias ? 'Yes' : Math.random() < 0.8 ? 'No' : 'Present';
        const date = new Date();
        date.setDate(date.getDate() - (i * 3 + Math.floor(Math.random() * 10)));
        
        votes.push({
            id: `vote_${bill.id}_${member.id}`,
            bill: {
                id: bill.id,
                title: bill.title,
                category: bill.category
            },
            vote,
            date: date.toISOString().split('T')[0],
            result: Math.random() > 0.3 ? 'Passed' : 'Failed',
            margin: {
                yes: Math.floor(Math.random() * 60) + 20,
                no: Math.floor(Math.random() * 40) + 10,
                present: Math.floor(Math.random() * 5)
            }
        });
    }
    
    return votes.sort((a, b) => new Date(b.date) - new Date(a.date));
};

/**
 * Calculate mock party alignment for members without data
 */
const calculateMockPartyAlignment = (member) => {
    // Base alignment on party with some randomness
    const baseAlignment = {
        'Democratic': 78 + Math.random() * 15,
        'Republican': 82 + Math.random() * 12,
        'Independent': 45 + Math.random() * 20
    };
    
    return Math.round(baseAlignment[member.party] || 65);
};

/**
 * Calculate effectiveness score based on various factors
 */
const calculateEffectivenessScore = (member) => {
    let score = 50; // Base score
    
    // Adjust based on seniority
    if (member.seniority) {
        score += Math.min(member.seniority * 2, 20);
    }
    
    // Adjust based on leadership role
    if (member.leadership_role) {
        score += 15;
    }
    
    // Adjust based on committee membership
    const committees = Array.isArray(member.committees) ? member.committees : [];
    score += Math.min(committees.length * 3, 15);
    
    // Adjust based on attendance
    if (member.total_votes && member.missed_votes) {
        const attendanceRate = ((member.total_votes - member.missed_votes) / member.total_votes) * 100;
        if (attendanceRate > 95) score += 10;
        else if (attendanceRate < 80) score -= 15;
    }
    
    // Add randomness to simulate bill sponsorship success, etc.
    score += (Math.random() - 0.5) * 20;
    
    return Math.max(0, Math.min(100, Math.round(score)));
};

/**
 * Calculate influence score based on position and activity
 */
const calculateInfluenceScore = (member) => {
    let score = 30; // Base score
    
    // Chamber influence
    if (member.chamber === 'Senate') score += 20; // Senators have more influence
    
    // Leadership bonus
    if (member.leadership_role) score += 25;
    
    // Seniority bonus
    if (member.seniority) {
        score += Math.min(member.seniority * 1.5, 15);
    }
    
    // Committee influence
    const committees = Array.isArray(member.committees) ? member.committees : [];
    score += Math.min(committees.length * 2, 10);
    
    return Math.max(0, Math.min(100, Math.round(score)));
};

/**
 * Find members with similar voting patterns
 */
const findSimilarMembers = async (memberId, party, chamber) => {
    try {
        // For now, return members from same party and chamber, excluding current member
        const result = await query(`
            SELECT 
                id, name, party::text as party, chamber::text as chamber, 
                state, votes_with_party_pct, seniority,
                CASE 
                    WHEN votes_with_party_pct IS NOT NULL THEN votes_with_party_pct
                    ELSE 75 + RANDOM() * 20
                END as similarity_score
            FROM congress_members 
            WHERE id != $1 
            AND (party::text = $2 OR chamber::text = $3)
            ORDER BY 
                CASE WHEN party::text = $2 THEN 1 ELSE 2 END,
                ABS(COALESCE(votes_with_party_pct, 75) - 75),
                RANDOM()
            LIMIT 5
        `, [memberId, party, chamber]);
        
        return result;
    } catch (error) {
        console.error('Error finding similar members:', error);
        return { rows: [] };
    }
};

/**
 * Analyze partisanship differences between members
 */
const analyzePartisanshipDifferences = (members) => {
    const alignments = members.map(m => m.analysis.partyAlignment);
    const min = Math.min(...alignments);
    const max = Math.max(...alignments);
    const average = alignments.reduce((sum, val) => sum + val, 0) / alignments.length;
    
    return {
        range: max - min,
        average: Math.round(average),
        mostPartisan: members.find(m => m.analysis.partyAlignment === max),
        leastPartisan: members.find(m => m.analysis.partyAlignment === min),
        classification: max - min < 10 ? 'Similar' : 
                      max - min < 25 ? 'Moderate Difference' : 'High Difference'
    };
};

/**
 * Analyze voting pattern similarity between members
 */
const analyzeVotingPatternSimilarity = (members) => {
    const similarities = [];
    
    for (let i = 0; i < members.length; i++) {
        for (let j = i + 1; j < members.length; j++) {
            const member1 = members[i];
            const member2 = members[j];
            
            // Calculate similarity based on recent votes
            const votes1 = member1.recentVotes;
            const votes2 = member2.recentVotes;
            
            let agreements = 0;
            let comparisons = 0;
            
            votes1.forEach(vote1 => {
                const vote2 = votes2.find(v => v.bill.id === vote1.bill.id);
                if (vote2) {
                    comparisons++;
                    if (vote1.vote === vote2.vote) {
                        agreements++;
                    }
                }
            });
            
            const similarity = comparisons > 0 ? (agreements / comparisons) * 100 : 50;
            
            similarities.push({
                member1: member1.name,
                member2: member2.name,
                similarity: Math.round(similarity),
                agreementCount: agreements,
                totalComparisons: comparisons
            });
        }
    }
    
    return {
        pairwiseComparisons: similarities,
        averageSimilarity: similarities.length > 0 ? 
            Math.round(similarities.reduce((sum, s) => sum + s.similarity, 0) / similarities.length) : 0,
        mostSimilarPair: similarities.reduce((max, s) => s.similarity > max.similarity ? s : max, 
            { similarity: 0 }),
        leastSimilarPair: similarities.reduce((min, s) => s.similarity < min.similarity ? s : min, 
            { similarity: 100 })
    };
};

export default congressController;