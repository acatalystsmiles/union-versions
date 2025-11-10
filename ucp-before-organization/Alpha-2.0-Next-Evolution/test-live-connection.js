#!/usr/bin/env node

/**
 * Union Civic Platform - Live Data Connection Test
 * Quick test to verify APIs are working and fetch sample data
 */

import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class LiveConnectionTest {
    constructor() {
        this.loadEnvironment();
    }

    loadEnvironment() {
        const envPath = path.join(__dirname, '.env');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            const envVars = {};
            
            envContent.split('\n').forEach(line => {
                const [key, ...valueParts] = line.trim().split('=');
                if (key && valueParts.length > 0) {
                    envVars[key] = valueParts.join('=');
                }
            });

            Object.assign(process.env, envVars);
        }
    }

    async runTests() {
        console.log('🧪 Union Civic Platform - Live Connection Test');
        console.log('==============================================\n');

        const tests = [
            { name: 'ProPublica Congress API', test: () => this.testProPublicaAPI() },
            { name: 'Twitter API', test: () => this.testTwitterAPI() },
            { name: 'Reddit API', test: () => this.testRedditAPI() }
        ];

        const results = [];

        for (const { name, test } of tests) {
            console.log(`🔄 Testing ${name}...`);
            try {
                const result = await test();
                if (result.success) {
                    console.log(`✅ ${name}: ${result.message}`);
                    results.push({ name, status: 'success', data: result.data });
                } else {
                    console.log(`❌ ${name}: ${result.message}`);
                    results.push({ name, status: 'failed', error: result.message });
                }
            } catch (error) {
                console.log(`⚠️ ${name}: ${error.message}`);
                results.push({ name, status: 'error', error: error.message });
            }
            console.log('');
        }

        this.displaySummary(results);
        return results;
    }

    async testProPublicaAPI() {
        const apiKey = process.env.PROPUBLICA_API_KEY;
        
        if (!apiKey || apiKey === 'your_propublica_api_key_here') {
            return {
                success: false,
                message: 'No API key configured. Run setup-live-data.js first.'
            };
        }

        try {
            const response = await fetch('https://api.propublica.org/congress/v1/118/house/members.json', {
                headers: {
                    'X-API-Key': apiKey,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                const members = data.results?.[0]?.members || [];
                
                return {
                    success: true,
                    message: `Connected! Found ${members.length} House members for 118th Congress`,
                    data: {
                        memberCount: members.length,
                        sampleMembers: members.slice(0, 3).map(m => ({
                            name: `${m.first_name} ${m.last_name}`,
                            party: m.party,
                            state: m.state
                        }))
                    }
                };
            } else {
                return {
                    success: false,
                    message: `HTTP ${response.status}: ${response.statusText}`
                };
            }
        } catch (error) {
            return {
                success: false,
                message: `Connection failed: ${error.message}`
            };
        }
    }

    async testTwitterAPI() {
        const bearerToken = process.env.TWITTER_BEARER_TOKEN;
        
        if (!bearerToken || bearerToken === 'your_twitter_bearer_token_here') {
            return {
                success: false,
                message: 'No Bearer Token configured (optional)'
            };
        }

        try {
            const response = await fetch('https://api.twitter.com/2/tweets/search/recent?query=congress&max_results=10', {
                headers: {
                    'Authorization': `Bearer ${bearerToken}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                return {
                    success: true,
                    message: `Connected! Found ${data.data?.length || 0} recent tweets about Congress`,
                    data: {
                        tweetCount: data.data?.length || 0,
                        sampleTweets: data.data?.slice(0, 2).map(t => t.text.substring(0, 100) + '...') || []
                    }
                };
            } else {
                return {
                    success: false,
                    message: `HTTP ${response.status}: ${response.statusText}`
                };
            }
        } catch (error) {
            return {
                success: false,
                message: `Connection failed: ${error.message}`
            };
        }
    }

    async testRedditAPI() {
        const clientId = process.env.REDDIT_CLIENT_ID;
        const clientSecret = process.env.REDDIT_CLIENT_SECRET;
        
        if (!clientId || clientId === 'your_reddit_client_id_here') {
            return {
                success: false,
                message: 'No Client ID configured (optional)'
            };
        }

        try {
            // Reddit requires user-agent and basic auth for API access
            const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
            
            const tokenResponse = await fetch('https://www.reddit.com/api/v1/access_token', {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'UnionCivicPlatform/1.0'
                },
                body: 'grant_type=client_credentials'
            });

            if (tokenResponse.ok) {
                const tokenData = await tokenResponse.json();
                
                const response = await fetch('https://oauth.reddit.com/r/politics/hot.json?limit=5', {
                    headers: {
                        'Authorization': `Bearer ${tokenData.access_token}`,
                        'User-Agent': 'UnionCivicPlatform/1.0'
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    const posts = data.data?.children || [];
                    
                    return {
                        success: true,
                        message: `Connected! Found ${posts.length} hot posts in r/politics`,
                        data: {
                            postCount: posts.length,
                            samplePosts: posts.slice(0, 2).map(p => p.data.title.substring(0, 100) + '...')
                        }
                    };
                }
            }

            return {
                success: false,
                message: 'Authentication failed'
            };
        } catch (error) {
            return {
                success: false,
                message: `Connection failed: ${error.message}`
            };
        }
    }

    displaySummary(results) {
        console.log('📊 CONNECTION TEST SUMMARY');
        console.log('=========================');
        
        const successful = results.filter(r => r.status === 'success');
        const failed = results.filter(r => r.status === 'failed' || r.status === 'error');

        console.log(`✅ Successful: ${successful.length}`);
        console.log(`❌ Failed: ${failed.length}\n`);

        if (successful.length > 0) {
            console.log('🎉 Working APIs:');
            successful.forEach(result => {
                console.log(`  • ${result.name}`);
                if (result.data?.sampleMembers) {
                    console.log(`    Sample members: ${result.data.sampleMembers.map(m => `${m.name} (${m.party}-${m.state})`).join(', ')}`);
                }
            });
            console.log('');
        }

        if (failed.length > 0) {
            console.log('⚠️ Issues found:');
            failed.forEach(result => {
                console.log(`  • ${result.name}: ${result.error}`);
            });
            console.log('');
        }

        console.log('🚀 Next Steps:');
        if (successful.some(r => r.name === 'ProPublica Congress API')) {
            console.log('  ✅ Ready to sync live congressional data!');
            console.log('  📊 Run: npm run sync-data');
            console.log('  🌐 Start server: npm start');
        } else {
            console.log('  🔑 Get ProPublica API key: https://www.propublica.org/datastore/api/propublica-congress-api');
            console.log('  ⚙️ Run setup: node setup-live-data.js');
        }
    }
}

// Run tests if this file is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const test = new LiveConnectionTest();
    test.runTests().catch(console.error);
}

export default LiveConnectionTest;