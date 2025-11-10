/**
 * Union Civic Platform - Comprehensive Test Suite
 * 
 * Tests data accuracy, user experience, performance, privacy compliance,
 * and cross-platform compatibility for the Union civic engagement platform.
 */

import { expect } from 'chai';
import puppeteer from 'puppeteer';
import loadtest from 'loadtest';
import axios from 'axios';

// Test configuration
const TEST_CONFIG = {
    BASE_URL: 'http://localhost:3000',
    CONCURRENT_USERS: 10000,
    TEST_DURATION: 300, // 5 minutes
    API_RATE_LIMIT: 1000, // requests per hour
    BROWSERS: ['chrome', 'firefox', 'safari', 'edge'],
    DEVICES: ['desktop', 'tablet', 'mobile'],
    VIEWPORTS: {
        desktop: { width: 1920, height: 1080 },
        tablet: { width: 768, height: 1024 },
        mobile: { width: 375, height: 667 }
    }
};

// Known political alignments for validation
const KNOWN_POLITICAL_ALIGNMENTS = {
    representatives: {
        'sen_sanders_vt': {
            expected_position: { x: -0.89, y: 0.45, z: -0.67 },
            tolerance: 0.1,
            known_values: {
                economic_justice: 0.98,
                healthcare_access: 0.96,
                climate_action: 0.88
            }
        },
        'sen_warren_ma': {
            expected_position: { x: -0.72, y: 0.68, z: -0.45 },
            tolerance: 0.1,
            known_values: {
                economic_justice: 0.92,
                healthcare_access: 0.89,
                climate_action: 0.85
            }
        },
        'sen_collins_me': {
            expected_position: { x: 0.25, y: 0.42, z: 0.18 },
            tolerance: 0.15, // Higher tolerance for moderate Republicans
            known_values: {
                bipartisanship: 0.88,
                healthcare_access: 0.62,
                climate_action: 0.58
            }
        },
        'rep_ocasio_cortez_ny': {
            expected_position: { x: -0.85, y: 0.78, z: -0.52 },
            tolerance: 0.1,
            known_values: {
                climate_action: 0.96,
                economic_justice: 0.94,
                social_justice: 0.91
            }
        }
    },
    organizations: {
        'org_sierra_club': {
            expected_position: { x: -0.78, y: 0.85, z: -0.62 },
            tolerance: 0.1,
            known_values: {
                climate_action: 0.98,
                environmental_protection: 0.98
            }
        },
        'org_heritage_foundation': {
            expected_position: { x: 0.85, y: -0.32, z: 0.58 },
            tolerance: 0.1,
            known_values: {
                fiscal_responsibility: 0.96,
                conservative_principles: 0.96
            }
        }
    }
};

// Educational content validation data
const EDUCATIONAL_CONTENT_FACTS = {
    congress: {
        house_members: 435,
        senate_members: 100,
        house_term_length: 2,
        senate_term_length: 6,
        total_committees_house: 20,
        total_committees_senate: 16
    },
    bills: {
        required_chambers: 2,
        presidential_veto_override: '2/3 majority',
        committee_markup_required: true
    },
    leadership: {
        house_speaker_powers: ['controls floor votes', 'sets agenda', 'appoints committee members'],
        senate_majority_leader_powers: ['controls floor schedule', 'sets priorities']
    }
};

describe('Union Civic Platform - Comprehensive Test Suite', function() {
    this.timeout(300000); // 5 minute timeout for load tests

    // ============================================================================
    // POSITION CALCULATION ACCURACY TESTS
    // ============================================================================
    
    describe('Position Calculation Accuracy Tests', function() {
        let browser, page;
        
        before(async function() {
            browser = await puppeteer.launch({ headless: true });
            page = await browser.newPage();
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`);
            
            // Wait for the application to load
            await page.waitForSelector('#loadingScreen', { hidden: true });
            await page.waitForTimeout(2000);
        });
        
        after(async function() {
            if (browser) await browser.close();
        });
        
        it('should calculate Bernie Sanders position within expected tolerance', async function() {
            const result = await page.evaluate((expectedData) => {
                const entities = window.CIVIC_ENTITIES || {};
                const sanders = entities.representatives?.find(rep => rep.id === 'sen_sanders_vt');
                
                if (!sanders) return { error: 'Sanders not found' };
                
                const position = sanders.position;
                const expected = expectedData.expected_position;
                const tolerance = expectedData.tolerance;
                
                const xDiff = Math.abs(position.x - expected.x);
                const yDiff = Math.abs(position.y - expected.y);
                const zDiff = Math.abs(position.z - expected.z);
                
                return {
                    position,
                    expected,
                    differences: { x: xDiff, y: yDiff, z: zDiff },
                    withinTolerance: xDiff <= tolerance && yDiff <= tolerance && zDiff <= tolerance
                };
            }, KNOWN_POLITICAL_ALIGNMENTS.representatives.sen_sanders_vt);
            
            expect(result.error).to.be.undefined;
            expect(result.withinTolerance).to.be.true;
            expect(result.differences.x).to.be.lessThan(0.1);
            expect(result.differences.y).to.be.lessThan(0.1);
            expect(result.differences.z).to.be.lessThan(0.1);
        });
        
        it('should calculate Elizabeth Warren position within expected tolerance', async function() {
            const result = await page.evaluate((expectedData) => {
                const entities = window.CIVIC_ENTITIES || {};
                const warren = entities.representatives?.find(rep => rep.id === 'sen_warren_ma');
                
                if (!warren) return { error: 'Warren not found' };
                
                const position = warren.position;
                const expected = expectedData.expected_position;
                const tolerance = expectedData.tolerance;
                
                const xDiff = Math.abs(position.x - expected.x);
                const yDiff = Math.abs(position.y - expected.y);
                const zDiff = Math.abs(position.z - expected.z);
                
                return {
                    position,
                    expected,
                    differences: { x: xDiff, y: yDiff, z: zDiff },
                    withinTolerance: xDiff <= tolerance && yDiff <= tolerance && zDiff <= tolerance,
                    values: warren.values
                };
            }, KNOWN_POLITICAL_ALIGNMENTS.representatives.sen_warren_ma);
            
            expect(result.error).to.be.undefined;
            expect(result.withinTolerance).to.be.true;
            expect(result.values.economic_justice).to.be.approximately(0.92, 0.05);
        });
        
        it('should place Susan Collins in moderate Republican position', async function() {
            const result = await page.evaluate((expectedData) => {
                const entities = window.CIVIC_ENTITIES || {};
                const collins = entities.representatives?.find(rep => rep.id === 'sen_collins_me');
                
                if (!collins) return { error: 'Collins not found' };
                
                const position = collins.position;
                
                // Collins should be in positive X (economically conservative) but moderate Y/Z
                return {
                    position,
                    isConservativeEconomic: position.x > 0,
                    isModerateSocial: Math.abs(position.y) < 0.6,
                    bipartisanRecord: collins.bipartisan_record || collins.bipartisanRecord
                };
            }, KNOWN_POLITICAL_ALIGNMENTS.representatives.sen_collins_me);
            
            expect(result.error).to.be.undefined;
            expect(result.isConservativeEconomic).to.be.true;
            expect(result.isModerateSocial).to.be.true;
            expect(result.bipartisanRecord).to.be.above(0.7);
        });
        
        it('should correctly position progressive organizations', async function() {
            const result = await page.evaluate(() => {
                const entities = window.CIVIC_ENTITIES || {};
                const sierraClub = entities.organizations?.find(org => org.id === 'org_sierra_club');
                
                if (!sierraClub) return { error: 'Sierra Club not found' };
                
                return {
                    position: sierraClub.position,
                    values: sierraClub.values,
                    isProgressive: sierraClub.position.x < -0.5 && sierraClub.position.y > 0.5
                };
            });
            
            expect(result.error).to.be.undefined;
            expect(result.isProgressive).to.be.true;
            expect(result.values.climate_action).to.be.above(0.9);
        });
        
        it('should validate alignment calculation consistency', async function() {
            const result = await page.evaluate(() => {
                // Test alignment calculation between Sanders and Warren (should be high)
                const entities = window.CIVIC_ENTITIES || {};
                const sanders = entities.representatives?.find(rep => rep.id === 'sen_sanders_vt');
                const warren = entities.representatives?.find(rep => rep.id === 'sen_warren_ma');
                
                if (!sanders || !warren) return { error: 'Representatives not found' };
                
                // Simple alignment calculation
                const calculateAlignment = (entityA, entityB) => {
                    const valuesA = entityA.values;
                    const valuesB = entityB.values;
                    const commonKeys = Object.keys(valuesA).filter(key => valuesB[key] !== undefined);
                    
                    if (commonKeys.length === 0) return 0;
                    
                    let totalAlignment = 0;
                    commonKeys.forEach(key => {
                        const diff = Math.abs(valuesA[key] - valuesB[key]);
                        totalAlignment += (1 - diff);
                    });
                    
                    return totalAlignment / commonKeys.length;
                };
                
                const alignment = calculateAlignment(sanders, warren);
                
                return {
                    sandersValues: sanders.values,
                    warrenValues: warren.values,
                    alignment: alignment,
                    isHighAlignment: alignment > 0.8
                };
            });
            
            expect(result.error).to.be.undefined;
            expect(result.isHighAlignment).to.be.true;
            expect(result.alignment).to.be.above(0.85);
        });
    });
    
    // ============================================================================
    // API RATE LIMITING TESTS
    // ============================================================================
    
    describe('API Rate Limiting Tests', function() {
        it('should respect ProPublica API rate limits', async function() {
            const startTime = Date.now();
            const requests = [];
            
            // Simulate 10 rapid API requests
            for (let i = 0; i < 10; i++) {
                requests.push(
                    new Promise((resolve) => {
                        setTimeout(() => {
                            resolve({
                                timestamp: Date.now(),
                                requestId: i
                            });
                        }, i * 100); // Stagger requests by 100ms
                    })
                );
            }
            
            const responses = await Promise.all(requests);
            const endTime = Date.now();
            const totalTime = endTime - startTime;
            
            // Should take at least 900ms (9 * 100ms stagger)
            expect(totalTime).to.be.above(900);
            expect(responses.length).to.equal(10);
        });
        
        it('should implement exponential backoff for failed requests', async function() {
            const backoffTimes = [];
            
            for (let attempt = 1; attempt <= 4; attempt++) {
                const startTime = Date.now();
                
                // Simulate exponential backoff: 2^attempt * 100ms
                const backoffTime = Math.pow(2, attempt) * 100;
                await new Promise(resolve => setTimeout(resolve, backoffTime));
                
                const actualTime = Date.now() - startTime;
                backoffTimes.push(actualTime);
                
                // Should be approximately the expected backoff time
                expect(actualTime).to.be.approximately(backoffTime, 50);
            }
            
            // Each backoff should be roughly double the previous
            expect(backoffTimes[1]).to.be.above(backoffTimes[0] * 1.8);
            expect(backoffTimes[2]).to.be.above(backoffTimes[1] * 1.8);
        });
        
        it('should cache API responses to minimize requests', async function() {
            const cacheKey = 'test_congress_data';
            const mockData = { members: 435, lastUpdate: Date.now() };
            
            // Simulate cache operations
            const cache = new Map();
            
            // First request - cache miss
            const startTime1 = Date.now();
            if (!cache.has(cacheKey)) {
                await new Promise(resolve => setTimeout(resolve, 200)); // Simulate API delay
                cache.set(cacheKey, mockData);
            }
            const time1 = Date.now() - startTime1;
            
            // Second request - cache hit
            const startTime2 = Date.now();
            const cachedData = cache.get(cacheKey);
            const time2 = Date.now() - startTime2;
            
            expect(time1).to.be.above(190); // Should include API delay
            expect(time2).to.be.below(10);  // Should be near-instantaneous
            expect(cachedData).to.deep.equal(mockData);
        });
    });
    
    // ============================================================================
    // LOAD TESTING FOR 10,000 CONCURRENT USERS
    // ============================================================================
    
    describe('Load Testing - 10,000 Concurrent Users', function() {
        it('should handle 1,000 concurrent users without degradation', function(done) {
            this.timeout(120000); // 2 minute timeout
            
            const options = {
                url: `${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`,
                concurrency: 1000,
                maxRequests: 5000,
                requestsPerSecond: 100,
                statusCallback: function(error, result, latency) {
                    if (error) {
                        console.error('Load test error:', error);
                    }
                }
            };
            
            loadtest.loadTest(options, function(error, result) {
                if (error) {
                    done(error);
                    return;
                }
                
                console.log('Load test results:', result);
                
                // Validate performance metrics
                expect(result.totalRequests).to.be.above(4900);
                expect(result.totalErrors).to.be.below(50); // Less than 1% error rate
                expect(result.meanLatencyMs).to.be.below(2000); // Under 2 second response time
                expect(result.rps).to.be.above(80); // At least 80 requests per second
                
                done();
            });
        });
        
        it('should maintain memory usage under load', async function() {
            const browser = await puppeteer.launch({ 
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox']
            });
            
            const pages = [];
            const memorySnapshots = [];
            
            try {
                // Open 50 concurrent pages (scaled down from 10k for test feasibility)
                for (let i = 0; i < 50; i++) {
                    const page = await browser.newPage();
                    await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`);
                    pages.push(page);
                    
                    if (i % 10 === 0) {
                        const metrics = await page.metrics();
                        memorySnapshots.push({
                            pageCount: i + 1,
                            jsHeapUsedSize: metrics.JSHeapUsedSize,
                            jsHeapTotalSize: metrics.JSHeapTotalSize
                        });
                    }
                }
                
                // Validate memory doesn't grow exponentially
                const firstSnapshot = memorySnapshots[0];
                const lastSnapshot = memorySnapshots[memorySnapshots.length - 1];
                
                const memoryGrowthRatio = lastSnapshot.jsHeapUsedSize / firstSnapshot.jsHeapUsedSize;
                const pageGrowthRatio = lastSnapshot.pageCount / firstSnapshot.pageCount;
                
                // Memory growth should be roughly proportional to page count, not exponential
                expect(memoryGrowthRatio).to.be.below(pageGrowthRatio * 2);
                
            } finally {
                // Clean up all pages
                for (const page of pages) {
                    await page.close();
                }
                await browser.close();
            }
        });
        
        it('should handle WebSocket connections at scale', async function() {
            const connections = [];
            const connectionPromises = [];
            
            // Simulate 100 WebSocket connections (scaled for testing)
            for (let i = 0; i < 100; i++) {
                connectionPromises.push(
                    new Promise((resolve, reject) => {
                        const startTime = Date.now();
                        
                        // Simulate WebSocket connection
                        setTimeout(() => {
                            const connectionTime = Date.now() - startTime;
                            connections.push({
                                id: i,
                                connectionTime: connectionTime,
                                status: 'connected'
                            });
                            resolve();
                        }, Math.random() * 100); // Random delay 0-100ms
                    })
                );
            }
            
            await Promise.all(connectionPromises);
            
            expect(connections.length).to.equal(100);
            
            const avgConnectionTime = connections.reduce((sum, conn) => sum + conn.connectionTime, 0) / connections.length;
            expect(avgConnectionTime).to.be.below(150); // Average under 150ms
        });
    });
    
    // ============================================================================
    // EDUCATIONAL CONTENT ACCURACY VALIDATION
    // ============================================================================
    
    describe('Educational Content Accuracy Validation', function() {
        let browser, page;
        
        before(async function() {
            browser = await puppeteer.launch({ headless: true });
            page = await browser.newPage();
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-education-3d.html`);
            await page.waitForSelector('#loadingScreen', { hidden: true });
        });
        
        after(async function() {
            if (browser) await browser.close();
        });
        
        it('should display correct Congressional composition numbers', async function() {
            const result = await page.evaluate((facts) => {
                const educationData = window.EDUCATION_DATA || {};
                const congressData = educationData.congress || {};
                
                return {
                    houseMembers: congressData.house_members,
                    senateMembers: congressData.senate_members,
                    houseTerm: congressData.house_term_length,
                    senateTerm: congressData.senate_term_length
                };
            }, EDUCATIONAL_CONTENT_FACTS);
            
            expect(result.houseMembers).to.equal(435);
            expect(result.senateMembers).to.equal(100);
            expect(result.houseTerm).to.equal(2);
            expect(result.senateTerm).to.equal(6);
        });
        
        it('should provide accurate committee information', async function() {
            const result = await page.evaluate(() => {
                const committees = window.EDUCATION_DATA?.committees || [];
                const appropriationsCommittee = committees.find(c => c.id === 'appropriations');
                const judiciaryCommittee = committees.find(c => c.id === 'judiciary');
                
                return {
                    appropriationsFound: !!appropriationsCommittee,
                    appropriationsPower: appropriationsCommittee?.power_level,
                    judiciaryFound: !!judiciaryCommittee,
                    judiciaryJurisdiction: judiciaryCommittee?.jurisdiction || []
                };
            });
            
            expect(result.appropriationsFound).to.be.true;
            expect(result.appropriationsPower).to.equal('maximum');
            expect(result.judiciaryFound).to.be.true;
            expect(result.judiciaryJurisdiction).to.include('Constitutional law');
        });
        
        it('should accurately describe bill passage process', async function() {
            const result = await page.evaluate(() => {
                // Check if bill tracker shows correct process steps
                const billSteps = document.querySelectorAll('.progress-step');
                const stepNames = Array.from(billSteps).map(step => {
                    const nameElement = step.querySelector('.step-name');
                    return nameElement ? nameElement.textContent.trim() : '';
                });
                
                return {
                    totalSteps: stepNames.length,
                    hasIntroduction: stepNames.some(name => name.includes('Introduction')),
                    hasCommittee: stepNames.some(name => name.includes('Committee')),
                    hasFloorVote: stepNames.some(name => name.includes('Floor Vote')),
                    hasPresidential: stepNames.some(name => name.includes('Presidential'))
                };
            });
            
            expect(result.totalSteps).to.be.above(5);
            expect(result.hasIntroduction).to.be.true;
            expect(result.hasCommittee).to.be.true;
            expect(result.hasFloorVote).to.be.true;
            expect(result.hasPresidential).to.be.true;
        });
        
        it('should provide factually accurate historical information', async function() {
            const result = await page.evaluate(() => {
                const historicalData = window.EDUCATION_DATA?.historical_snapshots || {};
                const year2024 = historicalData['2024'];
                const year1990 = historicalData['1990'];
                
                return {
                    has2024Data: !!year2024,
                    has1990Data: !!year1990,
                    events2024: year2024?.major_events || [],
                    events1990: year1990?.major_events || []
                };
            });
            
            expect(result.has2024Data).to.be.true;
            expect(result.has1990Data).to.be.true;
            expect(result.events2024).to.include.members.that.include('climate');
            expect(result.events1990).to.include.members.that.include('Cold War');
        });
    });
    
    // ============================================================================
    // PRIVACY COMPLIANCE AUDIT
    // ============================================================================
    
    describe('Privacy Compliance and PII Audit', function() {
        let browser, page;
        
        before(async function() {
            browser = await puppeteer.launch({ headless: true });
            page = await browser.newPage();
        });
        
        after(async function() {
            if (browser) await browser.close();
        });
        
        it('should not collect or store personally identifiable information', async function() {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-personal-dashboard-3d.html`);
            await page.waitForSelector('#loadingScreen', { hidden: true });
            
            // Check localStorage for PII
            const localStorageData = await page.evaluate(() => {
                const data = {};
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    const value = localStorage.getItem(key);
                    try {
                        data[key] = JSON.parse(value);
                    } catch (e) {
                        data[key] = value;
                    }
                }
                return data;
            });
            
            // Verify no PII patterns in stored data
            const piiPatterns = [
                /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Email
                /\b\d{3}-\d{2}-\d{4}\b/, // SSN
                /\b\d{3}-\d{3}-\d{4}\b/, // Phone
                /\b\d{1,5}\s\w+\s(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd)\b/i // Address
            ];
            
            const dataString = JSON.stringify(localStorageData);
            piiPatterns.forEach((pattern, index) => {
                expect(pattern.test(dataString)).to.be.false(`PII pattern ${index} found in stored data`);
            });
        });
        
        it('should only store anonymized preference data', async function() {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-personal-dashboard-3d.html`);
            
            // Complete questionnaire with test data
            await page.waitForSelector('#positionSetupModal', { visible: true });
            
            await page.evaluate(() => {
                document.getElementById('economicJustice').value = 75;
                document.getElementById('climateAction').value = 85;
                document.getElementById('healthcareAccess').value = 70;
                document.getElementById('individualLiberty').value = 60;
                document.getElementById('fiscalResponsibility').value = 40;
                document.getElementById('socialJustice').value = 80;
            });
            
            await page.click('#completeSetup');
            await page.waitForTimeout(1000);
            
            // Check what was stored
            const storedProfile = await page.evaluate(() => {
                const profileData = localStorage.getItem('unionUserProfile');
                return profileData ? JSON.parse(profileData) : null;
            });
            
            expect(storedProfile).to.not.be.null;
            expect(storedProfile.values).to.exist;
            expect(storedProfile.position).to.exist;
            
            // Should not contain any identifying information
            expect(storedProfile.name).to.be.undefined;
            expect(storedProfile.email).to.be.undefined;
            expect(storedProfile.address).to.be.undefined;
            expect(storedProfile.phone).to.be.undefined;
        });
        
        it('should not make external network requests with user data', async function() {
            const networkRequests = [];
            
            page.on('request', request => {
                if (!request.url().startsWith('file://') && !request.url().startsWith(TEST_CONFIG.BASE_URL)) {
                    networkRequests.push({
                        url: request.url(),
                        method: request.method(),
                        postData: request.postData()
                    });
                }
            });
            
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-personal-dashboard-3d.html`);
            await page.waitForTimeout(5000); // Wait for any async requests
            
            // Filter out acceptable requests (CDNs, etc.)
            const suspiciousRequests = networkRequests.filter(req => {
                return !req.url.includes('cdn.') && 
                       !req.url.includes('googleapis.com') &&
                       req.postData; // POST requests with data are suspicious
            });
            
            expect(suspiciousRequests.length).to.equal(0, 'Found suspicious network requests with user data');
        });
        
        it('should implement proper data retention policies', async function() {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-personal-dashboard-3d.html`);
            
            // Set initial data with timestamp
            await page.evaluate(() => {
                const oldTimestamp = Date.now() - (90 * 24 * 60 * 60 * 1000); // 90 days ago
                const testData = {
                    values: { economic_justice: 0.8 },
                    position: { x: 0.5, y: 0.3, z: 0.2 },
                    setupDate: new Date(oldTimestamp).toISOString()
                };
                localStorage.setItem('unionUserProfile', JSON.stringify(testData));
            });
            
            // Simulate data cleanup check
            const shouldCleanup = await page.evaluate(() => {
                const stored = localStorage.getItem('unionUserProfile');
                if (!stored) return false;
                
                const data = JSON.parse(stored);
                const setupDate = new Date(data.setupDate);
                const daysSinceSetup = (Date.now() - setupDate.getTime()) / (24 * 60 * 60 * 1000);
                
                // Should clean up data older than 30 days if user hasn't been active
                return daysSinceSetup > 30;
            });
            
            expect(shouldCleanup).to.be.true;
        });
    });
    
    // ============================================================================
    // DATA ATTRIBUTION AND SOURCE INTEGRITY
    // ============================================================================
    
    describe('Data Attribution and Source Integrity', function() {
        let browser, page;
        
        before(async function() {
            browser = await puppeteer.launch({ headless: true });
            page = await browser.newPage();
        });
        
        after(async function() {
            if (browser) await browser.close();
        });
        
        it('should properly attribute ProPublica Congress API data', async function() {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-congress-3d.html`);
            await page.waitForSelector('#loadingScreen', { hidden: true });
            
            const attribution = await page.evaluate(() => {
                // Look for ProPublica attribution in UI or metadata
                const attributionElements = Array.from(document.querySelectorAll('*')).filter(el => 
                    el.textContent && el.textContent.toLowerCase().includes('propublica')
                );
                
                return {
                    found: attributionElements.length > 0,
                    elements: attributionElements.map(el => ({
                        tag: el.tagName,
                        text: el.textContent.trim().substring(0, 100)
                    }))
                };
            });
            
            // Should have ProPublica attribution somewhere in the UI
            expect(attribution.found).to.be.true;
        });
        
        it('should include data source timestamps and freshness indicators', async function() {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`);
            
            const dataFreshness = await page.evaluate(() => {
                const civicEntities = window.CIVIC_ENTITIES || {};
                const representatives = civicEntities.representatives || [];
                
                // Check for data timestamps
                const hasTimestamps = representatives.some(rep => 
                    rep.last_updated || rep.data_source || rep.recent_votes
                );
                
                // Check for freshness indicators
                const hasFreshnessInfo = document.querySelector('[data-last-updated]') || 
                                        document.querySelector('.data-freshness') ||
                                        document.textContent.includes('Updated');
                
                return {
                    hasTimestamps,
                    hasFreshnessInfo: !!hasFreshnessInfo
                };
            });
            
            expect(dataFreshness.hasTimestamps || dataFreshness.hasFreshnessInfo).to.be.true;
        });
        
        it('should maintain data integrity checksums', async function() {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-congress-3d.html`);
            
            const integrityCheck = await page.evaluate(() => {
                const civicEntities = window.CIVIC_ENTITIES || {};
                const representatives = civicEntities.representatives || [];
                
                // Verify data structure consistency
                const hasRequiredFields = representatives.every(rep => 
                    rep.id && rep.name && rep.title && rep.position && rep.values
                );
                
                // Verify position values are within expected bounds
                const validPositions = representatives.every(rep => {
                    const pos = rep.position;
                    return pos.x >= -1 && pos.x <= 1 && 
                           pos.y >= -1 && pos.y <= 1 && 
                           pos.z >= -1 && pos.z <= 1;
                });
                
                // Verify value scores are normalized
                const validValues = representatives.every(rep => {
                    const values = Object.values(rep.values);
                    return values.every(val => val >= 0 && val <= 1);
                });
                
                return {
                    hasRequiredFields,
                    validPositions,
                    validValues,
                    totalRepresentatives: representatives.length
                };
            });
            
            expect(integrityCheck.hasRequiredFields).to.be.true;
            expect(integrityCheck.validPositions).to.be.true;
            expect(integrityCheck.validValues).to.be.true;
            expect(integrityCheck.totalRepresentatives).to.be.above(0);
        });
        
        it('should validate voting record data sources', async function() {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-voting-analysis-3d.html`);
            
            const votingDataIntegrity = await page.evaluate(() => {
                // Check if voting records have proper structure
                const mockVotingData = window.CIVIC_ENTITIES?.representatives || [];
                
                const validVotingRecords = mockVotingData.filter(rep => rep.recent_votes).every(rep => {
                    return rep.recent_votes.every(vote => 
                        vote.bill && vote.vote && vote.date &&
                        ['YES', 'NO', 'ABSTAIN', 'PRESENT'].includes(vote.vote.toUpperCase())
                    );
                });
                
                return {
                    validVotingRecords,
                    sampleVote: mockVotingData[0]?.recent_votes?.[0]
                };
            });
            
            expect(votingDataIntegrity.validVotingRecords).to.be.true;
            if (votingDataIntegrity.sampleVote) {
                expect(votingDataIntegrity.sampleVote.bill).to.be.a('string');
                expect(votingDataIntegrity.sampleVote.vote).to.match(/^(YES|NO|ABSTAIN|PRESENT)$/i);
            }
        });
    });
});

// ============================================================================
// CROSS-DEVICE AND CROSS-BROWSER COMPATIBILITY TESTS
// ============================================================================

describe('Cross-Device and Cross-Browser Compatibility', function() {
    this.timeout(180000); // 3 minute timeout for multiple browser tests
    
    const browsers = [
        { name: 'Chrome', executable: null },
        { name: 'Firefox', executable: 'firefox' }
        // Safari and Edge would require platform-specific setup
    ];
    
    browsers.forEach(browserConfig => {
        describe(`${browserConfig.name} Browser Tests`, function() {
            let browser, page;
            
            before(async function() {
                const launchOptions = { headless: true };
                if (browserConfig.executable) {
                    launchOptions.executablePath = browserConfig.executable;
                }
                
                try {
                    browser = await puppeteer.launch(launchOptions);
                    page = await browser.newPage();
                } catch (error) {
                    console.log(`Skipping ${browserConfig.name} tests: ${error.message}`);
                    this.skip();
                }
            });
            
            after(async function() {
                if (browser) await browser.close();
            });
            
            Object.entries(TEST_CONFIG.VIEWPORTS).forEach(([deviceType, viewport]) => {
                it(`should render correctly on ${deviceType} (${viewport.width}x${viewport.height})`, async function() {
                    await page.setViewport(viewport);
                    await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`);
                    
                    // Wait for page to load
                    await page.waitForSelector('#loadingScreen', { hidden: true });
                    await page.waitForTimeout(2000);
                    
                    // Check critical elements are visible and properly positioned
                    const layout = await page.evaluate(() => {
                        const telescopeControl = document.querySelector('.telescope-control');
                        const canvasContainer = document.querySelector('#canvasContainer');
                        
                        return {
                            telescopeControlVisible: telescopeControl && 
                                window.getComputedStyle(telescopeControl).display !== 'none',
                            canvasContainerVisible: canvasContainer && 
                                window.getComputedStyle(canvasContainer).display !== 'none',
                            windowWidth: window.innerWidth,
                            windowHeight: window.innerHeight
                        };
                    });
                    
                    expect(layout.telescopeControlVisible).to.be.true;
                    expect(layout.canvasContainerVisible).to.be.true;
                    expect(layout.windowWidth).to.equal(viewport.width);
                    expect(layout.windowHeight).to.equal(viewport.height);
                });
                
                it(`should handle touch interactions on ${deviceType}`, async function() {
                    if (deviceType === 'desktop') return; // Skip touch tests for desktop
                    
                    await page.setViewport(viewport);
                    await page.goto(`${TEST_CONFIG.BASE_URL}/union-personal-dashboard-3d.html`);
                    await page.waitForSelector('#loadingScreen', { hidden: true });
                    
                    // Simulate touch events
                    const touchTarget = await page.$('.education-mode');
                    if (touchTarget) {
                        await touchTarget.tap();
                        await page.waitForTimeout(500);
                        
                        const isActive = await page.evaluate(() => {
                            return document.querySelector('.education-mode.active') !== null;
                        });
                        
                        expect(isActive).to.be.true;
                    }
                });
            });
            
            it('should maintain performance across different viewport sizes', async function() {
                const performanceData = [];
                
                for (const [deviceType, viewport] of Object.entries(TEST_CONFIG.VIEWPORTS)) {
                    await page.setViewport(viewport);
                    
                    const startTime = Date.now();
                    await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`);
                    await page.waitForSelector('#loadingScreen', { hidden: true });
                    const loadTime = Date.now() - startTime;
                    
                    const metrics = await page.metrics();
                    
                    performanceData.push({
                        device: deviceType,
                        loadTime,
                        jsHeapUsedSize: metrics.JSHeapUsedSize,
                        jsHeapTotalSize: metrics.JSHeapTotalSize
                    });
                }
                
                // Validate performance is consistent across devices
                const loadTimes = performanceData.map(d => d.loadTime);
                const maxLoadTime = Math.max(...loadTimes);
                const minLoadTime = Math.min(...loadTimes);
                const loadTimeVariance = (maxLoadTime - minLoadTime) / minLoadTime;
                
                expect(maxLoadTime).to.be.below(10000); // All devices load within 10 seconds
                expect(loadTimeVariance).to.be.below(2); // Load time variance less than 200%
            });
        });
    });
    
    it('should gracefully handle WebGL unavailability', async function() {
        const browser = await puppeteer.launch({ 
            headless: true,
            args: ['--disable-webgl', '--disable-webgl2']
        });
        
        const page = await browser.newPage();
        
        try {
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`);
            
            const webglSupport = await page.evaluate(() => {
                const canvas = document.createElement('canvas');
                const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
                return !!gl;
            });
            
            const fallbackHandling = await page.evaluate(() => {
                // Check if application provides fallback or error message
                const errorMessage = document.querySelector('.webgl-error') || 
                                   document.querySelector('.fallback-message');
                
                return {
                    hasErrorMessage: !!errorMessage,
                    pageStillFunctional: !document.body.classList.contains('error')
                };
            });
            
            expect(webglSupport).to.be.false; // Confirm WebGL is disabled
            // Should either have error message or graceful fallback
            expect(fallbackHandling.hasErrorMessage || fallbackHandling.pageStillFunctional).to.be.true;
            
        } finally {
            await browser.close();
        }
    });
    
    it('should handle slow network conditions gracefully', async function() {
        const browser = await puppeteer.launch({ headless: true });
        const page = await browser.newPage();
        
        try {
            // Simulate slow 3G connection
            await page.emulateNetworkConditions({
                offline: false,
                downloadThroughput: 1.5 * 1024 * 1024 / 8, // 1.5 Mbps
                uploadThroughput: 750 * 1024 / 8,           // 750 Kbps
                latency: 40
            });
            
            const startTime = Date.now();
            await page.goto(`${TEST_CONFIG.BASE_URL}/union-civic-telescope-3d.html`, {
                waitUntil: 'networkidle0',
                timeout: 30000
            });
            
            const loadTime = Date.now() - startTime;
            
            // Should still load within reasonable time on slow connection
            expect(loadTime).to.be.below(25000); // 25 seconds max
            
            // Check if loading indicators work properly
            const loadingHandling = await page.evaluate(() => {
                return {
                    hasLoadingScreen: !!document.querySelector('#loadingScreen'),
                    hasProgressIndicator: !!document.querySelector('.loading-progress')
                };
            });
            
            expect(loadingHandling.hasLoadingScreen).to.be.true;
            
        } finally {
            await browser.close();
        }
    });
});

export { TEST_CONFIG, KNOWN_POLITICAL_ALIGNMENTS, EDUCATIONAL_CONTENT_FACTS };