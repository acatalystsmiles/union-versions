#!/usr/bin/env node

/**
 * Union Civic Platform - Live Data Setup Assistant
 * Helps configure API keys and test connections for real-time data
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class LiveDataSetup {
    constructor() {
        this.envPath = path.join(__dirname, '.env');
        this.envExamplePath = path.join(__dirname, '.env.example');
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
    }

    async run() {
        console.log('🇺🇸 Union Civic Platform - Live Data Setup');
        console.log('=====================================\n');
        
        try {
            await this.checkExistingEnv();
            await this.setupProPublicaAPI();
            await this.setupOptionalAPIs();
            await this.testConnections();
            console.log('\n🎉 Setup complete! Your platform is ready for live data.');
        } catch (error) {
            console.error('❌ Setup failed:', error.message);
        } finally {
            this.rl.close();
        }
    }

    async checkExistingEnv() {
        console.log('🔍 Checking environment configuration...\n');
        
        if (!fs.existsSync(this.envPath)) {
            if (fs.existsSync(this.envExamplePath)) {
                fs.copyFileSync(this.envExamplePath, this.envPath);
                console.log('✅ Created .env file from .env.example');
            } else {
                await this.createBasicEnv();
            }
        } else {
            console.log('✅ Found existing .env file');
        }
    }

    async createBasicEnv() {
        const basicEnv = `# Union Civic Platform Configuration
NODE_ENV=development
PORT=3001

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=union_civic_platform
DB_USER=postgres
DB_PASSWORD=your_secure_password_here

# Security
JWT_SECRET=your_super_secure_jwt_secret_key_here_min_256_bits
SESSION_SECRET=your_session_secret_key_here

# ProPublica Congress API (Required for live data)
PROPUBLICA_API_KEY=your_propublica_api_key_here

# Optional: Social Media APIs
TWITTER_API_KEY=your_twitter_api_key_here
TWITTER_API_SECRET=your_twitter_api_secret_here
TWITTER_BEARER_TOKEN=your_twitter_bearer_token_here

# Optional: Reddit API
REDDIT_CLIENT_ID=your_reddit_client_id_here
REDDIT_CLIENT_SECRET=your_reddit_client_secret_here

# Redis (Optional but recommended)
REDIS_HOST=localhost
REDIS_PORT=6379

# Security Features
SECURITY_HEADERS_ENABLED=true
AUDIT_LOGGING_ENABLED=true
PRIVACY_MANAGEMENT_ENABLED=true
`;

        fs.writeFileSync(this.envPath, basicEnv);
        console.log('✅ Created basic .env file');
    }

    async setupProPublicaAPI() {
        console.log('\n📊 Setting up ProPublica Congress API');
        console.log('=====================================');
        console.log('This is the MOST IMPORTANT API for live congressional data.\n');
        
        console.log('🔗 Steps to get your FREE ProPublica API key:');
        console.log('1. Visit: https://www.propublica.org/datastore/api/propublica-congress-api');
        console.log('2. Click "Request an API Key"');
        console.log('3. Fill out the form:');
        console.log('   - Purpose: "Civic engagement and education platform"');
        console.log('   - Organization: Your name or organization');
        console.log('   - Use case: "Non-commercial civic transparency tool"');
        console.log('4. Submit and get your key (usually instant)\n');

        const hasKey = await this.askYesNo('Do you have a ProPublica API key? (y/n): ');
        
        if (hasKey) {
            const apiKey = await this.askQuestion('Enter your ProPublica API key: ');
            await this.updateEnvVariable('PROPUBLICA_API_KEY', apiKey.trim());
            console.log('✅ ProPublica API key saved!');
        } else {
            console.log('\n⏳ Please get your ProPublica API key first, then run this setup again.');
            console.log('💡 Tip: Keep this terminal open and open the ProPublica link in your browser.');
            
            const waitForKey = await this.askYesNo('\nWould you like to wait and enter the key now? (y/n): ');
            if (waitForKey) {
                console.log('\n⌛ Waiting for you to get the API key...');
                const apiKey = await this.askQuestion('Paste your ProPublica API key here: ');
                await this.updateEnvVariable('PROPUBLICA_API_KEY', apiKey.trim());
                console.log('✅ ProPublica API key saved!');
            } else {
                throw new Error('ProPublica API key required for live data');
            }
        }
    }

    async setupOptionalAPIs() {
        console.log('\n🔧 Optional API Configuration');
        console.log('=============================');
        console.log('These APIs enhance the platform but aren\'t required:\n');

        const wantOptional = await this.askYesNo('Would you like to configure Twitter/Reddit APIs for social sentiment? (y/n): ');
        
        if (wantOptional) {
            console.log('\n🐦 Twitter API (for social sentiment analysis):');
            console.log('Visit: https://developer.twitter.com/ and apply for developer account');
            
            const hasTwitter = await this.askYesNo('Do you have Twitter API keys? (y/n): ');
            if (hasTwitter) {
                const twitterKey = await this.askQuestion('Twitter API Key: ');
                const twitterSecret = await this.askQuestion('Twitter API Secret: ');
                const twitterBearer = await this.askQuestion('Twitter Bearer Token: ');
                
                await this.updateEnvVariable('TWITTER_API_KEY', twitterKey.trim());
                await this.updateEnvVariable('TWITTER_API_SECRET', twitterSecret.trim());
                await this.updateEnvVariable('TWITTER_BEARER_TOKEN', twitterBearer.trim());
                console.log('✅ Twitter API configured!');
            }

            console.log('\n🤖 Reddit API (for community sentiment):');
            console.log('Visit: https://www.reddit.com/prefs/apps and create an application');
            
            const hasReddit = await this.askYesNo('Do you have Reddit API credentials? (y/n): ');
            if (hasReddit) {
                const redditId = await this.askQuestion('Reddit Client ID: ');
                const redditSecret = await this.askQuestion('Reddit Client Secret: ');
                
                await this.updateEnvVariable('REDDIT_CLIENT_ID', redditId.trim());
                await this.updateEnvVariable('REDDIT_CLIENT_SECRET', redditSecret.trim());
                console.log('✅ Reddit API configured!');
            }
        }
    }

    async testConnections() {
        console.log('\n🧪 Testing API Connections');
        console.log('==========================\n');

        try {
            // Test ProPublica API
            const envContent = fs.readFileSync(this.envPath, 'utf8');
            const propublicaKey = this.extractEnvValue(envContent, 'PROPUBLICA_API_KEY');
            
            if (propublicaKey && propublicaKey !== 'your_propublica_api_key_here') {
                console.log('🔄 Testing ProPublica API connection...');
                
                const testResult = await this.testProPublicaAPI(propublicaKey);
                if (testResult.success) {
                    console.log(`✅ ProPublica API working! Found ${testResult.memberCount} congressional members`);
                    console.log(`📊 Current Congress: ${testResult.congress}`);
                } else {
                    console.log(`❌ ProPublica API test failed: ${testResult.error}`);
                }
            } else {
                console.log('⏭️ Skipping ProPublica test - no valid API key configured');
            }

        } catch (error) {
            console.log(`⚠️ Connection test error: ${error.message}`);
        }
    }

    async testProPublicaAPI(apiKey) {
        try {
            const fetch = (await import('node-fetch')).default;
            const response = await fetch('https://api.propublica.org/congress/v1/118/house/members.json', {
                headers: {
                    'X-API-Key': apiKey,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                return {
                    success: true,
                    memberCount: data.results?.[0]?.members?.length || 0,
                    congress: data.results?.[0]?.congress || '118'
                };
            } else {
                return {
                    success: false,
                    error: `HTTP ${response.status}: ${response.statusText}`
                };
            }
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    async updateEnvVariable(key, value) {
        let envContent = fs.readFileSync(this.envPath, 'utf8');
        
        const regex = new RegExp(`^${key}=.*$`, 'm');
        if (regex.test(envContent)) {
            envContent = envContent.replace(regex, `${key}=${value}`);
        } else {
            envContent += `\n${key}=${value}`;
        }
        
        fs.writeFileSync(this.envPath, envContent);
    }

    extractEnvValue(envContent, key) {
        const regex = new RegExp(`^${key}=(.*)$`, 'm');
        const match = envContent.match(regex);
        return match ? match[1].trim() : null;
    }

    async askQuestion(question) {
        return new Promise((resolve) => {
            this.rl.question(question, (answer) => {
                resolve(answer);
            });
        });
    }

    async askYesNo(question) {
        const answer = await this.askQuestion(question);
        return answer.toLowerCase().startsWith('y');
    }
}

// Run the setup if this file is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const setup = new LiveDataSetup();
    setup.run().catch(console.error);
}

export default LiveDataSetup;