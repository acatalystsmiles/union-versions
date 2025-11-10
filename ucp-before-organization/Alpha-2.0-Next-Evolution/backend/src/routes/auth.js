import express from 'express';
import { body } from 'express-validator';
import { asyncHandler, handleValidationErrors } from '../middleware/errorHandler.js';
import authController from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Validation rules
const registerValidation = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Valid email is required'),
    body('password')
        .isLength({ min: 8 })
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Password must be at least 8 characters with uppercase, lowercase, number, and special character'),
    body('firstName')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('First name must be 2-50 characters'),
    body('lastName')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Last name must be 2-50 characters')
];

const loginValidation = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Valid email is required'),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
];

// Routes

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', 
    registerValidation,
    handleValidationErrors,
    asyncHandler(authController.register)
);

/**
 * POST /api/auth/login
 * Login user
 */
router.post('/login', 
    loginValidation,
    handleValidationErrors,
    asyncHandler(authController.login)
);

/**
 * GET /api/auth/user
 * Get current user profile (requires authentication)
 */
router.get('/user', 
    authenticateToken,
    asyncHandler(authController.getCurrentUser)
);

/**
 * POST /api/auth/refresh
 * Refresh JWT token
 */
router.post('/refresh', 
    asyncHandler(authController.refreshToken)
);

/**
 * POST /api/auth/logout
 * Logout user (invalidate token)
 */
router.post('/logout', 
    authenticateToken,
    asyncHandler(authController.logout)
);

/**
 * POST /api/auth/forgot-password
 * Request password reset
 */
router.post('/forgot-password', 
    [body('email').isEmail().normalizeEmail()],
    handleValidationErrors,
    asyncHandler(authController.forgotPassword)
);

/**
 * POST /api/auth/reset-password
 * Reset password with token
 */
router.post('/reset-password', 
    [
        body('token').notEmpty().withMessage('Reset token is required'),
        body('password')
            .isLength({ min: 8 })
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
            .withMessage('Password must meet security requirements')
    ],
    handleValidationErrors,
    asyncHandler(authController.resetPassword)
);

export default router;