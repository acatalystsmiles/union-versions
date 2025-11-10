import fetch from 'node-fetch';

class ProPublicaService {
    constructor() {
        this.apiKey = process.env.PROPUBLICA_API_KEY;
        this.baseUrl = 'https://api.propublica.org/congress/v1';
        this.headers = {
            'X-API-Key': this.apiKey,
            'Content-Type': 'application/json'
        };
        
        // Current Congress (118th Congress, 2023-2025)
        this.currentCongress = 118;
    }

    /**
     * Check if ProPublica API is configured
     */
    isConfigured() {
        return this.apiKey && this.apiKey !== 'your_propublica_api_key_here';
    }

    /**
     * Make authenticated request to ProPublica API
     */
    async makeRequest(endpoint) {
        if (!this.isConfigured()) {
            throw new Error('ProPublica API key not configured');
        }

        const url = `${this.baseUrl}${endpoint}`;
        console.log(`🌐 ProPublica API Request: ${url}`);

        try {
            const response = await fetch(url, {
                headers: this.headers,
                timeout: 10000 // 10 second timeout
            });

            if (!response.ok) {
                throw new Error(`ProPublica API error: ${response.status} ${response.statusText}`);
            }

            // Get response text and sanitize Unicode before parsing JSON
            const responseText = await response.text();
            const sanitizedText = responseText.replace(/[\ud800-\udfff]/g, '?'); // Replace unpaired surrogates
            const data = JSON.parse(sanitizedText);
            
            if (data.status !== 'OK') {
                throw new Error(`ProPublica API error: ${data.status}`);
            }

            return data.results;
        } catch (error) {
            console.error('ProPublica API request failed:', error.message);
            throw error;
        }
    }

    /**
     * Get all House and Senate members for current Congress
     */
    async getAllMembers() {
        console.log('📋 Fetching all congressional members...');
        
        try {
            // Get both House and Senate members
            const [houseMembers, senateMembers] = await Promise.all([
                this.getHouseMembers(),
                this.getSenateMembers()
            ]);

            const allMembers = [...houseMembers, ...senateMembers];
            console.log(`✅ Retrieved ${allMembers.length} total members (${houseMembers.length} House, ${senateMembers.length} Senate)`);
            
            return allMembers;
        } catch (error) {
            console.error('Failed to fetch congressional members:', error.message);
            throw error;
        }
    }

    /**
     * Get House members
     */
    async getHouseMembers() {
        const endpoint = `/${this.currentCongress}/house/members.json`;
        const results = await this.makeRequest(endpoint);
        return this.transformMembers(results[0].members, 'house');
    }

    /**
     * Get Senate members
     */
    async getSenateMembers() {
        const endpoint = `/${this.currentCongress}/senate/members.json`;
        const results = await this.makeRequest(endpoint);
        return this.transformMembers(results[0].members, 'senate');
    }

    /**
     * Get specific member details
     */
    async getMemberDetails(memberId) {
        const endpoint = `/members/${memberId}.json`;
        const results = await this.makeRequest(endpoint);
        return this.transformMemberDetails(results[0]);
    }

    /**
     * Search members by name or state
     */
    async searchMembers(query) {
        // ProPublica doesn't have a direct search endpoint, so we'll search locally after fetching
        const allMembers = await this.getAllMembers();
        
        const searchQuery = query.toLowerCase();
        return allMembers.filter(member => 
            member.name.toLowerCase().includes(searchQuery) ||
            member.state.toLowerCase().includes(searchQuery) ||
            (member.party && member.party.toLowerCase().includes(searchQuery))
        );
    }

    /**
     * Transform ProPublica member data to our format
     */
    transformMembers(members, chamber) {
        return members.map(member => this.transformMember(member, chamber));
    }

    /**
     * Transform individual member data
     */
    transformMember(member, chamber) {
        return {
            id: member.id,
            propublica_id: member.id,
            name: `${member.first_name} ${member.last_name}`,
            first_name: member.first_name,
            middle_name: member.middle_name || null,
            last_name: member.last_name,
            suffix: member.suffix || null,
            party: this.normalizeParty(member.party),
            state: member.state,
            district: chamber === 'house' ? member.district : null,
            chamber: chamber,
            title: member.title,
            short_title: member.short_title,
            date_of_birth: member.date_of_birth,
            gender: member.gender,
            url: member.url,
            rss_url: member.rss_url,
            contact_form: member.contact_form,
            in_office: member.in_office,
            next_election: member.next_election,
            total_votes: member.total_votes,
            missed_votes: member.missed_votes,
            total_present: member.total_present,
            votes_with_party_pct: member.votes_with_party_pct,
            votes_against_party_pct: member.votes_against_party_pct,
            office: member.office,
            phone: member.phone,
            fax: member.fax,
            twitter_account: member.twitter_account,
            facebook_account: member.facebook_account,
            youtube_account: member.youtube_account,
            website: member.website,
            leadership_role: member.leadership_role,
            fec_candidate_id: member.fec_candidate_id,
            seniority: member.seniority,
            senate_class: chamber === 'senate' ? member.senate_class : null,
            state_rank: chamber === 'senate' ? member.state_rank : null,
            lis_id: member.lis_id,
            ocd_id: member.ocd_id,
            crp_id: member.crp_id,
            google_entity_id: member.google_entity_id,
            govtrack_id: member.govtrack_id,
            cspan_id: member.cspan_id,
            votesmart_id: member.votesmart_id,
            ballotpedia_id: member.ballotpedia_id,
            washington_post_id: member.washington_post_id,
            icpsr_id: member.icpsr_id,
            // Add positioning for 3D visualization (will be calculated based on party/state/chamber)
            position: this.calculateMemberPosition(member, chamber),
            // Additional metadata
            api_source: 'propublica',
            last_updated: new Date().toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
    }

    /**
     * Transform detailed member data
     */
    transformMemberDetails(member) {
        return {
            ...member,
            most_recent_vote: member.most_recent_vote,
            committee_membership: member.roles?.[0]?.committees || [],
            subcommittee_membership: member.roles?.[0]?.subcommittees || []
        };
    }

    /**
     * Normalize party names
     */
    normalizeParty(party) {
        const partyMap = {
            'D': 'Democratic',
            'R': 'Republican', 
            'I': 'Independent',
            'ID': 'Independent Democrat',
            'IR': 'Independent Republican'
        };
        
        return partyMap[party] || party;
    }

    /**
     * Calculate 3D position for member based on attributes
     */
    calculateMemberPosition(member, chamber) {
        // Create positioning based on party affiliation, chamber, and state
        let x = 0, y = 0, z = 0;
        
        // X-axis: Party affiliation
        switch (member.party) {
            case 'D':
                x = -0.8 + Math.random() * 0.4; // Democratic side (left)
                break;
            case 'R':
                x = 0.4 + Math.random() * 0.4;  // Republican side (right)
                break;
            case 'I':
                x = -0.2 + Math.random() * 0.4; // Center
                break;
            default:
                x = Math.random() * 1.6 - 0.8;
        }
        
        // Y-axis: Chamber (Senate higher, House lower)
        if (chamber === 'senate') {
            y = 0.3 + Math.random() * 0.4;
        } else {
            y = -0.3 + Math.random() * 0.4;
        }
        
        // Z-axis: Seniority/Random distribution
        z = (member.seniority || 0) * 0.02 + Math.random() * 0.6 - 0.3;
        
        return [x, y, z];
    }

    /**
     * Get recent votes for display
     */
    async getRecentVotes(limit = 20) {
        try {
            // Get recent House and Senate votes
            const [houseVotes, senateVotes] = await Promise.all([
                this.getRecentHouseVotes(limit / 2),
                this.getRecentSenateVotes(limit / 2)
            ]);

            return [...houseVotes, ...senateVotes]
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, limit);
        } catch (error) {
            console.error('Failed to fetch recent votes:', error.message);
            throw error;
        }
    }

    /**
     * Get recent House votes
     */
    async getRecentHouseVotes(limit = 10) {
        const endpoint = `/${this.currentCongress}/house/votes/recent.json`;
        const results = await this.makeRequest(endpoint);
        
        return results.votes.slice(0, limit).map(vote => ({
            chamber: 'house',
            congress: vote.congress,
            session: vote.session,
            roll_call: vote.roll_call,
            bill: vote.bill,
            question: vote.question,
            description: vote.description,
            date: vote.date,
            time: vote.time,
            result: vote.result,
            total_yes: vote.total.yes,
            total_no: vote.total.no,
            total_not_voting: vote.total.not_voting,
            total_present: vote.total.present
        }));
    }

    /**
     * Get recent Senate votes
     */
    async getRecentSenateVotes(limit = 10) {
        const endpoint = `/${this.currentCongress}/senate/votes/recent.json`;
        const results = await this.makeRequest(endpoint);
        
        return results.votes.slice(0, limit).map(vote => ({
            chamber: 'senate',
            congress: vote.congress,
            session: vote.session,
            roll_call: vote.roll_call,
            bill: vote.bill,
            question: vote.question,
            description: vote.description,
            date: vote.date,
            time: vote.time,
            result: vote.result,
            total_yes: vote.total.yes,
            total_no: vote.total.no,
            total_not_voting: vote.total.not_voting,
            total_present: vote.total.present
        }));
    }

    /**
     * Get bills by status or recent
     */
    async getRecentBills(type = 'introduced', limit = 20) {
        const endpoint = `/${this.currentCongress}/both/bills/${type}.json`;
        const results = await this.makeRequest(endpoint);
        
        return results[0].bills.slice(0, limit).map(bill => ({
            congress: bill.congress,
            bill_id: bill.bill_id,
            bill_type: bill.bill_type,
            number: bill.number,
            title: bill.title,
            short_title: bill.short_title,
            sponsor_title: bill.sponsor_title,
            sponsor_name: bill.sponsor_name,
            sponsor_id: bill.sponsor_id,
            sponsor_party: bill.sponsor_party,
            sponsor_state: bill.sponsor_state,
            introduced_date: bill.introduced_date,
            latest_major_action_date: bill.latest_major_action_date,
            latest_major_action: bill.latest_major_action,
            house_passage: bill.house_passage,
            senate_passage: bill.senate_passage,
            enacted: bill.enacted,
            vetoed: bill.vetoed,
            committees: bill.committees,
            primary_subject: bill.primary_subject,
            summary: bill.summary,
            summary_short: bill.summary_short
        }));
    }

    /**
     * Test API connectivity
     */
    async testConnection() {
        try {
            console.log('🧪 Testing ProPublica API connection...');
            
            if (!this.isConfigured()) {
                throw new Error('API key not configured');
            }

            // Try to fetch a small amount of data
            const endpoint = `/${this.currentCongress}/senate/members.json`;
            const results = await this.makeRequest(endpoint);
            
            const memberCount = results[0].members.length;
            console.log(`✅ ProPublica API connection successful - found ${memberCount} Senate members`);
            
            return {
                success: true,
                message: `Connected successfully - ${memberCount} Senate members available`,
                congress: this.currentCongress
            };
        } catch (error) {
            console.error('❌ ProPublica API connection failed:', error.message);
            
            return {
                success: false,
                message: error.message,
                congress: this.currentCongress
            };
        }
    }
}

export default new ProPublicaService();