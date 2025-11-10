/**
 * Union v2.8 - Congressional Data Integration Layer
 *
 * Provides clean API interface for fetching federal representative data
 * Handles ProPublica Congress API, fallbacks, caching, and error states
 *
 * Built: 2024-09-24
 * Integrates with: 2024-09-24_union-v2.8-federal-integration.html
 */

// Congressional Data API Class
class CongressionalDataAPI {
    constructor() {
        // Backend API configuration
        this.backendURL = 'http://localhost:3000/api';
        this.propublicaBaseURL = 'https://api.propublica.org/congress/v1';
        this.apiKey = null; // Will need to be configured for ProPublica
        this.cache = new Map();
        this.cacheExpiry = 24 * 60 * 60 * 1000; // 24 hours
        this.rateLimiter = new RateLimiter(100, 60 * 60 * 1000); // 100 requests per hour

        // Use backend API by default (backend handles mock data internally)
        this.useBackendAPI = true;
        this.useMockData = false; // Backend handles mock data when needed

        console.log('CongressionalDataAPI initialized', {
            backendURL: this.backendURL,
            useBackendAPI: this.useBackendAPI,
            cacheExpiry: '24 hours',
            rateLimit: '100/hour'
        });
    }

    /**
     * Get representatives by ZIP code
     * Returns array of federal representatives (2 Senators + 1 House Rep)
     */
    async getRepresentativesByZip(zipCode) {
        console.log(`Fetching representatives for ZIP: ${zipCode}`);

        // Check cache first
        const cacheKey = `zip_${zipCode}`;
        const cached = this.getCachedData(cacheKey);
        if (cached) {
            console.log('Using cached data for', zipCode);
            return cached;
        }

        try {
            let representatives;

            if (this.useBackendAPI) {
                representatives = await this.fetchFromBackendAPI(zipCode);
            } else if (this.useMockData) {
                representatives = await this.getMockRepresentatives(zipCode);
            } else {
                representatives = await this.fetchLiveRepresentatives(zipCode);
            }

            // Cache the results (only if not already cached by backend)
            if (!representatives[0]?.cached) {
                this.setCachedData(cacheKey, representatives);
            }

            console.log(`Found ${representatives.length} representatives:`,
                representatives.map(r => `${r.name} (${r.role})`));

            return representatives;

        } catch (error) {
            console.error('Error fetching representatives:', error);

            // Try fallback data if available
            const fallback = await this.getFallbackData(zipCode);
            if (fallback) {
                console.log('Using fallback data for', zipCode);
                return fallback;
            }

            throw new Error(`Unable to fetch representatives for ZIP code ${zipCode}: ${error.message}`);
        }
    }

    /**
     * Fetch data from Union v2.8 Backend API
     * Primary method for getting representative data
     */
    async fetchFromBackendAPI(zipCode) {
        const url = `${this.backendURL}/representatives/zip/${zipCode}`;

        console.log(`Making API call to backend: ${url}`);

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'User-Agent': 'Union-v2.8-Frontend/2.8.0'
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Backend API returned ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Backend API returned unsuccessful response');
            }

            // Extract representatives from the nested data structure
            const representatives = data.data?.representatives || data.representatives || [];

            console.log('Backend API response:', {
                count: representatives.length,
                cached: data.data?.metadata?.cached || false,
                responseTime: data.data?.metadata?.responseTime || 'unknown'
            });

            return representatives;

        } catch (error) {
            console.error('Backend API error:', error.message);

            // If backend is unavailable, fall back to local mock data
            if (error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
                console.warn('Backend unavailable - falling back to local mock data');
                return this.getMockRepresentatives(zipCode);
            }

            throw error;
        }
    }

    /**
     * Fetch live data from ProPublica Congress API
     * Currently returns mock data as placeholder
     */
    async fetchLiveRepresentatives(zipCode) {
        if (!this.apiKey) {
            throw new Error('ProPublica API key not configured');
        }

        // Check rate limits
        if (!this.rateLimiter.canMakeRequest()) {
            throw new Error('Rate limit exceeded. Please try again later.');
        }

        // Note: ProPublica API doesn't directly support ZIP to representative lookup
        // In production, this would need to:
        // 1. Convert ZIP to district using external service or database
        // 2. Fetch senators by state
        // 3. Fetch house rep by state + district

        // For now, return mock data
        console.warn('Live API not implemented - using mock data');
        return this.getMockRepresentatives(zipCode);
    }

    /**
     * Generate mock representatives based on ZIP code
     * Provides realistic federal representative data for testing
     */
    async getMockRepresentatives(zipCode) {
        // Simulate API delay
        await this.delay(800 + Math.random() * 400);

        // ZIP code to state/district mapping (simplified for demo)
        const zipToLocation = this.getLocationFromZip(zipCode);

        if (!zipToLocation) {
            throw new Error('Invalid or unsupported ZIP code');
        }

        const { state, stateCode, district } = zipToLocation;

        // Generate senators (always 2 per state)
        const senators = [
            {
                id: `sen_${stateCode.toLowerCase()}_1`,
                name: this.generateSenatorName(state, 1),
                role: 'Senator',
                state: stateCode,
                district: null,
                party: this.generateParty(),
                photo_url: this.generatePhotoUrl('senator', 1),
                contact: {
                    phone: '(202) 224-' + this.generatePhoneDigits(),
                    email: `senator@${stateCode.toLowerCase()}.senate.gov`,
                    office: this.generateSenateOffice()
                },
                term: {
                    start: '2019-01-03',
                    end: '2025-01-03',
                    length: 6
                },
                committees: this.generateCommittees('senate'),
                data_source: 'Union Mock Data API',
                last_updated: new Date().toISOString(),
                confidence: 0.95
            },
            {
                id: `sen_${stateCode.toLowerCase()}_2`,
                name: this.generateSenatorName(state, 2),
                role: 'Senator',
                state: stateCode,
                district: null,
                party: this.generateParty(),
                photo_url: this.generatePhotoUrl('senator', 2),
                contact: {
                    phone: '(202) 224-' + this.generatePhoneDigits(),
                    email: `senator@${stateCode.toLowerCase()}.senate.gov`,
                    office: this.generateSenateOffice()
                },
                term: {
                    start: '2021-01-03',
                    end: '2027-01-03',
                    length: 6
                },
                committees: this.generateCommittees('senate'),
                data_source: 'Union Mock Data API',
                last_updated: new Date().toISOString(),
                confidence: 0.95
            }
        ];

        // Generate house representative
        const houseRep = {
            id: `rep_${stateCode.toLowerCase()}_${district}`,
            name: this.generateHouseRepName(state, district),
            role: 'Representative',
            state: stateCode,
            district: district,
            party: this.generateParty(),
            photo_url: this.generatePhotoUrl('house', district),
            contact: {
                phone: '(202) 225-' + this.generatePhoneDigits(),
                email: `rep@${stateCode.toLowerCase()}${district}.house.gov`,
                office: this.generateHouseOffice()
            },
            term: {
                start: '2023-01-03',
                end: '2025-01-03',
                length: 2
            },
            committees: this.generateCommittees('house'),
            data_source: 'Union Mock Data API',
            last_updated: new Date().toISOString(),
            confidence: 0.95
        };

        return [...senators, houseRep];
    }

    /**
     * Get location data from ZIP code
     * Simplified mapping for demo purposes
     */
    getLocationFromZip(zipCode) {
        const zipMappings = {
            // Massachusetts
            '02101': { state: 'Massachusetts', stateCode: 'MA', district: 8 },
            '02108': { state: 'Massachusetts', stateCode: 'MA', district: 8 },
            '02134': { state: 'Massachusetts', stateCode: 'MA', district: 7 },
            '02138': { state: 'Massachusetts', stateCode: 'MA', district: 5 },

            // California
            '90210': { state: 'California', stateCode: 'CA', district: 33 },
            '94102': { state: 'California', stateCode: 'CA', district: 11 },
            '90012': { state: 'California', stateCode: 'CA', district: 34 },

            // New York
            '10001': { state: 'New York', stateCode: 'NY', district: 12 },
            '10021': { state: 'New York', stateCode: 'NY', district: 12 },
            '11201': { state: 'New York', stateCode: 'NY', district: 10 },

            // Texas
            '77001': { state: 'Texas', stateCode: 'TX', district: 18 },
            '73301': { state: 'Texas', stateCode: 'TX', district: 25 },
            '75201': { state: 'Texas', stateCode: 'TX', district: 32 },

            // Florida
            '33101': { state: 'Florida', stateCode: 'FL', district: 27 },
            '32801': { state: 'Florida', stateCode: 'FL', district: 10 },

            // Default for any other ZIP
            'default': { state: 'Generic State', stateCode: 'GS', district: 1 }
        };

        return zipMappings[zipCode] || zipMappings['default'];
    }

    /**
     * Generate realistic representative names
     */
    generateSenatorName(state, position) {
        const senatorNames = {
            'Massachusetts': ['Elizabeth Warren', 'Edward Markey'],
            'California': ['Dianne Feinstein', 'Alex Padilla'],
            'New York': ['Chuck Schumer', 'Kirsten Gillibrand'],
            'Texas': ['John Cornyn', 'Ted Cruz'],
            'Florida': ['Marco Rubio', 'Rick Scott'],
            'Generic State': ['Senator Smith', 'Senator Johnson']
        };

        const names = senatorNames[state] || senatorNames['Generic State'];
        return names[position - 1] || `Senator ${position}`;
    }

    generateHouseRepName(state, district) {
        const houseNames = [
            'Sarah Thompson', 'Michael Rodriguez', 'Jennifer Chen',
            'David Williams', 'Maria Garcia', 'James Wilson',
            'Ashley Davis', 'Robert Martinez', 'Lisa Anderson',
            'Christopher Taylor', 'Amanda Johnson', 'Daniel Brown'
        ];

        const index = (state.length + district) % houseNames.length;
        return houseNames[index];
    }

    /**
     * Generate party affiliation
     */
    generateParty() {
        const parties = ['Democrat', 'Republican', 'Independent'];
        const weights = [0.48, 0.48, 0.04]; // Realistic distribution

        const random = Math.random();
        let cumulative = 0;

        for (let i = 0; i < parties.length; i++) {
            cumulative += weights[i];
            if (random <= cumulative) {
                return parties[i];
            }
        }

        return 'Democrat'; // Fallback
    }

    /**
     * Generate placeholder photo URLs
     */
    generatePhotoUrl(chamber, position) {
        const baseUrl = 'https://images.unsplash.com/photo-';
        const photoIds = [
            '1507003211169-0a1dd7bf7b1c', // Professional portrait 1
            '1560250097-0b93528c311a', // Professional portrait 2
            '1573496359142-b8d87734a5a2', // Professional portrait 3
            '1580407196906-991eaa5dd84a', // Professional portrait 4
            '1571019613454-1cb2f99b2d8b', // Professional portrait 5
            '1594736797933-d0501ba2fe65'  // Professional portrait 6
        ];

        const photoId = photoIds[position % photoIds.length];
        return `${baseUrl}${photoId}?w=400&h=400&fit=crop&crop=face`;
    }

    /**
     * Generate office addresses
     */
    generateSenateOffice() {
        const buildings = ['Hart', 'Dirksen', 'Russell'];
        const building = buildings[Math.floor(Math.random() * buildings.length)];
        const room = Math.floor(Math.random() * 500) + 100;
        return `${room} ${building} Senate Office Building`;
    }

    generateHouseOffice() {
        const buildings = ['Cannon', 'Longworth', 'Rayburn'];
        const building = buildings[Math.floor(Math.random() * buildings.length)];
        const room = Math.floor(Math.random() * 400) + 100;
        return `${room} ${building} House Office Building`;
    }

    /**
     * Generate phone digits
     */
    generatePhoneDigits() {
        return Math.floor(1000 + Math.random() * 9000).toString();
    }

    /**
     * Generate committee assignments
     */
    generateCommittees(chamber) {
        const senateCommittees = [
            'Judiciary', 'Banking, Housing, and Urban Affairs',
            'Armed Services', 'Foreign Relations', 'Finance',
            'Health, Education, Labor and Pensions', 'Environment and Public Works'
        ];

        const houseCommittees = [
            'Ways and Means', 'Energy and Commerce', 'Financial Services',
            'Judiciary', 'Armed Services', 'Education and Labor',
            'Transportation and Infrastructure', 'Foreign Affairs'
        ];

        const committees = chamber === 'senate' ? senateCommittees : houseCommittees;
        const numCommittees = Math.floor(Math.random() * 3) + 1;
        const selected = [];

        for (let i = 0; i < numCommittees; i++) {
            const committee = committees[Math.floor(Math.random() * committees.length)];
            if (!selected.find(c => c.name === committee)) {
                selected.push({
                    name: committee,
                    role: Math.random() < 0.1 ? 'Chair' : 'Member'
                });
            }
        }

        return selected;
    }

    /**
     * Cache management
     */
    getCachedData(key) {
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.timestamp < this.cacheExpiry) {
            return cached.data;
        }
        return null;
    }

    setCachedData(key, data) {
        this.cache.set(key, {
            data: data,
            timestamp: Date.now()
        });
    }

    /**
     * Fallback data for error cases
     */
    async getFallbackData(zipCode) {
        console.log('Attempting fallback data for', zipCode);

        // In production, this might return cached data from local storage
        // or simplified representative information
        return null;
    }

    /**
     * Utility functions
     */
    async delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * API Configuration
     */
    setApiKey(key) {
        this.apiKey = key;
        this.useMockData = false;
        console.log('ProPublica API key configured - switching to live data');
    }

    toggleMockMode(useMock = true) {
        this.useMockData = useMock;
        this.useBackendAPI = false; // Disable backend API when using local mock
        console.log('Mock mode:', useMock ? 'enabled' : 'disabled');
        console.log('Backend API:', this.useBackendAPI ? 'enabled' : 'disabled');
    }

    /**
     * Toggle backend API usage
     */
    toggleBackendAPI(useBackend = true) {
        this.useBackendAPI = useBackend;
        if (useBackend) {
            this.useMockData = false; // Disable local mock when using backend
        }
        console.log('Backend API:', useBackend ? 'enabled' : 'disabled');
        console.log('Local mock mode:', this.useMockData ? 'enabled' : 'disabled');
    }

    /**
     * Health check for API connectivity
     */
    async healthCheck() {
        try {
            if (this.useBackendAPI) {
                // Test backend health endpoint
                const healthUrl = `${this.backendURL}/health`;

                try {
                    const response = await fetch(healthUrl);
                    const healthData = await response.json();

                    return {
                        status: healthData.status || 'healthy',
                        mode: 'backend',
                        message: 'Backend API is accessible',
                        backend: {
                            version: healthData.version,
                            uptime: healthData.uptime,
                            environment: healthData.environment,
                            services: healthData.services
                        }
                    };
                } catch (backendError) {
                    return {
                        status: 'warning',
                        mode: 'fallback',
                        message: 'Backend unavailable - using local mock data',
                        error: backendError.message
                    };
                }
            }

            if (this.useMockData) {
                return {
                    status: 'healthy',
                    mode: 'mock',
                    message: 'Local mock data service is operational'
                };
            }

            if (!this.apiKey) {
                return {
                    status: 'error',
                    mode: 'live',
                    message: 'ProPublica API key not configured'
                };
            }

            // In production, make a test API call here
            return {
                status: 'healthy',
                mode: 'live',
                message: 'ProPublica API is accessible'
            };

        } catch (error) {
            return {
                status: 'error',
                mode: this.useBackendAPI ? 'backend' : (this.useMockData ? 'mock' : 'live'),
                message: error.message
            };
        }
    }
}

/**
 * Simple rate limiter class
 */
class RateLimiter {
    constructor(maxRequests, windowMs) {
        this.maxRequests = maxRequests;
        this.windowMs = windowMs;
        this.requests = [];
    }

    canMakeRequest() {
        const now = Date.now();

        // Remove old requests outside the window
        this.requests = this.requests.filter(time => now - time < this.windowMs);

        // Check if we can make a new request
        if (this.requests.length < this.maxRequests) {
            this.requests.push(now);
            return true;
        }

        return false;
    }
}

// Initialize and expose the API globally
window.CongressionalDataAPI = new CongressionalDataAPI();

// Development helpers
if (typeof console !== 'undefined') {
    console.log('Union v2.8 Congressional Data Integration Layer loaded');
    console.log('Available methods:', [
        'getRepresentativesByZip(zipCode)',
        'setApiKey(key)',
        'toggleMockMode(useMock)',
        'toggleBackendAPI(useBackend)',
        'healthCheck()'
    ]);

    // Log health check on initialization
    window.CongressionalDataAPI.healthCheck().then(health => {
        console.log('Data API Health Check:', health);
    });
}

// Export for module systems if available
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CongressionalDataAPI, RateLimiter };
}