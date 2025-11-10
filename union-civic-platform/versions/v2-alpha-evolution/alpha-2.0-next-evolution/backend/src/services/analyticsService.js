import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

class AnalyticsService {
    constructor() {
        this.client = null;
        this.connected = false;
    }

    async connect() {
        if (this.connected && this.client) return;
        
        this.client = new pg.Client({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            database: process.env.DB_NAME || 'union_civic_platform'
        });

        try {
            await this.client.connect();
            this.connected = true;
            console.log('✅ AnalyticsService connected to database');
        } catch (error) {
            console.error('❌ AnalyticsService database connection failed:', error);
            throw error;
        }
    }

    // Enhanced Overview Analytics
    async getOverviewAnalytics() {
        await this.connect();
        
        try {
            const queries = await Promise.all([
                // Basic counts
                this.client.query('SELECT COUNT(*) as total_members FROM congress_members WHERE in_office = true'),
                this.client.query('SELECT party, COUNT(*) as count FROM congress_members WHERE in_office = true GROUP BY party ORDER BY count DESC'),
                this.client.query('SELECT chamber, COUNT(*) as count FROM congress_members WHERE in_office = true GROUP BY chamber'),
                this.client.query('SELECT state, COUNT(*) as count FROM congress_members WHERE in_office = true GROUP BY state ORDER BY count DESC LIMIT 10'),
                
                // Advanced analytics
                this.client.query(`
                    SELECT 
                        AVG(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as avg_attendance,
                        AVG(total_votes) as avg_total_votes,
                        SUM(total_votes) as total_congressional_votes,
                        SUM(missed_votes) as total_missed_votes
                    FROM congress_members WHERE in_office = true AND total_votes > 0
                `),
                
                // Activity trends
                this.client.query(`
                    SELECT 
                        chamber,
                        AVG(total_votes) as avg_votes_per_member,
                        AVG(CASE WHEN total_votes > 0 THEN missed_votes::DECIMAL / total_votes * 100 ELSE 0 END) as avg_missed_percentage
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0 
                    GROUP BY chamber
                `),
                
                // Experience distribution
                this.client.query(`
                    SELECT 
                        CASE 
                            WHEN total_votes < 100 THEN 'Freshman'
                            WHEN total_votes < 500 THEN 'Experienced'
                            ELSE 'Veteran'
                        END as experience_level,
                        COUNT(*) as count
                    FROM congress_members 
                    WHERE in_office = true 
                    GROUP BY 1 
                    ORDER BY count DESC
                `)
            ]);

            const [basicCounts, partyBreakdown, chamberBreakdown, stateBreakdown, performanceStats, chamberActivity, experienceDistribution] = queries;

            return {
                success: true,
                overview: {
                    totalMembers: parseInt(basicCounts.rows[0].total_members),
                    byParty: partyBreakdown.rows,
                    byChamber: chamberBreakdown.rows,
                    topStates: stateBreakdown.rows,
                    performance: {
                        avgAttendance: parseFloat(performanceStats.rows[0]?.avg_attendance || 0).toFixed(2),
                        avgTotalVotes: parseFloat(performanceStats.rows[0]?.avg_total_votes || 0).toFixed(0),
                        totalCongressionalVotes: parseInt(performanceStats.rows[0]?.total_congressional_votes || 0),
                        totalMissedVotes: parseInt(performanceStats.rows[0]?.total_missed_votes || 0)
                    },
                    chamberActivity: chamberActivity.rows.map(row => ({
                        chamber: row.chamber,
                        avgVotesPerMember: parseFloat(row.avg_votes_per_member).toFixed(0),
                        avgMissedPercentage: parseFloat(row.avg_missed_percentage).toFixed(2)
                    })),
                    experienceDistribution: experienceDistribution.rows
                },
                generatedAt: new Date().toISOString()
            };
        } catch (error) {
            console.error('Analytics overview error:', error);
            return {
                success: false,
                error: 'Failed to generate analytics overview',
                details: error.message
            };
        }
    }

    // Voting Pattern Analysis
    async getVotingPatterns(timeframe = '1year') {
        await this.connect();
        
        try {
            // Since we don't have actual vote records table yet, we'll analyze based on member voting statistics
            const queries = await Promise.all([
                // Attendance patterns by party
                this.client.query(`
                    SELECT 
                        party,
                        COUNT(*) as member_count,
                        AVG(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as avg_attendance,
                        AVG(total_votes) as avg_total_votes,
                        AVG(missed_votes) as avg_missed_votes
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0 
                    GROUP BY party 
                    ORDER BY avg_attendance DESC
                `),
                
                // Top performers by attendance
                this.client.query(`
                    SELECT 
                        name, party, chamber, state,
                        total_votes,
                        missed_votes,
                        CASE WHEN total_votes > 0 THEN ROUND((total_votes - missed_votes)::DECIMAL / total_votes * 100, 2) ELSE 0 END as attendance_rate
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0 
                    ORDER BY attendance_rate DESC 
                    LIMIT 10
                `),
                
                // Members with most legislative activity
                this.client.query(`
                    SELECT 
                        name, party, chamber, state, total_votes, missed_votes,
                        CASE WHEN total_votes > 0 THEN ROUND((total_votes - missed_votes)::DECIMAL / total_votes * 100, 2) ELSE 0 END as attendance_rate
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0 
                    ORDER BY total_votes DESC 
                    LIMIT 10
                `),
                
                // Bipartisan collaboration indicators (members with moderate voting patterns)
                this.client.query(`
                    SELECT 
                        name, party, chamber, state, total_votes,
                        CASE WHEN total_votes > 0 THEN ROUND(missed_votes::DECIMAL / total_votes * 100, 2) ELSE 0 END as missed_rate
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0 AND party IN ('Democratic', 'Republican')
                    ORDER BY 
                        CASE 
                            WHEN party = 'Democratic' THEN ABS(missed_votes::DECIMAL / total_votes * 100 - 
                                (SELECT AVG(missed_votes::DECIMAL / total_votes * 100) FROM congress_members WHERE party = 'Republican' AND total_votes > 0))
                            ELSE ABS(missed_votes::DECIMAL / total_votes * 100 - 
                                (SELECT AVG(missed_votes::DECIMAL / total_votes * 100) FROM congress_members WHERE party = 'Democratic' AND total_votes > 0))
                        END ASC
                    LIMIT 15
                `)
            ]);

            const [partyPatterns, topPerformers, mostActive, bipartisanIndicators] = queries;

            return {
                success: true,
                votingPatterns: {
                    timeframe,
                    partyAnalysis: partyPatterns.rows.map(row => ({
                        party: row.party,
                        memberCount: parseInt(row.member_count),
                        avgAttendance: parseFloat(row.avg_attendance).toFixed(2),
                        avgTotalVotes: parseInt(row.avg_total_votes),
                        avgMissedVotes: parseInt(row.avg_missed_votes),
                        participationGrade: this.getParticipationGrade(parseFloat(row.avg_attendance))
                    })),
                    topPerformers: topPerformers.rows,
                    mostActive: mostActive.rows,
                    bipartisanCollaboration: {
                        potentialCollaborators: bipartisanIndicators.rows,
                        analysis: this.analyzeBipartisanPotential(bipartisanIndicators.rows)
                    }
                },
                generatedAt: new Date().toISOString()
            };
        } catch (error) {
            console.error('Voting patterns analysis error:', error);
            return {
                success: false,
                error: 'Failed to analyze voting patterns',
                details: error.message
            };
        }
    }

    // Party Affiliation Statistics
    async getPartyStatistics() {
        await this.connect();
        
        try {
            const queries = await Promise.all([
                // Basic party distribution
                this.client.query(`
                    SELECT 
                        party,
                        COUNT(*) as total_members,
                        COUNT(CASE WHEN chamber = 'House' THEN 1 END) as house_members,
                        COUNT(CASE WHEN chamber = 'Senate' THEN 1 END) as senate_members,
                        AVG(total_votes) as avg_votes,
                        AVG(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as avg_attendance
                    FROM congress_members 
                    WHERE in_office = true 
                    GROUP BY party 
                    ORDER BY total_members DESC
                `),
                
                // State representation by party
                this.client.query(`
                    SELECT 
                        state,
                        COUNT(CASE WHEN party = 'Democratic' THEN 1 END) as democratic_count,
                        COUNT(CASE WHEN party = 'Republican' THEN 1 END) as republican_count,
                        COUNT(CASE WHEN party = 'Independent' THEN 1 END) as independent_count,
                        COUNT(*) as total_members
                    FROM congress_members 
                    WHERE in_office = true 
                    GROUP BY state 
                    HAVING COUNT(*) >= 2
                    ORDER BY total_members DESC
                `),
                
                // Chamber control analysis
                this.client.query(`
                    SELECT 
                        chamber,
                        party,
                        COUNT(*) as member_count,
                        ROUND(COUNT(*)::DECIMAL / SUM(COUNT(*)) OVER (PARTITION BY chamber) * 100, 1) as percentage
                    FROM congress_members 
                    WHERE in_office = true 
                    GROUP BY chamber, party 
                    ORDER BY chamber, member_count DESC
                `),
                
                // Performance comparison by party
                this.client.query(`
                    SELECT 
                        party,
                        MIN(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as min_attendance,
                        MAX(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as max_attendance,
                        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as median_attendance
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0
                    GROUP BY party
                `)
            ]);

            const [partyDistribution, stateRepresentation, chamberControl, performanceComparison] = queries;

            return {
                success: true,
                partyStatistics: {
                    distribution: partyDistribution.rows,
                    stateRepresentation: stateRepresentation.rows.map(state => ({
                        ...state,
                        partyBalance: this.calculatePartyBalance(state),
                        competitiveness: this.calculateCompetitiveness(state)
                    })),
                    chamberControl: this.organizeChamberControl(chamberControl.rows),
                    performanceComparison: performanceComparison.rows.map(party => ({
                        ...party,
                        min_attendance: parseFloat(party.min_attendance).toFixed(2),
                        max_attendance: parseFloat(party.max_attendance).toFixed(2),
                        median_attendance: parseFloat(party.median_attendance).toFixed(2),
                        attendanceRange: (parseFloat(party.max_attendance) - parseFloat(party.min_attendance)).toFixed(2)
                    }))
                },
                generatedAt: new Date().toISOString()
            };
        } catch (error) {
            console.error('Party statistics error:', error);
            return {
                success: false,
                error: 'Failed to generate party statistics',
                details: error.message
            };
        }
    }

    // Real-time Activity Dashboard
    async getDashboardData() {
        await this.connect();
        
        try {
            const queries = await Promise.all([
                // Recent activity indicators (based on last_updated)
                this.client.query(`
                    SELECT 
                        name, party, chamber, state,
                        total_votes, missed_votes, last_updated,
                        CASE WHEN total_votes > 0 THEN ROUND((total_votes - missed_votes)::DECIMAL / total_votes * 100, 2) ELSE 0 END as attendance_rate
                    FROM congress_members 
                    WHERE in_office = true 
                    ORDER BY last_updated DESC 
                    LIMIT 15
                `),
                
                // Activity summary
                this.client.query(`
                    SELECT 
                        COUNT(*) as active_members,
                        SUM(total_votes) as total_votes_cast,
                        SUM(missed_votes) as total_votes_missed,
                        AVG(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as overall_attendance
                    FROM congress_members 
                    WHERE in_office = true AND last_updated >= NOW() - INTERVAL '30 days'
                `),
                
                // Top active states
                this.client.query(`
                    SELECT 
                        state,
                        COUNT(*) as member_count,
                        SUM(total_votes) as state_total_votes,
                        AVG(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as state_avg_attendance
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0
                    GROUP BY state 
                    ORDER BY state_total_votes DESC 
                    LIMIT 10
                `),
                
                // Chamber activity comparison
                this.client.query(`
                    SELECT 
                        chamber,
                        COUNT(*) as members,
                        SUM(total_votes) as chamber_votes,
                        AVG(total_votes) as avg_votes_per_member,
                        AVG(CASE WHEN total_votes > 0 THEN (total_votes - missed_votes)::DECIMAL / total_votes * 100 ELSE 0 END) as chamber_attendance
                    FROM congress_members 
                    WHERE in_office = true AND total_votes > 0
                    GROUP BY chamber
                `)
            ]);

            const [recentActivity, activitySummary, topStates, chamberActivity] = queries;

            return {
                success: true,
                dashboard: {
                    recentActivity: recentActivity.rows,
                    summary: {
                        ...activitySummary.rows[0],
                        overall_attendance: parseFloat(activitySummary.rows[0]?.overall_attendance || 0).toFixed(2)
                    },
                    topActiveStates: topStates.rows.map(state => ({
                        ...state,
                        state_avg_attendance: parseFloat(state.state_avg_attendance).toFixed(2)
                    })),
                    chamberComparison: chamberActivity.rows.map(chamber => ({
                        ...chamber,
                        avg_votes_per_member: parseInt(chamber.avg_votes_per_member),
                        chamber_attendance: parseFloat(chamber.chamber_attendance).toFixed(2)
                    })),
                    trends: this.generateActivityTrends(recentActivity.rows),
                    alerts: this.generateActivityAlerts(recentActivity.rows)
                },
                lastUpdated: new Date().toISOString()
            };
        } catch (error) {
            console.error('Dashboard data error:', error);
            return {
                success: false,
                error: 'Failed to generate dashboard data',
                details: error.message
            };
        }
    }

    // Data Export for Research
    async exportData(format = 'json', filters = {}) {
        await this.connect();
        
        try {
            let baseQuery = `
                SELECT 
                    id, name, first_name, last_name, party, chamber, state, district, title,
                    in_office, total_votes, missed_votes, total_present,
                    CASE WHEN total_votes > 0 THEN ROUND((total_votes - missed_votes)::DECIMAL / total_votes * 100, 2) ELSE 0 END as attendance_rate,
                    CASE WHEN total_votes > 0 THEN ROUND(missed_votes::DECIMAL / total_votes * 100, 2) ELSE 0 END as missed_rate,
                    website, phone, twitter_account, facebook_account,
                    last_updated, created_at
                FROM congress_members 
                WHERE in_office = true
            `;

            // Apply filters
            const queryParams = [];
            let paramCounter = 1;

            if (filters.party) {
                baseQuery += ` AND party = $${paramCounter}`;
                queryParams.push(filters.party);
                paramCounter++;
            }

            if (filters.chamber) {
                baseQuery += ` AND chamber = $${paramCounter}`;
                queryParams.push(filters.chamber);
                paramCounter++;
            }

            if (filters.state) {
                baseQuery += ` AND state = $${paramCounter}`;
                queryParams.push(filters.state);
                paramCounter++;
            }

            if (filters.minVotes) {
                baseQuery += ` AND total_votes >= $${paramCounter}`;
                queryParams.push(parseInt(filters.minVotes));
                paramCounter++;
            }

            baseQuery += ' ORDER BY name';

            const result = await this.client.query(baseQuery, queryParams);
            const exportData = {
                metadata: {
                    exportedAt: new Date().toISOString(),
                    recordCount: result.rows.length,
                    filters: filters,
                    format: format,
                    source: 'Union Civic Platform Analytics'
                },
                data: result.rows
            };

            if (format === 'csv') {
                return this.convertToCSV(exportData);
            }

            return {
                success: true,
                export: exportData
            };

        } catch (error) {
            console.error('Data export error:', error);
            return {
                success: false,
                error: 'Failed to export data',
                details: error.message
            };
        }
    }

    // Helper methods
    getParticipationGrade(attendance) {
        if (attendance >= 95) return 'A';
        if (attendance >= 90) return 'B';
        if (attendance >= 85) return 'C';
        if (attendance >= 80) return 'D';
        return 'F';
    }

    analyzeBipartisanPotential(members) {
        const democratic = members.filter(m => m.party === 'Democratic').length;
        const republican = members.filter(m => m.party === 'Republican').length;
        
        return {
            democraticCollaborators: democratic,
            republicanCollaborators: republican,
            bipartisanIndex: Math.min(democratic, republican),
            collaborationPotential: democratic + republican > 8 ? 'High' : democratic + republican > 4 ? 'Medium' : 'Low'
        };
    }

    calculatePartyBalance(state) {
        const total = state.total_members;
        const dem = state.democratic_count || 0;
        const rep = state.republican_count || 0;
        const ind = state.independent_count || 0;

        const maxParty = Math.max(dem, rep, ind);
        const balance = total > 1 ? (total - maxParty) / total : 0;

        if (balance > 0.4) return 'Competitive';
        if (balance > 0.2) return 'Leaning';
        return 'Safe';
    }

    calculateCompetitiveness(state) {
        const dem = state.democratic_count || 0;
        const rep = state.republican_count || 0;
        const diff = Math.abs(dem - rep);
        
        if (diff === 0) return 'Tied';
        if (diff === 1) return 'Highly Competitive';
        if (diff === 2) return 'Competitive';
        return 'Non-competitive';
    }

    organizeChamberControl(data) {
        const house = data.filter(row => row.chamber === 'House');
        const senate = data.filter(row => row.chamber === 'Senate');

        return {
            house: {
                parties: house,
                totalSeats: house.reduce((sum, party) => sum + parseInt(party.member_count), 0),
                majority: house.reduce((prev, current) => 
                    parseInt(current.member_count) > parseInt(prev.member_count) ? current : prev
                )
            },
            senate: {
                parties: senate,
                totalSeats: senate.reduce((sum, party) => sum + parseInt(party.member_count), 0),
                majority: senate.reduce((prev, current) => 
                    parseInt(current.member_count) > parseInt(prev.member_count) ? current : prev
                )
            }
        };
    }

    generateActivityTrends(recentData) {
        const partyActivity = recentData.reduce((acc, member) => {
            if (!acc[member.party]) acc[member.party] = [];
            acc[member.party].push(member.attendance_rate);
            return acc;
        }, {});

        const trends = {};
        for (const [party, rates] of Object.entries(partyActivity)) {
            const avg = rates.reduce((sum, rate) => sum + parseFloat(rate), 0) / rates.length;
            trends[party] = {
                averageAttendance: avg.toFixed(2),
                memberCount: rates.length,
                trend: avg > 90 ? 'High Activity' : avg > 80 ? 'Moderate Activity' : 'Low Activity'
            };
        }

        return trends;
    }

    generateActivityAlerts(recentData) {
        const alerts = [];
        
        // Low attendance alert
        const lowAttendance = recentData.filter(member => parseFloat(member.attendance_rate) < 80);
        if (lowAttendance.length > 0) {
            alerts.push({
                type: 'attendance',
                severity: 'warning',
                message: `${lowAttendance.length} members have attendance below 80%`,
                members: lowAttendance.map(m => `${m.name} (${m.attendance_rate}%)`)
            });
        }

        // High activity alert
        const highActivity = recentData.filter(member => parseFloat(member.total_votes) > 500);
        if (highActivity.length > 0) {
            alerts.push({
                type: 'activity',
                severity: 'info',
                message: `${highActivity.length} members have exceptionally high voting activity`,
                members: highActivity.map(m => `${m.name} (${m.total_votes} votes)`)
            });
        }

        return alerts;
    }

    convertToCSV(exportData) {
        const { data } = exportData;
        if (!data || data.length === 0) return { success: false, error: 'No data to export' };

        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row => 
            Object.values(row).map(value => 
                typeof value === 'string' && value.includes(',') ? `"${value}"` : value
            ).join(',')
        );

        return {
            success: true,
            export: {
                format: 'csv',
                content: [headers, ...rows].join('\n'),
                filename: `congressional_data_${new Date().toISOString().split('T')[0]}.csv`,
                metadata: exportData.metadata
            }
        };
    }

    async close() {
        if (this.client && this.connected) {
            await this.client.end();
            this.connected = false;
            console.log('✅ AnalyticsService disconnected from database');
        }
    }
}

export default new AnalyticsService();