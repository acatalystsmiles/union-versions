import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query, connectDatabase, closeDatabaseConnection } from './database.js';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Migration management for Union Civic Platform database

class DatabaseMigrator {
    constructor() {
        this.migrationsPath = path.join(__dirname, 'migrations');
        this.schemaPath = path.join(__dirname, 'schema.sql');
    }

    async init() {
        console.log('🔗 Connecting to database for migrations...');
        await connectDatabase();
        
        // Create migrations tracking table if it doesn't exist
        await this.createMigrationsTable();
    }

    async createMigrationsTable() {
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS migrations (
                id SERIAL PRIMARY KEY,
                filename VARCHAR(255) NOT NULL UNIQUE,
                applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        `;
        
        await query(createTableQuery);
        console.log('✅ Migrations table ready');
    }

    async runFullSchema() {
        console.log('📋 Running full database schema...');
        
        try {
            // Read and execute the main schema file
            const schemaSQL = fs.readFileSync(this.schemaPath, 'utf8');
            
            // Split by semicolons and execute each statement
            const statements = schemaSQL
                .split(';')
                .map(stmt => stmt.trim())
                .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
            
            console.log(`📝 Executing ${statements.length} schema statements...`);
            
            for (let i = 0; i < statements.length; i++) {
                const statement = statements[i];
                if (statement.trim()) {
                    try {
                        await query(statement);
                        if (i % 10 === 0) {
                            console.log(`   ⏳ Progress: ${i + 1}/${statements.length} statements executed`);
                        }
                    } catch (error) {
                        // Continue if table/extension already exists
                        if (error.code === '42P07' || // table already exists
                            error.code === '42710' || // extension already exists
                            error.code === '42723' || // type already exists
                            error.message.includes('already exists')) {
                            console.log(`   ⚠️  Skipping existing: ${statement.substring(0, 50)}...`);
                            continue;
                        }
                        throw error;
                    }
                }
            }
            
            // Mark schema as migrated
            await query(
                `INSERT INTO migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING`,
                ['schema.sql']
            );
            
            console.log('✅ Database schema applied successfully!');
            
            // Show created tables
            const tables = await query(`
                SELECT tablename 
                FROM pg_tables 
                WHERE schemaname = 'public' 
                ORDER BY tablename
            `);
            
            console.log(`📊 Created ${tables.rows.length} tables:`);
            tables.rows.forEach((table, index) => {
                console.log(`   ${index + 1}. ${table.tablename}`);
            });
            
        } catch (error) {
            console.error('❌ Error running schema:', error.message);
            throw error;
        }
    }

    async checkDatabaseExists() {
        try {
            // Try to connect and run a simple query
            await query('SELECT 1');
            return true;
        } catch (error) {
            if (error.code === '3D000') {
                // Database doesn't exist
                return false;
            }
            throw error;
        }
    }

    async getDatabaseInfo() {
        try {
            const dbInfo = await query(`
                SELECT 
                    current_database() as database_name,
                    current_user as current_user,
                    version() as postgresql_version
            `);
            
            const tableCount = await query(`
                SELECT count(*) as table_count 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
            `);
            
            const migrationCount = await query(`
                SELECT count(*) as migration_count 
                FROM migrations
            `);
            
            return {
                ...dbInfo.rows[0],
                table_count: parseInt(tableCount.rows[0].table_count),
                migration_count: parseInt(migrationCount.rows[0].migration_count)
            };
            
        } catch (error) {
            console.error('Error getting database info:', error.message);
            return null;
        }
    }

    async listTables() {
        const result = await query(`
            SELECT 
                t.tablename,
                obj_description(c.oid) as comment,
                pg_size_pretty(pg_total_relation_size(c.oid)) as size
            FROM pg_tables t
            JOIN pg_class c ON c.relname = t.tablename
            WHERE t.schemaname = 'public'
            ORDER BY pg_total_relation_size(c.oid) DESC
        `);
        
        return result.rows;
    }

    async validateSchema() {
        console.log('🔍 Validating database schema...');
        
        const expectedTables = [
            'users', 'congress_members', 'congressional_votes',
            'organizations', 'campaigns', 'user_favorites',
            'user_searches', 'committees', 'committee_memberships',
            'campaign_signatures', 'password_reset_tokens', 'refresh_tokens'
        ];
        
        const actualTables = await query(`
            SELECT tablename 
            FROM pg_tables 
            WHERE schemaname = 'public'
        `);
        
        const actualTableNames = actualTables.rows.map(row => row.tablename);
        const missingTables = expectedTables.filter(table => !actualTableNames.includes(table));
        
        if (missingTables.length > 0) {
            console.log('❌ Missing tables:', missingTables.join(', '));
            return false;
        }
        
        console.log('✅ All expected tables exist');
        
        // Validate some key constraints
        const constraints = await query(`
            SELECT 
                conname as constraint_name,
                contype as constraint_type,
                conrelid::regclass as table_name
            FROM pg_constraint 
            WHERE connamespace = 'public'::regnamespace
            ORDER BY conrelid::regclass::text, contype
        `);
        
        console.log(`✅ Schema validation complete: ${constraints.rows.length} constraints found`);
        return true;
    }

    async cleanup() {
        await closeDatabaseConnection();
        console.log('✅ Database connection closed');
    }
}

// CLI interface
async function runMigrations() {
    const migrator = new DatabaseMigrator();
    
    try {
        await migrator.init();
        
        const command = process.argv[2] || 'up';
        
        switch (command) {
            case 'up':
            case 'create':
                console.log('🚀 Creating database schema...');
                await migrator.runFullSchema();
                await migrator.validateSchema();
                break;
                
            case 'info':
                const info = await migrator.getDatabaseInfo();
                if (info) {
                    console.log('📊 Database Information:');
                    console.log(`   Database: ${info.database_name}`);
                    console.log(`   User: ${info.current_user}`);
                    console.log(`   PostgreSQL: ${info.postgresql_version.split(' ')[0]} ${info.postgresql_version.split(' ')[1]}`);
                    console.log(`   Tables: ${info.table_count}`);
                    console.log(`   Migrations: ${info.migration_count}`);
                }
                break;
                
            case 'tables':
                const tables = await migrator.listTables();
                console.log('📋 Database Tables:');
                tables.forEach((table, index) => {
                    console.log(`   ${index + 1}. ${table.tablename} (${table.size})`);
                });
                break;
                
            case 'validate':
                await migrator.validateSchema();
                break;
                
            default:
                console.log('Usage: npm run migrate [command]');
                console.log('Commands:');
                console.log('  up, create  - Create database schema');
                console.log('  info        - Show database information');
                console.log('  tables      - List all tables');
                console.log('  validate    - Validate schema integrity');
                break;
        }
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        
        if (error.code === 'ECONNREFUSED') {
            console.error('💡 Make sure PostgreSQL is running');
        } else if (error.code === '3D000') {
            console.error('💡 Database does not exist. Create it first:');
            console.error('   createdb union_civic_platform');
        } else if (error.code === '28P01') {
            console.error('💡 Authentication failed. Check your .env credentials');
        }
        
        process.exit(1);
    } finally {
        await migrator.cleanup();
    }
}

// Run migrations if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    runMigrations();
}

export { DatabaseMigrator, runMigrations };
export default DatabaseMigrator;