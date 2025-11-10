import propublicaService from './propublicaService.js';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

class DataSyncService {
    constructor() {
        this.db = new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 10,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });
        
        this.syncInProgress = false;
        this.lastSyncTime = null;
        this.syncResults = {
            congress: { success: false, count: 0, errors: [] },
            votes: { success: false, count: 0, errors: [] },
            bills: { success: false, count: 0, errors: [] }
        };
    }

    /**
     * Main sync function - coordinates all data synchronization
     */
    async syncAllData(options = {}) {
        if (this.syncInProgress) {
            throw new Error('Sync already in progress');
        }

        this.syncInProgress = true;
        const startTime = Date.now();
        
        console.log('🔄 Starting comprehensive data sync...');

        try {
            // Apply schema extensions first
            await this.ensureSchemaExtensions();
            
            // Sync congressional members first (foundation data)
            await this.syncCongressMembers(options);
            
            // Sync votes and bills if requested
            if (options.includeVotes !== false) {
                await this.syncRecentVotes(options);
            }
            
            if (options.includeBills !== false) {
                await this.syncRecentBills(options);
            }
            
            // Log successful sync
            const duration = Date.now() - startTime;
            await this.logSyncResult('comprehensive', 'success', {
                records_processed: this.getTotalProcessed(),
                sync_duration: duration
            });
            
            this.lastSyncTime = new Date();
            console.log(`✅ Data sync completed in ${duration}ms`);
            
            return this.getSyncSummary();
            
        } catch (error) {
            // Log failed sync
            const duration = Date.now() - startTime;
            await this.logSyncResult('comprehensive', 'error', {
                error_message: error.message,
                sync_duration: duration
            });
            
            console.error('❌ Data sync failed:', error.message);
            throw error;
            
        } finally {
            this.syncInProgress = false;
        }
    }

    /**
     * Ensure database schema extensions are applied
     */
    async ensureSchemaExtensions() {
        console.log('📋 Checking database schema extensions...');
        
        try {
            // Check if propublica_id column exists
            const result = await this.db.query(`
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name = 'congress_members' 
                AND column_name = 'propublica_id'
            `);
            
            if (result.rows.length === 0) {
                console.log('🔧 Applying ProPublica schema extensions...');
                // Apply schema extensions (this would normally be done via migration)
                // For now, just add the essential column
                await this.db.query(`
                    ALTER TABLE congress_members 
                    ADD COLUMN IF NOT EXISTS propublica_id VARCHAR(50) UNIQUE,
                    ADD COLUMN IF NOT EXISTS api_source VARCHAR(50) DEFAULT 'propublica',
                    ADD COLUMN IF NOT EXISTS votes_with_party_pct DECIMAL(5,2),
                    ADD COLUMN IF NOT EXISTS votes_against_party_pct DECIMAL(5,2)
                `);
                console.log('✅ Schema extensions applied');
            } else {
                console.log('✅ Schema extensions already applied');
            }
        } catch (error) {
            console.log('⚠️ Schema extension check failed:', error.message);
            // Continue anyway - may be permissions issue or existing structure
        }
    }

    /**
     * Sync congressional members from ProPublica API
     */
    async syncCongressMembers(options = {}) {
        console.log('👥 Syncing congressional members...');
        const startTime = Date.now();
        
        try {
            // Check if ProPublica API is available
            if (!propublicaService.isConfigured()) {
                console.log('⚠️ ProPublica API not configured, using fallback data');
                await this.ensureFallbackData();
                return;
            }

            // Get members from ProPublica API
            const members = await propublicaService.getAllMembers();
            console.log(`📥 Retrieved ${members.length} members from ProPublica API`);

            let created = 0;
            let updated = 0;
            let errors = [];

            for (const member of members) {
                try {
                    await this.upsertCongressMember(member);
                    
                    // Check if this was an insert or update
                    const existsResult = await this.db.query(
                        'SELECT created_at, updated_at FROM congress_members WHERE id = $1',
                        [member.id]
                    );
                    
                    if (existsResult.rows.length > 0) {
                        const row = existsResult.rows[0];
                        if (row.created_at.getTime() === row.updated_at.getTime()) {
                            created++;
                        } else {
                            updated++;
                        }
                    }
                    
                } catch (error) {
                    errors.push({
                        member: member.name,
                        error: error.message
                    });
                    console.error(`❌ Failed to sync member ${member.name}:`, error.message);
                }
            }

            this.syncResults.congress = {
                success: true,
                count: created + updated,
                created,
                updated,
                errors,
                duration: Date.now() - startTime
            };

            console.log(`✅ Congress sync complete: ${created} created, ${updated} updated, ${errors.length} errors`);

        } catch (error) {
            this.syncResults.congress = {
                success: false,
                count: 0,
                errors: [error.message],
                duration: Date.now() - startTime
            };
            throw error;
        }
    }

    /**
     * Upsert a congressional member into the database
     */
    async upsertCongressMember(member) {
        const query = `
            INSERT INTO congress_members (
                id, propublica_id, name, first_name, middle_name, last_name, suffix,
                party, chamber, state, district, title, short_title,
                api_uri, website, contact_form, phone, fax, twitter_account, 
                facebook_account, youtube_account, in_office, seniority,
                next_election, total_votes, missed_votes, total_present,
                votes_with_party_pct, votes_against_party_pct,
                office, fec_candidate_id, position, api_source,
                date_of_birth, gender, url, rss_url, leadership_role,
                senate_class, state_rank, lis_id, ocd_id, crp_id,
                google_entity_id, govtrack_id, cspan_id, votesmart_id,
                ballotpedia_id, washington_post_id, icpsr_id
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
                $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24,
                $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35,
                $36, $37, $38, $39, $40, $41, $42, $43, $44, $45, $46,
                $47, $48, $49
            ) ON CONFLICT (id) DO UPDATE SET
                name = EXCLUDED.name,
                total_votes = EXCLUDED.total_votes,
                missed_votes = EXCLUDED.missed_votes,
                total_present = EXCLUDED.total_present,
                votes_with_party_pct = EXCLUDED.votes_with_party_pct,
                votes_against_party_pct = EXCLUDED.votes_against_party_pct,
                in_office = EXCLUDED.in_office,
                office = EXCLUDED.office,
                phone = EXCLUDED.phone,
                website = EXCLUDED.website,
                updated_at = NOW()
        `;

        const values = [
            member.id, member.propublica_id, member.name, member.first_name,
            member.middle_name, member.last_name, member.suffix, member.party,
            member.chamber, member.state, member.district, member.title,
            member.short_title, member.url, member.website, member.contact_form,
            member.phone, member.fax, member.twitter_account, member.facebook_account,
            member.youtube_account, member.in_office, member.seniority,
            member.next_election, member.total_votes, member.missed_votes,
            member.total_present, member.votes_with_party_pct, member.votes_against_party_pct,
            member.office, member.fec_candidate_id, member.position, member.api_source,
            member.date_of_birth, member.gender, member.url, member.rss_url,
            member.leadership_role, member.senate_class, member.state_rank,
            member.lis_id, member.ocd_id, member.crp_id, member.google_entity_id,
            member.govtrack_id, member.cspan_id, member.votesmart_id,
            member.ballotpedia_id, member.washington_post_id, member.icpsr_id
        ];

        await this.db.query(query, values);
    }

    /**
     * Ensure fallback data exists when API is not available
     */
    async ensureFallbackData() {
        console.log('🔄 Ensuring fallback congressional data exists...');
        
        const countResult = await this.db.query(
            'SELECT COUNT(*) FROM congress_members WHERE api_source IS NULL OR api_source = $1',
            ['fallback']
        );
        
        const existingCount = parseInt(countResult.rows[0].count);
        
        if (existingCount === 0) {
            console.log('📝 Creating fallback congressional data...');
            await this.createFallbackCongressData();
        } else {
            console.log(`✅ Found ${existingCount} existing fallback records`);
        }
        
        this.syncResults.congress = {
            success: true,
            count: existingCount,
            fallback: true,
            errors: []
        };
    }

    /**
     * Create basic fallback congressional data
     */
    async createFallbackCongressData() {
        const fallbackMembers = [
            {
                id: 'sanders-bernard',
                name: 'Bernie Sanders',
                first_name: 'Bernie',
                last_name: 'Sanders',
                party: 'Independent',
                chamber: 'Senate',
                state: 'VT',
                title: 'Senator',
                position: [-0.16, 0.51, -0.15],
                api_source: 'fallback'
            },
            {
                id: 'warren-elizabeth',
                name: 'Elizabeth Warren',
                first_name: 'Elizabeth',
                last_name: 'Warren',
                party: 'Democratic',
                chamber: 'Senate',
                state: 'MA',
                title: 'Senator',
                position: [-0.72, 0.32, 0.28],
                api_source: 'fallback'
            },
            {
                id: 'collins-susan',
                name: 'Susan Collins',
                first_name: 'Susan',
                last_name: 'Collins',
                party: 'Republican',
                chamber: 'Senate',
                state: 'ME',
                title: 'Senator',
                position: [0.63, 0.45, -0.12],
                api_source: 'fallback'
            }
        ];

        for (const member of fallbackMembers) {
            await this.db.query(`
                INSERT INTO congress_members (
                    id, name, first_name, last_name, party, chamber, 
                    state, title, position, api_source, in_office
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true)
                ON CONFLICT (id) DO NOTHING
            `, [
                member.id, member.name, member.first_name, member.last_name,
                member.party, member.chamber, member.state, member.title,
                member.position, member.api_source
            ]);
        }

        console.log('✅ Fallback data created');
    }

    /**
     * Sync recent votes (placeholder for future implementation)
     */
    async syncRecentVotes(options = {}) {
        console.log('🗳️ Syncing recent votes...');
        
        try {
            if (!propublicaService.isConfigured()) {
                console.log('⚠️ Skipping votes sync - API not configured');
                return;
            }

            const votes = await propublicaService.getRecentVotes(options.voteLimit || 20);
            console.log(`📥 Retrieved ${votes.length} recent votes`);
            
            // TODO: Implement vote storage logic
            this.syncResults.votes = {
                success: true,
                count: votes.length,
                errors: []
            };

        } catch (error) {
            console.error('❌ Votes sync failed:', error.message);
            this.syncResults.votes = {
                success: false,
                count: 0,
                errors: [error.message]
            };
        }
    }

    /**
     * Sync recent bills (placeholder for future implementation)
     */
    async syncRecentBills(options = {}) {
        console.log('📜 Syncing recent bills...');
        
        try {
            if (!propublicaService.isConfigured()) {
                console.log('⚠️ Skipping bills sync - API not configured');
                return;
            }

            const bills = await propublicaService.getRecentBills('introduced', options.billLimit || 20);
            console.log(`📥 Retrieved ${bills.length} recent bills`);
            
            // TODO: Implement bill storage logic
            this.syncResults.bills = {
                success: true,
                count: bills.length,
                errors: []
            };

        } catch (error) {
            console.error('❌ Bills sync failed:', error.message);
            this.syncResults.bills = {
                success: false,
                count: 0,
                errors: [error.message]
            };
        }
    }

    /**
     * Log sync results to database
     */
    async logSyncResult(syncType, status, details = {}) {
        try {
            await this.db.query(`
                INSERT INTO data_sync_logs (
                    source, sync_type, status, records_processed,
                    records_updated, records_created, error_message, sync_duration
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            `, [
                'propublica',
                syncType,
                status,
                details.records_processed || 0,
                details.records_updated || 0,
                details.records_created || 0,
                details.error_message || null,
                details.sync_duration || null
            ]);
        } catch (error) {
            console.error('Failed to log sync result:', error.message);
        }
    }

    /**
     * Get total processed records across all sync operations
     */
    getTotalProcessed() {
        return (this.syncResults.congress.count || 0) +
               (this.syncResults.votes.count || 0) +
               (this.syncResults.bills.count || 0);
    }

    /**
     * Get comprehensive sync summary
     */
    getSyncSummary() {
        return {
            success: this.syncResults.congress.success,
            lastSync: this.lastSyncTime,
            results: this.syncResults,
            totalProcessed: this.getTotalProcessed(),
            apiConfigured: propublicaService.isConfigured()
        };
    }

    /**
     * Get sync status for monitoring
     */
    getStatus() {
        return {
            syncInProgress: this.syncInProgress,
            lastSyncTime: this.lastSyncTime,
            apiConfigured: propublicaService.isConfigured(),
            results: this.syncResults
        };
    }

    /**
     * Force refresh of specific data type
     */
    async refreshData(dataType = 'congress') {
        console.log(`🔄 Force refreshing ${dataType} data...`);
        
        switch (dataType) {
            case 'congress':
                await this.syncCongressMembers({ force: true });
                break;
            case 'votes':
                await this.syncRecentVotes({ force: true });
                break;
            case 'bills':
                await this.syncRecentBills({ force: true });
                break;
            default:
                throw new Error(`Unknown data type: ${dataType}`);
        }
        
        return this.getSyncSummary();
    }

    /**
     * Clean up database connections
     */
    async close() {
        await this.db.end();
    }
}

export default new DataSyncService();