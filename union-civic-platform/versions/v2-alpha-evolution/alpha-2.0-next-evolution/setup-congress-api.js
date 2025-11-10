#!/usr/bin/env node

/**
 * Union Civic Platform - Congress.gov API Setup
 * Setup assistant for the official Library of Congress API
 * (Replacement for ProPublica Congress API which was discontinued)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';
import fetch from 'node-fetch';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class CongressAPISetup {
    constructor() {
        this.envPath = path.join(__dirname, '.env');
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
    }

    async run() {
        console.log('🏛️ Union Civic Platform - Congress.gov API Setup');
        console.log('=================================================\n');
        
        console.log('📰 ProPublica Update:');
        console.log('The ProPublica Congress API was discontinued in July 2024.');
        console.log('We\'re now using the OFFICIAL Congress.gov API from the Library of Congress!\n');
        
        console.log('✨ Benefits of Congress.gov API:');
        console.log('• Official government source (Library of Congress)');
        console.log('• More comprehensive data than ProPublica');
        console.log('• 5,000 free requests per hour');
        console.log('• No risk of shutdown (official source)');
        console.log('• Up-to-date with latest congressional activities\n');
        
        try {
            await this.setupCongressAPI();
            await this.testConnection();
            console.log('\n🎉 Setup complete! Your platform now uses official congressional data.');
        } catch (error) {
            console.error('❌ Setup failed:', error.message);
        } finally {
            this.rl.close();
        }
    }

    async setupCongressAPI() {
        console.log('🔑 Setting up Congress.gov API Access');
        console.log('=====================================\n');
        
        console.log('🔗 Steps to get your FREE Congress.gov API key:');
        console.log('1. Visit: https://api.congress.gov/sign-up/');
        console.log('2. Fill out the registration form:');
        console.log('   - Name: Your name');
        console.log('   - Email: Your email address');
        console.log('   - Organization: Your name/organization (optional)');
        console.log('   - Intended Use: "Civic engagement and education platform"');
        console.log('3. Check your email for the API key (usually instant)');
        console.log('4. Copy the API key from the email\n');

        const hasKey = await this.askYesNo('Do you have a Congress.gov API key? (y/n): ');
        
        if (hasKey) {
            const apiKey = await this.askQuestion('Enter your Congress.gov API key: ');
            await this.updateEnvVariable('CONGRESS_API_KEY', apiKey.trim());
            
            // Also remove old ProPublica key reference
            await this.updateEnvVariable('PROPUBLICA_API_KEY', '# Discontinued - using Congress.gov API instead');
            
            console.log('✅ Congress.gov API key saved!');
        } else {
            console.log('\n⏳ Please get your Congress.gov API key first.');
            console.log('💡 It\'s completely free and takes less than 2 minutes!');
            
            const waitForKey = await this.askYesNo('\nWould you like to get the key now and enter it? (y/n): ');
            if (waitForKey) {
                console.log('\n⌛ Go to: https://api.congress.gov/sign-up/');
                console.log('📧 Check your email after signing up...');
                
                const apiKey = await this.askQuestion('Paste your Congress.gov API key here: ');
                await this.updateEnvVariable('CONGRESS_API_KEY', apiKey.trim());
                await this.updateEnvVariable('PROPUBLICA_API_KEY', '# Discontinued - using Congress.gov API instead');
                
                console.log('✅ Congress.gov API key saved!');
            } else {
                throw new Error('Congress.gov API key required for live data');
            }
        }
    }

    async testConnection() {
        console.log('\n🧪 Testing Congress.gov API Connection');
        console.log('======================================\n');

        try {
            const envContent = fs.readFileSync(this.envPath, 'utf8');
            const apiKey = this.extractEnvValue(envContent, 'CONGRESS_API_KEY');
            
            if (!apiKey || apiKey.startsWith('#')) {
                throw new Error('No valid API key found');
            }

            console.log('🔄 Testing connection to Congress.gov...');
            
            const testResult = await this.testCongressAPI(apiKey);
            
            if (testResult.success) {
                console.log('✅ Congress.gov API working perfectly!');
                console.log(`📊 Available Congresses: ${testResult.congressCount}`);
                console.log(`🏛️ Current Congress: ${testResult.currentCongress}`);
                
                if (testResult.sampleMembers && testResult.sampleMembers.length > 0) {
                    console.log('\n👥 Sample Congressional Members:');
                    testResult.sampleMembers.forEach(member => {
                        console.log(`  • ${member.name} (${member.party}) - ${member.state}`);
                    });
                }
            } else {
                console.log(`❌ Connection test failed: ${testResult.error}`);
                throw new Error(`API test failed: ${testResult.error}`);
            }

        } catch (error) {
            console.error(`❌ Test failed: ${error.message}`);
            throw error;
        }
    }

    async testCongressAPI(apiKey) {
        try {
            // First test - get list of congresses
            const congressResponse = await fetch('https://api.congress.gov/v3/congress?format=json&limit=5', {
                headers: {
                    'X-Api-Key': apiKey,
                    'Content-Type': 'application/json'
                }
            });

            if (!congressResponse.ok) {
                return {
                    success: false,
                    error: `HTTP ${congressResponse.status}: ${congressResponse.statusText}`
                };
            }

            const congressData = await congressResponse.json();
            
            // Second test - get some House members
            const membersResponse = await fetch('https://api.congress.gov/v3/member/118/house?format=json&limit=5', {
                headers: {
                    'X-Api-Key': apiKey,
                    'Content-Type': 'application/json'
                }
            });

            let sampleMembers = [];
            if (membersResponse.ok) {
                const membersData = await membersResponse.json();
                sampleMembers = membersData.members?.slice(0, 3).map(member => ({
                    name: `${member.firstName} ${member.lastName}`,
                    party: member.partyName,
                    state: member.state
                })) || [];
            }

            return {
                success: true,
                congressCount: congressData.congresses?.length || 0,
                currentCongress: '118th (2023-2025)',
                sampleMembers
            };

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    async updateEnvVariable(key, value) {
        let envContent = '';
        
        if (fs.existsSync(this.envPath)) {
            envContent = fs.readFileSync(this.envPath, 'utf8');
        }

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

// Run setup if this file is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const setup = new CongressAPISetup();
    setup.run().catch(console.error);
}

export default CongressAPISetup;