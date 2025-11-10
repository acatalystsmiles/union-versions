import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

async function finalIntegrationTest() {
    console.log('🎯 Final Integration Test - Phase 1 & 2 Complete Validation');
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 500
    });
    
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });
    
    const page = await context.newPage();
    
    // Listen for console messages to track progress
    page.on('console', msg => {
        const text = msg.text();
        if (text.includes('✅ All data loaded from API') || 
            text.includes('✅ Mode refreshed with') ||
            text.includes('🎯') || text.includes('❌') || text.includes('⚠️')) {
            console.log('🖥️ ', text);
        }
    });
    
    const testResults = {
        dataLoading: false,
        entityRendering: false,
        entityClick: false,
        modeSwitch: false,
        filterControls: false,
        search: false,
        authentication: false,
        api: false
    };
    
    try {
        // Navigate to the HTML file
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);
        const htmlPath = path.resolve(__dirname, 'union-civic-platform-v3-2-0.html');
        console.log('📂 Loading:', htmlPath);
        await page.goto(`file://${htmlPath}`);
        
        // Wait for initial platform setup
        console.log('⏳ Phase 1: Platform Initialization...');
        await page.waitForTimeout(3000);
        
        // Wait for data loading to complete - listen for the completion message
        console.log('⏳ Phase 2: Data Loading...');
        let dataLoaded = false;
        let attempts = 0;
        while (!dataLoaded && attempts < 20) {
            const status = await page.evaluate(() => {
                if (!platform) return { ready: false };
                
                const congressCount = platform.data.congress?.size || 0;
                const entityCount = platform.entities?.size || 0;
                
                return {
                    ready: congressCount > 0 && entityCount > 0,
                    congressCount,
                    entityCount
                };
            });
            
            if (status.ready) {
                dataLoaded = true;
                testResults.dataLoading = true;
                console.log(`✅ Data loaded: ${status.congressCount} congress, ${status.entityCount} entities`);
            } else {
                attempts++;
                await page.waitForTimeout(500);
            }
        }
        
        if (!dataLoaded) {
            console.log('❌ Data loading timeout - continuing with tests anyway');
        }
        
        // Test Entity Rendering
        console.log('\\n🧪 Test 1: Entity Rendering');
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
        
        // Test Entity Click (only if entities exist)
        if (entityCount > 0) {
            console.log('\\n🧪 Test 2: Entity Click Interaction');
            const canvas = await page.$('canvas');
            if (canvas) {
                // Click in center where entities should be
                await canvas.click({ position: { x: 500, y: 400 } });
                await page.waitForTimeout(1000);
                
                const clickResult = await page.evaluate(() => {
                    const infoPanel = document.getElementById('selectionInfo');
                    return {
                        hasSelection: platform?.selectedEntity !== null,
                        infoPanelExists: !!infoPanel,
                        infoPanelHasContent: infoPanel && infoPanel.innerHTML && 
                                           !infoPanel.innerHTML.includes('Click on an entity to see details')
                    };
                });
                
                if (clickResult.hasSelection || clickResult.infoPanelHasContent) {
                    testResults.entityClick = true;
                    console.log('✅ Entity click interaction working');
                } else {
                    console.log('❌ Entity click interaction not working');
                    console.log('   Selection:', clickResult);
                }
            }
        } else {
            console.log('\\n⏭️ Skipping entity click test - no entities rendered');
        }
        
        // Test Mode Switching
        console.log('\\n🧪 Test 3: Mode Switching');
        try {
            await page.click('button[data-mode=\"ecosystem\"]');
            await page.waitForTimeout(2000);
            
            const mode = await page.evaluate(() => platform?.currentMode);
            if (mode === 'ecosystem') {
                testResults.modeSwitch = true;
                console.log('✅ Mode switching works');
                
                // Switch back
                await page.click('button[data-mode=\"congress\"]');
                await page.waitForTimeout(1000);
            } else {
                console.log('❌ Mode switching failed');
            }
        } catch (error) {
            console.log('❌ Mode switching test failed:', error.message);
        }
        
        // Test Filter Controls
        console.log('\\n🧪 Test 4: Filter Controls');
        try {
            const partyFilter = await page.$('#partyFilter');
            if (partyFilter) {
                await partyFilter.selectOption('Democratic');
                await page.waitForTimeout(1000);
                
                const filterValue = await page.evaluate(() => {
                    return {
                        currentFilter: platform?.currentFilter,
                        selectValue: document.getElementById('partyFilter')?.value
                    };
                });
                
                if (filterValue.currentFilter === 'Democratic' && filterValue.selectValue === 'Democratic') {
                    testResults.filterControls = true;
                    console.log('✅ Filter controls working');
                } else {
                    console.log('❌ Filter controls not working:', filterValue);
                }
                
                // Reset
                await partyFilter.selectOption('all');
            } else {
                console.log('❌ Party filter element not found');
            }
        } catch (error) {
            console.log('❌ Filter controls test failed:', error.message);
        }
        
        // Test Search
        console.log('\\n🧪 Test 5: Search Functionality');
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
                    console.log(`✅ Search works - ${searchResults.resultCount} results`);
                } else {
                    console.log('❌ Search not working');
                }
                
                await searchInput.fill('');
            }
        } catch (error) {
            console.log('❌ Search test failed:', error.message);
        }
        
        // Test Authentication UI
        console.log('\\n🧪 Test 6: Authentication UI');
        try {
            const authPanel = await page.$('#authPanel');
            const loginSection = await page.$('#authLogin');
            
            if (authPanel && loginSection) {
                const authVisible = await authPanel.isVisible();
                const loginVisible = await loginSection.isVisible();
                
                if (authVisible && loginVisible) {
                    testResults.authentication = true;
                    console.log('✅ Authentication UI working');
                } else {
                    console.log('❌ Authentication UI not visible');
                }
            } else {
                console.log('❌ Authentication UI elements not found');
            }
        } catch (error) {
            console.log('❌ Authentication UI test failed:', error.message);
        }
        
        // Test API Integration
        console.log('\\n🧪 Test 7: API Integration');
        try {
            const apiStatus = await page.evaluate(() => {
                return {
                    configured: !!platform.API_BASE_URL,
                    baseUrl: platform.API_BASE_URL,
                    hasMethods: typeof platform.makeApiRequest === 'function' &&
                               typeof platform.getFallbackData === 'function'
                };
            });
            
            if (apiStatus.configured && apiStatus.hasMethods) {
                testResults.api = true;
                console.log('✅ API integration configured');
            } else {
                console.log('❌ API integration not properly configured');
            }
        } catch (error) {
            console.log('❌ API integration test failed:', error.message);
        }
        
        // Summary
        console.log('\\n📊 FINAL TEST RESULTS');
        console.log('======================');
        
        const testNames = {
            dataLoading: 'Data Loading',
            entityRendering: 'Entity Rendering',
            entityClick: 'Entity Click Interaction',
            modeSwitch: 'Mode Switching',
            filterControls: 'Filter Controls',
            search: 'Search Functionality',
            authentication: 'Authentication UI',
            api: 'API Integration'
        };
        
        let passed = 0;
        let failed = [];
        
        Object.entries(testResults).forEach(([key, success]) => {
            const status = success ? '✅ PASS' : '❌ FAIL';
            console.log(`${testNames[key]}: ${status}`);
            if (success) {
                passed++;
            } else {
                failed.push(testNames[key]);
            }
        });
        
        console.log(`\\n📈 Final Score: ${passed}/${Object.keys(testResults).length} tests passed`);
        
        if (failed.length > 0) {
            console.log('\\n❌ Still need attention:');
            failed.forEach(test => console.log(`   - ${test}`));
        } else {
            console.log('\\n🎉 ALL TESTS PASSED - Phase 1 & 2 Integration Complete!');
        }
        
        console.log('\\n⏸️ Browser staying open for 5 seconds for final inspection...');
        await page.waitForTimeout(5000);
        
    } catch (error) {
        console.error('💥 Test execution failed:', error);
    } finally {
        await browser.close();
    }
}

finalIntegrationTest().catch(console.error);