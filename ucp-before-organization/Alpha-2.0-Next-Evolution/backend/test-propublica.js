import dotenv from 'dotenv';
import propublicaService from './src/services/propublicaService.js';

// Load environment variables
dotenv.config();

async function testProPublicaIntegration() {
    console.log('🧪 Testing ProPublica API Integration');
    console.log('====================================');
    
    try {
        // Test 1: Check configuration
        console.log('\n📋 Test 1: API Configuration');
        const isConfigured = propublicaService.isConfigured();
        console.log(`API Key configured: ${isConfigured ? '✅ YES' : '❌ NO'}`);
        
        if (!isConfigured) {
            console.log('⚠️  To test with real data, set PROPUBLICA_API_KEY in .env file');
            console.log('📝 You can get a free API key from: https://www.propublica.org/datastore/api/propublica-congress-api');
            return;
        }
        
        // Test 2: API Connection
        console.log('\n🌐 Test 2: API Connection');
        const connectionTest = await propublicaService.testConnection();
        
        if (connectionTest.success) {
            console.log(`✅ ${connectionTest.message}`);
        } else {
            console.log(`❌ Connection failed: ${connectionTest.message}`);
            return;
        }
        
        // Test 3: Fetch Senate Members (smaller dataset for testing)
        console.log('\n👥 Test 3: Fetch Senate Members');
        const senateMembers = await propublicaService.getSenateMembers();
        console.log(`✅ Retrieved ${senateMembers.length} Senate members`);
        
        // Show sample data
        if (senateMembers.length > 0) {
            const sample = senateMembers[0];
            console.log('\\n📋 Sample Senate Member:');
            console.log(`   Name: ${sample.name}`);
            console.log(`   Party: ${sample.party}`);
            console.log(`   State: ${sample.state}`);
            console.log(`   Chamber: ${sample.chamber}`);
            console.log(`   In Office: ${sample.in_office}`);
            console.log(`   Position: [${sample.position.map(p => p.toFixed(2)).join(', ')}]`);
        }
        
        // Test 4: Fetch House Members (may take longer)
        console.log('\n🏛️ Test 4: Fetch House Members (this may take a moment...)');
        const houseMembers = await propublicaService.getHouseMembers();
        console.log(`✅ Retrieved ${houseMembers.length} House members`);
        
        // Test 5: Search functionality
        console.log('\n🔍 Test 5: Search Members');
        const searchResults = await propublicaService.searchMembers('sanders');
        console.log(`✅ Found ${searchResults.length} members matching 'sanders'`);
        
        if (searchResults.length > 0) {
            console.log('\\n📋 Search Results:');
            searchResults.forEach(member => {
                console.log(`   - ${member.name} (${member.party}-${member.state}) [${member.chamber}]`);
            });
        }
        
        // Test 6: Recent Votes
        console.log('\n🗳️ Test 6: Recent Votes');
        try {
            const recentVotes = await propublicaService.getRecentVotes(5);
            console.log(`✅ Retrieved ${recentVotes.length} recent votes`);
            
            if (recentVotes.length > 0) {
                console.log('\\n📋 Recent Votes:');
                recentVotes.slice(0, 3).forEach(vote => {
                    console.log(`   - ${vote.chamber.toUpperCase()}: ${vote.question || vote.description}`);
                    console.log(`     Date: ${vote.date}, Result: ${vote.result}`);
                });
            }
        } catch (error) {
            console.log(`⚠️  Recent votes test failed: ${error.message}`);
        }
        
        // Test 7: Recent Bills
        console.log('\n📜 Test 7: Recent Bills');
        try {
            const recentBills = await propublicaService.getRecentBills('introduced', 3);
            console.log(`✅ Retrieved ${recentBills.length} recent bills`);
            
            if (recentBills.length > 0) {
                console.log('\\n📋 Recent Bills:');
                recentBills.forEach(bill => {
                    console.log(`   - ${bill.bill_id}: ${bill.short_title || bill.title}`);
                    console.log(`     Sponsor: ${bill.sponsor_name} (${bill.sponsor_party}-${bill.sponsor_state})`);
                });
            }
        } catch (error) {
            console.log(`⚠️  Recent bills test failed: ${error.message}`);
        }
        
        // Summary
        console.log('\n📊 Test Summary');
        console.log('===============');
        console.log(`✅ ProPublica API integration successful!`);
        console.log(`📈 Data Retrieved:`);
        console.log(`   - ${senateMembers.length} Senate members`);
        console.log(`   - ${houseMembers.length} House members`);
        console.log(`   - ${searchResults.length} search results for 'sanders'`);
        console.log(`\\n🚀 Ready to integrate with main application!`);
        
    } catch (error) {
        console.error('❌ ProPublica API test failed:', error.message);
        console.error('Stack trace:', error.stack);
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\\n👋 Test interrupted by user');
    process.exit(0);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// Run the test
testProPublicaIntegration().catch(console.error);