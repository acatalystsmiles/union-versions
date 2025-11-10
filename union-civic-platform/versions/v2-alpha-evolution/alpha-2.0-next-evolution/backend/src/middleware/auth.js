import jwt from 'jsonwebtoken';
import { AuthenticationError, AuthorizationError } from './errorHandler.js';

/**
 * Generate JWT token
 */
export const generateToken = (payload, expiresIn = process.env.JWT_EXPIRES_IN || '7d') => {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
};

/**
 * Generate refresh token
 */
export const generateRefreshToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: '30d' });
};

/**
 * Verify JWT token
 */
export const verifyToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            throw new AuthenticationError('Token expired');
        } else if (error.name === 'JsonWebTokenError') {
            throw new AuthenticationError('Invalid token');
        }
        throw new AuthenticationError('Token verification failed');
    }
};

/**
 * Verify refresh token
 */
export const verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch (error) {
        throw new AuthenticationError('Invalid refresh token');
    }
};

/**
 * Extract token from request headers
 */
const extractToken = (req) => {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.substring(7);
    }
    
    return null;
};

/**
 * Middleware to authenticate JWT token (required)
 */
export const authenticateToken = async (req, res, next) => {
    try {
        const token = extractToken(req);
        
        if (!token) {
            throw new AuthenticationError('Access token required');
        }
        
        const decoded = verifyToken(token);
        
        // Add user info to request
        req.user = {
            id: decoded.userId,
            email: decoded.email,
            firstName: decoded.firstName,
            lastName: decoded.lastName
        };
        
        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Middleware for optional authentication
 * Sets req.user if valid token provided, but doesn't require it
 */
export const optionalAuth = async (req, res, next) => {
    try {
        const token = extractToken(req);
        
        if (token) {
            try {
                const decoded = verifyToken(token);
                req.user = {
                    id: decoded.userId,
                    email: decoded.email,
                    firstName: decoded.firstName,
                    lastName: decoded.lastName
                };
            } catch (error) {
                // Invalid token, but continue without authentication
                req.user = null;
            }
        } else {
            req.user = null;
        }
        
        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Middleware to check user roles/permissions
 */
export const requireRole = (roles = []) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AuthenticationError('Authentication required'));
        }
        
        // If no specific roles required, just check authentication
        if (roles.length === 0) {
            return next();
        }
        
        // Check if user has required role
        if (!roles.includes(req.user.role)) {
            return next(new AuthorizationError('Insufficient permissions'));
        }
        
        next();
    };
};

/**
 * Middleware to check if user owns resource
 */
export const requireOwnership = (getResourceUserId) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return next(new AuthenticationError('Authentication required'));
            }
            
            const resourceUserId = await getResourceUserId(req);
            
            if (resourceUserId !== req.user.id) {
                return next(new AuthorizationError('Access denied'));
            }
            
            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Rate limiting for authentication endpoints
 */
export const authRateLimit = {
    // Stricter rate limiting for login attempts
    login: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 5, // limit each IP to 5 requests per windowMs
        message: 'Too many login attempts, please try again later'
    },
    
    // Rate limiting for registration
    register: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 3, // limit each IP to 3 registrations per hour
        message: 'Too many registration attempts, please try again later'
    },
    
    // Rate limiting for password reset
    forgotPassword: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 3, // limit each IP to 3 requests per windowMs
        message: 'Too many password reset requests, please try again later'
    }
};

export default {
    generateToken,
    generateRefreshToken,
    verifyToken,
    verifyRefreshToken,
    authenticateToken,
    optionalAuth,
    requireRole,
    requireOwnership,
    authRateLimit
};