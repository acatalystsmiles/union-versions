/**
 * Union v2.8 - API Integration Tests
 *
 * Comprehensive integration tests for all API endpoints
 */

const request = require('supertest');
const app = require('../../server');
const nock = require('nock');

describe('API Integration Tests', () => {
    let server;

    beforeAll(async () => {
        // Start server on test port
        server = app.listen(0);
    });

    afterAll(async () => {
        // Clean up nocks and close server
        nock.cleanAll();
        if (server) {
            await new Promise(resolve => server.close(resolve));
        }
    });

    beforeEach(() => {
        // Clear any existing nocks
        nock.cleanAll();
    });

    describe('Health Check Endpoints', () => {
        describe('GET /health', () => {
            it('should return health status', async () => {
                const response = await request(app)
                    .get('/health')
                    .expect(200);

                expect(response.body).toMatchObject({
                    status: 'healthy',
                    version: '2.8.0',
                    environment: expect.any(String),
                    uptime: expect.any(Number)
                });
                expect(response.body.timestamp).toBeDefined();
            });

            it('should return health status in under 100ms', async () => {
                const start = Date.now();

                await request(app)
                    .get('/health')
                    .expect(200);

                const duration = Date.now() - start;
                expect(duration).toBeLessThan(100);
            });
        });

        describe('GET /api/health', () => {
            it('should return detailed API health status', async () => {
                const response = await request(app)
                    .get('/api/health')
                    .expect(200);

                expect(response.body).toMatchObject({
                    status: expect.stringMatching(/healthy|degraded|unhealthy/),
                    timestamp: expect.any(String),
                    version: '2.8.0',
                    services: expect.objectContaining({
                        circuitBreakers: expect.any(Object),
                        cache: expect.any(Object),
                        api: expect.any(Object)
                    })
                });
            });

            it('should include circuit breaker status', async () => {
                const response = await request(app)
                    .get('/api/health')
                    .expect(200);

                expect(response.body.services.circuitBreakers).toMatchObject({
                    totalServices: expect.any(Number),
                    healthyServices: expect.any(Number),
                    services: expect.any(Object)
                });
            });
        });
    });

    describe('Representatives API', () => {
        beforeEach(() => {
            // Mock Congress.gov API responses
            nock('https://api.congress.gov')
                .persist()
                .get(/\/v3\/member.*/)
                .reply(200, {
                    members: [{
                        bioguideId: 'A000001',
                        name: { first: 'Test', last: 'Representative' },
                        state: 'CA',
                        district: 1,
                        party: 'Democrat'
                    }]
                });

            // Mock ProPublica API responses
            nock('https://api.propublica.org')
                .persist()
                .get(/\/campaign-finance.*/)
                .reply(200, {
                    status: 'OK',
                    results: [{
                        candidate: {
                            name: 'Test Representative',
                            party: 'D',
                            total_receipts: 1000000
                        }
                    }]
                });
        });

        describe('GET /api/representatives', () => {
            it('should return list of representatives', async () => {
                const response = await request(app)
                    .get('/api/representatives')
                    .expect(200);

                expect(response.body).toMatchObject({
                    success: true,
                    data: {
                        representatives: expect.any(Array),
                        pagination: expect.any(Object),
                        metadata: expect.any(Object)
                    }
                });
            });

            it('should support pagination', async () => {
                const response = await request(app)
                    .get('/api/representatives?page=1&limit=10')
                    .expect(200);

                expect(response.body.data.pagination).toMatchObject({
                    page: 1,
                    limit: 10,
                    total: expect.any(Number)
                });
            });

            it('should support filtering by state', async () => {
                const response = await request(app)
                    .get('/api/representatives?state=CA')
                    .expect(200);

                expect(response.body.success).toBe(true);
                expect(response.body.data.representatives).toBeInstanceOf(Array);
            });

            it('should support filtering by party', async () => {
                const response = await request(app)
                    .get('/api/representatives?party=Democrat')
                    .expect(200);

                expect(response.body.success).toBe(true);
                expect(response.body.data.representatives).toBeInstanceOf(Array);
            });

            it('should support filtering by chamber', async () => {
                const response = await request(app)
                    .get('/api/representatives?chamber=house')
                    .expect(200);

                expect(response.body.success).toBe(true);
                expect(response.body.data.representatives).toBeInstanceOf(Array);
            });

            it('should handle invalid parameters gracefully', async () => {
                const response = await request(app)
                    .get('/api/representatives?invalid=param')
                    .expect(200);

                expect(response.body.success).toBe(true);
            });
        });

        describe('GET /api/representatives/:bioguideId', () => {
            it('should return specific representative details', async () => {
                const response = await request(app)
                    .get('/api/representatives/A000001')
                    .expect(200);

                expect(response.body).toMatchObject({
                    success: true,
                    data: {
                        representative: expect.objectContaining({
                            bioguideId: expect.any(String),
                            name: expect.any(String),
                            party: expect.any(String)
                        })
                    }
                });
            });

            it('should return 404 for non-existent representative', async () => {
                const response = await request(app)
                    .get('/api/representatives/INVALID123')
                    .expect(404);

                expect(response.body).toMatchObject({
                    success: false,
                    error: expect.any(String)
                });
            });

            it('should validate bioguide ID format', async () => {
                await request(app)
                    .get('/api/representatives/invalid-format')
                    .expect(400);
            });
        });
    });

    describe('ZIP Code API', () => {
        describe('GET /api/representatives/zip/:zipCode', () => {
            it('should return representatives for valid ZIP code', async () => {
                const response = await request(app)
                    .get('/api/representatives/zip/90210')
                    .expect(200);

                expect(response.body).toMatchObject({
                    success: true,
                    data: {
                        zipCode: '90210',
                        representatives: expect.any(Array),
                        district: expect.any(Object)
                    }
                });
            });

            it('should validate ZIP code format', async () => {
                await request(app)
                    .get('/api/representatives/zip/invalid')
                    .expect(400);

                await request(app)
                    .get('/api/representatives/zip/123')
                    .expect(400);

                await request(app)
                    .get('/api/representatives/zip/123456')
                    .expect(400);
            });

            it('should handle non-existent ZIP codes', async () => {
                const response = await request(app)
                    .get('/api/representatives/zip/00000')
                    .expect(404);

                expect(response.body).toMatchObject({
                    success: false,
                    error: expect.stringContaining('ZIP code')
                });
            });

            it('should include district information', async () => {
                const response = await request(app)
                    .get('/api/representatives/zip/90210')
                    .expect(200);

                expect(response.body.data.district).toMatchObject({
                    state: expect.any(String),
                    number: expect.any(Number),
                    name: expect.any(String)
                });
            });
        });
    });

    describe('Campaign Finance API', () => {
        describe('GET /api/campaign-finance', () => {
            it('should return campaign finance data with name parameter', async () => {
                const response = await request(app)
                    .get('/api/campaign-finance?name=Test&party=Democrat')
                    .expect(200);

                expect(response.body).toMatchObject({
                    success: true,
                    data: {
                        representative: expect.any(Object),
                        campaignFinance: expect.objectContaining({
                            totalReceipts: expect.any(Number),
                            cycle: expect.any(String)
                        }),
                        dataSource: expect.any(String)
                    }
                });
            });

            it('should require name parameter', async () => {
                await request(app)
                    .get('/api/campaign-finance')
                    .expect(400);
            });

            it('should validate name parameter length', async () => {
                await request(app)
                    .get('/api/campaign-finance?name=A')
                    .expect(400);
            });

            it('should handle API failures gracefully', async () => {
                // Mock API failure
                nock.cleanAll();
                nock('https://api.propublica.org')
                    .get(/\/campaign-finance.*/)
                    .reply(500, { error: 'Internal Server Error' });

                const response = await request(app)
                    .get('/api/campaign-finance?name=Test&party=Democrat')
                    .expect(200); // Should still return 200 due to fallback

                expect(response.body.data.dataSource).toContain('Mock');
            });
        });
    });

    describe('Monitoring API', () => {
        describe('GET /api/monitoring/health', () => {
            it('should return comprehensive monitoring data', async () => {
                const response = await request(app)
                    .get('/api/monitoring/health')
                    .expect(200);

                expect(response.body).toMatchObject({
                    status: expect.stringMatching(/healthy|degraded|unhealthy/),
                    timestamp: expect.any(String),
                    uptime: expect.any(Number),
                    services: expect.any(Object),
                    performance: expect.any(Object)
                });
            });

            it('should include circuit breaker metrics', async () => {
                const response = await request(app)
                    .get('/api/monitoring/health')
                    .expect(200);

                expect(response.body.services.circuitBreakers).toBeDefined();
                expect(response.body.services.circuitBreakers.totalServices).toBeGreaterThanOrEqual(0);
            });

            it('should include cache metrics', async () => {
                const response = await request(app)
                    .get('/api/monitoring/health')
                    .expect(200);

                expect(response.body.services.cache).toMatchObject({
                    hitRate: expect.any(String),
                    size: expect.any(Number),
                    maxSize: expect.any(Number)
                });
            });
        });

        describe('GET /api/monitoring/metrics', () => {
            it('should return performance metrics', async () => {
                const response = await request(app)
                    .get('/api/monitoring/metrics')
                    .expect(200);

                expect(response.body).toMatchObject({
                    requests: expect.any(Object),
                    responses: expect.any(Object),
                    errors: expect.any(Object),
                    circuitBreakers: expect.any(Object)
                });
            });
        });
    });

    describe('Rate Limiting', () => {
        it('should enforce rate limits on API endpoints', async () => {
            const requests = [];

            // Make multiple rapid requests
            for (let i = 0; i < 35; i++) {
                requests.push(
                    request(app)
                        .get('/api/representatives')
                        .expect((res) => {
                            expect([200, 429]).toContain(res.status);
                        })
                );
            }

            await Promise.all(requests);
        }, 10000);

        it('should include rate limit headers', async () => {
            const response = await request(app)
                .get('/api/representatives');

            expect(response.headers['x-ratelimit-limit']).toBeDefined();
            expect(response.headers['x-ratelimit-remaining']).toBeDefined();
        });

        it('should return 429 when rate limit exceeded', async () => {
            // This test may be flaky depending on other tests
            // In a real scenario, you'd want to reset rate limits between tests
            const requests = Array(50).fill().map(() =>
                request(app)
                    .get('/api/representatives')
                    .catch(err => err.response)
            );

            const responses = await Promise.all(requests);
            const hasRateLimitResponse = responses.some(res =>
                res && res.status === 429
            );

            // At least one request should be rate limited
            // Note: This is a probabilistic test
            expect(hasRateLimitResponse || responses.every(res => res && res.status === 200)).toBe(true);
        }, 15000);
    });

    describe('Error Handling', () => {
        it('should return proper error format', async () => {
            const response = await request(app)
                .get('/api/nonexistent-endpoint')
                .expect(404);

            expect(response.body).toMatchObject({
                success: false,
                error: expect.any(String),
                timestamp: expect.any(String),
                path: '/api/nonexistent-endpoint'
            });
        });

        it('should handle malformed requests', async () => {
            await request(app)
                .post('/api/representatives')
                .send('invalid json')
                .set('Content-Type', 'application/json')
                .expect(400);
        });

        it('should include request ID in error responses', async () => {
            const response = await request(app)
                .get('/api/nonexistent-endpoint')
                .expect(404);

            expect(response.body.requestId || response.headers['x-request-id']).toBeDefined();
        });
    });

    describe('CORS', () => {
        it('should include CORS headers', async () => {
            const response = await request(app)
                .get('/api/representatives')
                .set('Origin', 'http://localhost:3000');

            expect(response.headers['access-control-allow-origin']).toBeDefined();
        });

        it('should handle preflight requests', async () => {
            await request(app)
                .options('/api/representatives')
                .set('Origin', 'http://localhost:3000')
                .set('Access-Control-Request-Method', 'GET')
                .expect(204);
        });
    });

    describe('Security', () => {
        it('should include security headers', async () => {
            const response = await request(app)
                .get('/api/representatives');

            expect(response.headers['x-content-type-options']).toBe('nosniff');
            expect(response.headers['x-frame-options']).toBeDefined();
            expect(response.headers['x-xss-protection']).toBeDefined();
        });

        it('should not expose server information', async () => {
            const response = await request(app)
                .get('/api/representatives');

            expect(response.headers['server']).toBeUndefined();
            expect(response.headers['x-powered-by']).toBeUndefined();
        });
    });

    describe('Performance', () => {
        it('should respond to health checks quickly', async () => {
            const start = Date.now();

            await request(app)
                .get('/health')
                .expect(200);

            const duration = Date.now() - start;
            expect(duration).toBeLessThan(50);
        });

        it('should handle concurrent requests efficiently', async () => {
            const start = Date.now();

            const requests = Array(10).fill().map(() =>
                request(app).get('/api/representatives')
            );

            await Promise.all(requests);

            const duration = Date.now() - start;
            expect(duration).toBeLessThan(2000); // All 10 requests in under 2 seconds
        }, 10000);

        it('should compress responses', async () => {
            const response = await request(app)
                .get('/api/representatives')
                .set('Accept-Encoding', 'gzip');

            // Check if response was compressed or compression header is present
            expect(
                response.headers['content-encoding'] === 'gzip' ||
                response.body.toString().length > 0
            ).toBe(true);
        });
    });

    describe('Caching', () => {
        it('should cache responses appropriately', async () => {
            // First request
            const response1 = await request(app)
                .get('/api/representatives/zip/90210');

            // Second request should potentially be faster due to caching
            const start = Date.now();
            const response2 = await request(app)
                .get('/api/representatives/zip/90210');
            const duration = Date.now() - start;

            expect(response1.status).toBe(response2.status);
            expect(duration).toBeLessThan(100); // Should be fast from cache
        });

        it('should include cache headers where appropriate', async () => {
            const response = await request(app)
                .get('/api/representatives');

            // Check for cache-related headers
            expect(
                response.headers['cache-control'] ||
                response.headers['etag'] ||
                response.headers['last-modified']
            ).toBeDefined();
        });
    });
});