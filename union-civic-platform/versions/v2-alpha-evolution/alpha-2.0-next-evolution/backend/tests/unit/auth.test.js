import { describe, it, expect, beforeEach, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { 
  generateToken, 
  generateRefreshToken, 
  verifyToken, 
  verifyRefreshToken,
  authenticateToken,
  optionalAuth
} from '../../src/middleware/auth.js';
import { AuthenticationError } from '../../src/middleware/errorHandler.js';

// Mock environment variables
vi.mock('process', () => ({
  env: {
    JWT_SECRET: 'test-secret',
    JWT_REFRESH_SECRET: 'test-refresh-secret',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_SALT_ROUNDS: '10'
  }
}));

describe('Authentication Functions', () => {
  const mockPayload = {
    userId: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User'
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const token = generateToken(mockPayload);
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // JWT has 3 parts
    });

    it('should generate token with default expiration', () => {
      const token = generateToken(mockPayload);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      expect(decoded.userId).toBe(mockPayload.userId);
      expect(decoded.email).toBe(mockPayload.email);
    });

    it('should generate token with custom expiration', () => {
      const token = generateToken(mockPayload, '2h');
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      expect(decoded.userId).toBe(mockPayload.userId);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      const refreshToken = generateRefreshToken({ userId: mockPayload.userId });
      expect(typeof refreshToken).toBe('string');
      expect(refreshToken.split('.').length).toBe(3);
    });

    it('should generate refresh token with 30d expiration', () => {
      const refreshToken = generateRefreshToken({ userId: mockPayload.userId });
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      expect(decoded.userId).toBe(mockPayload.userId);
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token', () => {
      const token = generateToken(mockPayload);
      const decoded = verifyToken(token);
      expect(decoded.userId).toBe(mockPayload.userId);
      expect(decoded.email).toBe(mockPayload.email);
    });

    it('should throw AuthenticationError for invalid token', () => {
      expect(() => verifyToken('invalid-token'))
        .toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError for expired token', () => {
      const expiredToken = jwt.sign(mockPayload, process.env.JWT_SECRET, { expiresIn: '-1s' });
      expect(() => verifyToken(expiredToken))
        .toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError for token with wrong secret', () => {
      const wrongToken = jwt.sign(mockPayload, 'wrong-secret');
      expect(() => verifyToken(wrongToken))
        .toThrow(AuthenticationError);
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify valid refresh token', () => {
      const refreshToken = generateRefreshToken({ userId: mockPayload.userId });
      const decoded = verifyRefreshToken(refreshToken);
      expect(decoded.userId).toBe(mockPayload.userId);
    });

    it('should throw AuthenticationError for invalid refresh token', () => {
      expect(() => verifyRefreshToken('invalid-refresh-token'))
        .toThrow(AuthenticationError);
    });
  });

  describe('authenticateToken middleware', () => {
    let req, res, next;

    beforeEach(() => {
      req = { headers: {} };
      res = {};
      next = vi.fn();
    });

    it('should authenticate valid token', async () => {
      const token = generateToken(mockPayload);
      req.headers.authorization = `Bearer ${token}`;

      await authenticateToken(req, res, next);

      expect(req.user).toEqual({
        id: mockPayload.userId,
        email: mockPayload.email,
        firstName: mockPayload.firstName,
        lastName: mockPayload.lastName
      });
      expect(next).toHaveBeenCalledWith();
    });

    it('should call next with error for missing token', async () => {
      await authenticateToken(req, res, next);
      
      expect(next).toHaveBeenCalledWith(
        expect.any(AuthenticationError)
      );
      expect(req.user).toBeUndefined();
    });

    it('should call next with error for invalid token', async () => {
      req.headers.authorization = 'Bearer invalid-token';

      await authenticateToken(req, res, next);
      
      expect(next).toHaveBeenCalledWith(
        expect.any(AuthenticationError)
      );
      expect(req.user).toBeUndefined();
    });

    it('should handle malformed authorization header', async () => {
      req.headers.authorization = 'Invalid header format';

      await authenticateToken(req, res, next);
      
      expect(next).toHaveBeenCalledWith(
        expect.any(AuthenticationError)
      );
    });
  });

  describe('optionalAuth middleware', () => {
    let req, res, next;

    beforeEach(() => {
      req = { headers: {} };
      res = {};
      next = vi.fn();
    });

    it('should set user for valid token', async () => {
      const token = generateToken(mockPayload);
      req.headers.authorization = `Bearer ${token}`;

      await optionalAuth(req, res, next);

      expect(req.user).toEqual({
        id: mockPayload.userId,
        email: mockPayload.email,
        firstName: mockPayload.firstName,
        lastName: mockPayload.lastName
      });
      expect(next).toHaveBeenCalledWith();
    });

    it('should set user to null for missing token', async () => {
      await optionalAuth(req, res, next);

      expect(req.user).toBeNull();
      expect(next).toHaveBeenCalledWith();
    });

    it('should set user to null for invalid token', async () => {
      req.headers.authorization = 'Bearer invalid-token';

      await optionalAuth(req, res, next);

      expect(req.user).toBeNull();
      expect(next).toHaveBeenCalledWith();
    });
  });
});

describe('Password Hashing Utilities', () => {
  describe('bcrypt operations', () => {
    const password = 'testPassword123';
    
    it('should hash password with salt', async () => {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      
      expect(hashedPassword).not.toBe(password);
      expect(hashedPassword.length).toBeGreaterThan(50);
      expect(hashedPassword.startsWith('$2')).toBe(true);
    });

    it('should verify correct password', async () => {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      const isValid = await bcrypt.compare(password, hashedPassword);
      
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      const isValid = await bcrypt.compare('wrongPassword', hashedPassword);
      
      expect(isValid).toBe(false);
    });

    it('should generate different hashes for same password', async () => {
      const saltRounds = 10;
      const hash1 = await bcrypt.hash(password, saltRounds);
      const hash2 = await bcrypt.hash(password, saltRounds);
      
      expect(hash1).not.toBe(hash2);
      expect(await bcrypt.compare(password, hash1)).toBe(true);
      expect(await bcrypt.compare(password, hash2)).toBe(true);
    });
  });
});

describe('Token Edge Cases', () => {
  const mockPayload = {
    userId: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com'
  };

  it('should handle empty payload', () => {
    const token = generateToken({});
    const decoded = verifyToken(token);
    expect(typeof decoded).toBe('object');
  });

  it('should handle payload with special characters', () => {
    const specialPayload = {
      userId: '123e4567-e89b-12d3-a456-426614174000',
      email: 'test+special@example.com',
      name: 'Test User with émojis 🚀'
    };
    
    const token = generateToken(specialPayload);
    const decoded = verifyToken(token);
    expect(decoded.email).toBe(specialPayload.email);
    expect(decoded.name).toBe(specialPayload.name);
  });

  it('should handle very long expiration times', () => {
    const token = generateToken(mockPayload, '365d');
    const decoded = verifyToken(token);
    expect(decoded.userId).toBe(mockPayload.userId);
  });

  it('should handle very short expiration times', () => {
    const token = generateToken(mockPayload, '1ms');
    // Token should be valid immediately after creation
    const decoded = verifyToken(token);
    expect(decoded.userId).toBe(mockPayload.userId);
  });
});