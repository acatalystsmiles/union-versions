import { describe, test, expect, beforeAll, afterAll } from 'vitest';
// Use native fetch in Node.js 18+

const API_BASE_URL = 'http://localhost:3001';
const API_TIMEOUT = 10000;

// Helper function to make API requests
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
        timeout: API_TIMEOUT,
        headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Integration-Test/1.0',
            ...options.headers
        },
        ...options
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    const response = await fetch(url, config);
    
    let data;
    try {
        data = await response.json();
    } catch (error) {
        data = null;
    }

    return {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        data
    };
}

describe('API Integration Tests', () => {
    beforeAll(async () => {
        console.log('🔧 Setting up integration tests...');
        
        // Wait for server to be ready
        let retries = 10;
        while (retries > 0) {
            try {
                const response = await apiRequest('/api/health');
                if (response.status === 200) {
                    console.log('✅ Backend server is ready for testing');
                    break;
                }
            } catch (error) {
                console.log(`⏳ Waiting for server... (${retries} retries left)`);
                await new Promise(resolve => setTimeout(resolve, 2000));
                retries--;
            }
        }
        
        if (retries === 0) {
            throw new Error('❌ Backend server not responding after timeout');
        }
    });

    afterAll(async () => {
        console.log('🧹 Cleaning up integration tests...');
    });

    describe('Health Check Endpoints', () => {
        test('should return server health status', async () => {
            const response = await apiRequest('/api/health');
            
            expect(response.status).toBe(200);
            expect(response.data).toBeDefined();
        });

        test('should return detailed health information', async () => {
            const response = await apiRequest('/health');
            
            expect(response.status).toBe(200);
            expect(response.data).toBeDefined();
        });
    });

    describe('Authentication Endpoints', () => {
        test('should reject registration with missing data', async () => {
            const response = await apiRequest('/api/auth/register', {
                method: 'POST',
                body: {}
            });
            
            expect(response.status).toBe(400);
            expect(response.data).toHaveProperty('error');
        });

        test('should reject login with missing credentials', async () => {
            const response = await apiRequest('/api/auth/login', {
                method: 'POST',
                body: {}
            });
            
            expect(response.status).toBe(400);
            expect(response.data).toHaveProperty('error');
        });

        test('should reject invalid email format during registration', async () => {
            const response = await apiRequest('/api/auth/register', {
                method: 'POST',
                body: {
                    email: 'invalid-email',
                    password: 'validpassword123',
                    firstName: 'Test',
                    lastName: 'User'
                }
            });
            
            expect([400, 422]).toContain(response.status);
        });

        test('should reject weak passwords during registration', async () => {
            const response = await apiRequest('/api/auth/register', {
                method: 'POST',
                body: {
                    email: 'test@example.com',
                    password: '123',
                    firstName: 'Test',
                    lastName: 'User'
                }
            });
            
            expect([400, 422]).toContain(response.status);
        });
    });

    describe('Public Data Endpoints', () => {
        test('should handle congress members endpoint', async () => {
            const response = await apiRequest('/api/congress');
            
            // Should either return data (200) or not found (404)
            expect([200, 404]).toContain(response.status);
            
            if (response.status === 200) {
                expect(response.data).toBeDefined();
            }
        });

        test('should handle congress members with query parameters', async () => {
            const response = await apiRequest('/api/congress?state=CA&limit=10');
            
            expect([200, 404]).toContain(response.status);
        });

        test('should handle search endpoint', async () => {
            const response = await apiRequest('/api/search?q=test');
            
            expect([200, 404]).toContain(response.status);
        });

        test('should handle organizations endpoint', async () => {
            const response = await apiRequest('/api/organizations');
            
            expect([200, 404]).toContain(response.status);
        });
    });

    describe('Rate Limiting', () => {
        test('should apply rate limits to authentication endpoints', async () => {
            const promises = [];
            
            // Send multiple rapid requests to test rate limiting
            for (let i = 0; i < 15; i++) {
                promises.push(
                    apiRequest('/api/auth/login', {
                        method: 'POST',
                        body: { email: 'test@test.com', password: 'test' }
                    })
                );
            }
            
            const responses = await Promise.all(promises);
            
            // Should see some rate limiting (429 status codes)
            const rateLimited = responses.some(r => r.status === 429);
            const tooManyRequests = responses.filter(r => r.status === 429).length;
            
            // Should have at least some rate limiting
            console.log(`Rate limited requests: ${tooManyRequests}/15`);
            expect(tooManyRequests).toBeGreaterThan(0);
        }, 15000);
    });

    describe('Security Headers', () => {
        test('should include security headers in responses', async () => {
            const response = await apiRequest('/api/health');
            
            expect(response.status).toBe(200);
            
            const headers = response.headers;
            
            // Check for common security headers
            expect(headers.has('x-content-type-options')).toBe(true);
            expect(headers.has('x-frame-options')).toBe(true);
            expect(headers.has('x-xss-protection')).toBe(true);
        });

        test('should handle CORS properly', async () => {
            const response = await apiRequest('/api/health', {
                headers: {
                    'Origin': 'http://localhost:3000'
                }
            });
            
            expect(response.status).toBe(200);
            expect(response.headers.has('access-control-allow-origin')).toBe(true);
        });
    });

    describe('Error Handling', () => {
        test('should return 404 for non-existent endpoints', async () => {
            const response = await apiRequest('/api/non-existent-endpoint');
            
            expect(response.status).toBe(404);
        });

        test('should return 405 for invalid HTTP methods', async () => {
            const response = await apiRequest('/api/health', {
                method: 'PATCH'
            });
            
            expect([405, 404]).toContain(response.status);
        });

        test('should handle malformed JSON gracefully', async () => {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: '{"invalid": json}' // Malformed JSON
            });
            
            expect([400, 422]).toContain(response.status);
        });
    });

    describe('Data Validation', () => {
        test('should validate required fields in POST requests', async () => {
            const response = await apiRequest('/api/auth/register', {
                method: 'POST',
                body: {
                    // Missing required fields
                    email: 'test@example.com'
                }
            });
            
            expect(response.status).toBe(400);
            expect(response.data).toHaveProperty('error');
        });

        test('should validate data types in requests', async () => {
            const response = await apiRequest('/api/auth/register', {
                method: 'POST',
                body: {
                    email: 123, // Wrong type
                    password: 'validpassword',
                    firstName: 'Test',
                    lastName: 'User'
                }
            });
            
            expect([400, 422]).toContain(response.status);
        });
    });

    describe('Performance Tests', () => {
        test('should respond to health check within reasonable time', async () => {
            const startTime = Date.now();
            const response = await apiRequest('/api/health');
            const responseTime = Date.now() - startTime;
            
            expect(response.status).toBe(200);
            expect(responseTime).toBeLessThan(5000); // Should respond within 5 seconds
        });

        test('should handle concurrent requests', async () => {
            const promises = [];
            const requestCount = 10;
            
            for (let i = 0; i < requestCount; i++) {
                promises.push(apiRequest('/api/health'));
            }
            
            const startTime = Date.now();
            const responses = await Promise.all(promises);
            const totalTime = Date.now() - startTime;
            
            // All requests should succeed
            responses.forEach(response => {
                expect(response.status).toBe(200);
            });
            
            // Should handle concurrent requests efficiently
            expect(totalTime).toBeLessThan(10000);
            
            console.log(`Handled ${requestCount} concurrent requests in ${totalTime}ms`);
        }, 15000);
    });
});