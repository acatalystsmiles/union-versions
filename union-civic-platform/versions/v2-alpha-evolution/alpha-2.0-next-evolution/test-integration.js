import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

async function testIntegration() {
    console.log('🎭 Starting Playwright Integration Test...');
    
    const browser = await chromium.launch({ 
        headless: false, // Keep visible to see what's happening
        slowMo: 1000 // Slow down actions for better visibility
    });
    
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });
    
    const page = await context.newPage();
    
    // Listen for console messages and errors
    page.on('console', msg => console.log('🖥️ Page Log:', msg.text()));
    page.on('pageerror', error => console.error('❌ Page Error:', error.message));
    
    try {
        // Navigate to the HTML file
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);
        const htmlPath = path.resolve(__dirname, 'union-civic-platform-v3-2-0.html');
        console.log('📂 Loading file:', htmlPath);
        await page.goto(`file://${htmlPath}`);
        
        // Wait for initialization
        console.log('⏳ Waiting for platform initialization...');
        await page.waitForTimeout(5000);
        
        const testResults = {
            initialization: false,
            threeJSLoaded: false,
            dataLoaded: false,
            entityRendering: false,
            modeSwitch: false,
            entityClick: false,
            entityHover: false,
            search: false,
            filters: false,
            preferences: false,
            authentication: false,
            api: false
        };
        
        // Test 1: Check if Three.js and platform initialized
        console.log('\n🧪 Test 1: Platform Initialization');
        try {
            const threeJSExists = await page.evaluate(() => {
                return typeof THREE !== 'undefined' && typeof platform !== 'undefined';
            });
            
            if (threeJSExists) {
                testResults.initialization = true;
                testResults.threeJSLoaded = true;
                console.log('✅ Three.js and platform initialized');
            } else {
                console.log('❌ Three.js or platform not initialized');
            }
        } catch (error) {
            console.log('❌ Initialization test failed:', error.message);
        }
        
        // Test 2: Check data loading
        console.log('\n🧪 Test 2: Data Loading');
        try {
            const dataStatus = await page.evaluate(() => {
                if (!platform || !platform.data) return { loaded: false, error: 'Platform not available' };
                
                const congressCount = platform.data.congress?.size || 0;
                const ecosystemCount = platform.data.ecosystem?.size || 0;
                const campaignsCount = platform.data.campaigns?.size || 0;
                
                return {
                    loaded: congressCount > 0 || ecosystemCount > 0 || campaignsCount > 0,
                    counts: { congressCount, ecosystemCount, campaignsCount }
                };
            });
            
            if (dataStatus.loaded) {
                testResults.dataLoaded = true;
                console.log('✅ Data loaded:', dataStatus.counts);
            } else {
                console.log('❌ Data not loaded:', dataStatus.error || 'No data found');
            }
        } catch (error) {
            console.log('❌ Data loading test failed:', error.message);
        }
        
        // Test 3: Check entity rendering
        console.log('\n🧪 Test 3: Entity Rendering');
        try {
            // Wait for entities to render
            await page.waitForTimeout(2000);
            
            const entityCount = await page.evaluate(() => {
                if (!platform || !platform.scene) return 0;
                
                let count = 0;
                platform.scene.traverse((child) => {
                    if (child.userData && child.userData.entity) {
                        count++;
                    }
                });
                return count;
            });
            
            if (entityCount > 0) {
                testResults.entityRendering = true;
                console.log(`✅ ${entityCount} entities rendered in 3D scene`);
            } else {
                console.log('❌ No entities rendered in 3D scene');
            }
        } catch (error) {
            console.log('❌ Entity rendering test failed:', error.message);
        }
        
        // Test 4: Mode switching
        console.log('\n🧪 Test 4: Mode Switching');
        try {
            // Try switching to ecosystem mode
            await page.click('button[data-mode="ecosystem"]');
            await page.waitForTimeout(2000);
            
            const currentMode = await page.evaluate(() => {
                return platform?.currentMode;
            });
            
            if (currentMode === 'ecosystem') {
                testResults.modeSwitch = true;
                console.log('✅ Mode switching works - switched to ecosystem');
                
                // Switch back to congress
                await page.click('button[data-mode="congress"]');
                await page.waitForTimeout(1000);
            } else {
                console.log('❌ Mode switching failed - current mode:', currentMode);
            }
        } catch (error) {
            console.log('❌ Mode switching test failed:', error.message);
        }
        
        // Test 5: Search functionality
        console.log('\n🧪 Test 5: Search Functionality');
        try {
            const searchInput = await page.$('#searchInput');
            if (searchInput) {
                await searchInput.fill('sanders');
                await page.waitForTimeout(1000);
                
                const searchResults = await page.evaluate(() => {
                    const resultsContainer = document.getElementById('searchResults');
                    const resultsList = document.getElementById('searchResultsList');
                    return {
                        visible: !resultsContainer.classList.contains('hidden'),
                        hasResults: resultsList.children.length > 0,
                        resultCount: resultsList.children.length
                    };
                });
                
                if (searchResults.visible && searchResults.hasResults) {
                    testResults.search = true;
                    console.log(`✅ Search works - found ${searchResults.resultCount} results`);
                } else {
                    console.log('❌ Search failed - no results displayed');
                }
                
                // Clear search
                await searchInput.fill('');
            } else {
                console.log('❌ Search input not found');
            }
        } catch (error) {
            console.log('❌ Search test failed:', error.message);
        }
        
        // Test 6: Filter controls
        console.log('\n🧪 Test 6: Filter Controls');
        try {
            const partyFilter = await page.$('#partyFilter');
            if (partyFilter) {
                await partyFilter.selectOption('Democratic');
                await page.waitForTimeout(1000);
                
                const filterApplied = await page.evaluate(() => {
                    return platform?.currentFilter === 'Democratic';
                });
                
                if (filterApplied) {
                    testResults.filters = true;
                    console.log('✅ Filters work - applied Democratic filter');
                } else {
                    console.log('❌ Filter not applied correctly');
                }
                
                // Reset filter
                await partyFilter.selectOption('all');
            } else {
                console.log('❌ Party filter not found');
            }
        } catch (error) {
            console.log('❌ Filter test failed:', error.message);
        }
        
        // Test 7: Authentication UI
        console.log('\n🧪 Test 7: Authentication UI');
        try {
            const authPanel = await page.$('#authPanel');
            const loginSection = await page.$('#authLogin');
            
            if (authPanel && loginSection) {
                const authVisible = await authPanel.isVisible();
                const loginVisible = await loginSection.isVisible();
                
                if (authVisible && loginVisible) {
                    testResults.authentication = true;
                    console.log('✅ Authentication UI present and visible');
                } else {
                    console.log('❌ Authentication UI not properly visible');
                }
            } else {
                console.log('❌ Authentication UI elements not found');
            }
        } catch (error) {
            console.log('❌ Authentication UI test failed:', error.message);
        }
        
        // Test 8: Click interaction (if entities exist)
        console.log('\n🧪 Test 8: Entity Click Interaction');
        try {
            const hasEntities = await page.evaluate(() => {
                if (!platform || !platform.scene) return false;
                
                let hasClickableEntities = false;
                platform.scene.traverse((child) => {
                    if (child.userData && child.userData.entity) {
                        hasClickableEntities = true;
                    }
                });
                return hasClickableEntities;
            });
            
            if (hasEntities) {
                // Try clicking in the center of the canvas
                const canvas = await page.$('canvas');
                if (canvas) {
                    await canvas.click({ position: { x: 400, y: 300 } });
                    await page.waitForTimeout(1000);
                    
                    const hasSelection = await page.evaluate(() => {
                        return platform?.selectedEntity !== null;
                    });
                    
                    if (hasSelection) {
                        testResults.entityClick = true;
                        console.log('✅ Entity click interaction works');
                    } else {
                        console.log('❌ Entity click interaction failed - no selection made');
                    }
                }
            } else {
                console.log('⏭️ Skipping click test - no entities found');
            }
        } catch (error) {
            console.log('❌ Entity click test failed:', error.message);
        }
        
        // Test 9: API availability (without requiring backend to be running)
        console.log('\n🧪 Test 9: API Integration');
        try {
            const apiStatus = await page.evaluate(() => {
                if (!platform) return { configured: false };
                
                return {
                    configured: !!platform.API_BASE_URL,
                    baseUrl: platform.API_BASE_URL,
                    hasMakeApiRequest: typeof platform.makeApiRequest === 'function',
                    hasFallbackData: typeof platform.getFallbackData === 'function'
                };
            });
            
            if (apiStatus.configured && apiStatus.hasMakeApiRequest && apiStatus.hasFallbackData) {
                testResults.api = true;
                console.log('✅ API integration configured with fallback system');
                console.log(`   Base URL: ${apiStatus.baseUrl}`);
            } else {
                console.log('❌ API integration not properly configured');
            }
        } catch (error) {
            console.log('❌ API integration test failed:', error.message);
        }
        
        // Test 10: Preferences system
        console.log('\n🧪 Test 10: Preferences System');
        try {
            const hasPreferences = await page.evaluate(() => {
                return platform?.userPreferences !== undefined &&
                       typeof platform.saveUserPreferences === 'function' &&
                       typeof platform.addToFavorites === 'function';
            });
            
            if (hasPreferences) {
                testResults.preferences = true;
                console.log('✅ Preferences system initialized');
            } else {
                console.log('❌ Preferences system not working');
            }
        } catch (error) {
            console.log('❌ Preferences test failed:', error.message);
        }
        
        // Summary
        console.log('\n📊 TEST RESULTS SUMMARY');
        console.log('========================');
        
        const testNames = {
            initialization: 'Platform Initialization',
            threeJSLoaded: 'Three.js Loading',
            dataLoaded: 'Data Loading',
            entityRendering: 'Entity Rendering',
            modeSwitch: 'Mode Switching',
            entityClick: 'Entity Click Interaction',
            search: 'Search Functionality',
            filters: 'Filter Controls',
            preferences: 'Preferences System',
            authentication: 'Authentication UI',
            api: 'API Integration'
        };
        
        let passedTests = 0;
        let failedTests = [];
        
        Object.entries(testResults).forEach(([key, passed]) => {
            const status = passed ? '✅ PASS' : '❌ FAIL';
            console.log(`${testNames[key]}: ${status}`);
            if (passed) {
                passedTests++;
            } else {
                failedTests.push(testNames[key]);
            }
        });
        
        console.log(`\n📈 Overall Score: ${passedTests}/${Object.keys(testResults).length} tests passed`);
        
        if (failedTests.length > 0) {
            console.log('\n❌ Failed Tests:');
            failedTests.forEach(test => console.log(`   - ${test}`));
        }
        
        // Keep browser open for manual inspection if there are failures
        if (failedTests.length > 0) {
            console.log('\n⏸️ Browser kept open for manual inspection...');
            console.log('Press Ctrl+C to close');
            
            // Wait indefinitely
            await new Promise(() => {});
        }
        
    } catch (error) {
        console.error('💥 Test execution failed:', error);
    } finally {
        // Only close if no failures or user interrupted
        setTimeout(async () => {
            await browser.close();
        }, 3000);
    }
}

// Run the test
testIntegration().catch(console.error);