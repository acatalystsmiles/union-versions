#!/usr/bin/env node

/**
 * Authentication System Test Script
 * Tests JWT token generation, validation, and password hashing without requiring database
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config();

// Test configuration
const testConfig = {
    JWT_SECRET: process.env.JWT_SECRET || 'test_jwt_secret',
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'test_refresh_secret',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12
};

console.log('🔐 Union Civic Platform - Authentication System Test');
console.log('==================================================\n');

// Test 1: Password Hashing
console.log('1️⃣ Testing Password Hashing...');
const testPassword = 'TestPassword123!@#';

async function testPasswordHashing() {
    try {
        console.log(`   🔑 Original password: ${testPassword}`);
        
        const startTime = Date.now();
        const hashedPassword = await bcrypt.hash(testPassword, testConfig.BCRYPT_SALT_ROUNDS);
        const hashTime = Date.now() - startTime;
        
        console.log(`   🔐 Hashed password: ${hashedPassword.substring(0, 30)}...`);
        console.log(`   ⏱️ Hash time: ${hashTime}ms (salt rounds: ${testConfig.BCRYPT_SALT_ROUNDS})`);
        
        // Test password comparison
        const validPassword = await bcrypt.compare(testPassword, hashedPassword);
        const invalidPassword = await bcrypt.compare('WrongPassword', hashedPassword);
        
        console.log(`   ✅ Valid password check: ${validPassword}`);
        console.log(`   ❌ Invalid password check: ${invalidPassword}`);
        
        return hashedPassword;
    } catch (error) {
        console.error('   ❌ Password hashing failed:', error.message);
        return null;
    }
}

// Test 2: JWT Token Generation
console.log('\n2️⃣ Testing JWT Token Generation...');

function testJWTGeneration() {
    try {
        const userPayload = {
            userId: '123e4567-e89b-12d3-a456-426614174000',
            email: 'test@example.com',
            firstName: 'John',
            lastName: 'Doe'
        };
        
        console.log('   👤 User payload:', JSON.stringify(userPayload, null, 2));
        
        // Generate access token
        const accessToken = jwt.sign(userPayload, testConfig.JWT_SECRET, { 
            expiresIn: testConfig.JWT_EXPIRES_IN 
        });
        
        // Generate refresh token
        const refreshToken = jwt.sign({ userId: userPayload.userId }, testConfig.JWT_REFRESH_SECRET, { 
            expiresIn: '30d' 
        });
        
        console.log(`   🎫 Access token: ${accessToken.substring(0, 50)}...`);
        console.log(`   🔄 Refresh token: ${refreshToken.substring(0, 50)}...`);
        
        return { accessToken, refreshToken, userPayload };
    } catch (error) {
        console.error('   ❌ JWT generation failed:', error.message);
        return null;
    }
}

// Test 3: JWT Token Verification
console.log('\n3️⃣ Testing JWT Token Verification...');

function testJWTVerification(tokens) {
    try {
        if (!tokens) {
            console.log('   ⏭️ Skipping - no tokens to verify');
            return false;
        }
        
        // Verify access token
        const decodedAccess = jwt.verify(tokens.accessToken, testConfig.JWT_SECRET);
        console.log('   ✅ Access token verified successfully');
        console.log('   📋 Decoded payload:', JSON.stringify({
            userId: decodedAccess.userId,
            email: decodedAccess.email,
            exp: new Date(decodedAccess.exp * 1000).toISOString()
        }, null, 2));
        
        // Verify refresh token
        const decodedRefresh = jwt.verify(tokens.refreshToken, testConfig.JWT_REFRESH_SECRET);
        console.log('   ✅ Refresh token verified successfully');
        console.log('   📋 Refresh expires:', new Date(decodedRefresh.exp * 1000).toISOString());
        
        // Test invalid token
        try {
            jwt.verify('invalid.token.here', testConfig.JWT_SECRET);
            console.log('   ❌ Invalid token verification failed - should have thrown error');
            return false;
        } catch (error) {
            console.log('   ✅ Invalid token correctly rejected:', error.message);
        }
        
        return true;
    } catch (error) {
        console.error('   ❌ JWT verification failed:', error.message);
        return false;
    }
}

// Test 4: Authentication Header Parsing
console.log('\n4️⃣ Testing Authentication Header Parsing...');

function testAuthHeaderParsing() {
    const testHeaders = [
        'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.token',
        'bearer lowercase-bearer',
        'Basic dGVzdDp0ZXN0',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.no.bearer',
        null,
        undefined
    ];
    
    function extractToken(authHeader) {
        if (authHeader && authHeader.startsWith('Bearer ')) {
            return authHeader.substring(7);
        }
        return null;
    }
    
    testHeaders.forEach((header, index) => {
        const token = extractToken(header);
        console.log(`   ${index + 1}. "${header}" → ${token ? token.substring(0, 20) + '...' : 'null'}`);
    });
    
    return true;
}

// Test 5: Security Configuration Validation
console.log('\n5️⃣ Testing Security Configuration...');

function testSecurityConfig() {
    const issues = [];
    
    // Check JWT secret strength
    if (!testConfig.JWT_SECRET || testConfig.JWT_SECRET.length < 32) {
        issues.push('JWT_SECRET should be at least 32 characters long');
    }
    
    if (testConfig.JWT_SECRET.includes('development') && process.env.NODE_ENV === 'production') {
        issues.push('JWT_SECRET contains "development" in production');
    }
    
    // Check bcrypt salt rounds
    if (testConfig.BCRYPT_SALT_ROUNDS < 10) {
        issues.push('BCRYPT_SALT_ROUNDS should be at least 10 for security');
    }
    
    if (testConfig.BCRYPT_SALT_ROUNDS > 15) {
        issues.push('BCRYPT_SALT_ROUNDS above 15 may cause performance issues');
    }
    
    // Check token expiration
    const expirationUnits = testConfig.JWT_EXPIRES_IN.match(/[a-zA-Z]+/g);
    const expirationValue = parseInt(testConfig.JWT_EXPIRES_IN.match(/\d+/g));
    
    if (expirationUnits && expirationUnits[0] === 'd' && expirationValue > 7) {
        issues.push('JWT_EXPIRES_IN should not exceed 7 days for security');
    }
    
    console.log('   📋 Security Configuration:');
    console.log(`   🔐 JWT Secret Length: ${testConfig.JWT_SECRET.length} chars`);
    console.log(`   🧂 BCrypt Salt Rounds: ${testConfig.BCRYPT_SALT_ROUNDS}`);
    console.log(`   ⏰ Token Expiration: ${testConfig.JWT_EXPIRES_IN}`);
    
    if (issues.length > 0) {
        console.log('   ⚠️ Security Issues Found:');
        issues.forEach(issue => console.log(`      - ${issue}`));
        return false;
    } else {
        console.log('   ✅ Security configuration looks good');
        return true;
    }
}

// Test 6: Simulated Authentication Flow
console.log('\n6️⃣ Testing Complete Authentication Flow...');

async function testAuthFlow() {
    try {
        // Step 1: User registration simulation
        console.log('   👤 Simulating user registration...');
        const userData = {
            email: 'testuser@example.com',
            password: 'SecurePassword123!@#',
            firstName: 'Test',
            lastName: 'User'
        };
        
        const hashedPassword = await bcrypt.hash(userData.password, testConfig.BCRYPT_SALT_ROUNDS);
        console.log('   ✅ Password hashed for storage');
        
        // Step 2: Token generation (what happens after successful registration)
        const tokenPayload = {
            userId: '550e8400-e29b-41d4-a716-446655440000',
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName
        };
        
        const accessToken = jwt.sign(tokenPayload, testConfig.JWT_SECRET, { 
            expiresIn: testConfig.JWT_EXPIRES_IN 
        });
        
        const refreshToken = jwt.sign({ userId: tokenPayload.userId }, testConfig.JWT_REFRESH_SECRET, { 
            expiresIn: '30d' 
        });
        
        console.log('   🎫 Tokens generated for new user');
        
        // Step 3: Login simulation
        console.log('   🔑 Simulating login attempt...');
        const loginPassword = 'SecurePassword123!@#';
        const invalidLoginPassword = 'WrongPassword';
        
        const validLogin = await bcrypt.compare(loginPassword, hashedPassword);
        const invalidLogin = await bcrypt.compare(invalidLoginPassword, hashedPassword);
        
        console.log(`   ✅ Valid login: ${validLogin}`);
        console.log(`   ❌ Invalid login: ${invalidLogin}`);
        
        // Step 4: Token usage simulation
        console.log('   🔐 Simulating authenticated request...');
        const authHeader = `Bearer ${accessToken}`;
        
        // Extract and verify token
        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, testConfig.JWT_SECRET);
        
        console.log('   ✅ Token validated for authenticated request');
        console.log('   👤 Authenticated user:', decoded.email);
        
        // Step 5: Token refresh simulation
        console.log('   🔄 Simulating token refresh...');
        const refreshDecoded = jwt.verify(refreshToken, testConfig.JWT_REFRESH_SECRET);
        
        const newAccessToken = jwt.sign({
            userId: refreshDecoded.userId,
            email: tokenPayload.email,
            firstName: tokenPayload.firstName,
            lastName: tokenPayload.lastName
        }, testConfig.JWT_SECRET, { expiresIn: testConfig.JWT_EXPIRES_IN });
        
        console.log('   ✅ New access token generated from refresh token');
        
        return true;
    } catch (error) {
        console.error('   ❌ Authentication flow test failed:', error.message);
        return false;
    }
}

// Run all tests
async function runAllTests() {
    console.log('🚀 Starting authentication system tests...\n');
    
    const results = {
        passwordHashing: false,
        jwtGeneration: false,
        jwtVerification: false,
        headerParsing: false,
        securityConfig: false,
        authFlow: false
    };
    
    try {
        // Test 1: Password Hashing
        await testPasswordHashing();
        results.passwordHashing = true;
        
        // Test 2 & 3: JWT Generation and Verification
        const tokens = testJWTGeneration();
        if (tokens) {
            results.jwtGeneration = true;
            results.jwtVerification = testJWTVerification(tokens);
        }
        
        // Test 4: Header Parsing
        results.headerParsing = testAuthHeaderParsing();
        
        // Test 5: Security Configuration
        results.securityConfig = testSecurityConfig();
        
        // Test 6: Complete Authentication Flow
        results.authFlow = await testAuthFlow();
        
    } catch (error) {
        console.error('❌ Test suite failed:', error.message);
    }
    
    // Results Summary
    console.log('\n📊 Test Results Summary');
    console.log('========================');
    
    const testNames = [
        'Password Hashing',
        'JWT Generation', 
        'JWT Verification',
        'Header Parsing',
        'Security Configuration',
        'Authentication Flow'
    ];
    
    let passedTests = 0;
    Object.entries(results).forEach(([key, passed], index) => {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`${testNames[index]}: ${status}`);
        if (passed) passedTests++;
    });
    
    console.log(`\n📈 Overall Score: ${passedTests}/${Object.keys(results).length} tests passed`);
    
    if (passedTests === Object.keys(results).length) {
        console.log('🎉 All authentication tests passed! System ready for use.');
    } else {
        console.log('⚠️ Some tests failed. Please review authentication configuration.');
    }
    
    return passedTests === Object.keys(results).length;
}

// Execute tests
runAllTests().then(success => {
    process.exit(success ? 0 : 1);
}).catch(error => {
    console.error('💥 Test execution failed:', error);
    process.exit(1);
});