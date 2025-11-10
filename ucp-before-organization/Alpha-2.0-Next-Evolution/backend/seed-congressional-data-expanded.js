import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'union_civic_platform',
    password: 'YourPasswordHere',
    port: 5432,
});

// Comprehensive congressional members data (40 members total)
const congressionalMembers = [
    // SENATE DEMOCRATS
    { id: 'schumer-charles', name: 'Charles E. Schumer', party: 'Democratic', chamber: 'Senate', state: 'NY', district: null, title: 'Senator', position: [-0.7, 0.4, -0.1] },
    { id: 'warren-elizabeth', name: 'Elizabeth Warren', party: 'Democratic', chamber: 'Senate', state: 'MA', district: null, title: 'Senator', position: [-0.8, 0.6, 0.2] },
    { id: 'sanders-bernie', name: 'Bernie Sanders', party: 'Independent', chamber: 'Senate', state: 'VT', district: null, title: 'Senator', position: [-1.0, 0.8, 0.4] },
    { id: 'harris-kamala', name: 'Kamala D. Harris', party: 'Democratic', chamber: 'Senate', state: 'CA', district: null, title: 'Senator', position: [-0.6, 0.5, 0.1] },
    { id: 'booker-cory', name: 'Cory A. Booker', party: 'Democratic', chamber: 'Senate', state: 'NJ', district: null, title: 'Senator', position: [-0.7, 0.6, 0.3] },
    { id: 'klobuchar-amy', name: 'Amy Klobuchar', party: 'Democratic', chamber: 'Senate', state: 'MN', district: null, title: 'Senator', position: [-0.5, 0.3, -0.1] },
    { id: 'durbin-richard', name: 'Richard J. Durbin', party: 'Democratic', chamber: 'Senate', state: 'IL', district: null, title: 'Senator', position: [-0.6, 0.4, 0.0] },
    { id: 'whitehouse-sheldon', name: 'Sheldon Whitehouse', party: 'Democratic', chamber: 'Senate', state: 'RI', district: null, title: 'Senator', position: [-0.7, 0.5, 0.2] },

    // SENATE REPUBLICANS  
    { id: 'mcconnell-mitch', name: 'Mitch McConnell', party: 'Republican', chamber: 'Senate', state: 'KY', district: null, title: 'Senator', position: [0.8, -0.6, -0.3] },
    { id: 'cruz-ted', name: 'Ted Cruz', party: 'Republican', chamber: 'Senate', state: 'TX', district: null, title: 'Senator', position: [0.9, -0.7, -0.4] },
    { id: 'cotton-tom', name: 'Tom Cotton', party: 'Republican', chamber: 'Senate', state: 'AR', district: null, title: 'Senator', position: [0.8, -0.6, -0.2] },
    { id: 'hawley-josh', name: 'Josh Hawley', party: 'Republican', chamber: 'Senate', state: 'MO', district: null, title: 'Senator', position: [0.7, -0.6, -0.4] },
    { id: 'collins-susan', name: 'Susan Collins', party: 'Republican', chamber: 'Senate', state: 'ME', district: null, title: 'Senator', position: [0.3, 0.1, -0.2] },
    { id: 'romney-mitt', name: 'Mitt Romney', party: 'Republican', chamber: 'Senate', state: 'UT', district: null, title: 'Senator', position: [0.4, -0.2, 0.1] },
    { id: 'cornyn-john', name: 'John Cornyn', party: 'Republican', chamber: 'Senate', state: 'TX', district: null, title: 'Senator', position: [0.7, -0.5, -0.3] },

    // SENATE INDEPENDENTS
    { id: 'sinema-kyrsten', name: 'Kyrsten Sinema', party: 'Independent', chamber: 'Senate', state: 'AZ', district: null, title: 'Senator', position: [-0.1, 0.1, -0.3] },
    { id: 'king-angus', name: 'Angus King', party: 'Independent', chamber: 'Senate', state: 'ME', district: null, title: 'Senator', position: [-0.3, 0.2, 0.1] },

    // HOUSE DEMOCRATS
    { id: 'pelosi-nancy', name: 'Nancy Pelosi', party: 'Democratic', chamber: 'House', state: 'CA', district: '5', title: 'Representative', position: [-0.7, 0.5, 0.1] },
    { id: 'ocasio-cortez-alexandria', name: 'Alexandria Ocasio-Cortez', party: 'Democratic', chamber: 'House', state: 'NY', district: '14', title: 'Representative', position: [-0.9, 0.8, 0.5] },
    { id: 'omar-ilhan', name: 'Ilhan Omar', party: 'Democratic', chamber: 'House', state: 'MN', district: '5', title: 'Representative', position: [-0.8, 0.7, 0.6] },
    { id: 'tlaib-rashida', name: 'Rashida Tlaib', party: 'Democratic', chamber: 'House', state: 'MI', district: '12', title: 'Representative', position: [-0.9, 0.7, 0.5] },
    { id: 'pressley-ayanna', name: 'Ayanna Pressley', party: 'Democratic', chamber: 'House', state: 'MA', district: '7', title: 'Representative', position: [-0.8, 0.6, 0.4] },
    { id: 'porter-katie', name: 'Katie Porter', party: 'Democratic', chamber: 'House', state: 'CA', district: '47', title: 'Representative', position: [-0.8, 0.6, 0.3] },
    { id: 'jeffries-hakeem', name: 'Hakeem Jeffries', party: 'Democratic', chamber: 'House', state: 'NY', district: '8', title: 'Representative', position: [-0.6, 0.4, 0.1] },
    { id: 'clyburn-james', name: 'James E. Clyburn', party: 'Democratic', chamber: 'House', state: 'SC', district: '6', title: 'Representative', position: [-0.5, 0.3, 0.0] },
    { id: 'hoyer-steny', name: 'Steny H. Hoyer', party: 'Democratic', chamber: 'House', state: 'MD', district: '5', title: 'Representative', position: [-0.5, 0.3, -0.2] },
    { id: 'waters-maxine', name: 'Maxine Waters', party: 'Democratic', chamber: 'House', state: 'CA', district: '43', title: 'Representative', position: [-0.7, 0.5, 0.2] },

    // HOUSE REPUBLICANS
    { id: 'mccarthy-kevin', name: 'Kevin McCarthy', party: 'Republican', chamber: 'House', state: 'CA', district: '20', title: 'Representative', position: [0.7, -0.5, -0.2] },
    { id: 'jordan-jim', name: 'Jim Jordan', party: 'Republican', chamber: 'House', state: 'OH', district: '4', title: 'Representative', position: [0.8, -0.7, -0.4] },
    { id: 'greene-marjorie', name: 'Marjorie Taylor Greene', party: 'Republican', chamber: 'House', state: 'GA', district: '14', title: 'Representative', position: [0.9, -0.8, -0.5] },
    { id: 'gaetz-matt', name: 'Matt Gaetz', party: 'Republican', chamber: 'House', state: 'FL', district: '1', title: 'Representative', position: [0.8, -0.7, -0.4] },
    { id: 'boebert-lauren', name: 'Lauren Boebert', party: 'Republican', chamber: 'House', state: 'CO', district: '3', title: 'Representative', position: [0.8, -0.6, -0.3] },
    { id: 'scalise-steve', name: 'Steve Scalise', party: 'Republican', chamber: 'House', state: 'LA', district: '1', title: 'Representative', position: [0.7, -0.5, -0.2] },
    { id: 'stefanik-elise', name: 'Elise Stefanik', party: 'Republican', chamber: 'House', state: 'NY', district: '21', title: 'Representative', position: [0.6, -0.4, -0.1] },
    { id: 'roy-chip', name: 'Chip Roy', party: 'Republican', chamber: 'House', state: 'TX', district: '21', title: 'Representative', position: [0.8, -0.6, -0.3] },
    { id: 'massie-thomas', name: 'Thomas Massie', party: 'Republican', chamber: 'House', state: 'KY', district: '4', title: 'Representative', position: [0.7, -0.5, -0.2] },
    { id: 'gohmert-louie', name: 'Louie Gohmert', party: 'Republican', chamber: 'House', state: 'TX', district: '1', title: 'Representative', position: [0.8, -0.7, -0.4] },

    // MODERATE REPUBLICANS
    { id: 'cheney-liz', name: 'Liz Cheney', party: 'Republican', chamber: 'House', state: 'WY', district: '1', title: 'Representative', position: [0.4, -0.2, 0.1] },
    { id: 'kinzinger-adam', name: 'Adam Kinzinger', party: 'Republican', chamber: 'House', state: 'IL', district: '16', title: 'Representative', position: [0.3, -0.1, 0.2] },

    // MODERATE DEMOCRATS
    { id: 'manchin-joe', name: 'Joe Manchin III', party: 'Democratic', chamber: 'Senate', state: 'WV', district: null, title: 'Senator', position: [-0.2, 0.1, -0.2] },
    { id: 'gottheimer-josh', name: 'Josh Gottheimer', party: 'Democratic', chamber: 'House', state: 'NJ', district: '5', title: 'Representative', position: [-0.3, 0.2, -0.1] }
];

// Sample voting records
const sampleVotingRecords = [
    {
        member_id: 'sanders-bernie',
        bill_id: 'hr1234-117',
        bill_title: 'Infrastructure Investment and Jobs Act',
        bill_description: 'A bill to authorize funds for Federal-aid highways, highway safety programs, and transit programs.',
        vote_position: 'Yes',
        vote_date: '2023-08-10',
        roll_call_number: 314,
        session: 117,
        chamber: 'Senate',
        bill_categories: ['Infrastructure', 'Transportation', 'Jobs']
    },
    {
        member_id: 'mcconnell-mitch',
        bill_id: 'hr1234-117',
        bill_title: 'Infrastructure Investment and Jobs Act',
        bill_description: 'A bill to authorize funds for Federal-aid highways, highway safety programs, and transit programs.',
        vote_position: 'Yes',
        vote_date: '2023-08-10',
        roll_call_number: 314,
        session: 117,
        chamber: 'Senate',
        bill_categories: ['Infrastructure', 'Transportation', 'Jobs']
    },
    {
        member_id: 'ocasio-cortez-alexandria',
        bill_id: 'hr5678-117',
        bill_title: 'Build Back Better Act',
        bill_description: 'To provide investments in care economy, universal pre-K, and climate.',
        vote_position: 'Yes',
        vote_date: '2023-11-19',
        roll_call_number: 385,
        session: 117,
        chamber: 'House',
        bill_categories: ['Climate', 'Social Programs', 'Economy']
    },
    {
        member_id: 'jordan-jim',
        bill_id: 'hr5678-117',
        bill_title: 'Build Back Better Act',
        bill_description: 'To provide investments in care economy, universal pre-K, and climate.',
        vote_position: 'No',
        vote_date: '2023-11-19',
        roll_call_number: 385,
        session: 117,
        chamber: 'House',
        bill_categories: ['Climate', 'Social Programs', 'Economy']
    },
    {
        member_id: 'warren-elizabeth',
        bill_id: 'hr9876-117',
        bill_title: 'Voting Rights Advancement Act',
        bill_description: 'To restore and strengthen voting rights.',
        vote_position: 'Yes',
        vote_date: '2023-09-15',
        roll_call_number: 298,
        session: 117,
        chamber: 'Senate',
        bill_categories: ['Voting Rights', 'Civil Rights', 'Democracy']
    },
    {
        member_id: 'cruz-ted',
        bill_id: 'hr9876-117',
        bill_title: 'Voting Rights Advancement Act',
        bill_description: 'To restore and strengthen voting rights.',
        vote_position: 'No',
        vote_date: '2023-09-15',
        roll_call_number: 298,
        session: 117,
        chamber: 'Senate',
        bill_categories: ['Voting Rights', 'Civil Rights', 'Democracy']
    }
];

async function seedCongressionalData() {
    try {
        console.log('🌱 Starting congressional data seeding...');
        
        // First, clean up any duplicate entries
        console.log('🧹 Cleaning up duplicate entries...');
        await pool.query('DELETE FROM congressional_votes');
        await pool.query('DELETE FROM congress_members WHERE id IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY name ORDER BY created_at) as rn FROM congress_members) t WHERE t.rn > 1)');
        
        console.log('👥 Inserting congressional members...');
        
        let insertedCount = 0;
        let updatedCount = 0;
        
        for (const member of congressionalMembers) {
            const insertQuery = `
                INSERT INTO congress_members (
                    id, name, party, chamber, state, district, title, position, 
                    in_office, total_votes, missed_votes, created_at, updated_at
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, 
                    true, $9, $10, NOW(), NOW()
                )
                ON CONFLICT (id) 
                DO UPDATE SET 
                    name = EXCLUDED.name,
                    party = EXCLUDED.party,
                    chamber = EXCLUDED.chamber,
                    state = EXCLUDED.state,
                    district = EXCLUDED.district,
                    title = EXCLUDED.title,
                    position = EXCLUDED.position,
                    updated_at = NOW()
            `;
            
            const totalVotes = Math.floor(Math.random() * 500) + 100; // 100-600 votes
            const missedVotes = Math.floor(Math.random() * 20); // 0-20 missed votes
            
            try {
                const result = await pool.query(insertQuery, [
                    member.id,
                    member.name,
                    member.party,
                    member.chamber,
                    member.state,
                    member.district,
                    member.title,
                    member.position,
                    totalVotes,
                    missedVotes
                ]);
                
                insertedCount++;
            } catch (error) {
                updatedCount++;
                console.log(`Updated existing member: ${member.name}`);
            }
        }
        
        console.log(`✅ Processed ${insertedCount} new members, updated ${updatedCount} existing members`);
        
        // Insert voting records
        console.log('🗳️ Inserting sample voting records...');
        
        for (const vote of sampleVotingRecords) {
            const voteQuery = `
                INSERT INTO congressional_votes (
                    member_id, bill_id, bill_title, bill_description, 
                    vote_position, vote_date, roll_call_number, session, 
                    chamber, bill_categories, created_at
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW()
                )
            `;
            
            await pool.query(voteQuery, [
                vote.member_id,
                vote.bill_id,
                vote.bill_title,
                vote.bill_description,
                vote.vote_position,
                vote.vote_date,
                vote.roll_call_number,
                vote.session,
                vote.chamber,
                JSON.stringify(vote.bill_categories)
            ]);
        }
        
        console.log(`✅ Inserted ${sampleVotingRecords.length} voting records`);
        
        // Generate additional random voting records for variety
        console.log('🎲 Generating additional voting records...');
        const bills = [
            { id: 'hr2345-117', title: 'Healthcare Access Act', categories: ['Healthcare', 'Insurance'] },
            { id: 'hr3456-117', title: 'Climate Action Now Act', categories: ['Climate', 'Environment'] },
            { id: 'hr4567-117', title: 'Tax Reform Act', categories: ['Taxation', 'Economy'] },
            { id: 'hr5678-117', title: 'Education Investment Act', categories: ['Education', 'Children'] }
        ];
        
        let additionalVotes = 0;
        for (const member of congressionalMembers.slice(0, 20)) { // First 20 members
            for (const bill of bills) {
                const votePosition = Math.random() > 0.5 ? 'Yes' : 'No';
                const voteDate = new Date(2023, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);
                
                const voteQuery = `
                    INSERT INTO congressional_votes (
                        member_id, bill_id, bill_title, bill_description,
                        vote_position, vote_date, roll_call_number, session,
                        chamber, bill_categories, created_at
                    ) VALUES (
                        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW()
                    )
                `;
                
                await pool.query(voteQuery, [
                    member.id,
                    bill.id,
                    bill.title,
                    `A bill related to ${bill.categories.join(' and ').toLowerCase()}.`,
                    votePosition,
                    voteDate.toISOString().split('T')[0],
                    Math.floor(Math.random() * 500) + 100,
                    117,
                    member.chamber,
                    JSON.stringify(bill.categories)
                ]);
                
                additionalVotes++;
            }
        }
        
        console.log(`✅ Generated ${additionalVotes} additional voting records`);
        
        // Final statistics
        const finalStats = await pool.query(`
            SELECT 
                COUNT(*) as total_members,
                COUNT(CASE WHEN chamber = 'House' THEN 1 END) as house_members,
                COUNT(CASE WHEN chamber = 'Senate' THEN 1 END) as senate_members,
                COUNT(CASE WHEN party = 'Democratic' THEN 1 END) as democrats,
                COUNT(CASE WHEN party = 'Republican' THEN 1 END) as republicans,
                COUNT(CASE WHEN party = 'Independent' THEN 1 END) as independents
            FROM congress_members
        `);
        
        const voteStats = await pool.query('SELECT COUNT(*) as total_votes FROM congressional_votes');
        
        const stats = finalStats.rows[0];
        console.log('\\n📊 Final Statistics:');
        console.log(`👥 Total Members: ${stats.total_members}`);
        console.log(`🏛️ House: ${stats.house_members} | Senate: ${stats.senate_members}`);
        console.log(`🔵 Democrats: ${stats.democrats} | 🔴 Republicans: ${stats.republicans} | ⚪ Independents: ${stats.independents}`);
        console.log(`🗳️ Total Voting Records: ${voteStats.rows[0].total_votes}`);
        
        console.log('\\n🎉 Congressional data seeding completed successfully!');
        
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        throw error;
    } finally {
        await pool.end();
    }
}

seedCongressionalData();