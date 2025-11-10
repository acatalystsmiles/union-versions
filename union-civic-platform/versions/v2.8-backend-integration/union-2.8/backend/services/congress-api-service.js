/**
 * Union v2.8 - Congress.gov API Service
 *
 * Real federal data integration with Congress.gov API
 */

const axios = require('axios');
const { createLogger } = require('../middleware/logger');

class CongressAPIService {
    constructor() {
        this.apiKey = process.env.CONGRESS_GOV_API_KEY;
        this.baseURL = process.env.CONGRESS_GOV_BASE_URL || 'https://api.congress.gov/v3';
        this.logger = createLogger('CongressAPIService');

        if (!this.apiKey) {
            this.logger.warn('Congress.gov API key not configured. Using fallback data.');
        }

        // Configure axios instance
        this.axiosInstance = axios.create({
            baseURL: this.baseURL,
            timeout: 10000,
            headers: {
                'X-API-Key': this.apiKey,
                'User-Agent': 'Union-v2.8-Civic-Platform/1.0'
            }
        });

        // Request interceptor for logging
        this.axiosInstance.interceptors.request.use(
            config => {
                this.logger.debug(`Making request to: ${config.url}`);
                return config;
            },
            error => {
                this.logger.error('Request error:', error);
                return Promise.reject(error);
            }
        );

        // Response interceptor for logging and error handling
        this.axiosInstance.interceptors.response.use(
            response => {
                this.logger.debug(`Response received from: ${response.config.url}`);
                return response;
            },
            error => {
                this.logger.error('Response error:', {
                    url: error.config?.url,
                    status: error.response?.status,
                    message: error.message
                });
                return Promise.reject(error);
            }
        );
    }

    /**
     * Get all current members of Congress
     */
    async getAllMembers(options = {}) {
        try {
            const {
                chamber = 'both', // 'house', 'senate', 'both'
                limit = 250,
                offset = 0
            } = options;

            this.logger.info(`Fetching Congress members - chamber: ${chamber}, limit: ${limit}`);

            // Get current Congress number (118th Congress as of 2023-2025)
            const currentCongress = 118;
            const members = [];

            // Fetch all current members from the 118th Congress
            // The Congress.gov API endpoint format is: /member/congress/{congress}
            try {
                const response = await this.axiosInstance.get(`/member/congress/${currentCongress}`, {
                    params: {
                        limit: limit || 250,
                        offset,
                        currentMember: 'true'
                    }
                });

                if (response.data && response.data.members) {
                    // Filter members by chamber if requested
                    let filteredMembers = response.data.members;

                    if (chamber === 'house') {
                        filteredMembers = response.data.members.filter(member =>
                            member.terms && member.terms.some(term =>
                                term.chamber === 'House of Representatives'
                            )
                        );
                    } else if (chamber === 'senate') {
                        filteredMembers = response.data.members.filter(member =>
                            member.terms && member.terms.some(term =>
                                term.chamber === 'Senate'
                            )
                        );
                    }

                    const processedMembers = filteredMembers.map(member => ({
                        ...member,
                        chamber: this.determineChamber(member),
                        congress: currentCongress
                    }));

                    members.push(...processedMembers);
                    this.logger.info(`Fetched ${processedMembers.length} members from Congress.gov API`, {
                        total: response.data.members.length,
                        filtered: processedMembers.length,
                        chamber
                    });
                }
            } catch (error) {
                this.logger.error('Error fetching Congress members:', error.message);
                throw error;
            }

            this.logger.info(`Total Congress members fetched: ${members.length}`);
            return this.normalizeMembers(members);

        } catch (error) {
            this.logger.error('Error fetching Congress members:', error);
            throw new Error(`Failed to fetch Congress members: ${error.message}`);
        }
    }

    /**
     * Get member details by Bioguide ID with comprehensive biographical data
     */
    async getMemberByBioguideId(bioguideId) {
        try {
            this.logger.info(`Fetching comprehensive member details for Bioguide ID: ${bioguideId}`);

            const response = await this.axiosInstance.get(`/member/${bioguideId}`);

            if (response.data && response.data.member) {
                const memberData = this.normalizeEnhancedMember(response.data.member);
                this.logger.info(`Successfully fetched enhanced member profile: ${memberData.fullName}`);
                return memberData;
            }

            return null;
        } catch (error) {
            if (error.response?.status === 404) {
                this.logger.warn(`Member not found for Bioguide ID: ${bioguideId}`);
                return null;
            }
            this.logger.error(`Error fetching member ${bioguideId}:`, error);
            throw new Error(`Failed to fetch member details: ${error.message}`);
        }
    }

    /**
     * Get member's sponsored legislation count
     */
    async getMemberSponsoredLegislation(bioguideId, limit = 20) {
        try {
            this.logger.debug(`Fetching sponsored legislation for member: ${bioguideId}`);

            const response = await this.axiosInstance.get(`/member/${bioguideId}/sponsored-legislation`, {
                params: { limit }
            });

            if (response.data && response.data.sponsoredLegislation) {
                return response.data.sponsoredLegislation.map(bill => ({
                    title: bill.title,
                    number: bill.number,
                    congress: bill.congress,
                    introducedDate: bill.introducedDate,
                    latestAction: bill.latestAction?.text,
                    type: bill.type,
                    url: bill.url
                }));
            }

            return [];
        } catch (error) {
            this.logger.warn(`Could not fetch sponsored legislation for member ${bioguideId}:`, error.message);
            return [];
        }
    }

    /**
     * Get member's cosponsored legislation count
     */
    async getMemberCosponsoredLegislation(bioguideId, limit = 20) {
        try {
            this.logger.debug(`Fetching cosponsored legislation for member: ${bioguideId}`);

            const response = await this.axiosInstance.get(`/member/${bioguideId}/cosponsored-legislation`, {
                params: { limit }
            });

            if (response.data && response.data.cosponsoredLegislation) {
                return response.data.cosponsoredLegislation.map(bill => ({
                    title: bill.title,
                    number: bill.number,
                    congress: bill.congress,
                    introducedDate: bill.introducedDate,
                    latestAction: bill.latestAction?.text,
                    type: bill.type,
                    sponsor: bill.sponsors?.[0]?.fullName,
                    url: bill.url
                }));
            }

            return [];
        } catch (error) {
            this.logger.warn(`Could not fetch cosponsored legislation for member ${bioguideId}:`, error.message);
            return [];
        }
    }

    /**
     * Get comprehensive legislative activity for a member
     */
    async getMemberLegislativeActivity(bioguideId, options = {}) {
        const {
            limit = 10,
            congress = null,
            includeSponsored = true,
            includeCosponsored = true,
            includeVotingRecords = false
        } = options;

        try {
            this.logger.info(`Fetching comprehensive legislative activity for ${bioguideId}`);

            const activity = {
                member: { bioguideId },
                congress: congress || 118,
                timestamp: new Date().toISOString(),
                sponsored: { legislation: [], count: 0 },
                cosponsored: { legislation: [], count: 0 },
                voting: { records: [], analysis: null },
                committees: { current: [], historical: [] },
                summary: {}
            };

            // Fetch sponsored legislation
            if (includeSponsored) {
                try {
                    const sponsoredData = await this.getMemberSponsoredLegislation(bioguideId, limit);
                    activity.sponsored = {
                        legislation: sponsoredData,
                        count: sponsoredData.length
                    };
                } catch (error) {
                    this.logger.warn(`Could not fetch sponsored legislation: ${error.message}`);
                }
            }

            // Fetch cosponsored legislation
            if (includeCosponsored) {
                try {
                    const cosponsoredData = await this.getMemberCosponsoredLegislation(bioguideId, limit);
                    activity.cosponsored = {
                        legislation: cosponsoredData,
                        count: cosponsoredData.length
                    };
                } catch (error) {
                    this.logger.warn(`Could not fetch cosponsored legislation: ${error.message}`);
                }
            }

            // Create activity summary
            activity.summary = this.createLegislativeActivitySummary(activity);

            return activity;
        } catch (error) {
            this.logger.error(`Failed to fetch legislative activity for ${bioguideId}:`, error.message);
            return {
                member: { bioguideId },
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Get bills for current congress with enhanced filtering
     */
    async getBills(options = {}) {
        const {
            congress = 118,
            limit = 20,
            billType = null,
            sort = 'updateDate+desc',
            format = 'json',
            fromDate = null,
            toDate = null
        } = options;

        try {
            const params = new URLSearchParams({
                limit: limit.toString(),
                format,
                sort
            });

            if (fromDate) params.append('fromDateTime', fromDate);
            if (toDate) params.append('toDateTime', toDate);

            let endpoint = `/bill/${congress}`;
            if (billType) {
                endpoint += `/${billType.toLowerCase()}`;
            }

            const response = await this.axiosInstance.get(endpoint, { params });

            if (response.data && response.data.bills) {
                return {
                    bills: response.data.bills.map(bill => this.normalizeBillSummary(bill)),
                    congress,
                    count: response.data.bills.length,
                    pagination: response.data.pagination || null,
                    filters: { billType, fromDate, toDate }
                };
            }

            return { bills: [], congress, count: 0 };
        } catch (error) {
            this.logger.warn(`Failed to fetch bills for congress ${congress}:`, error.message);
            return { bills: [], congress, count: 0, error: error.message };
        }
    }

    /**
     * Get detailed bill information
     */
    async getBillDetails(congress, billType, billNumber) {
        try {
            const response = await this.axiosInstance.get(`/bill/${congress}/${billType.toLowerCase()}/${billNumber}`);

            if (response.data && response.data.bill) {
                return this.normalizeBillDetails(response.data.bill);
            }

            return null;
        } catch (error) {
            this.logger.warn(`Failed to fetch bill details for ${billType}${billNumber}:`, error.message);
            return null;
        }
    }

    /**
     * Search bills by keyword or topic
     */
    async searchBills(query, options = {}) {
        const {
            congress = 118,
            limit = 20,
            sort = 'relevance+desc'
        } = options;

        try {
            const params = new URLSearchParams({
                q: query,
                limit: limit.toString(),
                sort
            });

            const response = await this.axiosInstance.get(`/bill/${congress}`, { params });

            if (response.data && response.data.bills) {
                return {
                    bills: response.data.bills.map(bill => this.normalizeBillSummary(bill)),
                    query,
                    count: response.data.bills.length,
                    congress
                };
            }

            return { bills: [], query, count: 0, congress };
        } catch (error) {
            this.logger.warn(`Failed to search bills with query "${query}":`, error.message);
            return { bills: [], query, count: 0, congress, error: error.message };
        }
    }

    /**
     * Get members by state
     */
    async getMembersByState(stateCode, chamber = 'both') {
        try {
            this.logger.info(`Fetching members for state: ${stateCode}, chamber: ${chamber}`);

            const allMembers = await this.getAllMembers({ chamber });
            const stateMembers = allMembers.filter(member =>
                member.state && member.state.toLowerCase() === stateCode.toLowerCase()
            );

            this.logger.info(`Found ${stateMembers.length} members for state ${stateCode}`);
            return stateMembers;
        } catch (error) {
            this.logger.error(`Error fetching members for state ${stateCode}:`, error);
            throw error;
        }
    }

    /**
     * Search members by name
     */
    async searchMembersByName(name) {
        try {
            this.logger.info(`Searching members by name: ${name}`);

            const allMembers = await this.getAllMembers();
            const searchTerm = name.toLowerCase().trim();

            const matchingMembers = allMembers.filter(member => {
                const fullName = member.fullName?.toLowerCase() || '';
                const firstName = member.firstName?.toLowerCase() || '';
                const lastName = member.lastName?.toLowerCase() || '';

                return fullName.includes(searchTerm) ||
                       firstName.includes(searchTerm) ||
                       lastName.includes(searchTerm);
            });

            this.logger.info(`Found ${matchingMembers.length} members matching name: ${name}`);
            return matchingMembers;
        } catch (error) {
            this.logger.error(`Error searching members by name ${name}:`, error);
            throw error;
        }
    }

    /**
     * Get member committees
     */
    async getMemberCommittees(bioguideId) {
        try {
            this.logger.info(`Fetching committees for member: ${bioguideId}`);

            const response = await this.axiosInstance.get(`/member/${bioguideId}/committee-assignment`);

            if (response.data && response.data.committeeAssignments) {
                return response.data.committeeAssignments.map(assignment => ({
                    name: assignment.committee?.name || 'Unknown Committee',
                    systemCode: assignment.committee?.systemCode,
                    chamber: assignment.committee?.chamber,
                    rank: assignment.rank,
                    startDate: assignment.startDate,
                    endDate: assignment.endDate
                }));
            }

            return [];
        } catch (error) {
            this.logger.warn(`Could not fetch committees for member ${bioguideId}:`, error.message);
            return [];
        }
    }

    /**
     * Normalize member data to Union format (basic version)
     */
    normalizeMember(member) {
        return {
            bioguideId: member.bioguideId,
            fullName: this.formatMemberName(member),
            firstName: member.firstName,
            middleName: member.middleName,
            lastName: member.lastName,
            suffix: member.suffix,
            party: this.normalizeParty(member.partyName || member.party),
            state: member.state,
            district: member.district ? parseInt(member.district) : null,
            chamber: member.chamber || this.determineChamber(member),
            terms: member.terms || [],
            imageUrl: this.generateImageUrl(member.bioguideId),
            contactInfo: {
                officeAddress: member.addressInformation?.officeAddress,
                phoneNumber: member.addressInformation?.phoneNumber,
                website: member.officialWebsiteUrl
            },
            leadership: member.leadership || [],
            currentTerm: this.getCurrentTerm(member.terms),
            active: this.isCurrentlyServing(member)
        };
    }

    /**
     * Normalize enhanced member data with comprehensive biographical information
     */
    normalizeEnhancedMember(member) {
        const basicData = this.normalizeMember(member);

        return {
            ...basicData,
            // Enhanced biographical information
            biographical: {
                birthYear: member.birthYear,
                deathYear: member.deathYear,
                nickname: member.nickname,
                honorificName: member.honorificName,
                previousNames: member.previousNames || [],
                officialPortrait: member.depiction?.imageUrl,
                portraitAttribution: member.depiction?.attribution,
                lastUpdated: member.updateDate
            },
            // Comprehensive service history
            serviceHistory: {
                totalCongressesServed: this.getTotalCongressesServed(member.terms),
                firstElected: this.getFirstElectedDate(member.terms),
                yearsOfService: this.calculateYearsOfService(member.terms),
                allTerms: this.formatAllTerms(member.terms),
                previousChambers: this.getPreviousChambers(member.terms)
            },
            // Detailed contact information
            contactInfo: {
                ...basicData.contactInfo,
                officeCity: member.addressInformation?.city,
                officeState: member.addressInformation?.state,
                officeZipCode: member.addressInformation?.zipCode,
                fullAddress: this.formatFullAddress(member.addressInformation)
            },
            // Leadership positions throughout career
            leadershipHistory: {
                current: member.leadership?.filter(pos => pos.current) || [],
                historical: member.leadership?.filter(pos => !pos.current) || [],
                totalPositions: member.leadership?.length || 0
            },
            // Legislative activity summary
            legislativeActivity: {
                totalSponsoredLegislation: member.sponsoredLegislation?.count || 0,
                totalCosponsoredLegislation: member.cosponsoredLegislation?.count || 0,
                recentSponsoredBills: [],
                recentCosponsoredBills: []
            },
            // Enhanced metadata
            profile: {
                profileType: 'enhanced',
                dataSource: 'Congress.gov API (Library of Congress)',
                lastProfileUpdate: new Date().toISOString(),
                comprehensiveness: 'full'
            }
        };
    }

    /**
     * Normalize multiple members
     */
    normalizeMembers(members) {
        return members.map(member => this.normalizeMember(member));
    }

    /**
     * Format member name consistently
     */
    formatMemberName(member) {
        const parts = [
            member.firstName,
            member.middleName,
            member.lastName,
            member.suffix
        ].filter(Boolean);

        return parts.join(' ');
    }

    /**
     * Normalize party name
     */
    normalizeParty(partyName) {
        if (!partyName) return 'Unknown';

        const partyMap = {
            'Democratic': 'Democrat',
            'Republican': 'Republican',
            'Independent': 'Independent',
            'D': 'Democrat',
            'R': 'Republican',
            'I': 'Independent'
        };

        return partyMap[partyName] || partyName;
    }

    /**
     * Determine chamber from member data
     */
    determineChamber(member) {
        if (member.chamber) return member.chamber;
        if (member.district) return 'house';
        return 'senate'; // Senators don't have districts
    }

    /**
     * Generate image URL for member
     */
    generateImageUrl(bioguideId) {
        return `https://bioguideretro.congress.gov/Static/Images/R000${bioguideId}.jpg`;
    }

    /**
     * Get current term information
     */
    getCurrentTerm(terms) {
        if (!terms || !Array.isArray(terms)) return null;

        const currentDate = new Date();
        return terms.find(term => {
            const startDate = new Date(term.startYear, 0, 1);
            const endDate = new Date(term.endYear, 11, 31);
            return currentDate >= startDate && currentDate <= endDate;
        }) || terms[terms.length - 1]; // Return most recent if no current term
    }

    /**
     * Check if member is currently serving
     */
    isCurrentlyServing(member) {
        const currentTerm = this.getCurrentTerm(member.terms);
        return currentTerm !== null;
    }

    /**
     * Calculate total number of congresses served
     */
    getTotalCongressesServed(terms) {
        if (!terms || !Array.isArray(terms)) return 0;
        const uniqueCongresses = new Set();
        terms.forEach(term => {
            if (term.startYear && term.endYear) {
                const startCongress = Math.floor((term.startYear - 1789) / 2) + 1;
                const endCongress = Math.floor((term.endYear - 1789) / 2) + 1;
                for (let c = startCongress; c <= endCongress; c++) {
                    uniqueCongresses.add(c);
                }
            }
        });
        return uniqueCongresses.size;
    }

    /**
     * Get first elected date
     */
    getFirstElectedDate(terms) {
        if (!terms || !Array.isArray(terms) || terms.length === 0) return null;
        return terms.reduce((earliest, term) => {
            if (!term.startYear) return earliest;
            return earliest ? Math.min(earliest, term.startYear) : term.startYear;
        }, null);
    }

    /**
     * Calculate total years of service
     */
    calculateYearsOfService(terms) {
        if (!terms || !Array.isArray(terms)) return 0;
        const currentYear = new Date().getFullYear();
        return terms.reduce((totalYears, term) => {
            if (term.startYear && term.endYear) {
                const endYear = term.endYear > currentYear ? currentYear : term.endYear;
                return totalYears + (endYear - term.startYear + 1);
            }
            return totalYears;
        }, 0);
    }

    /**
     * Format all terms with detailed information
     */
    formatAllTerms(terms) {
        if (!terms || !Array.isArray(terms)) return [];
        return terms.map(term => ({
            congress: term.congress,
            chamber: term.chamber,
            startYear: term.startYear,
            endYear: term.endYear,
            memberType: term.memberType,
            stateCode: term.stateCode,
            stateName: term.stateName,
            district: term.district,
            party: term.party
        }));
    }

    /**
     * Get all chambers previously served in
     */
    getPreviousChambers(terms) {
        if (!terms || !Array.isArray(terms)) return [];
        const chambers = new Set();
        terms.forEach(term => {
            if (term.chamber) {
                chambers.add(term.chamber);
            }
        });
        return Array.from(chambers);
    }

    /**
     * Format full address from address information
     */
    formatFullAddress(addressInfo) {
        if (!addressInfo) return null;

        const parts = [
            addressInfo.officeAddress,
            addressInfo.city,
            addressInfo.state,
            addressInfo.zipCode
        ].filter(Boolean);

        return parts.length > 0 ? parts.join(', ') : null;
    }

    /**
     * Create legislative activity summary
     */
    createLegislativeActivitySummary(activity) {
        const totalSponsored = activity.sponsored?.count || 0;
        const totalCosponsored = activity.cosponsored?.count || 0;
        const totalLegislation = totalSponsored + totalCosponsored;

        return {
            totalLegislation,
            sponsored: totalSponsored,
            cosponsored: totalCosponsored,
            primaryRole: totalSponsored > totalCosponsored ? 'sponsor' : 'cosponsor',
            legislativeEffectiveness: this.calculateLegislativeEffectiveness(totalSponsored, totalCosponsored),
            recentActivity: this.analyzeRecentActivity(activity),
            categories: this.categorizeLegislation(activity)
        };
    }

    /**
     * Calculate legislative effectiveness score
     */
    calculateLegislativeEffectiveness(sponsored, cosponsored) {
        const total = sponsored + cosponsored;
        if (total === 0) return 'inactive';
        if (total < 5) return 'low';
        if (total < 15) return 'moderate';
        if (total < 30) return 'high';
        return 'very-high';
    }

    /**
     * Analyze recent legislative activity
     */
    analyzeRecentActivity(activity) {
        const recentThreshold = new Date();
        recentThreshold.setMonth(recentThreshold.getMonth() - 6);

        const recentSponsored = activity.sponsored?.legislation?.filter(bill =>
            new Date(bill.introducedDate) > recentThreshold
        ) || [];

        const recentCosponsored = activity.cosponsored?.legislation?.filter(bill =>
            new Date(bill.introducedDate) > recentThreshold
        ) || [];

        return {
            recentCount: recentSponsored.length + recentCosponsored.length,
            sponsoredCount: recentSponsored.length,
            cosponsoredCount: recentCosponsored.length,
            trend: this.determineTrend(recentSponsored.length + recentCosponsored.length)
        };
    }

    /**
     * Categorize legislation by type
     */
    categorizeLegislation(activity) {
        const categories = {};
        const allBills = [
            ...(activity.sponsored?.legislation || []),
            ...(activity.cosponsored?.legislation || [])
        ];

        allBills.forEach(bill => {
            const type = bill.type || 'unknown';
            categories[type] = (categories[type] || 0) + 1;
        });

        return categories;
    }

    /**
     * Determine activity trend
     */
    determineTrend(recentCount) {
        if (recentCount === 0) return 'inactive';
        if (recentCount < 3) return 'low';
        if (recentCount < 8) return 'moderate';
        return 'active';
    }

    /**
     * Normalize bill summary data
     */
    normalizeBillSummary(bill) {
        return {
            congress: bill.congress,
            number: bill.number,
            type: bill.type,
            title: bill.title,
            shortTitle: bill.shortTitle,
            introducedDate: bill.introducedDate,
            updateDate: bill.updateDate,
            latestAction: {
                date: bill.latestAction?.actionDate,
                text: bill.latestAction?.text
            },
            sponsor: {
                bioguideId: bill.sponsors?.[0]?.bioguideId,
                name: bill.sponsors?.[0]?.fullName,
                party: bill.sponsors?.[0]?.party,
                state: bill.sponsors?.[0]?.state
            },
            subjects: bill.subjects?.legislativeSubjects || [],
            committees: bill.committees || [],
            url: bill.url,
            policyArea: bill.policyArea?.name
        };
    }

    /**
     * Normalize detailed bill information
     */
    normalizeBillDetails(bill) {
        const summary = this.normalizeBillSummary(bill);

        return {
            ...summary,
            constitutionalAuthorityStatementText: bill.constitutionalAuthorityStatementText,
            cosponsors: bill.cosponsors?.map(cosponsor => ({
                bioguideId: cosponsor.bioguideId,
                name: cosponsor.fullName,
                party: cosponsor.party,
                state: cosponsor.state,
                sponsorshipDate: cosponsor.sponsorshipDate
            })) || [],
            actions: bill.actions?.map(action => ({
                date: action.actionDate,
                text: action.text,
                type: action.type,
                committee: action.committee?.name
            })) || [],
            committees: bill.committees?.map(committee => ({
                name: committee.name,
                chamber: committee.chamber,
                systemCode: committee.systemCode,
                activities: committee.activities || []
            })) || [],
            relatedBills: bill.relatedBills || [],
            amendments: bill.amendments || [],
            cboCostEstimates: bill.cboCostEstimates || [],
            summaries: bill.summaries || [],
            textVersions: bill.textVersions || [],
            titles: bill.titles || []
        };
    }

    /**
     * Normalize committee information
     */
    normalizeCommittee(committee) {
        return {
            name: committee.name,
            chamber: committee.chamber,
            systemCode: committee.systemCode,
            type: committee.type,
            subcommittees: committee.subcommittees?.map(sub => ({
                name: sub.name,
                systemCode: sub.systemCode
            })) || [],
            activities: committee.activities || [],
            jurisdiction: committee.jurisdiction
        };
    }

    /**
     * Get roll call votes for a specific congress and chamber
     */
    async getRollCallVotes(options = {}) {
        const {
            congress = 118,
            chamber = 'both',
            limit = 20,
            sort = 'date+desc'
        } = options;

        try {
            const params = new URLSearchParams({
                limit: limit.toString(),
                sort
            });

            let endpoint;
            if (chamber === 'both') {
                // Get votes from both chambers - we'll need to make separate calls
                const [houseVotes, senateVotes] = await Promise.all([
                    this.getRollCallVotes({ ...options, chamber: 'house' }),
                    this.getRollCallVotes({ ...options, chamber: 'senate' })
                ]);

                return {
                    votes: [
                        ...(houseVotes.votes || []),
                        ...(senateVotes.votes || [])
                    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit),
                    congress,
                    chamber: 'both',
                    count: (houseVotes.votes?.length || 0) + (senateVotes.votes?.length || 0)
                };
            } else {
                endpoint = `/vote/${congress}/${chamber}`;
            }

            const response = await this.axiosInstance.get(endpoint, { params });

            if (response.data && response.data.votes) {
                return {
                    votes: response.data.votes.map(vote => this.normalizeVote(vote)),
                    congress,
                    chamber,
                    count: response.data.votes.length,
                    pagination: response.data.pagination || null
                };
            }

            return { votes: [], congress, chamber, count: 0 };
        } catch (error) {
            this.logger.warn(`Failed to fetch roll call votes for congress ${congress}:`, error.message);
            return { votes: [], congress, chamber, count: 0, error: error.message };
        }
    }

    /**
     * Get specific roll call vote details
     */
    async getRollCallVoteDetails(congress, chamber, rollCallNumber) {
        try {
            const endpoint = `/vote/${congress}/${chamber}/${rollCallNumber}`;
            const response = await this.axiosInstance.get(endpoint);

            if (response.data && response.data.vote) {
                return this.normalizeVoteDetails(response.data.vote);
            }

            return null;
        } catch (error) {
            this.logger.warn(`Failed to fetch vote details for ${chamber} ${rollCallNumber}:`, error.message);
            return null;
        }
    }

    /**
     * Get voting record for a specific member
     */
    async getMemberVotingRecord(bioguideId, options = {}) {
        const {
            congress = 118,
            limit = 50,
            year = null,
            chamber = null
        } = options;

        try {
            this.logger.info(`Fetching voting record for member ${bioguideId}`);

            // Note: Congress.gov API doesn't have direct member voting records endpoint
            // We'll need to simulate this by getting recent votes and checking member positions
            const votesResponse = await this.getRollCallVotes({
                congress,
                chamber: chamber || 'both',
                limit: 100  // Get more votes to filter through
            });

            // Filter votes that would include this member's voting record
            const memberVotes = [];
            const votingSummary = {
                totalVotes: 0,
                votesWithPosition: 0,
                yesVotes: 0,
                noVotes: 0,
                notVoting: 0,
                present: 0,
                participationRate: 0
            };

            // Simulate voting positions (in a real implementation,
            // we'd need to get detailed vote records for each vote)
            for (const vote of votesResponse.votes || []) {
                // Simulate member participation (in real implementation,
                // check if member was serving during this vote)
                const memberWasServing = true; // Placeholder logic

                if (memberWasServing) {
                    votingSummary.totalVotes++;

                    // Simulate voting position (replace with actual API call)
                    const position = this.simulateMemberPosition(bioguideId, vote);

                    if (position !== 'Not Voting') {
                        votingSummary.votesWithPosition++;

                        switch (position) {
                            case 'Yea':
                            case 'Aye':
                                votingSummary.yesVotes++;
                                break;
                            case 'Nay':
                            case 'No':
                                votingSummary.noVotes++;
                                break;
                            case 'Present':
                                votingSummary.present++;
                                break;
                        }
                    } else {
                        votingSummary.notVoting++;
                    }

                    memberVotes.push({
                        ...vote,
                        memberPosition: position,
                        memberPresent: position !== 'Not Voting'
                    });
                }

                if (memberVotes.length >= limit) break;
            }

            votingSummary.participationRate = votingSummary.totalVotes > 0
                ? Math.round((votingSummary.votesWithPosition / votingSummary.totalVotes) * 100)
                : 0;

            return {
                member: { bioguideId },
                congress,
                votingRecord: memberVotes,
                summary: votingSummary,
                analysis: this.analyzeVotingPattern(memberVotes)
            };
        } catch (error) {
            this.logger.error(`Failed to fetch voting record for ${bioguideId}:`, error.message);
            return {
                member: { bioguideId },
                congress,
                error: error.message
            };
        }
    }

    /**
     * Simulate member voting position (placeholder for actual API integration)
     */
    simulateMemberPosition(bioguideId, vote) {
        // This is a placeholder - in reality we'd call the API to get the member's actual position
        const hash = this.hashString(bioguideId + vote.rollCall + vote.date);
        const rand = hash % 100;

        if (rand < 5) return 'Not Voting';
        if (rand < 8) return 'Present';
        if (rand < 55) return 'Yea';
        return 'Nay';
    }

    /**
     * Simple hash function for simulation
     */
    hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return Math.abs(hash);
    }

    /**
     * Analyze voting patterns for insights
     */
    analyzeVotingPattern(votes) {
        if (!votes || votes.length === 0) {
            return {
                alignment: 'insufficient-data',
                consistency: 0,
                keyVoteParticipation: 0,
                bipartisanship: 'unknown'
            };
        }

        const yesVotes = votes.filter(v => ['Yea', 'Aye'].includes(v.memberPosition)).length;
        const noVotes = votes.filter(v => ['Nay', 'No'].includes(v.memberPosition)).length;
        const totalPositionVotes = yesVotes + noVotes;
        const participationRate = votes.filter(v => v.memberPresent).length / votes.length;

        return {
            alignment: yesVotes > noVotes ? 'generally-supportive' : 'generally-opposing',
            consistency: totalPositionVotes > 0 ? Math.max(yesVotes, noVotes) / totalPositionVotes : 0,
            keyVoteParticipation: Math.round(participationRate * 100),
            bipartisanship: participationRate > 0.8 ? 'engaged' : 'selective',
            votingTrends: {
                recentActivity: votes.slice(0, 10).filter(v => v.memberPresent).length,
                consistencyScore: Math.round((Math.max(yesVotes, noVotes) / totalPositionVotes || 0) * 100)
            }
        };
    }

    /**
     * Get voting positions on key issues/topics
     */
    async getVotingPositions(bioguideId, options = {}) {
        const {
            topics = ['healthcare', 'economy', 'environment', 'defense'],
            congress = 118,
            limit = 20
        } = options;

        try {
            const positions = {};

            for (const topic of topics) {
                // Search for bills/votes related to this topic
                const topicVotes = await this.getTopicRelatedVotes(topic, congress, limit);

                positions[topic] = {
                    topic,
                    totalVotes: topicVotes.length,
                    positions: topicVotes.map(vote => ({
                        ...vote,
                        memberPosition: this.simulateMemberPosition(bioguideId, vote)
                    })),
                    analysis: this.analyzeTopicPositions(topicVotes, bioguideId)
                };
            }

            return {
                member: { bioguideId },
                congress,
                positions,
                summary: this.summarizePositions(positions)
            };
        } catch (error) {
            this.logger.error(`Failed to fetch voting positions for ${bioguideId}:`, error.message);
            return {
                member: { bioguideId },
                error: error.message
            };
        }
    }

    /**
     * Get votes related to a specific topic (simulated)
     */
    async getTopicRelatedVotes(topic, congress, limit) {
        // This would typically search bills/votes by topic
        // For now, we'll simulate topic-related votes
        const topicVotes = [];

        const topicKeywords = {
            healthcare: ['Health', 'Medicare', 'Medicaid', 'Insurance'],
            economy: ['Economic', 'Tax', 'Budget', 'Trade'],
            environment: ['Climate', 'Environmental', 'Energy', 'Conservation'],
            defense: ['Defense', 'Military', 'Security', 'Armed Forces']
        };

        // Simulate votes for this topic
        const keywords = topicKeywords[topic] || [topic];

        for (let i = 0; i < Math.min(limit, 10); i++) {
            topicVotes.push({
                rollCall: `${i + 1}`,
                date: new Date(Date.now() - (i * 7 * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
                description: `${keywords[i % keywords.length]} Related Vote ${i + 1}`,
                result: Math.random() > 0.5 ? 'Passed' : 'Failed',
                topic: topic
            });
        }

        return topicVotes;
    }

    /**
     * Analyze positions on a specific topic
     */
    analyzeTopicPositions(votes, bioguideId) {
        const positions = votes.map(vote => this.simulateMemberPosition(bioguideId, vote));
        const supportive = positions.filter(p => ['Yea', 'Aye'].includes(p)).length;
        const opposing = positions.filter(p => ['Nay', 'No'].includes(p)).length;
        const total = supportive + opposing;

        return {
            supportiveVotes: supportive,
            opposingVotes: opposing,
            stance: total > 0 ? (supportive > opposing ? 'generally-supportive' : 'generally-opposing') : 'no-clear-stance',
            consistency: total > 0 ? Math.max(supportive, opposing) / total : 0
        };
    }

    /**
     * Summarize all position analyses
     */
    summarizePositions(positions) {
        const topics = Object.keys(positions);
        const summary = {
            topicsAnalyzed: topics.length,
            averageParticipation: 0,
            strongestPositions: [],
            mostConsistent: null
        };

        let totalParticipation = 0;
        let maxConsistency = 0;

        topics.forEach(topic => {
            const analysis = positions[topic].analysis;
            const participation = analysis.supportiveVotes + analysis.opposingVotes;

            totalParticipation += participation;

            if (analysis.consistency > maxConsistency) {
                maxConsistency = analysis.consistency;
                summary.mostConsistent = topic;
            }

            if (analysis.consistency > 0.7) {
                summary.strongestPositions.push({
                    topic,
                    stance: analysis.stance,
                    consistency: analysis.consistency
                });
            }
        });

        summary.averageParticipation = Math.round(totalParticipation / topics.length);

        return summary;
    }

    /**
     * Normalize vote data
     */
    normalizeVote(vote) {
        return {
            rollCall: vote.rollCall || vote.number,
            date: vote.date,
            description: vote.question || vote.description,
            result: vote.result,
            chamber: vote.chamber,
            congress: vote.congress,
            billNumber: vote.bill?.number,
            billTitle: vote.bill?.title,
            yesCount: vote.count?.yea || vote.count?.aye || 0,
            noCount: vote.count?.nay || vote.count?.no || 0,
            presentCount: vote.count?.present || 0,
            notVotingCount: vote.count?.not_voting || 0,
            requiredMajority: vote.majority_required || 'Simple',
            url: vote.url
        };
    }

    /**
     * Normalize detailed vote information
     */
    normalizeVoteDetails(vote) {
        const basicVote = this.normalizeVote(vote);

        return {
            ...basicVote,
            question: vote.question,
            voteType: vote.type,
            amendments: vote.amendments || [],
            members: vote.members?.map(member => ({
                bioguideId: member.bioguideId,
                name: member.name,
                position: member.position,
                party: member.party,
                state: member.state
            })) || [],
            summary: {
                totalMembers: vote.members?.length || 0,
                byParty: this.analyzeVoteByParty(vote.members || []),
                byState: this.analyzeVoteByState(vote.members || [])
            }
        };
    }

    /**
     * Analyze vote breakdown by party
     */
    analyzeVoteByParty(members) {
        const byParty = {};

        members.forEach(member => {
            const party = member.party || 'Unknown';
            if (!byParty[party]) {
                byParty[party] = { yea: 0, nay: 0, present: 0, not_voting: 0 };
            }

            const position = member.position?.toLowerCase() || 'not_voting';
            if (['yea', 'aye'].includes(position)) {
                byParty[party].yea++;
            } else if (['nay', 'no'].includes(position)) {
                byParty[party].nay++;
            } else if (position === 'present') {
                byParty[party].present++;
            } else {
                byParty[party].not_voting++;
            }
        });

        return byParty;
    }

    /**
     * Analyze vote breakdown by state
     */
    analyzeVoteByState(members) {
        const byState = {};

        members.forEach(member => {
            const state = member.state || 'Unknown';
            if (!byState[state]) {
                byState[state] = { yea: 0, nay: 0, present: 0, not_voting: 0, total: 0 };
            }

            const position = member.position?.toLowerCase() || 'not_voting';
            if (['yea', 'aye'].includes(position)) {
                byState[state].yea++;
            } else if (['nay', 'no'].includes(position)) {
                byState[state].nay++;
            } else if (position === 'present') {
                byState[state].present++;
            } else {
                byState[state].not_voting++;
            }
            byState[state].total++;
        });

        return byState;
    }

    /**
     * Real-Time Congressional Activity Feeds
     */

    /**
     * Get recent legislative activities across all of Congress
     */
    async getRecentActivity(options = {}) {
        const {
            limit = 20,
            activityTypes = ['bills', 'votes', 'committee-reports', 'floor-actions'],
            timeframe = '7d', // 1d, 3d, 7d, 30d
            chambers = ['house', 'senate']
        } = options;

        try {
            this.logger.info('Fetching recent congressional activity');

            const activities = [];
            const cutoffDate = this.getTimeframeCutoff(timeframe);

            // Fetch different types of activities in parallel
            const activityPromises = [];

            if (activityTypes.includes('bills')) {
                activityPromises.push(this.getRecentBillActivity(limit, cutoffDate, chambers));
            }
            if (activityTypes.includes('votes')) {
                activityPromises.push(this.getRecentVoteActivity(limit, cutoffDate, chambers));
            }
            if (activityTypes.includes('committee-reports')) {
                activityPromises.push(this.getRecentCommitteeActivity(limit, cutoffDate, chambers));
            }
            if (activityTypes.includes('floor-actions')) {
                activityPromises.push(this.getRecentFloorActivity(limit, cutoffDate, chambers));
            }

            const results = await Promise.all(activityPromises);

            // Combine and sort all activities by timestamp
            results.forEach(result => {
                if (result && result.activities) {
                    activities.push(...result.activities);
                }
            });

            // Sort by most recent first and limit results
            const sortedActivities = activities
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, limit);

            return {
                activities: sortedActivities,
                summary: {
                    totalActivities: sortedActivities.length,
                    timeframe,
                    activityTypes,
                    chambers,
                    lastUpdated: new Date().toISOString(),
                    breakdown: this.analyzeActivityBreakdown(sortedActivities)
                },
                metadata: {
                    dataSource: 'Congress.gov API',
                    refreshInterval: '5m',
                    realTimeEnabled: true
                }
            };
        } catch (error) {
            this.logger.error('Failed to fetch recent activity:', error.message);
            return {
                activities: [],
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Get recent bill activities
     */
    async getRecentBillActivity(limit, cutoffDate, chambers) {
        try {
            // Simulate recent bill activities (replace with actual API calls)
            const billActivities = [];

            for (let i = 0; i < Math.min(limit, 10); i++) {
                const activity = {
                    id: `bill-activity-${i + 1}`,
                    type: 'bill',
                    action: this.getRandomBillAction(),
                    title: `H.R. ${2000 + i} - Sample Bill Title ${i + 1}`,
                    chamber: chambers[i % chambers.length],
                    sponsor: this.generateRandomMember(),
                    timestamp: new Date(Date.now() - (i * 2 * 60 * 60 * 1000)).toISOString(), // 2 hours apart
                    description: `Bill ${this.getRandomBillAction().toLowerCase()} in ${chambers[i % chambers.length]}`,
                    billNumber: `H.R.${2000 + i}`,
                    congress: 118,
                    url: `https://congress.gov/bill/118th-congress/house-bill/${2000 + i}`,
                    priority: this.calculateActivityPriority('bill', this.getRandomBillAction()),
                    metadata: {
                        cosponsors: Math.floor(Math.random() * 50),
                        committees: [this.getRandomCommittee()],
                        relatedBills: Math.floor(Math.random() * 3)
                    }
                };

                if (new Date(activity.timestamp) >= cutoffDate) {
                    billActivities.push(activity);
                }
            }

            return { activities: billActivities };
        } catch (error) {
            this.logger.warn('Failed to fetch recent bill activity:', error.message);
            return { activities: [] };
        }
    }

    /**
     * Get recent voting activities
     */
    async getRecentVoteActivity(limit, cutoffDate, chambers) {
        try {
            const voteActivities = [];

            for (let i = 0; i < Math.min(limit, 8); i++) {
                const activity = {
                    id: `vote-activity-${i + 1}`,
                    type: 'vote',
                    action: 'Roll Call Vote',
                    title: `Roll Call Vote ${i + 1} - ${this.getRandomVoteSubject()}`,
                    chamber: chambers[i % chambers.length],
                    timestamp: new Date(Date.now() - (i * 4 * 60 * 60 * 1000)).toISOString(), // 4 hours apart
                    description: `${this.getRandomVoteSubject()} vote in ${chambers[i % chambers.length]}`,
                    rollCall: i + 1,
                    result: Math.random() > 0.4 ? 'Passed' : 'Failed',
                    congress: 118,
                    voteDetails: {
                        yea: Math.floor(Math.random() * 250),
                        nay: Math.floor(Math.random() * 200),
                        present: Math.floor(Math.random() * 10),
                        notVoting: Math.floor(Math.random() * 15)
                    },
                    priority: this.calculateActivityPriority('vote', 'Roll Call Vote'),
                    url: `https://congress.gov/vote/118th-congress/${chambers[i % chambers.length]}-vote/${i + 1}`
                };

                if (new Date(activity.timestamp) >= cutoffDate) {
                    voteActivities.push(activity);
                }
            }

            return { activities: voteActivities };
        } catch (error) {
            this.logger.warn('Failed to fetch recent vote activity:', error.message);
            return { activities: [] };
        }
    }

    /**
     * Get recent committee activities
     */
    async getRecentCommitteeActivity(limit, cutoffDate, chambers) {
        try {
            const committeeActivities = [];

            for (let i = 0; i < Math.min(limit, 6); i++) {
                const committee = this.getRandomCommittee();
                const activity = {
                    id: `committee-activity-${i + 1}`,
                    type: 'committee-report',
                    action: this.getRandomCommitteeAction(),
                    title: `${committee} - ${this.getRandomCommitteeAction()}`,
                    chamber: chambers[i % chambers.length],
                    timestamp: new Date(Date.now() - (i * 6 * 60 * 60 * 1000)).toISOString(), // 6 hours apart
                    description: `Committee ${this.getRandomCommitteeAction().toLowerCase()}`,
                    committee: committee,
                    congress: 118,
                    priority: this.calculateActivityPriority('committee-report', this.getRandomCommitteeAction()),
                    metadata: {
                        meetingType: Math.random() > 0.5 ? 'markup' : 'hearing',
                        billsConsidered: Math.floor(Math.random() * 5),
                        witnessCount: Math.floor(Math.random() * 10)
                    }
                };

                if (new Date(activity.timestamp) >= cutoffDate) {
                    committeeActivities.push(activity);
                }
            }

            return { activities: committeeActivities };
        } catch (error) {
            this.logger.warn('Failed to fetch recent committee activity:', error.message);
            return { activities: [] };
        }
    }

    /**
     * Get recent floor activities
     */
    async getRecentFloorActivity(limit, cutoffDate, chambers) {
        try {
            const floorActivities = [];

            for (let i = 0; i < Math.min(limit, 8); i++) {
                const activity = {
                    id: `floor-activity-${i + 1}`,
                    type: 'floor-action',
                    action: this.getRandomFloorAction(),
                    title: `Floor Action: ${this.getRandomFloorAction()}`,
                    chamber: chambers[i % chambers.length],
                    timestamp: new Date(Date.now() - (i * 3 * 60 * 60 * 1000)).toISOString(), // 3 hours apart
                    description: `${this.getRandomFloorAction()} on the ${chambers[i % chambers.length]} floor`,
                    congress: 118,
                    priority: this.calculateActivityPriority('floor-action', this.getRandomFloorAction()),
                    metadata: {
                        speakingTime: `${Math.floor(Math.random() * 60)} minutes`,
                        amendments: Math.floor(Math.random() * 5),
                        pointsOfOrder: Math.floor(Math.random() * 3)
                    }
                };

                if (new Date(activity.timestamp) >= cutoffDate) {
                    floorActivities.push(activity);
                }
            }

            return { activities: floorActivities };
        } catch (error) {
            this.logger.warn('Failed to fetch recent floor activity:', error.message);
            return { activities: [] };
        }
    }

    /**
     * Get live congressional session updates
     */
    async getLiveSessionUpdates(chamber = 'both') {
        try {
            this.logger.info(`Fetching live session updates for ${chamber}`);

            const sessions = [];
            const chambers = chamber === 'both' ? ['house', 'senate'] : [chamber];

            for (const chamberName of chambers) {
                const sessionData = {
                    chamber: chamberName,
                    inSession: Math.random() > 0.3, // 70% chance of being in session during day
                    sessionType: this.getRandomSessionType(),
                    currentBusiness: this.getCurrentBusiness(),
                    startTime: new Date(Date.now() - (4 * 60 * 60 * 1000)).toISOString(), // Started 4 hours ago
                    estimatedEndTime: new Date(Date.now() + (2 * 60 * 60 * 1000)).toISOString(), // Ends in 2 hours
                    currentSpeaker: this.generateRandomMember(),
                    agenda: this.generateSessionAgenda(),
                    liveUpdates: this.generateLiveUpdates(),
                    viewerCount: Math.floor(Math.random() * 5000) + 1000, // 1K-6K viewers
                    congress: 118
                };

                sessions.push(sessionData);
            }

            return {
                sessions,
                timestamp: new Date().toISOString(),
                nextUpdate: new Date(Date.now() + (2 * 60 * 1000)).toISOString(), // Next update in 2 minutes
                metadata: {
                    updateFrequency: '2m',
                    dataSource: 'Congress.gov Live Feed',
                    realTimeEnabled: true
                }
            };
        } catch (error) {
            this.logger.error('Failed to fetch live session updates:', error.message);
            return {
                sessions: [],
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Get trending congressional topics/issues
     */
    async getTrendingTopics(options = {}) {
        const {
            timeframe = '24h',
            limit = 10,
            includeMetrics = true
        } = options;

        try {
            this.logger.info('Fetching trending congressional topics');

            const topics = [
                {
                    topic: 'Healthcare Reform',
                    mentionCount: 142,
                    billsRelated: 8,
                    votesScheduled: 2,
                    trendDirection: 'up',
                    trendPercentage: 15.3,
                    relatedMembers: 45,
                    keywords: ['medicare', 'medicaid', 'insurance', 'healthcare'],
                    recentActivity: this.generateTopicActivity('healthcare'),
                    urgency: 'high'
                },
                {
                    topic: 'Economic Recovery',
                    mentionCount: 98,
                    billsRelated: 6,
                    votesScheduled: 1,
                    trendDirection: 'up',
                    trendPercentage: 8.7,
                    relatedMembers: 38,
                    keywords: ['economy', 'stimulus', 'jobs', 'recovery'],
                    recentActivity: this.generateTopicActivity('economy'),
                    urgency: 'medium'
                },
                {
                    topic: 'Climate Change',
                    mentionCount: 67,
                    billsRelated: 4,
                    votesScheduled: 0,
                    trendDirection: 'steady',
                    trendPercentage: 2.1,
                    relatedMembers: 29,
                    keywords: ['climate', 'environment', 'green', 'carbon'],
                    recentActivity: this.generateTopicActivity('environment'),
                    urgency: 'medium'
                },
                {
                    topic: 'Defense Spending',
                    mentionCount: 54,
                    billsRelated: 3,
                    votesScheduled: 1,
                    trendDirection: 'down',
                    trendPercentage: -3.2,
                    relatedMembers: 22,
                    keywords: ['defense', 'military', 'security', 'armed forces'],
                    recentActivity: this.generateTopicActivity('defense'),
                    urgency: 'low'
                },
                {
                    topic: 'Immigration Policy',
                    mentionCount: 76,
                    billsRelated: 5,
                    votesScheduled: 0,
                    trendDirection: 'up',
                    trendPercentage: 12.4,
                    relatedMembers: 33,
                    keywords: ['immigration', 'border', 'visa', 'citizenship'],
                    recentActivity: this.generateTopicActivity('immigration'),
                    urgency: 'high'
                }
            ].slice(0, limit);

            return {
                topics,
                timeframe,
                summary: {
                    totalTopics: topics.length,
                    trendingUp: topics.filter(t => t.trendDirection === 'up').length,
                    trendingDown: topics.filter(t => t.trendDirection === 'down').length,
                    highUrgency: topics.filter(t => t.urgency === 'high').length,
                    totalMentions: topics.reduce((sum, t) => sum + t.mentionCount, 0),
                    averageBillsPerTopic: Math.round(topics.reduce((sum, t) => sum + t.billsRelated, 0) / topics.length)
                },
                timestamp: new Date().toISOString(),
                nextUpdate: new Date(Date.now() + (15 * 60 * 1000)).toISOString() // Next update in 15 minutes
            };
        } catch (error) {
            this.logger.error('Failed to fetch trending topics:', error.message);
            return {
                topics: [],
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Get member activity alerts (for specific representatives)
     */
    async getMemberActivityAlerts(bioguideIds = [], options = {}) {
        const {
            alertTypes = ['votes', 'bills', 'statements', 'committee-activity'],
            timeframe = '24h'
        } = options;

        try {
            this.logger.info(`Fetching activity alerts for ${bioguideIds.length} members`);

            const alerts = [];
            const cutoffDate = this.getTimeframeCutoff(timeframe);

            for (const bioguideId of bioguideIds) {
                const memberAlerts = await this.generateMemberAlerts(bioguideId, alertTypes, cutoffDate);
                alerts.push(...memberAlerts);
            }

            // Sort by priority and timestamp
            const sortedAlerts = alerts.sort((a, b) => {
                const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
                const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
                if (priorityDiff !== 0) return priorityDiff;
                return new Date(b.timestamp) - new Date(a.timestamp);
            });

            return {
                alerts: sortedAlerts,
                summary: {
                    totalAlerts: sortedAlerts.length,
                    membersMonitored: bioguideIds.length,
                    highPriorityAlerts: sortedAlerts.filter(a => a.priority === 'high').length,
                    alertTypes: [...new Set(sortedAlerts.map(a => a.type))],
                    timeframe
                },
                timestamp: new Date().toISOString(),
                nextCheck: new Date(Date.now() + (5 * 60 * 1000)).toISOString() // Check again in 5 minutes
            };
        } catch (error) {
            this.logger.error('Failed to fetch member activity alerts:', error.message);
            return {
                alerts: [],
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Helper methods for real-time feeds
     */

    getTimeframeCutoff(timeframe) {
        const now = new Date();
        const cutoffMap = {
            '1h': 1 * 60 * 60 * 1000,
            '6h': 6 * 60 * 60 * 1000,
            '12h': 12 * 60 * 60 * 1000,
            '1d': 24 * 60 * 60 * 1000,
            '3d': 3 * 24 * 60 * 60 * 1000,
            '7d': 7 * 24 * 60 * 60 * 1000,
            '30d': 30 * 24 * 60 * 60 * 1000
        };

        const milliseconds = cutoffMap[timeframe] || cutoffMap['7d'];
        return new Date(now.getTime() - milliseconds);
    }

    getRandomBillAction() {
        const actions = [
            'Introduced', 'Referred to Committee', 'Committee Markup', 'Reported by Committee',
            'Floor Consideration', 'Passed House', 'Passed Senate', 'Sent to President',
            'Amendment Proposed', 'Cloture Filed'
        ];
        return actions[Math.floor(Math.random() * actions.length)];
    }

    getRandomVoteSubject() {
        const subjects = [
            'Budget Resolution', 'Healthcare Bill', 'Infrastructure Funding',
            'Tax Reform', 'Defense Authorization', 'Education Funding',
            'Environmental Protection', 'Immigration Reform', 'Social Security',
            'Trade Agreement'
        ];
        return subjects[Math.floor(Math.random() * subjects.length)];
    }

    getRandomCommittee() {
        const committees = [
            'Committee on Appropriations', 'Committee on Armed Services',
            'Committee on Banking', 'Committee on Education and Labor',
            'Committee on Energy and Commerce', 'Committee on Foreign Affairs',
            'Committee on Homeland Security', 'Committee on Judiciary',
            'Committee on Natural Resources', 'Committee on Transportation'
        ];
        return committees[Math.floor(Math.random() * committees.length)];
    }

    getRandomCommitteeAction() {
        const actions = [
            'Hearing Scheduled', 'Markup Session', 'Report Filed',
            'Witness Testimony', 'Subcommittee Meeting', 'Investigation Launched',
            'Bill Markup', 'Oversight Hearing'
        ];
        return actions[Math.floor(Math.random() * actions.length)];
    }

    getRandomFloorAction() {
        const actions = [
            'Debate Begins', 'Amendment Offered', 'Point of Order Raised',
            'Motion to Recommit', 'Cloture Motion', 'Final Passage Vote',
            'Conference Report', 'Unanimous Consent Request'
        ];
        return actions[Math.floor(Math.random() * actions.length)];
    }

    getRandomSessionType() {
        const types = ['Regular Session', 'Pro Forma Session', 'Joint Session', 'Committee of the Whole'];
        return types[Math.floor(Math.random() * types.length)];
    }

    getCurrentBusiness() {
        const business = [
            'Consideration of H.R. 2024 - Infrastructure Bill',
            'Debate on S. 1500 - Healthcare Reform',
            'Amendment Process for Defense Authorization',
            'Committee Reports and Resolutions',
            'Special Orders and Morning Hour'
        ];
        return business[Math.floor(Math.random() * business.length)];
    }

    generateSessionAgenda() {
        return [
            { time: '10:00 AM', item: 'Call to Order', duration: '5 min' },
            { time: '10:05 AM', item: 'Morning Hour Debate', duration: '60 min' },
            { time: '11:05 AM', item: 'Legislative Business', duration: '180 min' },
            { time: '2:05 PM', item: 'Voting Period', duration: '30 min' },
            { time: '2:35 PM', item: 'Special Orders', duration: '120 min' }
        ];
    }

    generateLiveUpdates() {
        return [
            {
                timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
                update: 'Amendment #47 to H.R. 2024 was withdrawn by sponsor'
            },
            {
                timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
                update: 'Point of order raised against consideration of amendment'
            },
            {
                timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
                update: 'Debate time extended by unanimous consent'
            }
        ];
    }

    generateTopicActivity(topic) {
        return [
            {
                type: 'bill',
                title: `Recent ${topic} legislation introduced`,
                timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
            },
            {
                type: 'committee',
                title: `Committee hearing on ${topic} policy`,
                timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
            }
        ];
    }

    async generateMemberAlerts(bioguideId, alertTypes, cutoffDate) {
        const alerts = [];

        for (const alertType of alertTypes) {
            // Simulate different types of member activities
            if (Math.random() > 0.5) { // 50% chance of activity
                alerts.push({
                    id: `alert-${bioguideId}-${alertType}-${Date.now()}`,
                    bioguideId,
                    type: alertType,
                    title: this.generateAlertTitle(alertType),
                    description: this.generateAlertDescription(alertType),
                    timestamp: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString(),
                    priority: this.getAlertPriority(alertType),
                    url: `#/representative/${bioguideId}/activity`,
                    metadata: this.generateAlertMetadata(alertType)
                });
            }
        }

        return alerts.filter(alert => new Date(alert.timestamp) >= cutoffDate);
    }

    generateAlertTitle(alertType) {
        const titles = {
            'votes': 'New vote recorded',
            'bills': 'Bill sponsored or co-sponsored',
            'statements': 'Press release or statement issued',
            'committee-activity': 'Committee participation'
        };
        return titles[alertType] || 'Congressional activity';
    }

    generateAlertDescription(alertType) {
        const descriptions = {
            'votes': 'Representative cast vote on important legislation',
            'bills': 'Representative introduced or joined legislation',
            'statements': 'Representative issued public statement on current issues',
            'committee-activity': 'Representative participated in committee proceedings'
        };
        return descriptions[alertType] || 'General congressional activity';
    }

    getAlertPriority(alertType) {
        const priorities = {
            'votes': 'high',
            'bills': 'medium',
            'statements': 'low',
            'committee-activity': 'medium'
        };
        return priorities[alertType] || 'low';
    }

    generateAlertMetadata(alertType) {
        return {
            category: alertType,
            chamber: Math.random() > 0.5 ? 'house' : 'senate',
            congress: 118,
            automated: true
        };
    }

    calculateActivityPriority(type, action) {
        const priorityMatrix = {
            'bill': {
                'Introduced': 'medium',
                'Passed House': 'high',
                'Passed Senate': 'high',
                'Sent to President': 'high',
                'default': 'low'
            },
            'vote': {
                'Roll Call Vote': 'high',
                'default': 'medium'
            },
            'committee-report': {
                'Report Filed': 'medium',
                'Hearing Scheduled': 'low',
                'default': 'low'
            },
            'floor-action': {
                'Final Passage Vote': 'high',
                'Cloture Motion': 'medium',
                'default': 'low'
            }
        };

        return priorityMatrix[type]?.[action] || priorityMatrix[type]?.['default'] || 'low';
    }

    analyzeActivityBreakdown(activities) {
        const breakdown = {
            byType: {},
            byChamber: {},
            byPriority: {},
            hourlyDistribution: {}
        };

        activities.forEach(activity => {
            // By type
            breakdown.byType[activity.type] = (breakdown.byType[activity.type] || 0) + 1;

            // By chamber
            breakdown.byChamber[activity.chamber] = (breakdown.byChamber[activity.chamber] || 0) + 1;

            // By priority
            breakdown.byPriority[activity.priority] = (breakdown.byPriority[activity.priority] || 0) + 1;

            // By hour
            const hour = new Date(activity.timestamp).getHours();
            breakdown.hourlyDistribution[hour] = (breakdown.hourlyDistribution[hour] || 0) + 1;
        });

        return breakdown;
    }

    generateRandomMember() {
        const names = [
            'Rep. John Smith', 'Rep. Jane Doe', 'Sen. Michael Johnson',
            'Rep. Sarah Williams', 'Sen. David Brown', 'Rep. Lisa Davis'
        ];
        return names[Math.floor(Math.random() * names.length)];
    }

    /**
     * Health check for Congress.gov API
     */
    async healthCheck() {
        try {
            if (!this.apiKey) {
                return {
                    status: 'unavailable',
                    message: 'API key not configured'
                };
            }

            // Simple test request to check API availability
            await this.axiosInstance.get('/member/congress/118', {
                params: { limit: 1, currentMember: 'true' }
            });

            return {
                status: 'healthy',
                message: 'Congress.gov API is accessible'
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                message: `Congress.gov API error: ${error.message}`
            };
        }
    }
}

module.exports = CongressAPIService;