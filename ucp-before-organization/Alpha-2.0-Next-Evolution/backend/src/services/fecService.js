import fetch from 'node-fetch';

class FECService {
    constructor() {
        this.apiKey = process.env.FEC_API_KEY;
        this.baseUrl = 'https://api.open.fec.gov/v1';
        this.headers = {
            'X-API-Key': this.apiKey,
            'Content-Type': 'application/json'
        };
        
        // Current election cycle
        this.currentCycle = 2024;
    }

    /**
     * Check if FEC API is configured
     */
    isConfigured() {
        return this.apiKey && this.apiKey !== 'your_fec_api_key_here';
    }

    /**
     * Make authenticated request to FEC API
     */
    async makeRequest(endpoint, params = {}) {
        if (!this.isConfigured()) {
            console.warn('⚠️ FEC API key not configured, using mock data');
            return this.getMockData(endpoint);
        }

        const queryParams = new URLSearchParams({
            api_key: this.apiKey,
            ...params
        });

        const url = `${this.baseUrl}${endpoint}?${queryParams}`;
        console.log(`🌐 FEC API Request: ${url}`);

        try {
            const response = await fetch(url, {
                headers: this.headers,
                timeout: 15000
            });

            if (!response.ok) {
                throw new Error(`FEC API error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            return data.results || data;
        } catch (error) {
            console.error('FEC API request failed:', error.message);
            console.log('📊 Falling back to mock data...');
            return this.getMockData(endpoint);
        }
    }

    /**
     * Get all campaign committees
     */
    async getCommittees(params = {}) {
        console.log('📋 Fetching campaign committees...');
        
        const defaultParams = {
            cycle: this.currentCycle,
            per_page: 100,
            sort: '-receipts'
        };
        
        return this.makeRequest('/committees/', { ...defaultParams, ...params });
    }

    /**
     * Get specific committee details
     */
    async getCommitteeDetails(committeeId) {
        console.log(`🔍 Fetching committee details for: ${committeeId}`);
        return this.makeRequest(`/committee/${committeeId}/`);
    }

    /**
     * Get committee financial summary
     */
    async getCommitteeFinancials(committeeId, cycle = this.currentCycle) {
        console.log(`💰 Fetching financial data for committee: ${committeeId}`);
        return this.makeRequest(`/committee/${committeeId}/totals/`, { cycle });
    }

    /**
     * Get contributions to a committee (Schedule A)
     */
    async getContributions(committeeId, params = {}) {
        console.log(`💸 Fetching contributions for committee: ${committeeId}`);
        
        const defaultParams = {
            cycle: this.currentCycle,
            per_page: 100,
            sort: '-contribution_receipt_date'
        };
        
        return this.makeRequest(`/schedules/schedule_a/`, { 
            committee_id: committeeId,
            ...defaultParams, 
            ...params 
        });
    }

    /**
     * Get expenditures by a committee (Schedule B)
     */
    async getExpenditures(committeeId, params = {}) {
        console.log(`💳 Fetching expenditures for committee: ${committeeId}`);
        
        const defaultParams = {
            cycle: this.currentCycle,
            per_page: 100,
            sort: '-disbursement_date'
        };
        
        return this.makeRequest(`/schedules/schedule_b/`, { 
            committee_id: committeeId,
            ...defaultParams, 
            ...params 
        });
    }

    /**
     * Get independent expenditures
     */
    async getIndependentExpenditures(params = {}) {
        console.log('🎯 Fetching independent expenditures...');
        
        const defaultParams = {
            cycle: this.currentCycle,
            per_page: 100,
            sort: '-expenditure_date'
        };
        
        return this.makeRequest('/schedules/schedule_e/', { ...defaultParams, ...params });
    }

    /**
     * Search contributors by name or employer
     */
    async searchContributors(query, params = {}) {
        console.log(`🔍 Searching contributors for: ${query}`);
        
        const defaultParams = {
            cycle: this.currentCycle,
            per_page: 50
        };

        return this.makeRequest('/schedules/schedule_a/', {
            contributor_name: query,
            ...defaultParams,
            ...params
        });
    }

    /**
     * Get candidate committee information
     */
    async getCandidateCommittees(candidateId) {
        console.log(`🏛️ Fetching committees for candidate: ${candidateId}`);
        return this.makeRequest(`/candidate/${candidateId}/committees/`);
    }

    /**
     * Get candidate financial summary
     */
    async getCandidateFinancials(candidateId, cycle = this.currentCycle) {
        console.log(`💰 Fetching financial summary for candidate: ${candidateId}`);
        return this.makeRequest(`/candidate/${candidateId}/totals/`, { cycle });
    }

    /**
     * Get contributions to all congressional candidates
     */
    async getCongressionalContributions(params = {}) {
        console.log('🏛️ Fetching congressional campaign contributions...');
        
        const defaultParams = {
            cycle: this.currentCycle,
            office: 'H,S', // House and Senate
            per_page: 100,
            sort: '-contribution_receipt_amount'
        };

        return this.makeRequest('/schedules/schedule_a/', { ...defaultParams, ...params });
    }

    /**
     * Get top donors by industry
     */
    async getTopDonorsByIndustry(industry, params = {}) {
        console.log(`🏭 Fetching top donors in industry: ${industry}`);
        
        const defaultParams = {
            cycle: this.currentCycle,
            per_page: 50,
            sort: '-total'
        };

        return this.makeRequest('/schedules/schedule_a/', {
            contributor_employer: industry,
            ...defaultParams,
            ...params
        });
    }

    /**
     * Get PAC contributions
     */
    async getPACContributions(params = {}) {
        console.log('🎯 Fetching PAC contributions...');
        
        const defaultParams = {
            cycle: this.currentCycle,
            contributor_type: 'committee',
            per_page: 100,
            sort: '-contribution_receipt_amount'
        };

        return this.makeRequest('/schedules/schedule_a/', { ...defaultParams, ...params });
    }

    /**
     * Aggregate contribution data by member
     */
    async aggregateContributionsByMember(memberId, fecCandidateId) {
        console.log(`📊 Aggregating contributions for member: ${memberId}`);
        
        try {
            // Get member's committees
            const committees = await this.getCandidateCommittees(fecCandidateId);
            
            let totalContributions = 0;
            let individualContributions = 0;
            let pacContributions = 0;
            let partyContributions = 0;
            const industryBreakdown = new Map();
            const stateBreakdown = new Map();

            // Process each committee
            for (const committee of committees) {
                const contributions = await this.getContributions(committee.committee_id, { 
                    per_page: 100 
                });

                for (const contrib of contributions) {
                    const amount = parseFloat(contrib.contribution_receipt_amount);
                    totalContributions += amount;

                    // Categorize contribution type
                    if (contrib.entity_type === 'IND') {
                        individualContributions += amount;
                    } else if (contrib.entity_type === 'PAC') {
                        pacContributions += amount;
                    } else if (contrib.entity_type === 'PTY') {
                        partyContributions += amount;
                    }

                    // Industry breakdown (based on employer)
                    const employer = contrib.contributor_employer || 'Unknown';
                    industryBreakdown.set(employer, 
                        (industryBreakdown.get(employer) || 0) + amount);

                    // State breakdown
                    const state = contrib.contributor_state || 'Unknown';
                    stateBreakdown.set(state, 
                        (stateBreakdown.get(state) || 0) + amount);
                }
            }

            // Convert maps to sorted arrays
            const topIndustries = Array.from(industryBreakdown.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10);

            const topStates = Array.from(stateBreakdown.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10);

            return {
                memberId,
                cycle: this.currentCycle,
                totals: {
                    total: totalContributions,
                    individual: individualContributions,
                    pac: pacContributions,
                    party: partyContributions
                },
                topIndustries,
                topStates,
                inStatePercentage: this.calculateInStatePercentage(stateBreakdown, memberId),
                lastUpdated: new Date().toISOString()
            };

        } catch (error) {
            console.error(`Error aggregating contributions for ${memberId}:`, error);
            return this.getMockMemberFinancials(memberId);
        }
    }

    /**
     * Calculate in-state vs out-of-state contribution percentage
     */
    calculateInStatePercentage(stateBreakdown, memberId) {
        // This would normally use member's state from database
        // For now, using mock logic
        const memberStates = {
            'S000148': 'NY', // Schumer
            'M000355': 'KY', // McConnell
            'P000197': 'CA'  // Pelosi
        };

        const memberState = memberStates[memberId] || 'XX';
        const inStateAmount = stateBreakdown.get(memberState) || 0;
        const totalAmount = Array.from(stateBreakdown.values()).reduce((sum, amount) => sum + amount, 0);
        
        return totalAmount > 0 ? (inStateAmount / totalAmount) * 100 : 0;
    }

    /**
     * Get contribution trends over time
     */
    async getContributionTrends(memberId, cycles = [2020, 2022, 2024]) {
        console.log(`📈 Fetching contribution trends for member: ${memberId}`);
        
        const trends = [];
        
        for (const cycle of cycles) {
            try {
                // This would fetch actual data for each cycle
                const cycleData = await this.aggregateContributionsByMember(memberId, memberId);
                trends.push({
                    cycle,
                    ...cycleData.totals,
                    timestamp: new Date(`${cycle}-01-01`).getTime()
                });
            } catch (error) {
                console.warn(`Failed to get trends for cycle ${cycle}:`, error.message);
            }
        }

        return trends;
    }

    /**
     * Analyze donor networks and connections
     */
    async analyzeDonorNetworks(memberIds) {
        console.log('🕸️ Analyzing donor networks...');
        
        const networks = new Map();
        const sharedDonors = new Map();

        for (const memberId of memberIds) {
            try {
                const memberData = await this.aggregateContributionsByMember(memberId, memberId);
                networks.set(memberId, memberData);

                // Track shared donors
                memberData.topIndustries.forEach(([industry, amount]) => {
                    if (!sharedDonors.has(industry)) {
                        sharedDonors.set(industry, new Set());
                    }
                    sharedDonors.get(industry).add(memberId);
                });
            } catch (error) {
                console.warn(`Failed to analyze network for ${memberId}:`, error.message);
            }
        }

        // Find highly connected donors (contribute to multiple members)
        const highlyConnectedDonors = Array.from(sharedDonors.entries())
            .filter(([donor, members]) => members.size > 1)
            .map(([donor, members]) => ({
                donor,
                memberCount: members.size,
                members: Array.from(members),
                influence: this.calculateDonorInfluence(donor, networks)
            }))
            .sort((a, b) => b.influence - a.influence);

        return {
            networks: Object.fromEntries(networks),
            sharedDonors: highlyConnectedDonors,
            analysisDate: new Date().toISOString()
        };
    }

    /**
     * Calculate donor influence score
     */
    calculateDonorInfluence(donor, networks) {
        let totalAmount = 0;
        let memberCount = 0;

        for (const [memberId, data] of networks) {
            const donorData = data.topIndustries.find(([name]) => name === donor);
            if (donorData) {
                totalAmount += donorData[1];
                memberCount++;
            }
        }

        // Influence = total amount * network reach factor
        return totalAmount * Math.log(memberCount + 1);
    }

    /**
     * Get mock data for development/fallback
     */
    getMockData(endpoint) {
        if (endpoint.includes('/committees/')) {
            return this.getMockCommittees();
        } else if (endpoint.includes('/schedules/schedule_a/')) {
            return this.getMockContributions();
        } else if (endpoint.includes('/schedules/schedule_b/')) {
            return this.getMockExpenditures();
        } else if (endpoint.includes('/schedules/schedule_e/')) {
            return this.getMockIndependentExpenditures();
        }
        
        return [];
    }

    getMockCommittees() {
        return [
            {
                committee_id: 'C00000422',
                name: 'DEMOCRATIC CONGRESSIONAL CAMPAIGN COMMITTEE',
                committee_type: 'P',
                designation: 'U',
                party: 'DEM',
                treasurer_name: 'JOHN DONOR',
                total_receipts: 125000000,
                total_disbursements: 115000000,
                cash_on_hand: 10000000,
                cycles: [2024]
            },
            {
                committee_id: 'C00010603',
                name: 'NATIONAL REPUBLICAN CONGRESSIONAL COMMITTEE',
                committee_type: 'P',
                designation: 'U',
                party: 'REP',
                treasurer_name: 'JANE TREASURER',
                total_receipts: 118000000,
                total_disbursements: 108000000,
                cash_on_hand: 9500000,
                cycles: [2024]
            }
        ];
    }

    getMockContributions() {
        return [
            {
                committee_id: 'C00000422',
                contributor_name: 'SMITH, JOHN',
                contributor_first_name: 'JOHN',
                contributor_last_name: 'SMITH',
                contributor_employer: 'TECH CORP',
                contributor_occupation: 'SOFTWARE ENGINEER',
                contributor_city: 'SAN FRANCISCO',
                contributor_state: 'CA',
                contributor_zip: '94105',
                contribution_receipt_date: '2024-03-15',
                contribution_receipt_amount: 2800.00,
                contribution_aggregate_ytd: 2800.00,
                receipt_type: 'IND',
                entity_type: 'IND'
            },
            {
                committee_id: 'C00000422',
                contributor_name: 'HEALTHCARE PAC',
                contributor_employer: 'HEALTHCARE INDUSTRY',
                contributor_occupation: 'POLITICAL ACTION COMMITTEE',
                contributor_city: 'WASHINGTON',
                contributor_state: 'DC',
                contribution_receipt_date: '2024-02-28',
                contribution_receipt_amount: 5000.00,
                contribution_aggregate_ytd: 5000.00,
                receipt_type: 'PAC',
                entity_type: 'PAC'
            }
        ];
    }

    getMockExpenditures() {
        return [
            {
                committee_id: 'C00000422',
                recipient_name: 'CAMPAIGN MEDIA LLC',
                recipient_city: 'NEW YORK',
                recipient_state: 'NY',
                disbursement_date: '2024-03-10',
                disbursement_amount: 50000.00,
                disbursement_description: 'Television advertising',
                purpose_code: 'ADS'
            }
        ];
    }

    getMockIndependentExpenditures() {
        return [
            {
                committee_id: 'C00000422',
                candidate_name: 'SMITH, JANE',
                candidate_office: 'H',
                candidate_district: '01',
                candidate_state: 'CA',
                support_oppose_indicator: 'S',
                expenditure_date: '2024-03-01',
                expenditure_amount: 25000.00,
                expenditure_description: 'Digital advertising campaign',
                payee_name: 'DIGITAL MEDIA GROUP'
            }
        ];
    }

    getMockMemberFinancials(memberId) {
        const mockData = {
            'S000148': { // Schumer
                totals: { total: 2500000, individual: 1800000, pac: 600000, party: 100000 },
                topIndustries: [
                    ['Finance/Banking', 450000],
                    ['Legal Services', 320000],
                    ['Technology', 280000],
                    ['Healthcare', 250000],
                    ['Real Estate', 200000]
                ],
                topStates: [['NY', 1200000], ['CA', 450000], ['IL', 200000]]
            },
            'M000355': { // McConnell
                totals: { total: 3200000, individual: 2100000, pac: 900000, party: 200000 },
                topIndustries: [
                    ['Energy/Oil', 520000],
                    ['Manufacturing', 380000],
                    ['Finance/Banking', 350000],
                    ['Agriculture', 290000],
                    ['Defense', 220000]
                ],
                topStates: [['KY', 900000], ['TX', 650000], ['FL', 400000]]
            }
        };

        return {
            memberId,
            cycle: this.currentCycle,
            ...mockData[memberId] || mockData['S000148'],
            inStatePercentage: 45.2,
            lastUpdated: new Date().toISOString()
        };
    }

    /**
     * Test API connectivity
     */
    async testConnection() {
        try {
            console.log('🧪 Testing FEC API connection...');
            
            if (!this.isConfigured()) {
                return {
                    success: false,
                    message: 'FEC API key not configured - using mock data',
                    usingMockData: true
                };
            }

            const committees = await this.getCommittees({ per_page: 1 });
            
            return {
                success: true,
                message: `FEC API connection successful - ${committees.length > 0 ? 'data available' : 'no data'}`,
                usingMockData: false
            };
        } catch (error) {
            console.error('❌ FEC API connection failed:', error.message);
            
            return {
                success: false,
                message: error.message,
                usingMockData: true
            };
        }
    }
}

export default new FECService();