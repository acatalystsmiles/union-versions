import pkg from 'pg';
import dotenv from 'dotenv';

const { Pool } = pkg;

dotenv.config();

class ConnectionPool {
    constructor() {
        this.pool = null;
        this.isConnected = false;
        this.config = this.getPoolConfig();
    }

    getPoolConfig() {
        return {
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT) || 5432,
            database: process.env.DB_NAME || 'union_civic_platform',
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'password',
            
            // Connection Pool Settings
            min: parseInt(process.env.DB_POOL_MIN) || 2,           // Minimum connections
            max: parseInt(process.env.DB_POOL_MAX) || 20,          // Maximum connections
            idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT) || 30000, // 30 seconds
            connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT) || 2000, // 2 seconds
            
            // Query timeout
            query_timeout: parseInt(process.env.DB_QUERY_TIMEOUT) || 30000, // 30 seconds
            
            // Connection retry settings
            acquireTimeoutMillis: parseInt(process.env.DB_ACQUIRE_TIMEOUT) || 60000, // 60 seconds
            
            // SSL settings for production
            ssl: process.env.NODE_ENV === 'production' ? {
                rejectUnauthorized: false
            } : false,
            
            // Application name for debugging
            application_name: 'union_civic_platform_backend'
        };
    }

    async initialize() {
        try {
            console.log('🔌 Initializing database connection pool...');
            console.log(`📊 Pool config: min=${this.config.min}, max=${this.config.max}`);
            
            this.pool = new Pool(this.config);

            // Event handlers for monitoring
            this.pool.on('connect', (client) => {
                console.log(`✅ New client connected (PID: ${client.processID})`);
            });

            this.pool.on('acquire', (client) => {
                console.log(`🎯 Client acquired (PID: ${client.processID})`);
            });

            this.pool.on('remove', (client) => {
                console.log(`❌ Client removed (PID: ${client.processID})`);
            });

            this.pool.on('error', (err, client) => {
                console.error('💥 Unexpected error on idle client:', err);
            });

            // Test the connection
            const client = await this.pool.connect();
            const result = await client.query('SELECT NOW() as connected_at, version() as pg_version');
            console.log('✅ Database connection pool initialized successfully');
            console.log(`🕐 Connected at: ${result.rows[0].connected_at}`);
            console.log(`🐘 PostgreSQL version: ${result.rows[0].pg_version.split(' ')[1]}`);
            client.release();

            this.isConnected = true;
            return this.pool;

        } catch (error) {
            console.error('❌ Failed to initialize database connection pool:', error);
            throw error;
        }
    }

    async getConnection() {
        if (!this.pool || !this.isConnected) {
            throw new Error('Connection pool not initialized');
        }

        try {
            return await this.pool.connect();
        } catch (error) {
            console.error('❌ Failed to get connection from pool:', error);
            throw error;
        }
    }

    // Execute a single query
    async query(text, params) {
        if (!this.pool || !this.isConnected) {
            throw new Error('Connection pool not initialized');
        }

        const start = Date.now();
        const client = await this.getConnection();
        
        try {
            const result = await client.query(text, params);
            const duration = Date.now() - start;
            
            // Log slow queries (>1 second)
            if (duration > 1000) {
                console.warn(`🐌 Slow query detected (${duration}ms):`, text.substring(0, 100));
            }
            
            return result;
        } catch (error) {
            console.error('❌ Query execution error:', error);
            throw error;
        } finally {
            client.release();
        }
    }

    // Execute a transaction
    async transaction(callback) {
        if (!this.pool || !this.isConnected) {
            throw new Error('Connection pool not initialized');
        }

        const client = await this.getConnection();
        
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            console.error('❌ Transaction error:', error);
            throw error;
        } finally {
            client.release();
        }
    }

    // Get pool statistics
    async getStats() {
        if (!this.pool) {
            return { status: 'not_initialized' };
        }

        return {
            status: 'active',
            totalCount: this.pool.totalCount,
            idleCount: this.pool.idleCount,
            waitingCount: this.pool.waitingCount,
            config: {
                min: this.config.min,
                max: this.config.max,
                idleTimeoutMillis: this.config.idleTimeoutMillis,
                connectionTimeoutMillis: this.config.connectionTimeoutMillis
            },
            timestamp: new Date().toISOString()
        };
    }

    // Health check
    async healthCheck() {
        try {
            const result = await this.query('SELECT 1 as healthy');
            return {
                status: 'healthy',
                connected: true,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                connected: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    // Graceful shutdown
    async close() {
        if (this.pool) {
            console.log('🔄 Closing database connection pool...');
            
            try {
                await this.pool.end();
                console.log('✅ Database connection pool closed');
                this.isConnected = false;
            } catch (error) {
                console.error('❌ Error closing connection pool:', error);
                throw error;
            }
        }
    }

    // Get the underlying pool instance
    getPool() {
        return this.pool;
    }

    // Check if pool is ready
    isReady() {
        return this.isConnected && this.pool;
    }
}

// Singleton instance
const connectionPool = new ConnectionPool();

// Export the singleton and class for testing
export default connectionPool;
export { ConnectionPool };