import { describe, it, expect, beforeEach, vi } from 'vitest';
import authController from '../../src/controllers/authController.js';
import { ConflictError, AuthenticationError, NotFoundError } from '../../src/middleware/errorHandler.js';

// Mock dependencies
vi.mock('../../src/config/database.js', () => ({
  query: vi.fn()
}));

vi.mock('bcryptjs', () => ({
  hash: vi.fn(),
  compare: vi.fn()
}));

vi.mock('uuid', () => ({
  v4: vi.fn(() => '123e4567-e89b-12d3-a456-426614174000')
}));

vi.mock('../../src/middleware/auth.js', () => ({
  generateToken: vi.fn(() => 'mock-jwt-token'),
  generateRefreshToken: vi.fn(() => 'mock-refresh-token'),
  verifyRefreshToken: vi.fn()
}));

import { query } from '../../src/config/database.js';
import bcrypt from 'bcryptjs';
import { generateToken, generateRefreshToken, verifyRefreshToken } from '../../src/middleware/auth.js';

describe('AuthController', () => {
  let req, res, next;

  beforeEach(() => {
    vi.clearAllMocks();
    
    req = {
      body: {},
      user: {}
    };
    
    res = {
      status: vi.fn(() => res),
      json: vi.fn(() => res)
    };
    
    next = vi.fn();
    
    // Mock environment variables
    process.env.BCRYPT_SALT_ROUNDS = '12';
  });

  describe('register', () => {
    const validUserData = {
      email: 'test@example.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe'
    };

    it('should register new user successfully', async () => {
      req.body = validUserData;
      
      // Mock database responses
      query.mockResolvedValueOnce({ rows: [] }); // No existing user
      bcrypt.hash.mockResolvedValueOnce('hashed-password');
      query.mockResolvedValueOnce({ 
        rows: [{ 
          id: '123e4567-e89b-12d3-a456-426614174000',
          email: 'test@example.com',
          first_name: 'John',
          last_name: 'Doe',
          created_at: '2024-01-01T00:00:00.000Z'
        }] 
      });

      await authController.register(req, res);

      expect(query).toHaveBeenCalledTimes(2);
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
      expect(generateToken).toHaveBeenCalled();
      expect(generateRefreshToken).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          user: expect.objectContaining({
            email: 'test@example.com',
            firstName: 'John',
            lastName: 'Doe'
          }),
          token: 'mock-jwt-token',
          refreshToken: 'mock-refresh-token'
        }),
        message: 'User registered successfully'
      });
    });

    it('should throw ConflictError if user already exists', async () => {
      req.body = validUserData;
      
      // Mock existing user
      query.mockResolvedValueOnce({ 
        rows: [{ id: 'existing-user-id' }] 
      });

      await expect(authController.register(req, res))
        .rejects.toThrow(ConflictError);
      
      expect(query).toHaveBeenCalledTimes(1);
      expect(bcrypt.hash).not.toHaveBeenCalled();
    });

    it('should use default salt rounds if not in environment', async () => {
      delete process.env.BCRYPT_SALT_ROUNDS;
      req.body = validUserData;
      
      query.mockResolvedValueOnce({ rows: [] });
      bcrypt.hash.mockResolvedValueOnce('hashed-password');
      query.mockResolvedValueOnce({ 
        rows: [{ 
          id: '123e4567-e89b-12d3-a456-426614174000',
          email: 'test@example.com',
          first_name: 'John',
          last_name: 'Doe',
          created_at: '2024-01-01T00:00:00.000Z'
        }] 
      });

      await authController.register(req, res);

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12); // Default value
    });
  });

  describe('login', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'password123'
    };

    const mockUser = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'test@example.com',
      password_hash: 'hashed-password',
      first_name: 'John',
      last_name: 'Doe'
    };

    it('should login user successfully', async () => {
      req.body = loginData;
      
      query.mockResolvedValueOnce({ rows: [mockUser] });
      bcrypt.compare.mockResolvedValueOnce(true);
      query.mockResolvedValueOnce({}); // Update last login

      await authController.login(req, res);

      expect(query).toHaveBeenCalledTimes(2);
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed-password');
      expect(generateToken).toHaveBeenCalled();
      expect(generateRefreshToken).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          user: expect.objectContaining({
            email: 'test@example.com',
            firstName: 'John',
            lastName: 'Doe'
          }),
          token: 'mock-jwt-token',
          refreshToken: 'mock-refresh-token'
        }),
        message: 'Login successful'
      });
    });

    it('should throw AuthenticationError if user not found', async () => {
      req.body = loginData;
      
      query.mockResolvedValueOnce({ rows: [] });

      await expect(authController.login(req, res))
        .rejects.toThrow(AuthenticationError);
      
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should throw AuthenticationError if password is invalid', async () => {
      req.body = loginData;
      
      query.mockResolvedValueOnce({ rows: [mockUser] });
      bcrypt.compare.mockResolvedValueOnce(false);

      await expect(authController.login(req, res))
        .rejects.toThrow(AuthenticationError);
      
      expect(query).toHaveBeenCalledTimes(1);
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user data', async () => {
      req.user = { id: '123e4567-e89b-12d3-a456-426614174000' };
      
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        created_at: '2024-01-01T00:00:00.000Z',
        last_login: '2024-01-01T12:00:00.000Z'
      };
      
      query.mockResolvedValueOnce({ rows: [mockUser] });

      await authController.getCurrentUser(req, res);

      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT id, email, first_name, last_name'),
        ['123e4567-e89b-12d3-a456-426614174000']
      );
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: {
          user: {
            id: '123e4567-e89b-12d3-a456-426614174000',
            email: 'test@example.com',
            firstName: 'John',
            lastName: 'Doe',
            createdAt: '2024-01-01T00:00:00.000Z',
            lastLogin: '2024-01-01T12:00:00.000Z'
          }
        }
      });
    });

    it('should throw NotFoundError if user not found', async () => {
      req.user = { id: '123e4567-e89b-12d3-a456-426614174000' };
      
      query.mockResolvedValueOnce({ rows: [] });

      await expect(authController.getCurrentUser(req, res))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      req.body = { refreshToken: 'valid-refresh-token' };
      
      verifyRefreshToken.mockReturnValueOnce({ 
        userId: '123e4567-e89b-12d3-a456-426614174000' 
      });
      
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe'
      };
      
      query.mockResolvedValueOnce({ rows: [mockUser] });

      await authController.refreshToken(req, res);

      expect(verifyRefreshToken).toHaveBeenCalledWith('valid-refresh-token');
      expect(generateToken).toHaveBeenCalled();
      expect(generateRefreshToken).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: {
          token: 'mock-jwt-token',
          refreshToken: 'mock-refresh-token'
        },
        message: 'Token refreshed successfully'
      });
    });

    it('should throw AuthenticationError if refresh token missing', async () => {
      req.body = {};

      await expect(authController.refreshToken(req, res))
        .rejects.toThrow(AuthenticationError);
      
      expect(verifyRefreshToken).not.toHaveBeenCalled();
    });

    it('should throw AuthenticationError if user not found', async () => {
      req.body = { refreshToken: 'valid-refresh-token' };
      
      verifyRefreshToken.mockReturnValueOnce({ 
        userId: '123e4567-e89b-12d3-a456-426614174000' 
      });
      
      query.mockResolvedValueOnce({ rows: [] });

      await expect(authController.refreshToken(req, res))
        .rejects.toThrow(AuthenticationError);
    });
  });

  describe('logout', () => {
    it('should return success message', async () => {
      await authController.logout(req, res);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Logged out successfully'
      });
    });
  });

  describe('forgotPassword', () => {
    it('should return success message regardless of email existence', async () => {
      req.body = { email: 'test@example.com' };

      await authController.forgotPassword(req, res);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'If an account with that email exists, a reset link has been sent'
      });
    });

    it('should handle any email address', async () => {
      req.body = { email: 'nonexistent@example.com' };

      await authController.forgotPassword(req, res);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'If an account with that email exists, a reset link has been sent'
      });
    });
  });

  describe('resetPassword', () => {
    it('should return success message', async () => {
      req.body = { token: 'reset-token', password: 'newPassword123' };

      await authController.resetPassword(req, res);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Password reset successfully'
      });
    });
  });
});

describe('AuthController Integration Scenarios', () => {
  let req, res;

  beforeEach(() => {
    vi.clearAllMocks();
    
    req = { body: {}, user: {} };
    res = {
      status: vi.fn(() => res),
      json: vi.fn(() => res)
    };
  });

  describe('User Registration Flow', () => {
    it('should handle complete registration with all validations', async () => {
      const userData = {
        email: 'new.user@example.com',
        password: 'securePassword123!',
        firstName: 'Jane',
        lastName: 'Smith'
      };
      
      req.body = userData;
      
      // Mock no existing user
      query.mockResolvedValueOnce({ rows: [] });
      
      // Mock password hashing
      bcrypt.hash.mockResolvedValueOnce('$2b$12$hashedpassword');
      
      // Mock user creation
      query.mockResolvedValueOnce({
        rows: [{
          id: '123e4567-e89b-12d3-a456-426614174000',
          email: 'new.user@example.com',
          first_name: 'Jane',
          last_name: 'Smith',
          created_at: new Date().toISOString()
        }]
      });

      await authController.register(req, res);

      // Verify the complete flow
      expect(query).toHaveBeenNthCalledWith(1, 
        'SELECT id FROM users WHERE email = $1',
        ['new.user@example.com']
      );
      
      expect(bcrypt.hash).toHaveBeenCalledWith('securePassword123!', 12);
      
      expect(query).toHaveBeenNthCalledWith(2,
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining(['123e4567-e89b-12d3-a456-426614174000', 'new.user@example.com'])
      );
      
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe('Authentication Edge Cases', () => {
    it('should handle database connection errors gracefully', async () => {
      req.body = { email: 'test@example.com', password: 'password123' };
      
      const dbError = new Error('Database connection failed');
      query.mockRejectedValueOnce(dbError);

      await expect(authController.login(req, res))
        .rejects.toThrow('Database connection failed');
    });

    it('should handle bcrypt hashing errors', async () => {
      req.body = {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      };
      
      query.mockResolvedValueOnce({ rows: [] }); // No existing user
      bcrypt.hash.mockRejectedValueOnce(new Error('Hashing failed'));

      await expect(authController.register(req, res))
        .rejects.toThrow('Hashing failed');
    });
  });
});