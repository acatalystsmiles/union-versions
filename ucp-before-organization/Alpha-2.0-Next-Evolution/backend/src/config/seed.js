import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { query, connectDatabase, closeDatabaseConnection } from './database.js';

// Seed data for Union Civic Platform database

class DatabaseSeeder {
    constructor() {
        this.saltRounds = 12;
    }

    async init() {
        console.log('🌱 Connecting to database for seeding...');
        await connectDatabase();
    }

    async clearExistingData() {
        console.log('🧹 Clearing existing seed data...');
        
        // Clear in reverse dependency order
        await query('DELETE FROM campaign_signatures');
        await query('DELETE FROM user_favorites');
        await query('DELETE FROM user_searches');
        await query('DELETE FROM user_alignment_responses');
        await query('DELETE FROM congressional_votes');
        await query('DELETE FROM committee_memberships');
        await query('DELETE FROM campaigns');
        await query('DELETE FROM organizations');
        await query('DELETE FROM committees');
        await query('DELETE FROM congress_members');
        await query('DELETE FROM refresh_tokens');
        await query('DELETE FROM password_reset_tokens');
        await query('DELETE FROM users WHERE email LIKE \'%@example.com\''); // Only remove test users
        
        console.log('✅ Existing seed data cleared');
    }

    async seedUsers() {
        console.log('👥 Seeding users...');
        
        const users = [
            {
                email: 'admin@example.com',
                password: 'Admin123!@#',
                firstName: 'Admin',
                lastName: 'User',
                role: 'admin'
            },
            {
                email: 'moderator@example.com', 
                password: 'Mod123!@#',
                firstName: 'Moderator',
                lastName: 'User',
                role: 'moderator'
            },
            {
                email: 'testuser@example.com',
                password: 'Test123!@#',
                firstName: 'Test',
                lastName: 'User',
                role: 'user'
            },
            {
                email: 'alice.progressive@example.com',
                password: 'Progressive123!',
                firstName: 'Alice',
                lastName: 'Progressive',
                role: 'user'
            },
            {
                email: 'bob.conservative@example.com',
                password: 'Conservative123!',
                firstName: 'Bob',
                lastName: 'Conservative',
                role: 'user'
            }
        ];
        
        for (const user of users) {
            const userId = uuidv4();
            const passwordHash = await bcrypt.hash(user.password, this.saltRounds);
            
            const preferences = {
                favoriteEntities: [],
                hiddenTypes: [],
                defaultMode: 'congress',
                alignmentValues: user.email.includes('progressive') ? [-0.6, 0.4, -0.2] :
                                user.email.includes('conservative') ? [0.7, -0.3, 0.5] :
                                [0, 0, 0]
            };
            
            await query(`
                INSERT INTO users (id, email, password_hash, first_name, last_name, role, preferences, email_verified)
                VALUES ($1, $2, $3, $4, $5, $6, $7, true)
            `, [userId, user.email, passwordHash, user.firstName, user.lastName, user.role, JSON.stringify(preferences)]);
        }
        
        console.log(`✅ Seeded ${users.length} users`);
    }

    async seedCongressMembers() {
        console.log('🏛️ Seeding congress members...');
        
        const members = [
            {
                id: 'sanders-bernard',
                name: 'Bernie Sanders',
                firstName: 'Bernie',
                lastName: 'Sanders',
                party: 'Independent',
                chamber: 'Senate',
                state: 'VT',
                title: 'Senator',
                website: 'https://sanders.senate.gov',
                twitterAccount: 'SenSanders',
                position: [-0.89, 0.45, -0.67],
                committees: ['Budget', 'Veterans Affairs', 'Health, Education, Labor & Pensions'],
                totalVotes: 2847,
                missedVotes: 89
            },
            {
                id: 'warren-elizabeth',
                name: 'Elizabeth Warren',
                firstName: 'Elizabeth',
                lastName: 'Warren',
                party: 'Democratic',
                chamber: 'Senate',
                state: 'MA',
                title: 'Senator',
                website: 'https://warren.senate.gov',
                twitterAccount: 'SenWarren',
                position: [-0.72, 0.68, -0.45],
                committees: ['Banking', 'Armed Services', 'Finance'],
                totalVotes: 2156,
                missedVotes: 43
            },
            {
                id: 'collins-susan',
                name: 'Susan Collins',
                firstName: 'Susan',
                lastName: 'Collins',
                party: 'Republican',
                chamber: 'Senate',
                state: 'ME',
                title: 'Senator',
                website: 'https://collins.senate.gov',
                twitterAccount: 'SenatorCollins',
                position: [0.25, 0.42, 0.18],
                committees: ['Appropriations', 'Intelligence', 'Health, Education, Labor & Pensions'],
                totalVotes: 3421,
                missedVotes: 67
            },
            {
                id: 'pelosi-nancy',
                name: 'Nancy Pelosi',
                firstName: 'Nancy',
                lastName: 'Pelosi',
                party: 'Democratic',
                chamber: 'House',
                state: 'CA',
                district: '11',
                title: 'Representative',
                website: 'https://pelosi.house.gov',
                twitterAccount: 'SpeakerPelosi',
                position: [-0.65, 0.72, -0.58],
                committees: ['Speaker'],
                totalVotes: 1876,
                missedVotes: 23
            },
            {
                id: 'mccarthy-kevin',
                name: 'Kevin McCarthy',
                firstName: 'Kevin',
                lastName: 'McCarthy',
                party: 'Republican',
                chamber: 'House',
                state: 'CA',
                district: '20',
                title: 'Representative',
                website: 'https://mccarthy.house.gov',
                twitterAccount: 'GOPLeader',
                position: [0.78, -0.45, 0.62],
                committees: ['House Leadership'],
                totalVotes: 2134,
                missedVotes: 156
            },
            {
                id: 'ocasio-cortez-alexandria',
                name: 'Alexandria Ocasio-Cortez',
                firstName: 'Alexandria',
                lastName: 'Ocasio-Cortez',
                party: 'Democratic',
                chamber: 'House',
                state: 'NY',
                district: '14',
                title: 'Representative',
                website: 'https://ocasio-cortez.house.gov',
                twitterAccount: 'AOC',
                position: [-0.92, 0.78, -0.73],
                committees: ['Financial Services', 'Oversight and Reform'],
                totalVotes: 756,
                missedVotes: 12
            },
            {
                id: 'cruz-ted',
                name: 'Ted Cruz',
                firstName: 'Ted',
                lastName: 'Cruz',
                party: 'Republican',
                chamber: 'Senate',
                state: 'TX',
                title: 'Senator',
                website: 'https://cruz.senate.gov',
                twitterAccount: 'SenTedCruz',
                position: [0.82, -0.67, 0.71],
                committees: ['Judiciary', 'Commerce', 'Foreign Relations'],
                totalVotes: 1923,
                missedVotes: 234
            }
        ];

        for (const member of members) {
            await query(`
                INSERT INTO congress_members (
                    id, name, first_name, last_name, party, chamber, state, district,
                    title, website, twitter_account, position, committees, total_votes, missed_votes
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
            `, [
                member.id, member.name, member.firstName, member.lastName, member.party,
                member.chamber, member.state, member.district, member.title, member.website,
                member.twitterAccount, member.position, JSON.stringify(member.committees),
                member.totalVotes, member.missedVotes
            ]);
        }

        console.log(`✅ Seeded ${members.length} congress members`);
    }

    async seedOrganizations() {
        console.log('🏢 Seeding organizations...');
        
        const organizations = [
            {
                name: 'Environmental Defense Fund',
                slug: 'environmental-defense-fund',
                organizationType: 'advocacy',
                description: 'Environmental Defense Fund creates transformational change by bringing together diverse groups to find solutions that work for all.',
                focusAreas: ['Environment', 'Climate Change', 'Clean Energy'],
                website: 'https://edf.org',
                foundedYear: 1967,
                memberCount: 50000,
                annualBudget: 250000000,
                position: [-0.3, 0.7, -0.2]
            },
            {
                name: 'American Civil Liberties Union',
                slug: 'aclu',
                organizationType: 'advocacy',
                description: 'The ACLU works to defend and preserve the individual rights and liberties guaranteed by the Constitution.',
                focusAreas: ['Civil Rights', 'Civil Liberties', 'Constitutional Rights'],
                website: 'https://aclu.org',
                foundedYear: 1920,
                memberCount: 75000,
                annualBudget: 300000000,
                position: [-0.6, 0.4, 0.1]
            },
            {
                name: 'Sierra Club',
                slug: 'sierra-club',
                organizationType: 'advocacy',
                description: 'The Sierra Club is America\'s largest and most influential grassroots environmental organization.',
                focusAreas: ['Environment', 'Conservation', 'Wilderness Protection'],
                website: 'https://sierraclub.org',
                foundedYear: 1892,
                memberCount: 80000,
                annualBudget: 150000000,
                position: [-0.4, 0.6, -0.3]
            },
            {
                name: 'Heritage Foundation',
                slug: 'heritage-foundation',
                organizationType: 'political',
                description: 'The Heritage Foundation is a conservative policy think tank.',
                focusAreas: ['Conservative Policy', 'Limited Government', 'Free Markets'],
                website: 'https://heritage.org',
                foundedYear: 1973,
                memberCount: 30000,
                annualBudget: 80000000,
                position: [0.7, -0.2, 0.4]
            },
            {
                name: 'Center for American Progress',
                slug: 'center-american-progress',
                organizationType: 'political',
                description: 'The Center for American Progress is a progressive policy institute.',
                focusAreas: ['Progressive Policy', 'Social Justice', 'Economic Equality'],
                website: 'https://americanprogress.org',
                foundedYear: 2003,
                memberCount: 25000,
                annualBudget: 50000000,
                position: [-0.5, 0.3, -0.1]
            }
        ];

        for (const org of organizations) {
            const orgId = uuidv4();
            await query(`
                INSERT INTO organizations (
                    id, name, slug, organization_type, description, focus_areas,
                    website, founded_year, member_count, annual_budget, position, verified
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)
            `, [
                orgId, org.name, org.slug, org.organizationType, org.description,
                JSON.stringify(org.focusAreas), org.website, org.foundedYear,
                org.memberCount, org.annualBudget, org.position
            ]);
        }

        console.log(`✅ Seeded ${organizations.length} organizations`);
    }

    async seedCampaigns() {
        console.log('📢 Seeding campaigns...');
        
        // Get organization IDs first
        const orgs = await query('SELECT id, name FROM organizations LIMIT 5');
        const orgMap = {};
        orgs.rows.forEach(org => {
            orgMap[org.name] = org.id;
        });

        const campaigns = [
            {
                title: 'Climate Action Now - Support Green New Deal',
                slug: 'climate-action-green-new-deal',
                description: 'Urge Congress to pass comprehensive climate legislation to address the climate crisis.',
                organizationId: orgMap['Environmental Defense Fund'],
                creatorName: 'EDF Campaign Team',
                goalSignatures: 100000,
                currentSignatures: 45231,
                status: 'active',
                position: [-0.4, 0.8, -0.3]
            },
            {
                title: 'Protect Voting Rights - Stop Voter Suppression',
                slug: 'protect-voting-rights',
                description: 'Defend democracy by ensuring every American\'s right to vote is protected.',
                organizationId: orgMap['American Civil Liberties Union'],
                creatorName: 'ACLU Voting Rights Project',
                goalSignatures: 75000,
                currentSignatures: 62847,
                status: 'active',
                position: [-0.2, 0.6, 0.1]
            },
            {
                title: 'Save Our National Parks',
                slug: 'save-national-parks',
                description: 'Oppose budget cuts that would harm our national parks and wildlife.',
                organizationId: orgMap['Sierra Club'],
                creatorName: 'Sierra Club Conservation Team',
                goalSignatures: 50000,
                currentSignatures: 31456,
                status: 'active',
                position: [-0.1, 0.7, -0.4]
            },
            {
                title: 'Reduce Federal Spending',
                slug: 'reduce-federal-spending',
                description: 'Call on Congress to reduce wasteful government spending and balance the budget.',
                organizationId: orgMap['Heritage Foundation'],
                creatorName: 'Heritage Action Team',
                goalSignatures: 25000,
                currentSignatures: 18923,
                status: 'active',
                position: [0.8, -0.1, 0.6]
            }
        ];

        for (const campaign of campaigns) {
            const campaignId = uuidv4();
            await query(`
                INSERT INTO campaigns (
                    id, title, slug, description, organization_id, creator_name,
                    goal_signatures, current_signatures, status, position, start_date, end_date
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            `, [
                campaignId, campaign.title, campaign.slug, campaign.description,
                campaign.organizationId, campaign.creatorName, campaign.goalSignatures,
                campaign.currentSignatures, campaign.status, campaign.position,
                new Date('2024-01-01'), new Date('2024-06-01')
            ]);
        }

        console.log(`✅ Seeded ${campaigns.length} campaigns`);
    }

    async seedUserInteractions() {
        console.log('🤝 Seeding user interactions...');
        
        // Get user IDs
        const users = await query('SELECT id, email FROM users WHERE email LIKE \'%@example.com\'');
        const userMap = {};
        users.rows.forEach(user => {
            userMap[user.email] = user.id;
        });

        // Get some entity IDs
        const members = await query('SELECT id FROM congress_members LIMIT 3');
        const orgs = await query('SELECT id FROM organizations LIMIT 2');
        
        // Seed favorites
        const favorites = [
            { userId: userMap['alice.progressive@example.com'], entityType: 'congressional', entityId: 'sanders-bernard' },
            { userId: userMap['alice.progressive@example.com'], entityType: 'congressional', entityId: 'warren-elizabeth' },
            { userId: userMap['alice.progressive@example.com'], entityType: 'organization', entityId: orgs.rows[0]?.id },
            { userId: userMap['bob.conservative@example.com'], entityType: 'congressional', entityId: 'cruz-ted' },
            { userId: userMap['bob.conservative@example.com'], entityType: 'congressional', entityId: 'collins-susan' }
        ];

        for (const fav of favorites) {
            if (fav.userId && fav.entityId) {
                await query(`
                    INSERT INTO user_favorites (user_id, entity_type, entity_id)
                    VALUES ($1, $2, $3)
                `, [fav.userId, fav.entityType, fav.entityId]);
            }
        }

        // Seed search history
        const searches = [
            { userId: userMap['alice.progressive@example.com'], query: 'Bernie Sanders', resultCount: 1 },
            { userId: userMap['alice.progressive@example.com'], query: 'climate change', resultCount: 5 },
            { userId: userMap['bob.conservative@example.com'], query: 'Ted Cruz', resultCount: 1 },
            { userId: userMap['testuser@example.com'], query: 'healthcare', resultCount: 8 }
        ];

        for (const search of searches) {
            if (search.userId) {
                await query(`
                    INSERT INTO user_searches (user_id, query, result_count)
                    VALUES ($1, $2, $3)
                `, [search.userId, search.query, search.resultCount]);
            }
        }

        console.log(`✅ Seeded user interactions`);
    }

    async getDatabaseStats() {
        const tables = [
            'users', 'congress_members', 'organizations', 'campaigns',
            'user_favorites', 'user_searches', 'campaign_signatures'
        ];
        
        const stats = {};
        for (const table of tables) {
            const result = await query(`SELECT COUNT(*) as count FROM ${table}`);
            stats[table] = parseInt(result.rows[0].count);
        }
        
        return stats;
    }

    async cleanup() {
        await closeDatabaseConnection();
        console.log('✅ Database connection closed');
    }
}

// CLI interface
async function runSeeding() {
    const seeder = new DatabaseSeeder();
    
    try {
        await seeder.init();
        
        const command = process.argv[2] || 'all';
        
        switch (command) {
            case 'all':
                await seeder.clearExistingData();
                await seeder.seedUsers();
                await seeder.seedCongressMembers();
                await seeder.seedOrganizations();
                await seeder.seedCampaigns();
                await seeder.seedUserInteractions();
                
                const stats = await seeder.getDatabaseStats();
                console.log('📊 Seeding Complete! Database Statistics:');
                Object.entries(stats).forEach(([table, count]) => {
                    console.log(`   ${table}: ${count} records`);
                });
                break;
                
            case 'users':
                await seeder.seedUsers();
                break;
                
            case 'congress':
                await seeder.seedCongressMembers();
                break;
                
            case 'organizations':
                await seeder.seedOrganizations();
                break;
                
            case 'campaigns':
                await seeder.seedCampaigns();
                break;
                
            case 'clear':
                await seeder.clearExistingData();
                console.log('✅ Seed data cleared');
                break;
                
            default:
                console.log('Usage: npm run seed [command]');
                console.log('Commands:');
                console.log('  all           - Seed all data (default)');
                console.log('  users         - Seed users only');
                console.log('  congress      - Seed congress members only');
                console.log('  organizations - Seed organizations only');
                console.log('  campaigns     - Seed campaigns only');
                console.log('  clear         - Clear existing seed data');
                break;
        }
        
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        process.exit(1);
    } finally {
        await seeder.cleanup();
    }
}

// Run seeding if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    runSeeding();
}

export { DatabaseSeeder, runSeeding };
export default DatabaseSeeder;