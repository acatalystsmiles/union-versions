import pg from 'pg';
import dotenv from 'dotenv';
import connectionPool from './connectionPool.js';

dotenv.config();

const { Pool } = pg;

let pool = null;

// Database configuration
const dbConfig = {
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'union_civic_platform',
    password: process.env.DB_PASSWORD,
    port: parseInt(process.env.DB_PORT) || 5432,
    // Connection pool settings
    max: 20, // maximum number of connections in pool
    idleTimeoutMillis: 30000, // close idle clients after 30 seconds
    connectionTimeoutMillis: 2000, // return error after 2 seconds if connection could not be established
    maxUses: 7500, // close connection after 7500 uses
};

// Create connection pool (now using optimized connection pool)
export const connectDatabase = async () => {
    try {
        // Use the optimized connection pool instead of basic pool
        await connectionPool.initialize();
        pool = connectionPool.getPool();
        
        console.log('✅ Using optimized database connection pool');
        return pool;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        
        if (error.code === 'ECONNREFUSED') {
            console.error('💡 Make sure PostgreSQL is running and accessible');
        } else if (error.code === '3D000') {
            console.error('💡 Database does not exist. Create it first or run migrations');
        } else if (error.code === '28P01') {
            console.error('💡 Authentication failed. Check username and password');
        }
        
        throw error;
    }
};

// Get database pool instance
export const getDatabase = () => {
    if (!pool) {
        throw new Error('Database not connected. Call connectDatabase() first.');
    }
    return pool;
};

// Execute a query (now using optimized connection pool)
export const query = async (text, params = []) => {
    if (connectionPool.isReady()) {
        return await connectionPool.query(text, params);
    } else {
        // Fallback to direct pool usage
        const client = await pool.connect();
        try {
            const start = Date.now();
            const result = await client.query(text, params);
            const duration = Date.now() - start;
            
            // Log slow queries (over 100ms)
            if (duration > 100) {
                console.log(`⚠️ Slow query executed in ${duration}ms:`, text.substring(0, 100));
            }
            
            return result;
        } catch (error) {
            console.error('❌ Database query error:', error);
            throw error;
        } finally {
            client.release();
        }
    }
};

// Execute a transaction (now using optimized connection pool)
export const transaction = async (callback) => {
    if (connectionPool.isReady()) {
        return await connectionPool.transaction(callback);
    } else {
        // Fallback to direct pool usage
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            console.error('❌ Transaction rolled back:', error);
            throw error;
        } finally {
            client.release();
        }
    }
};

// Close database connection (now using optimized connection pool)
export const closeDatabaseConnection = async () => {
    try {
        if (connectionPool.isReady()) {
            await connectionPool.close();
        }
        if (pool) {
            await pool.end();
            pool = null;
        }
    } catch (error) {
        console.error('❌ Error closing database connections:', error);
    }
};

// Database health check (now includes pool statistics)
export const checkDatabaseHealth = async () => {
    try {
        let poolStats = {};
        if (connectionPool.isReady()) {
            const healthCheck = await connectionPool.healthCheck();
            poolStats = await connectionPool.getStats();
            return { ...healthCheck, poolStats };
        } else {
            const result = await query('SELECT 1 as health_check');
            return {
                status: 'healthy',
                connected: true,
                response_time: Date.now(),
                poolStats: { status: 'basic_pool' }
            };
        }
    } catch (error) {
        return {
            status: 'unhealthy',
            connected: false,
            error: error.message
        };
    }
};

export default {
    connectDatabase,
    getDatabase,
    query,
    transaction,
    closeDatabaseConnection,
    checkDatabaseHealth
};