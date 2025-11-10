#!/usr/bin/env node

/**
 * Debug script to examine the actual Congress.gov API response structure
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import congressDotGovService from './backend/src/services/congressDotGovService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class CongressAPIDebugger {
    constructor() {
        this.loadEnvironment();
    }

    loadEnvironment() {
        const envPath = path.join(__dirname, '.env');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            envContent.split('\n').forEach(line => {
                const [key, ...valueParts] = line.trim().split('=');
                if (key && valueParts.length > 0 && !key.startsWith('#')) {
                    process.env[key] = valueParts.join('=');
                }
            });
        }
    }

    async debug() {
        console.log('🔍 Congress.gov API Response Structure Debug');
        console.log('===========================================\n');

        try {
            const endpoint = `/member/congress/118`;
            const response = await congressDotGovService.makeRequest(endpoint, { 
                limit: 3, // Just get 3 members for debugging
                currentMember: true 
            });

            console.log('📋 Raw API Response Structure:');
            console.log('==============================');
            console.log('Response Keys:', Object.keys(response));
            console.log('');

            if (response.members && response.members.length > 0) {
                console.log('👤 First Member Structure:');
                console.log('=========================');
                const firstMember = response.members[0];
                console.log('Member Keys:', Object.keys(firstMember));
                console.log('');
                
                console.log('📝 Sample Member Data:');
                console.log(JSON.stringify(firstMember, null, 2));
                console.log('');

                // Check if we have terms data
                if (firstMember.terms) {
                    console.log('📊 Terms Structure:');
                    console.log('==================');
                    console.log('Terms Type:', typeof firstMember.terms);
                    console.log('Terms Array?', Array.isArray(firstMember.terms));
                    if (Array.isArray(firstMember.terms) && firstMember.terms.length > 0) {
                        console.log('First Term Keys:', Object.keys(firstMember.terms[0]));
                        console.log('First Term:', JSON.stringify(firstMember.terms[0], null, 2));
                    }
                } else {
                    console.log('❌ No terms data found');
                }

                // Check for other fields that might indicate chamber
                console.log('🔍 Looking for chamber indicators...');
                ['chamber', 'house', 'senate', 'district', 'state'].forEach(key => {
                    if (firstMember[key] !== undefined) {
                        console.log(`✅ Found ${key}:`, firstMember[key]);
                    }
                });

            } else {
                console.log('❌ No members found in response');
            }

            // Save debug data
            const debugPath = path.join(__dirname, 'congress-api-debug.json');
            fs.writeFileSync(debugPath, JSON.stringify(response, null, 2));
            console.log(`💾 Debug data saved to: ${debugPath}`);

        } catch (error) {
            console.error('❌ Debug failed:', error.message);
        }
    }
}

// Run if executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const debug = new CongressAPIDebugger();
    debug.debug().catch(console.error);
}