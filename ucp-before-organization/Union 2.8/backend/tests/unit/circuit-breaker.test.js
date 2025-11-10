/**
 * Union v2.8 - Circuit Breaker Unit Tests
 *
 * Comprehensive tests for circuit breaker error handling functionality
 */

const CircuitBreaker = require('../../middleware/circuit-breaker');

describe('CircuitBreaker', () => {
    let circuitBreaker;
    let mockLogger;

    beforeEach(() => {
        mockLogger = {
            info: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn()
        };

        // Mock the logger creation
        jest.doMock('../../middleware/logger', () => ({
            createLogger: () => mockLogger
        }));

        circuitBreaker = new CircuitBreaker({
            serviceName: 'test-service',
            failureThreshold: 3,
            resetTimeout: 1000,
            monitoringPeriod: 500
        });
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.resetModules();
    });

    describe('Initialization', () => {
        it('should initialize with default configuration', () => {
            const cb = new CircuitBreaker();
            expect(cb.failureThreshold).toBe(5);
            expect(cb.resetTimeout).toBe(60000);
            expect(cb.monitoringPeriod).toBe(10000);
            expect(cb.serviceName).toBe('Unknown Service');
            expect(cb.state).toBe('CLOSED');
        });

        it('should initialize with custom configuration', () => {
            expect(circuitBreaker.failureThreshold).toBe(3);
            expect(circuitBreaker.resetTimeout).toBe(1000);
            expect(circuitBreaker.monitoringPeriod).toBe(500);
            expect(circuitBreaker.serviceName).toBe('test-service');
            expect(circuitBreaker.state).toBe('CLOSED');
        });

        it('should log initialization', () => {
            expect(mockLogger.info).toHaveBeenCalledWith(
                'Circuit breaker initialized',
                expect.objectContaining({
                    serviceName: 'test-service',
                    failureThreshold: 3,
                    resetTimeout: 1000
                })
            );
        });
    });

    describe('Circuit Breaker States', () => {
        describe('CLOSED state', () => {
            it('should execute function successfully when closed', async () => {
                const mockFn = jest.fn().mockResolvedValue('success');

                const result = await circuitBreaker.execute(mockFn);

                expect(result).toBe('success');
                expect(mockFn).toHaveBeenCalled();
                expect(circuitBreaker.state).toBe('CLOSED');
                expect(circuitBreaker.stats.totalRequests).toBe(1);
                expect(circuitBreaker.stats.totalSuccesses).toBe(1);
            });

            it('should increment failure count on function failure', async () => {
                const error = new Error('Test error');
                const mockFn = jest.fn().mockRejectedValue(error);

                await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Test error');

                expect(circuitBreaker.failureCount).toBe(1);
                expect(circuitBreaker.stats.totalRequests).toBe(1);
                expect(circuitBreaker.stats.totalFailures).toBe(1);
                expect(circuitBreaker.state).toBe('CLOSED');
            });

            it('should transition to OPEN after reaching failure threshold', async () => {
                const error = new Error('Test error');
                const mockFn = jest.fn().mockRejectedValue(error);

                // Execute function multiple times to reach failure threshold
                for (let i = 0; i < 3; i++) {
                    await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Test error');
                }

                expect(circuitBreaker.state).toBe('OPEN');
                expect(circuitBreaker.stats.circuitOpenedCount).toBe(1);
                expect(mockLogger.warn).toHaveBeenCalledWith(
                    'Circuit breaker opened',
                    expect.objectContaining({
                        serviceName: 'test-service',
                        failureCount: 3
                    })
                );
            });
        });

        describe('OPEN state', () => {
            beforeEach(async () => {
                // Force circuit breaker to OPEN state
                const error = new Error('Test error');
                const mockFn = jest.fn().mockRejectedValue(error);

                for (let i = 0; i < 3; i++) {
                    await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Test error');
                }
            });

            it('should reject requests immediately when open', async () => {
                const mockFn = jest.fn().mockResolvedValue('success');

                await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Circuit breaker is OPEN');

                expect(mockFn).not.toHaveBeenCalled();
                expect(circuitBreaker.state).toBe('OPEN');
            });

            it('should transition to HALF_OPEN after timeout', async () => {
                // Wait for reset timeout
                await new Promise(resolve => setTimeout(resolve, 1100));

                const mockFn = jest.fn().mockResolvedValue('success');
                const result = await circuitBreaker.execute(mockFn);

                expect(result).toBe('success');
                expect(circuitBreaker.state).toBe('HALF_OPEN');
                expect(mockLogger.info).toHaveBeenCalledWith(
                    'Circuit breaker attempting recovery',
                    expect.objectContaining({
                        serviceName: 'test-service'
                    })
                );
            });
        });

        describe('HALF_OPEN state', () => {
            beforeEach(async () => {
                // Force to OPEN then wait for transition to HALF_OPEN
                const error = new Error('Test error');
                const mockFn = jest.fn().mockRejectedValue(error);

                for (let i = 0; i < 3; i++) {
                    await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Test error');
                }

                await new Promise(resolve => setTimeout(resolve, 1100));

                // Execute successful request to get to HALF_OPEN
                const successFn = jest.fn().mockResolvedValue('success');
                await circuitBreaker.execute(successFn);
            });

            it('should transition back to CLOSED on success', async () => {
                expect(circuitBreaker.state).toBe('HALF_OPEN');

                const mockFn = jest.fn().mockResolvedValue('success');
                const result = await circuitBreaker.execute(mockFn);

                expect(result).toBe('success');
                expect(circuitBreaker.state).toBe('CLOSED');
                expect(circuitBreaker.failureCount).toBe(0);
                expect(mockLogger.info).toHaveBeenCalledWith(
                    'Circuit breaker recovered',
                    expect.objectContaining({
                        serviceName: 'test-service'
                    })
                );
            });

            it('should transition back to OPEN on failure', async () => {
                expect(circuitBreaker.state).toBe('HALF_OPEN');

                const error = new Error('Test error');
                const mockFn = jest.fn().mockRejectedValue(error);

                await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Test error');

                expect(circuitBreaker.state).toBe('OPEN');
                expect(mockLogger.warn).toHaveBeenCalledWith(
                    'Circuit breaker opened',
                    expect.anything()
                );
            });
        });
    });

    describe('Statistics and Status', () => {
        it('should track request statistics correctly', async () => {
            const successFn = jest.fn().mockResolvedValue('success');
            const errorFn = jest.fn().mockRejectedValue(new Error('error'));

            // Execute some successful and failed requests
            await circuitBreaker.execute(successFn);
            await circuitBreaker.execute(successFn);

            try { await circuitBreaker.execute(errorFn); } catch {}

            const status = circuitBreaker.getStatus();

            expect(status.serviceName).toBe('test-service');
            expect(status.state).toBe('CLOSED');
            expect(status.failureCount).toBe(1);
            expect(status.failureThreshold).toBe(3);
            expect(status.stats.totalRequests).toBe(3);
            expect(status.stats.totalSuccesses).toBe(2);
            expect(status.stats.totalFailures).toBe(1);
            expect(status.isHealthy).toBe(true);
        });

        it('should report unhealthy when circuit is open', async () => {
            // Force circuit to open
            const error = new Error('Test error');
            const mockFn = jest.fn().mockRejectedValue(error);

            for (let i = 0; i < 3; i++) {
                try { await circuitBreaker.execute(mockFn); } catch {}
            }

            const status = circuitBreaker.getStatus();

            expect(status.state).toBe('OPEN');
            expect(status.isHealthy).toBe(false);
            expect(status.timeUntilRetry).toBeGreaterThan(0);
        });

        it('should reset statistics correctly', () => {
            circuitBreaker.failureCount = 2;
            circuitBreaker.successCount = 5;
            circuitBreaker.stats.totalRequests = 10;

            circuitBreaker.reset();

            expect(circuitBreaker.state).toBe('CLOSED');
            expect(circuitBreaker.failureCount).toBe(0);
            expect(circuitBreaker.successCount).toBe(0);
            expect(circuitBreaker.lastFailureTime).toBeNull();
            expect(circuitBreaker.nextAttemptTime).toBeNull();
        });
    });

    describe('Error Handling', () => {
        it('should handle synchronous errors', async () => {
            const mockFn = jest.fn().mockImplementation(() => {
                throw new Error('Sync error');
            });

            await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Sync error');

            expect(circuitBreaker.failureCount).toBe(1);
            expect(circuitBreaker.stats.totalFailures).toBe(1);
        });

        it('should handle promise rejections', async () => {
            const mockFn = jest.fn().mockRejectedValue(new Error('Async error'));

            await expect(circuitBreaker.execute(mockFn)).rejects.toThrow('Async error');

            expect(circuitBreaker.failureCount).toBe(1);
            expect(circuitBreaker.stats.totalFailures).toBe(1);
        });

        it('should handle timeout scenarios', async () => {
            const mockFn = jest.fn().mockImplementation(() => {
                return new Promise((resolve) => {
                    setTimeout(() => resolve('slow'), 2000);
                });
            });

            const timeoutCb = new CircuitBreaker({
                serviceName: 'timeout-test',
                requestTimeout: 100
            });

            await expect(timeoutCb.execute(mockFn)).rejects.toThrow();
        }, 10000);
    });

    describe('Integration with External Services', () => {
        it('should work with HTTP requests', async () => {
            const axios = require('axios');
            jest.mock('axios');

            const mockAxios = axios;
            mockAxios.get.mockResolvedValue({ data: 'success' });

            const httpRequest = () => mockAxios.get('http://test.com');
            const result = await circuitBreaker.execute(httpRequest);

            expect(result.data).toBe('success');
            expect(circuitBreaker.stats.totalSuccesses).toBe(1);
        });

        it('should handle network failures', async () => {
            const axios = require('axios');
            jest.mock('axios');

            const mockAxios = axios;
            mockAxios.get.mockRejectedValue(new Error('Network Error'));

            const httpRequest = () => mockAxios.get('http://test.com');

            await expect(circuitBreaker.execute(httpRequest)).rejects.toThrow('Network Error');
            expect(circuitBreaker.failureCount).toBe(1);
        });
    });

    describe('Concurrent Requests', () => {
        it('should handle concurrent requests correctly', async () => {
            const mockFn = jest.fn()
                .mockResolvedValueOnce('result1')
                .mockResolvedValueOnce('result2')
                .mockResolvedValueOnce('result3');

            const promises = [
                circuitBreaker.execute(() => mockFn()),
                circuitBreaker.execute(() => mockFn()),
                circuitBreaker.execute(() => mockFn())
            ];

            const results = await Promise.all(promises);

            expect(results).toEqual(['result1', 'result2', 'result3']);
            expect(circuitBreaker.stats.totalRequests).toBe(3);
            expect(circuitBreaker.stats.totalSuccesses).toBe(3);
        });

        it('should maintain consistency under concurrent failures', async () => {
            const error = new Error('Concurrent error');
            const mockFn = jest.fn().mockRejectedValue(error);

            const promises = [
                circuitBreaker.execute(mockFn).catch(e => e),
                circuitBreaker.execute(mockFn).catch(e => e),
                circuitBreaker.execute(mockFn).catch(e => e)
            ];

            const results = await Promise.all(promises);

            expect(results.every(r => r instanceof Error)).toBe(true);
            expect(circuitBreaker.failureCount).toBe(3);
            expect(circuitBreaker.state).toBe('OPEN');
        });
    });
});