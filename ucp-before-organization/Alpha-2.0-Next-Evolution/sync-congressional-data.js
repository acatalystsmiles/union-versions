#!/usr/bin/env node

/**
 * Union Civic Platform - Congressional Data Sync
 * Fetch live data from Congress.gov API and update the platform
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import congressDotGovService from './backend/src/services/congressDotGovService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class CongressionalDataSync {
    constructor() {
        this.loadEnvironment();
        this.syncStats = {
            houseMembers: 0,
            senateMembers: 0,
            totalMembers: 0,
            committees: 0,
            bills: 0,
            errors: 0
        };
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

    async run() {
        console.log('🏛️ Union Civic Platform - Congressional Data Sync');
        console.log('=================================================\n');

        try {
            // Check API configuration
            await this.checkAPIStatus();
            
            // Sync congressional members
            await this.syncCongressionalMembers();
            
            // Sync basic bill data
            await this.syncRecentBills();
            
            // Generate summary
            this.displaySyncSummary();
            
        } catch (error) {
            console.error('❌ Sync failed:', error.message);
            process.exit(1);
        }
    }

    async checkAPIStatus() {
        console.log('🔍 Checking Congress.gov API Status...');
        
        const healthCheck = await congressDotGovService.healthCheck();
        
        if (healthCheck.status === 'healthy') {
            console.log('✅ Congress.gov API connection successful');
            console.log(`📊 Available Congresses: ${healthCheck.data.available_congresses}`);
            console.log(`🏛️ Current Congress: ${healthCheck.data.current_congress}th\n`);
        } else {
            throw new Error(`API Health Check Failed: ${healthCheck.message}`);
        }
    }

    async syncCongressionalMembers() {
        console.log('👥 Syncing Congressional Members...');
        console.log('===================================');

        try {
            // Get all members first
            console.log('🔄 Fetching all congressional members...');
            const allMembers = await congressDotGovService.getAllMembers(118, null, 250);
            
            // Separate by chamber (terms.item is the actual array)
            const houseMembers = allMembers.filter(member => 
                member.terms && member.terms.item && 
                member.terms.item.some(term => term.chamber === 'House of Representatives')
            );
            const senateMembers = allMembers.filter(member => 
                member.terms && member.terms.item && 
                member.terms.item.some(term => term.chamber === 'Senate')
            );

            this.syncStats.houseMembers = houseMembers.length;
            this.syncStats.senateMembers = senateMembers.length;
            this.syncStats.totalMembers = this.syncStats.houseMembers + this.syncStats.senateMembers;

            console.log(`✅ Total Members: ${allMembers.length}`);
            console.log(`🏛️ House Representatives: ${houseMembers.length}`);
            console.log(`🏛️ Senate Members: ${senateMembers.length}`);

            // Save sample data for testing
            await this.saveSampleData({
                house: houseMembers.slice(0, 10),
                senate: senateMembers.slice(0, 10),
                totalCount: {
                    house: houseMembers.length,
                    senate: senateMembers.length,
                    total: this.syncStats.totalMembers
                }
            });

            // Display sample members
            this.displaySampleMembers(houseMembers, senateMembers);

        } catch (error) {
            console.error('❌ Failed to sync congressional members:', error.message);
            this.syncStats.errors++;
        }
    }

    async syncRecentBills() {
        console.log('\n📋 Syncing Recent Bills...');
        console.log('==========================');

        try {
            console.log('🔄 Fetching recent bills from 118th Congress...');
            const bills = await congressDotGovService.getBills(118, null, 20);
            this.syncStats.bills = bills.length;
            console.log(`✅ Retrieved ${bills.length} recent bills`);

            // Display sample bills
            if (bills.length > 0) {
                console.log('\n📄 Sample Bills:');
                bills.slice(0, 5).forEach((bill, index) => {
                    console.log(`  ${index + 1}. ${bill.title || 'No title'}`);
                    console.log(`     Type: ${bill.type || 'Unknown'} | Number: ${bill.number || 'Unknown'}`);
                    console.log(`     URL: ${bill.url || 'No URL'}`);
                    console.log('');
                });
            }

        } catch (error) {
            console.error('❌ Failed to sync bills:', error.message);
            this.syncStats.errors++;
        }
    }

    displaySampleMembers(houseMembers, senateMembers) {
        console.log('\n👥 Sample Congressional Members:');
        console.log('================================');

        // Show sample House members
        if (houseMembers.length > 0) {
            console.log('\n🏛️ House Representatives (Sample):');
            houseMembers.slice(0, 5).forEach((member, index) => {
                console.log(`  ${index + 1}. ${member.name} (${member.partyName})`);
                console.log(`     State: ${member.state} | District: ${member.district || 'At-large'}`);
                console.log(`     BioGuide ID: ${member.bioguideId}`);
                console.log('');
            });
        }

        // Show sample Senate members
        if (senateMembers.length > 0) {
            console.log('🏛️ Senate Members (Sample):');
            senateMembers.slice(0, 5).forEach((member, index) => {
                console.log(`  ${index + 1}. ${member.name} (${member.partyName})`);
                console.log(`     State: ${member.state}`);
                console.log(`     BioGuide ID: ${member.bioguideId}`);
                console.log('');
            });
        }
    }

    async saveSampleData(data) {
        const dataPath = path.join(__dirname, 'congressional-data-sample.json');
        
        const sampleData = {
            syncTime: new Date().toISOString(),
            apiSource: 'Congress.gov (Library of Congress)',
            apiVersion: 'v3',
            congress: '118th (2023-2025)',
            stats: this.syncStats,
            sampleMembers: data,
            note: 'This is sample data from the live Congress.gov API sync'
        };

        try {
            fs.writeFileSync(dataPath, JSON.stringify(sampleData, null, 2));
            console.log(`✅ Sample data saved to: ${dataPath}`);
        } catch (error) {
            console.log(`⚠️ Could not save sample data: ${error.message}`);
        }
    }

    displaySyncSummary() {
        console.log('\n📊 CONGRESSIONAL DATA SYNC SUMMARY');
        console.log('===================================');
        console.log(`📈 Total Members Retrieved: ${this.syncStats.totalMembers}`);
        console.log(`🏛️ House Representatives: ${this.syncStats.houseMembers}`);
        console.log(`🏛️ Senate Members: ${this.syncStats.senateMembers}`);
        console.log(`📋 Recent Bills: ${this.syncStats.bills}`);
        console.log(`❌ Errors: ${this.syncStats.errors}`);
        console.log(`🕒 Sync Time: ${new Date().toLocaleString()}\n`);

        if (this.syncStats.errors === 0 && this.syncStats.totalMembers > 0) {
            console.log('🎉 SUCCESS! Your Union Civic Platform now has live congressional data!');
            console.log('');
            console.log('🚀 Next Steps:');
            console.log('  1. Start your backend server: cd backend && npm start');
            console.log('  2. Open your frontend: Open index.html in browser');
            console.log('  3. Explore 3D visualizations with REAL congressional data!');
            console.log('  4. Check out congressional-data-sample.json for the raw data');
            console.log('');
            console.log('💡 Your 3D visualizations now show:');
            console.log('  • Real representative relationships');
            console.log('  • Actual party distributions');
            console.log('  • Live congressional member data');
            console.log('  • Current 118th Congress information');
        } else {
            console.log('⚠️ Some issues occurred during sync. Check the errors above.');
        }
    }
}

// Run sync if this file is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const sync = new CongressionalDataSync();
    sync.run().catch(console.error);
}

export default CongressionalDataSync;