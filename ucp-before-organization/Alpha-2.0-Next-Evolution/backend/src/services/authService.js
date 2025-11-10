import pg from 'pg';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import dotenv from 'dotenv';

dotenv.config();

class AuthService {
    constructor() {
        this.client = null;
        this.connected = false;
        this.jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
        this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
        this.googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    }

    async connect() {
        if (this.connected && this.client) return;
        
        this.client = new pg.Client({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            database: process.env.DB_NAME || 'union_civic_platform'
        });

        try {
            await this.client.connect();
            this.connected = true;
            await this.ensureUsersTable();
            console.log('✅ AuthService connected to database');
        } catch (error) {
            console.error('❌ AuthService database connection failed:', error);
            throw error;
        }
    }

    async ensureUsersTable() {
        try {
            // Create tables first
            await this.client.query(`
                CREATE TABLE IF NOT EXISTS users (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    email VARCHAR(255) UNIQUE NOT NULL,
                    password_hash VARCHAR(255),
                    first_name VARCHAR(100) NOT NULL,
                    last_name VARCHAR(100) NOT NULL,
                    google_id VARCHAR(255),
                    profile_picture TEXT,
                    email_verified BOOLEAN DEFAULT false,
                    preferences JSONB DEFAULT '{}',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    last_login TIMESTAMP,
                    is_active BOOLEAN DEFAULT true
                );
            `);

            await this.client.query(`
                CREATE TABLE IF NOT EXISTS user_sessions (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                    token_hash VARCHAR(255) NOT NULL,
                    expires_at TIMESTAMP NOT NULL,
                    guest_id VARCHAR(255),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    last_used TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    user_agent TEXT,
                    ip_address INET
                );
            `);

            await this.client.query(`
                CREATE TABLE IF NOT EXISTS user_favorites (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                    entity_type VARCHAR(50) NOT NULL,
                    entity_id VARCHAR(255) NOT NULL,
                    metadata JSONB DEFAULT '{}',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(user_id, entity_type, entity_id)
                );
            `);

            await this.client.query(`
                CREATE TABLE IF NOT EXISTS user_activity (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
                    guest_id VARCHAR(255),
                    activity_type VARCHAR(50) NOT NULL,
                    entity_type VARCHAR(50),
                    entity_id VARCHAR(255),
                    metadata JSONB DEFAULT '{}',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            `);

            // Add google_id unique constraint if it doesn't exist
            await this.client.query(`
                DO $$ BEGIN
                    ALTER TABLE users ADD CONSTRAINT users_google_id_unique UNIQUE (google_id);
                EXCEPTION
                    WHEN duplicate_object THEN null;
                END $$;
            `);

            // Create indexes
            await this.client.query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
            await this.client.query(`CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id) WHERE google_id IS NOT NULL;`);
            await this.client.query(`CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);`);
            await this.client.query(`CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);`);
            await this.client.query(`CREATE INDEX IF NOT EXISTS idx_user_favorites_user_id ON user_favorites(user_id);`);
            await this.client.query(`CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON user_activity(user_id);`);
            await this.client.query(`CREATE INDEX IF NOT EXISTS idx_user_activity_guest_id ON user_activity(guest_id) WHERE guest_id IS NOT NULL;`);

            console.log('✅ User authentication tables created/verified');
        } catch (error) {
            console.error('Database schema creation error:', error);
            throw error;
        }
    }

    generateToken(user) {
        return jwt.sign(
            { 
                userId: user.id, 
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name
            },
            this.jwtSecret,
            { expiresIn: this.jwtExpiresIn }
        );
    }

    verifyToken(token) {
        try {
            return jwt.verify(token, this.jwtSecret);
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    }

    async hashPassword(password) {
        const saltRounds = 12;
        return await bcrypt.hash(password, saltRounds);
    }

    async verifyPassword(password, hash) {
        return await bcrypt.compare(password, hash);
    }

    async register(userData) {
        await this.connect();
        
        const { firstName, lastName, email, password } = userData;
        
        try {
            // Check if user already exists
            const existingUser = await this.client.query(
                'SELECT id FROM users WHERE email = $1',
                [email]
            );

            if (existingUser.rows.length > 0) {
                return {
                    success: false,
                    message: 'An account with this email already exists'
                };
            }

            // Hash password
            const passwordHash = await this.hashPassword(password);

            // Create user
            const userResult = await this.client.query(
                `INSERT INTO users (first_name, last_name, email, password_hash) 
                 VALUES ($1, $2, $3, $4) 
                 RETURNING id, first_name, last_name, email, created_at`,
                [firstName, lastName, email, passwordHash]
            );

            const user = userResult.rows[0];
            const token = this.generateToken(user);

            // Create session
            await this.createSession(user.id, token);

            // Update last login
            await this.client.query(
                'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
                [user.id]
            );

            return {
                success: true,
                data: {
                    token,
                    user: {
                        id: user.id,
                        firstName: user.first_name,
                        lastName: user.last_name,
                        email: user.email,
                        createdAt: user.created_at
                    }
                }
            };

        } catch (error) {
            console.error('Registration error:', error);
            return {
                success: false,
                message: 'Registration failed. Please try again.'
            };
        }
    }

    async login(email, password) {
        await this.connect();
        
        try {
            // Get user
            const userResult = await this.client.query(
                `SELECT id, first_name, last_name, email, password_hash, is_active 
                 FROM users WHERE email = $1`,
                [email]
            );

            if (userResult.rows.length === 0) {
                return {
                    success: false,
                    message: 'Invalid email or password'
                };
            }

            const user = userResult.rows[0];

            if (!user.is_active) {
                return {
                    success: false,
                    message: 'Account is disabled'
                };
            }

            // Verify password
            const isValidPassword = await this.verifyPassword(password, user.password_hash);

            if (!isValidPassword) {
                return {
                    success: false,
                    message: 'Invalid email or password'
                };
            }

            // Generate token
            const token = this.generateToken(user);

            // Create session
            await this.createSession(user.id, token);

            // Update last login
            await this.client.query(
                'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
                [user.id]
            );

            return {
                success: true,
                data: {
                    token,
                    user: {
                        id: user.id,
                        firstName: user.first_name,
                        lastName: user.last_name,
                        email: user.email
                    }
                }
            };

        } catch (error) {
            console.error('Login error:', error);
            return {
                success: false,
                message: 'Login failed. Please try again.'
            };
        }
    }

    async googleAuth(idToken) {
        await this.connect();
        
        try {
            // Verify Google token
            const ticket = await this.googleClient.verifyIdToken({
                idToken,
                audience: process.env.GOOGLE_CLIENT_ID,
            });

            const payload = ticket.getPayload();
            const googleId = payload['sub'];
            const email = payload['email'];
            const firstName = payload['given_name'] || '';
            const lastName = payload['family_name'] || '';
            const profilePicture = payload['picture'];
            const emailVerified = payload['email_verified'];

            // Check if user exists with Google ID
            let userResult = await this.client.query(
                'SELECT id, first_name, last_name, email FROM users WHERE google_id = $1',
                [googleId]
            );

            let user;

            if (userResult.rows.length === 0) {
                // Check if user exists with same email
                const emailResult = await this.client.query(
                    'SELECT id FROM users WHERE email = $1',
                    [email]
                );

                if (emailResult.rows.length > 0) {
                    // Link Google account to existing user
                    userResult = await this.client.query(
                        `UPDATE users SET google_id = $1, profile_picture = $2, email_verified = $3 
                         WHERE email = $4 
                         RETURNING id, first_name, last_name, email`,
                        [googleId, profilePicture, emailVerified, email]
                    );
                } else {
                    // Create new user
                    userResult = await this.client.query(
                        `INSERT INTO users (first_name, last_name, email, google_id, profile_picture, email_verified) 
                         VALUES ($1, $2, $3, $4, $5, $6) 
                         RETURNING id, first_name, last_name, email`,
                        [firstName, lastName, email, googleId, profilePicture, emailVerified]
                    );
                }
            }

            user = userResult.rows[0];
            const token = this.generateToken(user);

            // Create session
            await this.createSession(user.id, token);

            // Update last login
            await this.client.query(
                'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
                [user.id]
            );

            return {
                success: true,
                data: {
                    token,
                    user: {
                        id: user.id,
                        firstName: user.first_name,
                        lastName: user.last_name,
                        email: user.email
                    }
                }
            };

        } catch (error) {
            console.error('Google auth error:', error);
            return {
                success: false,
                message: 'Google authentication failed'
            };
        }
    }

    async createSession(userId, token, sessionData = {}) {
        const tokenHash = await bcrypt.hash(token, 10);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

        await this.client.query(
            `INSERT INTO user_sessions (user_id, token_hash, expires_at, guest_id, user_agent, ip_address) 
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [userId, tokenHash, expiresAt, sessionData.guestId, sessionData.userAgent, sessionData.ipAddress]
        );
    }

    async validateSession(token) {
        await this.connect();
        
        try {
            const decoded = this.verifyToken(token);
            
            // Check if session exists and is valid
            const sessionResult = await this.client.query(
                `SELECT us.id, u.id as user_id, u.first_name, u.last_name, u.email, u.is_active
                 FROM user_sessions us
                 JOIN users u ON us.user_id = u.id
                 WHERE us.expires_at > CURRENT_TIMESTAMP AND u.id = $1 AND u.is_active = true`,
                [decoded.userId]
            );

            if (sessionResult.rows.length === 0) {
                return {
                    success: false,
                    message: 'Invalid or expired session'
                };
            }

            const user = sessionResult.rows[0];

            // Update last used
            await this.client.query(
                'UPDATE user_sessions SET last_used = CURRENT_TIMESTAMP WHERE user_id = $1',
                [user.user_id]
            );

            return {
                success: true,
                data: {
                    user: {
                        id: user.user_id,
                        firstName: user.first_name,
                        lastName: user.last_name,
                        email: user.email
                    }
                }
            };

        } catch (error) {
            console.error('Session validation error:', error);
            return {
                success: false,
                message: 'Invalid session'
            };
        }
    }

    async logout(token) {
        await this.connect();
        
        try {
            const decoded = this.verifyToken(token);
            
            // Delete session
            await this.client.query(
                'DELETE FROM user_sessions WHERE user_id = $1',
                [decoded.userId]
            );

            return {
                success: true,
                message: 'Logged out successfully'
            };

        } catch (error) {
            console.error('Logout error:', error);
            return {
                success: false,
                message: 'Logout failed'
            };
        }
    }

    async getUserPreferences(userId) {
        await this.connect();
        
        try {
            const result = await this.client.query(
                'SELECT preferences FROM users WHERE id = $1',
                [userId]
            );

            if (result.rows.length === 0) {
                return {
                    success: false,
                    message: 'User not found'
                };
            }

            return {
                success: true,
                data: {
                    preferences: result.rows[0].preferences || {}
                }
            };

        } catch (error) {
            console.error('Get preferences error:', error);
            return {
                success: false,
                message: 'Failed to get preferences'
            };
        }
    }

    async updateUserPreferences(userId, preferences) {
        await this.connect();
        
        try {
            await this.client.query(
                'UPDATE users SET preferences = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [JSON.stringify(preferences), userId]
            );

            return {
                success: true,
                message: 'Preferences updated successfully'
            };

        } catch (error) {
            console.error('Update preferences error:', error);
            return {
                success: false,
                message: 'Failed to update preferences'
            };
        }
    }

    async addFavorite(userId, entityType, entityId, metadata = {}) {
        await this.connect();
        
        try {
            await this.client.query(
                `INSERT INTO user_favorites (user_id, entity_type, entity_id, metadata) 
                 VALUES ($1, $2, $3, $4) 
                 ON CONFLICT (user_id, entity_type, entity_id) DO NOTHING`,
                [userId, entityType, entityId, JSON.stringify(metadata)]
            );

            return {
                success: true,
                message: 'Added to favorites'
            };

        } catch (error) {
            console.error('Add favorite error:', error);
            return {
                success: false,
                message: 'Failed to add favorite'
            };
        }
    }

    async removeFavorite(userId, entityType, entityId) {
        await this.connect();
        
        try {
            await this.client.query(
                'DELETE FROM user_favorites WHERE user_id = $1 AND entity_type = $2 AND entity_id = $3',
                [userId, entityType, entityId]
            );

            return {
                success: true,
                message: 'Removed from favorites'
            };

        } catch (error) {
            console.error('Remove favorite error:', error);
            return {
                success: false,
                message: 'Failed to remove favorite'
            };
        }
    }

    async getUserFavorites(userId) {
        await this.connect();
        
        try {
            const result = await this.client.query(
                'SELECT entity_type, entity_id, metadata, created_at FROM user_favorites WHERE user_id = $1 ORDER BY created_at DESC',
                [userId]
            );

            return {
                success: true,
                data: {
                    favorites: result.rows
                }
            };

        } catch (error) {
            console.error('Get favorites error:', error);
            return {
                success: false,
                message: 'Failed to get favorites'
            };
        }
    }

    async mergeGuestPreferences(userId, guestId, guestPreferences) {
        await this.connect();
        
        try {
            // Transfer guest favorites to user account
            if (guestPreferences.favoriteEntities?.length > 0) {
                for (const entityId of guestPreferences.favoriteEntities) {
                    await this.addFavorite(userId, 'member', entityId, { source: 'guest_migration' });
                }
            }

            // Log the migration activity
            await this.client.query(
                `INSERT INTO user_activity (user_id, guest_id, activity_type, metadata) 
                 VALUES ($1, $2, 'guest_migration', $3)`,
                [userId, guestId, JSON.stringify(guestPreferences)]
            );

            return {
                success: true,
                message: 'Guest preferences merged successfully'
            };

        } catch (error) {
            console.error('Merge guest preferences error:', error);
            return {
                success: false,
                message: 'Failed to merge guest preferences'
            };
        }
    }

    async logActivity(userId, guestId, activityType, entityType = null, entityId = null, metadata = {}) {
        await this.connect();
        
        try {
            await this.client.query(
                `INSERT INTO user_activity (user_id, guest_id, activity_type, entity_type, entity_id, metadata) 
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [userId, guestId, activityType, entityType, entityId, JSON.stringify(metadata)]
            );

        } catch (error) {
            console.warn('Activity logging failed:', error);
            // Don't throw error - activity logging is non-critical
        }
    }

    async close() {
        if (this.client && this.connected) {
            await this.client.end();
            this.connected = false;
            console.log('✅ AuthService disconnected from database');
        }
    }
}

export default new AuthService();