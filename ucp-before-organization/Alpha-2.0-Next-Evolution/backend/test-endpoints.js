import fetch from 'node-fetch';

async function testEndpoints() {
    console.log('🧪 Testing Union Civic Platform API endpoints...');
    
    const baseURL = 'http://localhost:3001';
    const endpoints = [
        { name: 'Health Check', url: '/health' },
        { name: 'Congress Members', url: '/api/congress/members' },
        { name: 'Congress Stats', url: '/api/congress/stats' },
        { name: 'Search Test', url: '/api/search?q=test&limit=5' },
        { name: 'Organizations', url: '/api/organizations' },
        { name: 'Campaigns', url: '/api/campaigns' }
    ];

    for (const endpoint of endpoints) {
        try {
            const response = await fetch(`${baseURL}${endpoint.url}`);
            const data = await response.json();
            
            if (response.ok) {
                console.log(`✅ ${endpoint.name}: ${response.status} OK`);
                if (data.data) {
                    const count = Array.isArray(data.data) ? data.data.length : 
                                  data.data.members ? data.data.members.length :
                                  data.data.results ? data.data.results.length : 'N/A';
                    console.log(`   📊 Records: ${count}`);
                }
            } else {
                console.log(`❌ ${endpoint.name}: ${response.status} ${data.error?.message || 'Error'}`);
            }
        } catch (error) {
            console.log(`❌ ${endpoint.name}: Connection failed - ${error.message}`);
        }
    }

    console.log('\n🎯 API endpoint testing complete!');
}

testEndpoints().catch(console.error);