import { query, transaction } from '../config/database.js';
import propublicaService from './propublicaService.js';

class PropublicaSyncService {
    constructor() {
        this.syncInProgress = false;
        this.lastSyncTime = null;
        this.syncStats = {
            totalProcessed: 0,
            totalInserted: 0,
            totalUpdated: 0,
            totalErrors: 0,
            lastError: null
        };
    }

    /**
     * Check if sync is currently in progress
     */
    isSyncInProgress() {
        return this.syncInProgress;
    }

    /**
     * Get sync statistics
     */
    getSyncStats() {
        return {
            ...this.syncStats,
            lastSyncTime: this.lastSyncTime,
            syncInProgress: this.syncInProgress
        };
    }

    /**
     * Sync congressional members from ProPublica API to database
     */
    async syncCongressionalMembers(options = {}) {
        const { limit = 20, testMode = false } = options;
        
        if (this.syncInProgress) {
            throw new Error('Sync already in progress');
        }

        console.log(`🚀 Starting ProPublica Congressional Members sync (limit: ${limit}, test mode: ${testMode})`);
        
        this.syncInProgress = true;
        this.syncStats = {
            totalProcessed: 0,
            totalInserted: 0,
            totalUpdated: 0,
            totalErrors: 0,
            lastError: null
        };

        try {
            // Test ProPublica API connection first
            const connectionTest = await propublicaService.testConnection();
            if (!connectionTest.success) {
                throw new Error(`ProPublica API connection failed: ${connectionTest.message}`);
            }

            console.log('✅ ProPublica API connection verified');

            // Log sync start to database
            await this.logSyncStart('propublica', 'congressional_members_sync', testMode);

            let membersToProcess = [];

            if (testMode) {
                // In test mode, get a small batch of Senate members first
                console.log('🧪 Test mode: fetching Senate members only');
                const senateMembers = await propublicaService.getSenateMembers();
                membersToProcess = senateMembers.slice(0, Math.min(limit, 10));
                console.log(`🎯 Test mode: processing ${membersToProcess.length} Senate members`);
            } else {
                // Full sync: get all members
                console.log('📊 Full sync: fetching all congressional members');
                const allMembers = await propublicaService.getAllMembers();
                membersToProcess = limit ? allMembers.slice(0, limit) : allMembers;
                console.log(`📋 Processing ${membersToProcess.length} total members`);
            }

            // Process members in batches to avoid overwhelming the database
            const batchSize = 5;
            const batches = [];
            for (let i = 0; i < membersToProcess.length; i += batchSize) {
                batches.push(membersToProcess.slice(i, i + batchSize));
            }

            console.log(`⚡ Processing ${batches.length} batches of ${batchSize} members each`);

            for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
                const batch = batches[batchIndex];
                console.log(`🔄 Processing batch ${batchIndex + 1}/${batches.length}`);

                await this.processMemberBatch(batch);

                // Add delay between batches to be respectful to the API
                if (batchIndex < batches.length - 1) {
                    const delay = parseInt(process.env.PROPUBLICA_REQUEST_DELAY_MS) || 1000;
                    console.log(`⏱️ Waiting ${delay}ms before next batch...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }

            // Log successful sync completion
            await this.logSyncComplete('success', this.syncStats.totalProcessed, this.syncStats.totalInserted, this.syncStats.totalUpdated);

            this.lastSyncTime = new Date();
            
            console.log('✅ Congressional members sync completed successfully');
            console.log(`📊 Final stats: ${this.syncStats.totalProcessed} processed, ${this.syncStats.totalInserted} inserted, ${this.syncStats.totalUpdated} updated, ${this.syncStats.totalErrors} errors`);

            return {
                success: true,
                stats: this.getSyncStats(),
                message: `Sync completed: ${this.syncStats.totalProcessed} members processed`
            };

        } catch (error) {
            console.error('❌ Congressional members sync failed:', error.message);
            
            this.syncStats.lastError = error.message;
            
            // Log failed sync
            try {
                await this.logSyncComplete('error', this.syncStats.totalProcessed, this.syncStats.totalInserted, this.syncStats.totalUpdated, error.message);
            } catch (logError) {
                console.error('Failed to log sync error:', logError.message);
            }

            return {
                success: false,
                stats: this.getSyncStats(),
                message: `Sync failed: ${error.message}`
            };
        } finally {
            this.syncInProgress = false;
        }
    }

    /**
     * Process a batch of members
     */
    async processMemberBatch(members) {
        for (const member of members) {
            try {
                console.log(`👤 Processing: ${member.name} (${member.party}, ${member.state}-${member.chamber})`);
                
                const result = await this.insertOrUpdateMember(member);
                
                if (result.inserted) {
                    this.syncStats.totalInserted++;
                    console.log(`✅ Inserted: ${member.name}`);
                } else {
                    this.syncStats.totalUpdated++;
                    console.log(`🔄 Updated: ${member.name}`);
                }
                
                this.syncStats.totalProcessed++;
                
            } catch (error) {
                this.syncStats.totalErrors++;
                this.syncStats.lastError = `${member.name}: ${error.message}`;
                console.error(`❌ Error processing ${member.name}:`, error.message);
                
                // Continue processing other members even if one fails
                continue;
            }
        }
    }

    /**
     * Insert or update a congressional member in the database
     */
    async insertOrUpdateMember(member) {
        // Sanitize strings to prevent Unicode issues
        const sanitizedMember = this.sanitizeMemberData(member);

        const insertQuery = `
            INSERT INTO congress_members (
                id, name, first_name, middle_name, last_name, party, chamber, state, district,
                title, short_title, in_office, next_election, total_votes, missed_votes, 
                total_present, office, phone, website, contact_form, twitter_account, 
                facebook_account, youtube_account, fec_candidate_id, seniority,
                position, api_source, created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 
                $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, NOW(), NOW()
            )
            ON CONFLICT (id) 
            DO UPDATE SET 
                name = EXCLUDED.name,
                first_name = EXCLUDED.first_name,
                middle_name = EXCLUDED.middle_name,
                last_name = EXCLUDED.last_name,
                party = EXCLUDED.party,
                chamber = EXCLUDED.chamber,
                state = EXCLUDED.state,
                district = EXCLUDED.district,
                title = EXCLUDED.title,
                short_title = EXCLUDED.short_title,
                in_office = EXCLUDED.in_office,
                next_election = EXCLUDED.next_election,
                total_votes = EXCLUDED.total_votes,
                missed_votes = EXCLUDED.missed_votes,
                total_present = EXCLUDED.total_present,
                office = EXCLUDED.office,
                phone = EXCLUDED.phone,
                website = EXCLUDED.website,
                contact_form = EXCLUDED.contact_form,
                twitter_account = EXCLUDED.twitter_account,
                facebook_account = EXCLUDED.facebook_account,
                youtube_account = EXCLUDED.youtube_account,
                fec_candidate_id = EXCLUDED.fec_candidate_id,
                seniority = EXCLUDED.seniority,
                position = EXCLUDED.position,
                api_source = EXCLUDED.api_source,
                updated_at = NOW()
            RETURNING (xmax = 0) AS inserted
        `;

        const values = [
            sanitizedMember.id,
            sanitizedMember.name,
            sanitizedMember.first_name,
            sanitizedMember.middle_name,
            sanitizedMember.last_name,
            sanitizedMember.party,
            sanitizedMember.chamber.charAt(0).toUpperCase() + sanitizedMember.chamber.slice(1), // Capitalize
            sanitizedMember.state,
            sanitizedMember.district,
            sanitizedMember.title,
            sanitizedMember.short_title,
            sanitizedMember.in_office,
            sanitizedMember.next_election,
            sanitizedMember.total_votes,
            sanitizedMember.missed_votes,
            sanitizedMember.total_present,
            sanitizedMember.office,
            sanitizedMember.phone,
            sanitizedMember.website,
            sanitizedMember.contact_form,
            sanitizedMember.twitter_account,
            sanitizedMember.facebook_account,
            sanitizedMember.youtube_account,
            sanitizedMember.fec_candidate_id,
            sanitizedMember.seniority,
            sanitizedMember.position,
            'propublica'
        ];

        const result = await query(insertQuery, values);
        
        return {
            inserted: result.rows[0].inserted,
            memberId: sanitizedMember.id
        };
    }

    /**
     * Sanitize member data to prevent Unicode and encoding issues
     */
    sanitizeMemberData(member) {
        const sanitize = (str) => {
            if (!str) return null;
            
            return str
                .replace(/[\ud800-\udfff]/g, '?') // Replace unpaired surrogates
                .replace(/[^\x00-\x7F]/g, '?')    // Replace non-ASCII characters
                .replace(/\0/g, '')              // Remove null bytes
                .trim()
                .substring(0, 255);              // Limit length
        };

        return {
            id: member.id || `propublica-${Date.now()}`,
            name: sanitize(member.name) || 'Unknown',
            first_name: sanitize(member.first_name),
            middle_name: sanitize(member.middle_name),
            last_name: sanitize(member.last_name) || 'Unknown',
            party: member.party || 'Independent',
            chamber: member.chamber || 'house',
            state: member.state || 'XX',
            district: member.district,
            title: sanitize(member.title),
            short_title: sanitize(member.short_title),
            in_office: member.in_office !== false,
            next_election: member.next_election,
            total_votes: member.total_votes || 0,
            missed_votes: member.missed_votes || 0,
            total_present: member.total_present || 0,
            office: sanitize(member.office),
            phone: sanitize(member.phone),
            website: sanitize(member.website),
            contact_form: sanitize(member.contact_form),
            twitter_account: sanitize(member.twitter_account),
            facebook_account: sanitize(member.facebook_account),
            youtube_account: sanitize(member.youtube_account),
            fec_candidate_id: sanitize(member.fec_candidate_id),
            seniority: member.seniority || '0',
            position: member.position || [0, 0, 0]
        };
    }

    /**
     * Log sync start to database
     */
    async logSyncStart(source, syncType, testMode) {
        const logQuery = `
            INSERT INTO data_sync_logs (source, sync_type, status, records_processed, records_created, records_updated, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
            RETURNING id
        `;
        
        const result = await query(logQuery, [
            source,
            testMode ? `${syncType}_test` : syncType,
            'started',
            0, 0, 0
        ]);
        
        this.currentSyncLogId = result.rows[0].id;
        return this.currentSyncLogId;
    }

    /**
     * Log sync completion to database
     */
    async logSyncComplete(status, recordsProcessed, recordsCreated, recordsUpdated, errorMessage = null) {
        if (!this.currentSyncLogId) return;

        const updateQuery = `
            UPDATE data_sync_logs 
            SET status = $1, records_processed = $2, records_created = $3, records_updated = $4, 
                error_message = $5, sync_duration = EXTRACT(EPOCH FROM (NOW() - created_at)) * 1000
            WHERE id = $6
        `;
        
        await query(updateQuery, [
            status,
            recordsProcessed,
            recordsCreated,
            recordsUpdated,
            errorMessage,
            this.currentSyncLogId
        ]);
    }

    /**
     * Get recent sync logs
     */
    async getSyncHistory(limit = 10) {
        const historyQuery = `
            SELECT source, sync_type, status, records_processed, records_created, records_updated,
                   error_message, sync_duration, created_at
            FROM data_sync_logs 
            WHERE source = 'propublica'
            ORDER BY created_at DESC 
            LIMIT $1
        `;
        
        const result = await query(historyQuery, [limit]);
        return result.rows;
    }

    /**
     * Test sync with a single member to verify Unicode handling
     */
    async testUnicodeHandling() {
        console.log('🧪 Testing Unicode handling with ProPublica API...');
        
        try {
            // Get a small sample of members
            const senateMembers = await propublicaService.getSenateMembers();
            const testMember = senateMembers[0];
            
            if (!testMember) {
                throw new Error('No test member available');
            }
            
            console.log(`🎯 Testing with member: ${testMember.name}`);
            
            // Test the sanitization
            const sanitized = this.sanitizeMemberData(testMember);
            console.log('✅ Data sanitization successful');
            
            // Test database insertion
            const result = await this.insertOrUpdateMember(testMember);
            console.log(`✅ Database operation successful: ${result.inserted ? 'inserted' : 'updated'}`);
            
            return {
                success: true,
                testMember: testMember.name,
                sanitized: sanitized,
                dbResult: result
            };
            
        } catch (error) {
            console.error('❌ Unicode handling test failed:', error.message);
            
            return {
                success: false,
                error: error.message
            };
        }
    }
}

export default new PropublicaSyncService();