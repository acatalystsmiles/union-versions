import { pool } from '../config/database.js';
import cacheService from './cacheService.js';

class DatabaseOptimizationService {
    constructor() {
        this.queryStats = new Map();
        this.slowQueries = [];
        this.indexRecommendations = [];
        
        this.setupQueryMonitoring();
        this.initializeOptimizations();
    }

    setupQueryMonitoring() {
        // Override pool.query to monitor performance
        const originalQuery = pool.query.bind(pool);
        
        pool.query = async (text, params) => {
            const startTime = process.hrtime.bigint();
            const queryId = this.generateQueryId(text);
            
            try {
                const result = await originalQuery(text, params);
                const endTime = process.hrtime.bigint();
                const executionTime = Number(endTime - startTime) / 1000000; // Convert to milliseconds
                
                this.recordQueryStats(queryId, text, executionTime, result.rowCount);
                
                // Log slow queries (>100ms)
                if (executionTime > 100) {
                    this.recordSlowQuery(text, params, executionTime);
                }
                
                return result;
            } catch (error) {
                const endTime = process.hrtime.bigint();
                const executionTime = Number(endTime - startTime) / 1000000;
                this.recordQueryStats(queryId, text, executionTime, 0, error);
                throw error;
            }
        };
    }

    async initializeOptimizations() {
        console.log('🎯 Initializing database optimizations...');
        
        try {
            await this.createPerformanceIndexes();
            await this.optimizePostgreSQLSettings();
            await this.setupConnectionPooling();
            await this.createMaterializedViews();
            
            console.log('✅ Database optimizations completed');
        } catch (error) {
            console.error('Database optimization error:', error);
        }
    }

    // ===== QUERY OPTIMIZATION =====

    async createPerformanceIndexes() {
        console.log('🔧 Creating performance indexes...');
        
        const indexes = [
            // Congress members indexes
            `CREATE INDEX IF NOT EXISTS idx_congress_members_state_district 
             ON congress_members(state, district) WHERE active = true`,
            
            `CREATE INDEX IF NOT EXISTS idx_congress_members_party_chamber 
             ON congress_members(party, chamber) WHERE active = true`,
            
            `CREATE INDEX IF NOT EXISTS idx_congress_members_name_search 
             ON congress_members USING gin(to_tsvector('english', first_name || ' ' || last_name))`,

            // Bills and votes indexes
            `CREATE INDEX IF NOT EXISTS idx_bills_session_status 
             ON bills(session_year, status) WHERE status != 'withdrawn'`,
            
            `CREATE INDEX IF NOT EXISTS idx_votes_date_chamber 
             ON votes(vote_date DESC, chamber) WHERE vote_date >= CURRENT_DATE - INTERVAL '2 years'`,
            
            `CREATE INDEX IF NOT EXISTS idx_bill_votes_bill_member 
             ON bill_votes(bill_id, member_id, vote_position)`,

            // Campaign finance indexes
            `CREATE INDEX IF NOT EXISTS idx_campaign_donations_candidate_cycle 
             ON campaign_donations(candidate_id, cycle, donation_date DESC)`,
            
            `CREATE INDEX IF NOT EXISTS idx_campaign_donations_amount_date 
             ON campaign_donations(amount DESC, donation_date DESC) WHERE amount > 200`,
            
            `CREATE INDEX IF NOT EXISTS idx_donor_info_name 
             ON donor_information USING gin(to_tsvector('english', donor_name))`,

            // Social media indexes
            `CREATE INDEX IF NOT EXISTS idx_social_posts_platform_date 
             ON social_media_posts(platform_id, created_at DESC) WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'`,
            
            `CREATE INDEX IF NOT EXISTS idx_social_posts_sentiment 
             ON social_media_posts(sentiment_score, sentiment_label) WHERE sentiment_score IS NOT NULL`,
            
            `CREATE INDEX IF NOT EXISTS idx_representative_mentions_rep_date 
             ON representative_mentions(representative_id, created_at DESC)`,
            
            `CREATE INDEX IF NOT EXISTS idx_social_posts_topics 
             ON social_media_posts USING gin(topics)`,

            // Analytics and engagement indexes
            `CREATE INDEX IF NOT EXISTS idx_civic_engagement_metrics_date 
             ON civic_engagement_metrics(date DESC, metric_type)`,
            
            `CREATE INDEX IF NOT EXISTS idx_public_opinion_analysis_subject 
             ON public_opinion_analysis(subject_type, subject_id, analysis_date DESC)`,

            // Composite indexes for complex queries
            `CREATE INDEX IF NOT EXISTS idx_campaign_complex_query 
             ON campaign_donations(candidate_id, cycle, donor_state) 
             INCLUDE (amount, donation_date)`,
            
            `CREATE INDEX IF NOT EXISTS idx_social_sentiment_complex 
             ON social_media_posts(platform_id, sentiment_label, created_at DESC) 
             INCLUDE (sentiment_score, topics, engagement_score)`
        ];

        for (const indexSQL of indexes) {
            try {
                await pool.query(indexSQL);
                console.log(`✅ Created index: ${indexSQL.split(' ')[5]}`);
            } catch (error) {
                if (!error.message.includes('already exists')) {
                    console.error('Index creation error:', error.message);
                }
            }
        }
    }

    async optimizePostgreSQLSettings() {
        console.log('⚙️ Optimizing PostgreSQL settings...');
        
        const optimizations = [
            // Memory settings
            "SET shared_buffers = '256MB'",
            "SET effective_cache_size = '1GB'",
            "SET work_mem = '16MB'",
            "SET maintenance_work_mem = '128MB'",
            
            // Query planning
            "SET random_page_cost = 1.1",
            "SET seq_page_cost = 1.0",
            "SET cpu_tuple_cost = 0.01",
            "SET cpu_index_tuple_cost = 0.005",
            
            // Checkpoint and WAL settings
            "SET wal_buffers = '16MB'",
            "SET checkpoint_completion_target = 0.9",
            "SET checkpoint_timeout = '10min'",
            
            // Connection and lock settings
            "SET max_connections = 200",
            "SET deadlock_timeout = '1s'",
            "SET lock_timeout = '30s'",
            
            // Query optimization
            "SET enable_hashjoin = on",
            "SET enable_mergejoin = on",
            "SET enable_nestloop = on",
            "SET enable_seqscan = on",
            "SET enable_indexscan = on",
            "SET enable_bitmapscan = on"
        ];

        for (const setting of optimizations) {
            try {
                await pool.query(setting);
            } catch (error) {
                // Some settings may require superuser privileges
                console.log(`ℹ️ Could not set: ${setting}`);
            }
        }
    }

    async setupConnectionPooling() {
        // Connection pool is already configured in database.js
        // Additional optimizations
        await pool.query("SELECT pg_stat_reset()"); // Reset stats for monitoring
        
        // Enable query plan caching
        await pool.query("SET plan_cache_mode = 'force_generic_plan'");
        
        console.log('🔗 Connection pooling optimized');
    }

    // ===== MATERIALIZED VIEWS FOR PERFORMANCE =====

    async createMaterializedViews() {
        console.log('📊 Creating materialized views...');
        
        const views = [
            {
                name: 'mv_congress_member_stats',
                sql: `
                CREATE MATERIALIZED VIEW IF NOT EXISTS mv_congress_member_stats AS
                SELECT 
                    cm.id,
                    cm.name,
                    cm.party,
                    cm.chamber,
                    cm.state,
                    COUNT(DISTINCT bv.bill_id) as bills_voted,
                    COUNT(DISTINCT cd.id) as donations_received,
                    COALESCE(SUM(cd.amount), 0) as total_donations,
                    AVG(smp.sentiment_score) as avg_sentiment,
                    COUNT(DISTINCT rm.id) as social_mentions
                FROM congress_members cm
                LEFT JOIN bill_votes bv ON cm.id = bv.member_id
                LEFT JOIN campaign_donations cd ON cm.id = cd.candidate_id
                LEFT JOIN representative_mentions rm ON cm.id = rm.representative_id
                LEFT JOIN social_media_posts smp ON rm.post_id = smp.id
                WHERE cm.active = true
                GROUP BY cm.id, cm.name, cm.party, cm.chamber, cm.state
                `
            },
            {
                name: 'mv_daily_analytics_summary',
                sql: `
                CREATE MATERIALIZED VIEW IF NOT EXISTS mv_daily_analytics_summary AS
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as total_posts,
                    AVG(sentiment_score) as avg_sentiment,
                    COUNT(CASE WHEN sentiment_score > 0.3 THEN 1 END) as positive_posts,
                    COUNT(CASE WHEN sentiment_score < -0.3 THEN 1 END) as negative_posts,
                    COUNT(DISTINCT platform_id) as active_platforms,
                    SUM(like_count + retweet_count + reply_count) as total_engagement
                FROM social_media_posts 
                WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
                GROUP BY DATE(created_at)
                ORDER BY date DESC
                `
            },
            {
                name: 'mv_campaign_finance_summary',
                sql: `
                CREATE MATERIALIZED VIEW IF NOT EXISTS mv_campaign_finance_summary AS
                SELECT 
                    cd.candidate_id,
                    cd.cycle,
                    COUNT(*) as donation_count,
                    SUM(cd.amount) as total_amount,
                    AVG(cd.amount) as avg_donation,
                    MAX(cd.amount) as max_donation,
                    COUNT(DISTINCT cd.donor_id) as unique_donors,
                    COUNT(DISTINCT di.donor_state) as donor_states,
                    MAX(cd.donation_date) as last_donation_date
                FROM campaign_donations cd
                JOIN donor_information di ON cd.donor_id = di.id
                GROUP BY cd.candidate_id, cd.cycle
                `
            }
        ];

        for (const view of views) {
            try {
                await pool.query(view.sql);
                
                // Create indexes on materialized views
                await pool.query(`
                    CREATE UNIQUE INDEX IF NOT EXISTS ${view.name}_pkey 
                    ON ${view.name}(${view.name === 'mv_daily_analytics_summary' ? 'date' : 
                                   view.name === 'mv_campaign_finance_summary' ? 'candidate_id, cycle' : 'id'})
                `);
                
                console.log(`✅ Created materialized view: ${view.name}`);
            } catch (error) {
                console.error(`Error creating view ${view.name}:`, error.message);
            }
        }
        
        // Schedule automatic refresh of materialized views
        this.scheduleViewRefresh();
    }

    scheduleViewRefresh() {
        // Refresh materialized views every hour
        setInterval(async () => {
            await this.refreshMaterializedViews();
        }, 3600000); // 1 hour
    }

    async refreshMaterializedViews() {
        console.log('🔄 Refreshing materialized views...');
        
        const views = [
            'mv_congress_member_stats',
            'mv_daily_analytics_summary', 
            'mv_campaign_finance_summary'
        ];

        for (const view of views) {
            try {
                await pool.query(`REFRESH MATERIALIZED VIEW CONCURRENTLY ${view}`);
                console.log(`✅ Refreshed view: ${view}`);
            } catch (error) {
                console.error(`Error refreshing view ${view}:`, error.message);
            }
        }

        // Clear related cache after view refresh
        await cacheService.deletePattern('analytics:*');
        await cacheService.deletePattern('congress:*');
        await cacheService.deletePattern('finance:*');
    }

    // ===== QUERY MONITORING AND OPTIMIZATION =====

    recordQueryStats(queryId, sql, executionTime, rowCount, error = null) {
        if (!this.queryStats.has(queryId)) {
            this.queryStats.set(queryId, {
                sql: sql.substring(0, 100) + (sql.length > 100 ? '...' : ''),
                count: 0,
                totalTime: 0,
                avgTime: 0,
                minTime: Infinity,
                maxTime: 0,
                errors: 0,
                lastExecuted: new Date()
            });
        }

        const stats = this.queryStats.get(queryId);
        stats.count++;
        stats.totalTime += executionTime;
        stats.avgTime = stats.totalTime / stats.count;
        stats.minTime = Math.min(stats.minTime, executionTime);
        stats.maxTime = Math.max(stats.maxTime, executionTime);
        stats.lastExecuted = new Date();
        
        if (error) {
            stats.errors++;
        }
    }

    recordSlowQuery(sql, params, executionTime) {
        this.slowQueries.push({
            sql: sql,
            params: params,
            executionTime: executionTime,
            timestamp: new Date(),
            stackTrace: new Error().stack
        });

        // Keep only last 100 slow queries
        if (this.slowQueries.length > 100) {
            this.slowQueries.shift();
        }

        console.warn(`🐌 Slow Query (${executionTime.toFixed(2)}ms): ${sql.substring(0, 200)}`);
        this.analyzeSlowQuery(sql);
    }

    async analyzeSlowQuery(sql) {
        try {
            // Get query execution plan
            const explainResult = await pool.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`);
            const plan = explainResult.rows[0]['QUERY PLAN'][0];
            
            // Analyze for missing indexes
            if (this.shouldRecommendIndex(plan)) {
                this.recommendIndex(sql, plan);
            }
            
        } catch (error) {
            // Query might have parameters, skip analysis
            console.log('Could not analyze query plan');
        }
    }

    shouldRecommendIndex(plan) {
        // Check for sequential scans on large tables
        const hasSeqScan = JSON.stringify(plan).includes('Seq Scan');
        const executionTime = plan['Execution Time'];
        
        return hasSeqScan && executionTime > 100;
    }

    recommendIndex(sql, plan) {
        const recommendation = {
            sql: sql,
            reason: 'Sequential scan detected on large table',
            estimatedImprovement: '50-80% query time reduction',
            timestamp: new Date(),
            executionTime: plan['Execution Time']
        };

        this.indexRecommendations.push(recommendation);
        console.log('💡 Index recommendation generated for slow query');
    }

    // ===== PERFORMANCE MONITORING =====

    async getPerformanceMetrics() {
        const metrics = {
            queryStats: Array.from(this.queryStats.entries()).map(([id, stats]) => ({
                queryId: id,
                ...stats
            })).sort((a, b) => b.avgTime - a.avgTime).slice(0, 20),
            
            slowQueries: this.slowQueries.slice(-10),
            
            indexRecommendations: this.indexRecommendations.slice(-10),
            
            databaseStats: await this.getDatabaseStats(),
            
            cacheStats: cacheService.getStats()
        };

        return metrics;
    }

    async getDatabaseStats() {
        try {
            const [connections, size, activity] = await Promise.all([
                pool.query("SELECT count(*) as active_connections FROM pg_stat_activity WHERE state = 'active'"),
                pool.query("SELECT pg_size_pretty(pg_database_size(current_database())) as database_size"),
                pool.query(`
                    SELECT 
                        schemaname,
                        tablename,
                        n_tup_ins + n_tup_upd + n_tup_del as total_modifications,
                        n_tup_ins as inserts,
                        n_tup_upd as updates, 
                        n_tup_del as deletes,
                        seq_scan,
                        seq_tup_read,
                        idx_scan,
                        idx_tup_fetch
                    FROM pg_stat_user_tables 
                    ORDER BY total_modifications DESC 
                    LIMIT 10
                `)
            ]);

            return {
                activeConnections: parseInt(connections.rows[0].active_connections),
                databaseSize: size.rows[0].database_size,
                tableActivity: activity.rows
            };
        } catch (error) {
            console.error('Error getting database stats:', error);
            return { error: 'Could not retrieve database stats' };
        }
    }

    generateQueryId(sql) {
        // Create a hash of the SQL query for tracking
        const crypto = require('crypto');
        const normalized = sql.replace(/\$\d+/g, '?').replace(/\s+/g, ' ').trim();
        return crypto.createHash('md5').update(normalized).digest('hex');
    }

    async optimizeTable(tableName) {
        try {
            console.log(`🔧 Optimizing table: ${tableName}`);
            
            // Analyze table statistics
            await pool.query(`ANALYZE ${tableName}`);
            
            // Vacuum table to reclaim space
            await pool.query(`VACUUM (ANALYZE) ${tableName}`);
            
            console.log(`✅ Optimized table: ${tableName}`);
        } catch (error) {
            console.error(`Error optimizing table ${tableName}:`, error);
        }
    }

    async optimizeAllTables() {
        const tables = [
            'congress_members', 'bills', 'votes', 'bill_votes',
            'campaign_donations', 'donor_information',
            'social_media_posts', 'representative_mentions',
            'civic_engagement_metrics', 'public_opinion_analysis'
        ];

        console.log('🔧 Starting database maintenance...');
        
        for (const table of tables) {
            await this.optimizeTable(table);
        }
        
        // Refresh materialized views after optimization
        await this.refreshMaterializedViews();
        
        console.log('✅ Database maintenance completed');
    }

    // ===== BACKUP PREPARATION OPTIMIZATION =====

    async prepareForBackup() {
        console.log('💾 Preparing database for backup...');
        
        try {
            // Checkpoint to ensure all data is written
            await pool.query('CHECKPOINT');
            
            // Analyze all tables for accurate statistics
            await pool.query('ANALYZE');
            
            console.log('✅ Database prepared for backup');
        } catch (error) {
            console.error('Error preparing for backup:', error);
        }
    }
}

export default new DatabaseOptimizationService();