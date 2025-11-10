import { query } from '../config/database.js';
import { NotFoundError } from '../middleware/errorHandler.js';

const organizationController = {
    /**
     * Get all organizations
     */
    getAllOrganizations: async (req, res) => {
        const { focus, type, limit = 50, offset = 0 } = req.query;
        
        // For now, return mock data since we don't have organization tables yet
        const mockOrganizations = [
            {
                id: 'org1',
                name: 'Environmental Defense Fund',
                type: 'advocacy',
                focus: 'Environment',
                members: 50000,
                position: [-0.3, 0.7, -0.2],
                founded: '1967',
                website: 'https://edf.org'
            },
            {
                id: 'org2', 
                name: 'American Civil Liberties Union',
                type: 'advocacy',
                focus: 'Civil Rights',
                members: 75000,
                position: [-0.6, 0.4, 0.1],
                founded: '1920',
                website: 'https://aclu.org'
            },
            {
                id: 'org3',
                name: 'Sierra Club',
                type: 'advocacy',
                focus: 'Environment',
                members: 80000,
                position: [-0.4, 0.6, -0.3],
                founded: '1892',
                website: 'https://sierraclub.org'
            },
            {
                id: 'org4',
                name: 'Heritage Foundation',
                type: 'political',
                focus: 'Conservative Policy',
                members: 30000,
                position: [0.7, -0.2, 0.4],
                founded: '1973',
                website: 'https://heritage.org'
            },
            {
                id: 'org5',
                name: 'Center for American Progress',
                type: 'political',
                focus: 'Progressive Policy',
                members: 25000,
                position: [-0.5, 0.3, -0.1],
                founded: '2003',
                website: 'https://americanprogress.org'
            }
        ];
        
        let filteredOrganizations = mockOrganizations;
        
        // Apply filters
        if (focus) {
            filteredOrganizations = filteredOrganizations.filter(org => 
                org.focus.toLowerCase().includes(focus.toLowerCase())
            );
        }
        
        if (type) {
            filteredOrganizations = filteredOrganizations.filter(org => 
                org.type === type
            );
        }
        
        // Apply pagination
        const paginatedOrgs = filteredOrganizations.slice(offset, offset + limit);
        
        res.json({
            success: true,
            data: {
                organizations: paginatedOrgs,
                pagination: {
                    total: filteredOrganizations.length,
                    limit,
                    offset,
                    hasMore: offset + limit < filteredOrganizations.length
                }
            }
        });
    },
    
    /**
     * Get specific organization by ID
     */
    getOrganizationById: async (req, res) => {
        const { id } = req.params;
        
        // Mock organization data
        const mockOrganizations = {
            'org1': {
                id: 'org1',
                name: 'Environmental Defense Fund',
                type: 'advocacy',
                focus: 'Environment',
                members: 50000,
                position: [-0.3, 0.7, -0.2],
                founded: '1967',
                website: 'https://edf.org',
                description: 'Environmental Defense Fund creates transformational change by bringing together diverse groups to find solutions that work for all.',
                leadership: [
                    { name: 'Fred Krupp', title: 'President' }
                ],
                recentCampaigns: [
                    { id: 'camp1', title: 'Climate Action Initiative', status: 'active' },
                    { id: 'camp2', title: 'Clean Energy Transition', status: 'active' }
                ],
                financials: {
                    annualBudget: 250000000,
                    year: 2023
                }
            },
            'org2': {
                id: 'org2',
                name: 'American Civil Liberties Union',
                type: 'advocacy', 
                focus: 'Civil Rights',
                members: 75000,
                position: [-0.6, 0.4, 0.1],
                founded: '1920',
                website: 'https://aclu.org',
                description: 'The ACLU works to defend and preserve the individual rights and liberties guaranteed by the Constitution.',
                leadership: [
                    { name: 'Anthony Romero', title: 'Executive Director' }
                ],
                recentCampaigns: [
                    { id: 'camp3', title: 'Voting Rights Protection', status: 'active' },
                    { id: 'camp4', title: 'Criminal Justice Reform', status: 'active' }
                ],
                financials: {
                    annualBudget: 300000000,
                    year: 2023
                }
            }
        };
        
        const organization = mockOrganizations[id];
        
        if (!organization) {
            throw new NotFoundError('Organization');
        }
        
        res.json({
            success: true,
            data: {
                organization
            }
        });
    },
    
    /**
     * Get campaigns associated with organization
     */
    getOrganizationCampaigns: async (req, res) => {
        const { id } = req.params;
        const { status, limit = 20 } = req.query;
        
        // Mock campaign data
        const mockCampaigns = {
            'org1': [
                {
                    id: 'camp1',
                    title: 'Climate Action Initiative',
                    status: 'active',
                    description: 'Push for comprehensive climate legislation',
                    signatures: 45000,
                    goal: 100000,
                    startDate: '2024-01-01',
                    endDate: '2024-06-01'
                },
                {
                    id: 'camp2', 
                    title: 'Clean Energy Transition',
                    status: 'active',
                    description: 'Promote renewable energy adoption',
                    signatures: 32000,
                    goal: 50000,
                    startDate: '2024-02-01',
                    endDate: '2024-05-01'
                }
            ],
            'org2': [
                {
                    id: 'camp3',
                    title: 'Voting Rights Protection',
                    status: 'active',
                    description: 'Defend voting access for all Americans',
                    signatures: 67000,
                    goal: 75000,
                    startDate: '2024-01-15',
                    endDate: '2024-04-15'
                }
            ]
        };
        
        let campaigns = mockCampaigns[id] || [];
        
        // Filter by status if specified
        if (status) {
            campaigns = campaigns.filter(camp => camp.status === status);
        }
        
        // Apply limit
        campaigns = campaigns.slice(0, limit);
        
        res.json({
            success: true,
            data: {
                organizationId: id,
                campaigns
            }
        });
    },
    
    /**
     * Get organization statistics
     */
    getOrganizationStats: async (req, res) => {
        // Mock statistics
        const stats = {
            totalOrganizations: 156,
            byType: {
                advocacy: 89,
                political: 34,
                nonprofit: 28,
                campaign: 5
            },
            byFocus: {
                environment: 45,
                civil_rights: 32,
                healthcare: 28,
                education: 25,
                economy: 26
            },
            activeCampaigns: 234,
            totalSignatures: 1250000
        };
        
        res.json({
            success: true,
            data: {
                stats
            }
        });
    }
};

export default organizationController;