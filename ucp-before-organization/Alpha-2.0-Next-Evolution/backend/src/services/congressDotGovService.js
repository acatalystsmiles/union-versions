import fetch from 'node-fetch';
import environmentManager from '../config/environment.js';

/**
 * Congress.gov API Service
 * Official Library of Congress API for congressional data
 * Replaces ProPublica Congress API (discontinued July 2024)
 */

class CongressDotGovService {
    constructor() {
        this.apiKey = process.env.CONGRESS_API_KEY;
        this.baseUrl = 'https://api.congress.gov/v3';
        this.headers = {
            'X-Api-Key': this.apiKey,
            'Content-Type': 'application/json'
        };
        
        // Current Congress (118th Congress, 2023-2025)
        this.currentCongress = 118;
        this.rateLimit = 5000; // 5,000 requests per hour
        this.maxResults = 250; // Maximum results per request
    }

    /**
     * Check if Congress.gov API is configured
     */
    isConfigured() {
        return this.apiKey && this.apiKey !== 'your_congress_api_key_here';
    }

    /**
     * Make authenticated request to Congress.gov API
     */
    async makeRequest(endpoint, params = {}) {
        if (!this.isConfigured()) {
            throw new Error('Congress.gov API key not configured. Get free key at: https://api.congress.gov/sign-up/');
        }

        const url = new URL(`${this.baseUrl}${endpoint}`);
        
        // Add default parameters
        const defaultParams = {
            api_key: this.apiKey,
            format: 'json',
            limit: params.limit || 20
        };

        Object.entries({ ...defaultParams, ...params }).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                url.searchParams.append(key, value);
            }
        });

        try {
            console.log(`🌐 Congress.gov API Request: ${endpoint}`);
            const response = await fetch(url.toString(), {
                headers: this.headers
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return data;

        } catch (error) {
            console.error(`Congress.gov API Error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get all members of Congress
     */
    async getAllMembers(congress = this.currentCongress, chamber = null, limit = 250) {
        try {
            // Correct endpoint format: /member/congress/{congress}
            const endpoint = `/member/congress/${congress}`;
            const params = { 
                limit,
                currentMember: true // Get current members only
            };

            const response = await this.makeRequest(endpoint, params);
            
            if (response.members) {
                let allMembers = response.members.map(member => ({
                    ...member,
                    congress: congress
                }));

                // Filter by chamber if specified
                if (chamber) {
                    const chamberFilter = chamber.toLowerCase() === 'house' ? 'House' : 'Senate';
                    allMembers = allMembers.filter(member => 
                        member.terms && member.terms.some(term => term.chamber === chamberFilter)
                    );
                }

                console.log(`✅ Retrieved ${allMembers.length} members from Congress.gov API`);
                return allMembers;
            } else {
                console.log('⚠️ No members found in API response');
                return [];
            }

        } catch (error) {
            console.error('Failed to fetch Congress members:', error);
            throw error;
        }
    }

    /**
     * Get specific member details
     */
    async getMemberDetails(bioguideId) {
        try {
            const endpoint = `/member/${bioguideId}`;
            const response = await this.makeRequest(endpoint);
            
            if (response.member) {
                return response.member;
            }
            
            throw new Error(`Member not found: ${bioguideId}`);
            
        } catch (error) {
            console.error(`Failed to fetch member details for ${bioguideId}:`, error);
            throw error;
        }
    }

    /**
     * Get member's voting record
     */
    async getMemberVotes(bioguideId, congress = this.currentCongress, limit = 100) {
        try {
            const endpoint = `/member/${bioguideId}/votes`;
            const response = await this.makeRequest(endpoint, { 
                congress, 
                limit 
            });
            
            return response.votes || [];
            
        } catch (error) {
            console.error(`Failed to fetch votes for member ${bioguideId}:`, error);
            throw error;
        }
    }

    /**
     * Get bills for current congress
     */
    async getBills(congress = this.currentCongress, billType = null, limit = 50) {
        try {
            const endpoint = `/bill/${congress}`;
            const params = { limit };
            
            if (billType) {
                params.type = billType;
            }
            
            const response = await this.makeRequest(endpoint, params);
            return response.bills || [];
            
        } catch (error) {
            console.error('Failed to fetch bills:', error);
            throw error;
        }
    }

    /**
     * Get specific bill details
     */
    async getBillDetails(congress, billType, billNumber) {
        try {
            const endpoint = `/bill/${congress}/${billType}/${billNumber}`;
            const response = await this.makeRequest(endpoint);
            
            return response.bill || null;
            
        } catch (error) {
            console.error(`Failed to fetch bill details: ${congress}/${billType}/${billNumber}`, error);
            throw error;
        }
    }

    /**
     * Get committees
     */
    async getCommittees(congress = this.currentCongress, chamber = null) {
        try {
            let endpoint = `/committee/${congress}`;
            if (chamber) {
                endpoint += `/${chamber}`;
            }
            
            const response = await this.makeRequest(endpoint, { limit: 100 });
            return response.committees || [];
            
        } catch (error) {
            console.error('Failed to fetch committees:', error);
            throw error;
        }
    }

    /**
     * Search Congress.gov data
     */
    async searchMembers(query, congress = this.currentCongress) {
        try {
            // Congress.gov doesn't have a direct search, so we'll filter members by name
            const allMembers = await this.getAllMembers(congress);
            
            const searchTerm = query.toLowerCase();
            return allMembers.filter(member => {
                const fullName = `${member.firstName || ''} ${member.lastName || ''}`.toLowerCase();
                const state = (member.state || '').toLowerCase();
                
                return fullName.includes(searchTerm) || 
                       state.includes(searchTerm) ||
                       (member.bioguideId || '').toLowerCase().includes(searchTerm);
            });
            
        } catch (error) {
            console.error('Failed to search members:', error);
            throw error;
        }
    }

    /**
     * Transform Congress.gov member data to our internal format
     */
    transformMemberData(congressMember) {
        return {
            // Core identification
            id: congressMember.bioguideId,
            bioguide_id: congressMember.bioguideId,
            govtrack_id: congressMember.govtrackId,
            
            // Basic info
            first_name: congressMember.firstName,
            last_name: congressMember.lastName,
            full_name: `${congressMember.firstName} ${congressMember.lastName}`,
            
            // Political info
            party: congressMember.partyName,
            state: congressMember.state,
            district: congressMember.district || null,
            chamber: congressMember.chamber,
            
            // Contact
            office: congressMember.office,
            phone: congressMember.phone,
            
            // Status
            in_office: true, // Active members only from API
            congress: congressMember.congress || this.currentCongress,
            
            // URLs
            url: congressMember.url,
            official_site: congressMember.officialWebsiteUrl,
            
            // Dates
            terms_start: congressMember.served?.House?.start || congressMember.served?.Senate?.start,
            terms_end: congressMember.served?.House?.end || congressMember.served?.Senate?.end,
            
            // Additional
            leadership_role: congressMember.leadership || null,
            committees: congressMember.committees || [],
            
            // Source tracking
            data_source: 'congress.gov',
            api_version: 'v3',
            last_updated: new Date().toISOString()
        };
    }

    /**
     * Get API usage info
     */
    getAPIInfo() {
        return {
            name: 'Congress.gov API',
            version: 'v3',
            provider: 'Library of Congress',
            baseUrl: this.baseUrl,
            rateLimit: `${this.rateLimit} requests/hour`,
            maxResults: this.maxResults,
            documentation: 'https://api.congress.gov',
            signUp: 'https://api.congress.gov/sign-up/',
            isConfigured: this.isConfigured(),
            currentCongress: this.currentCongress
        };
    }

    /**
     * Health check endpoint
     */
    async healthCheck() {
        try {
            if (!this.isConfigured()) {
                return {
                    status: 'not_configured',
                    message: 'API key not configured'
                };
            }

            // Test with a simple endpoint
            const endpoint = `/congress`;
            const response = await this.makeRequest(endpoint, { limit: 1 });
            
            return {
                status: 'healthy',
                message: 'API connection successful',
                data: {
                    available_congresses: response.congresses?.length || 0,
                    current_congress: this.currentCongress
                }
            };
            
        } catch (error) {
            return {
                status: 'error',
                message: error.message
            };
        }
    }
}

// Create singleton instance
const congressDotGovService = new CongressDotGovService();

export default congressDotGovService;
export { CongressDotGovService };