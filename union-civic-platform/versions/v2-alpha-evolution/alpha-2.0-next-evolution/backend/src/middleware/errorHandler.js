// Error handling middleware for Union Civic Platform API
import { validationResult } from 'express-validator';

// Custom error class
export class APIError extends Error {
    constructor(message, statusCode = 500, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.timestamp = new Date().toISOString();
        
        Error.captureStackTrace(this, this.constructor);
    }
}

// Create specific error types
export class ValidationError extends APIError {
    constructor(message, details = []) {
        super(message, 400);
        this.details = details;
        this.type = 'ValidationError';
    }
}

export class AuthenticationError extends APIError {
    constructor(message = 'Authentication required') {
        super(message, 401);
        this.type = 'AuthenticationError';
    }
}

export class AuthorizationError extends APIError {
    constructor(message = 'Access forbidden') {
        super(message, 403);
        this.type = 'AuthorizationError';
    }
}

export class NotFoundError extends APIError {
    constructor(resource = 'Resource') {
        super(`${resource} not found`, 404);
        this.type = 'NotFoundError';
    }
}

export class ConflictError extends APIError {
    constructor(message = 'Resource conflict') {
        super(message, 409);
        this.type = 'ConflictError';
    }
}

export class RateLimitError extends APIError {
    constructor(message = 'Rate limit exceeded') {
        super(message, 429);
        this.type = 'RateLimitError';
    }
}

// Not found handler middleware
export const notFoundHandler = (req, res, next) => {
    const error = new NotFoundError(`Route ${req.originalUrl}`);
    next(error);
};

// Global error handling middleware
export const errorHandler = (err, req, res, next) => {
    // Default to 500 server error
    let error = { ...err };
    error.message = err.message;
    
    // Log error details
    console.error('❌ Error occurred:', {
        message: err.message,
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
    });
    
    // Handle specific error types
    
    // PostgreSQL errors
    if (err.code === '23505') {
        // Unique violation
        error = new ConflictError('Resource already exists');
    } else if (err.code === '23503') {
        // Foreign key violation
        error = new ValidationError('Referenced resource does not exist');
    } else if (err.code === '23502') {
        // Not null violation
        error = new ValidationError('Required field is missing');
    } else if (err.code === '22P02') {
        // Invalid text representation
        error = new ValidationError('Invalid data format');
    }
    
    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        error = new AuthenticationError('Invalid token');
    } else if (err.name === 'TokenExpiredError') {
        error = new AuthenticationError('Token expired');
    }
    
    // Validation errors
    if (err.name === 'ValidationError') {
        const details = Object.values(err.errors).map(val => ({
            field: val.path,
            message: val.message
        }));
        error = new ValidationError('Validation failed', details);
    }
    
    // Express validator errors
    if (err.array && typeof err.array === 'function') {
        const details = err.array().map(err => ({
            field: err.param,
            message: err.msg,
            value: err.value
        }));
        error = new ValidationError('Validation failed', details);
    }
    
    // Default to generic server error for unknown errors
    if (!error.statusCode) {
        error.statusCode = 500;
        error.message = process.env.NODE_ENV === 'production' 
            ? 'Internal server error' 
            : err.message;
    }
    
    // Prepare error response
    const errorResponse = {
        success: false,
        error: {
            type: error.type || 'ServerError',
            message: error.message,
            timestamp: error.timestamp || new Date().toISOString(),
            ...(error.details && { details: error.details })
        }
    };
    
    // Include stack trace in development
    if (process.env.NODE_ENV === 'development') {
        errorResponse.error.stack = err.stack;
        errorResponse.error.originalError = err;
    }
    
    // Send error response
    res.status(error.statusCode).json(errorResponse);
};

// Async error wrapper
export const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

// Validation result handler
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
        const details = errors.array().map(err => ({
            field: err.param,
            message: err.msg,
            value: err.value,
            location: err.location
        }));
        
        return res.status(400).json({
            success: false,
            error: {
                type: 'ValidationError',
                message: 'Request validation failed',
                details,
                timestamp: new Date().toISOString()
            }
        });
    }
    
    next();
};

export default {
    APIError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError,
    RateLimitError,
    notFoundHandler,
    errorHandler,
    asyncHandler,
    handleValidationErrors
};