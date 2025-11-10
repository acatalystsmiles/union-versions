import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    user: 'postgres',
    host: 'localhost', 
    database: 'union_civic_platform',
    password: 'YourPasswordHere',
    port: 5432,
});

async function analyzeCurrentData() {
    try {
        console.log('🔍 Analyzing current congressional data...');
        
        // Check current congress members
        const membersResult = await pool.query('SELECT id, name, party, chamber, state, district FROM congress_members ORDER BY chamber, state, name');
        
        console.log('📊 Current Congress Members:');
        console.log(`Total: ${membersResult.rows.length}`);
        
        const chambers = {};
        const parties = {};
        const states = {};
        
        membersResult.rows.forEach(member => {
            chambers[member.chamber] = (chambers[member.chamber] || 0) + 1;
            parties[member.party] = (parties[member.party] || 0) + 1;
            states[member.state] = (states[member.state] || 0) + 1;
        });
        
        console.log('\n📋 Breakdown:');
        console.log('By Chamber:', chambers);
        console.log('By Party:', parties);
        console.log('By State:', Object.keys(states).length, 'states represented');
        
        // Check voting records
        const votesResult = await pool.query('SELECT COUNT(*) as count FROM congressional_votes');
        console.log(`\n🗳️ Voting Records: ${votesResult.rows[0].count}`);
        
        // Show sample data
        console.log('\n📝 Current Members:');
        membersResult.rows.forEach(member => {
            console.log(`- ${member.name} (${member.party}, ${member.state}-${member.chamber}${member.district ? ` D${member.district}` : ''})`);
        });
        
    } catch (error) {
        console.error('❌ Analysis failed:', error.message);
    } finally {
        await pool.end();
    }
}

analyzeCurrentData();