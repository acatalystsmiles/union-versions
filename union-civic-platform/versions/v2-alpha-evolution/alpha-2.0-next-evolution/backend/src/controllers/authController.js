import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database.js';
import { generateToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth.js';
import { AuthenticationError, ConflictError, NotFoundError } from '../middleware/errorHandler.js';

const authController = {
    /**
     * Register a new user
     */
    register: async (req, res) => {
        const { email, password, firstName, lastName } = req.body;
        
        // Check if user already exists
        const existingUser = await query(
            'SELECT id FROM users WHERE email = $1',
            [email]
        );
        
        if (existingUser.rows.length > 0) {
            throw new ConflictError('User with this email already exists');
        }
        
        // Hash password
        const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
        const passwordHash = await bcrypt.hash(password, saltRounds);
        
        // Create user
        const userId = uuidv4();
        const result = await query(
            `INSERT INTO users (id, email, password_hash, first_name, last_name, created_at)
             VALUES ($1, $2, $3, $4, $5, NOW())
             RETURNING id, email, first_name, last_name, created_at`,
            [userId, email, passwordHash, firstName, lastName]
        );
        
        const user = result.rows[0];
        
        // Generate tokens
        const tokenPayload = {
            userId: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name
        };
        
        const token = generateToken(tokenPayload);
        const refreshToken = generateRefreshToken({ userId: user.id });
        
        res.status(201).json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    createdAt: user.created_at
                },
                token,
                refreshToken
            },
            message: 'User registered successfully'
        });
    },
    
    /**
     * Login user
     */
    login: async (req, res) => {
        const { email, password } = req.body;
        
        // Find user
        const result = await query(
            'SELECT id, email, password_hash, first_name, last_name FROM users WHERE email = $1',
            [email]
        );
        
        if (result.rows.length === 0) {
            throw new AuthenticationError('Invalid credentials');
        }
        
        const user = result.rows[0];
        
        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!isValidPassword) {
            throw new AuthenticationError('Invalid credentials');
        }
        
        // Generate tokens
        const tokenPayload = {
            userId: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name
        };
        
        const token = generateToken(tokenPayload);
        const refreshToken = generateRefreshToken({ userId: user.id });
        
        // Update last login
        await query(
            'UPDATE users SET last_login = NOW() WHERE id = $1',
            [user.id]
        );
        
        res.json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name
                },
                token,
                refreshToken
            },
            message: 'Login successful'
        });
    },
    
    /**
     * Get current user
     */
    getCurrentUser: async (req, res) => {
        const userId = req.user.id;
        
        const result = await query(
            `SELECT id, email, first_name, last_name, created_at, last_login
             FROM users WHERE id = $1`,
            [userId]
        );
        
        if (result.rows.length === 0) {
            throw new NotFoundError('User');
        }
        
        const user = result.rows[0];
        
        res.json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    createdAt: user.created_at,
                    lastLogin: user.last_login
                }
            }
        });
    },
    
    /**
     * Refresh JWT token
     */
    refreshToken: async (req, res) => {
        const { refreshToken } = req.body;
        
        if (!refreshToken) {
            throw new AuthenticationError('Refresh token required');
        }
        
        // Verify refresh token
        const decoded = verifyRefreshToken(refreshToken);
        
        // Get user data
        const result = await query(
            'SELECT id, email, first_name, last_name FROM users WHERE id = $1',
            [decoded.userId]
        );
        
        if (result.rows.length === 0) {
            throw new AuthenticationError('Invalid refresh token');
        }
        
        const user = result.rows[0];
        
        // Generate new tokens
        const tokenPayload = {
            userId: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name
        };
        
        const newToken = generateToken(tokenPayload);
        const newRefreshToken = generateRefreshToken({ userId: user.id });
        
        res.json({
            success: true,
            data: {
                token: newToken,
                refreshToken: newRefreshToken
            },
            message: 'Token refreshed successfully'
        });
    },
    
    /**
     * Logout user (placeholder - in production, maintain token blacklist)
     */
    logout: async (req, res) => {
        // In a production app, you would:
        // 1. Add the token to a blacklist
        // 2. Store blacklisted tokens in Redis
        // 3. Check blacklist in auth middleware
        
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
    },
    
    /**
     * Request password reset (placeholder)
     */
    forgotPassword: async (req, res) => {
        const { email } = req.body;
        
        // In production, this would:
        // 1. Generate reset token
        // 2. Store token with expiration
        // 3. Send email with reset link
        
        // Always return success to prevent email enumeration
        res.json({
            success: true,
            message: 'If an account with that email exists, a reset link has been sent'
        });
    },
    
    /**
     * Reset password (placeholder)
     */
    resetPassword: async (req, res) => {
        const { token, password } = req.body;
        
        // In production, this would:
        // 1. Verify reset token
        // 2. Check token expiration
        // 3. Update password
        // 4. Invalidate reset token
        
        res.json({
            success: true,
            message: 'Password reset successfully'
        });
    }
};

export default authController;