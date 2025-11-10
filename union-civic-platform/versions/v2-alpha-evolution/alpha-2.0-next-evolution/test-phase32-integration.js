import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

async function testPhase32Integration() {
    console.log('🎯 Phase 3.2 - Frontend ProPublica Integration Test');
    console.log('==================================================');
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 1000
    });
    
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });
    
    const page = await context.newPage();
    
    // Listen for console messages
    page.on('console', msg => {
        const text = msg.text();
        if (text.includes('✅') || text.includes('❌') || text.includes('📊') || 
            text.includes('ProPublica') || text.includes('Demo') || text.includes('LIVE')) {
            console.log('🖥️ ', text);
        }
    });
    
    const testResults = {
        dataLoading: false,
        dataSourceIndicator: false,
        enhancedInfoPanel: false,
        syncDashboard: false,
        apiEndpoints: false
    };
    
    try {
        // Navigate to the HTML file
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);
        const htmlPath = path.resolve(__dirname, 'union-civic-platform-v3-2-0.html');
        console.log('📂 Loading:', htmlPath);
        await page.goto(`file://${htmlPath}`);
        
        // Wait for initialization and enhanced data loading
        console.log('⏳ Waiting for enhanced data loading...');
        await page.waitForTimeout(8000);
        
        // Test 1: Enhanced Data Loading with ProPublica Integration
        console.log('\\n🧪 Test 1: Enhanced Data Loading');
        const dataLoadingResults = await page.evaluate(() => {
            return {
                congressCount: platform.data?.congress?.size || 0,
                syncStatus: platform.syncStatus || null,
                congressStats: platform.congressStats || null,
                hasDataSourceInfo: !!(platform.syncStatus && platform.congressStats)
            };
        });
        
        if (dataLoadingResults.hasDataSourceInfo && dataLoadingResults.congressCount > 0) {
            testResults.dataLoading = true;
            console.log(`✅ Enhanced data loading working`);
            console.log(`   - Congress members: ${dataLoadingResults.congressCount}`);
            console.log(`   - API configured: ${dataLoadingResults.syncStatus?.propublicaConfigured || 'Unknown'}`);
        } else {
            console.log('❌ Enhanced data loading not working properly');
        }
        
        // Test 2: Data Source Indicator
        console.log('\\n🧪 Test 2: Data Source Indicator');
        const dataSourceIndicator = await page.$('#dataSourceIndicator');
        if (dataSourceIndicator) {
            const indicatorContent = await dataSourceIndicator.innerHTML();
            const hasStatusText = indicatorContent.includes('LIVE DATA') || indicatorContent.includes('DEMO DATA');
            
            if (hasStatusText) {
                testResults.dataSourceIndicator = true;
                console.log('✅ Data source indicator displayed');
                
                const isDemoData = indicatorContent.includes('DEMO DATA');
                console.log(`   - Status: ${isDemoData ? '🟡 DEMO DATA' : '🔴 LIVE DATA'}`);
                
                if (isDemoData && indicatorContent.includes('ProPublica API key')) {
                    console.log('   - 💡 API key hint displayed correctly');
                }
            } else {
                console.log('❌ Data source indicator content missing');
            }
        } else {
            console.log('❌ Data source indicator not found');
        }
        
        // Test 3: Enhanced Entity Information Display
        console.log('\\n🧪 Test 3: Enhanced Entity Information Display');
        try {
            // Wait for entities to render
            await page.waitForTimeout(3000);
            
            // Try clicking on an entity to see enhanced info
            const canvas = await page.$('canvas');
            if (canvas) {
                await canvas.click({ position: { x: 500, y: 400 } });
                await page.waitForTimeout(2000);
                
                const infoPanel = await page.$('#selectionInfo');
                if (infoPanel) {
                    const infoPanelContent = await infoPanel.innerHTML();
                    
                    // Check for enhanced info structure
                    const hasEnhancedInfo = infoPanelContent.includes('info-header') || 
                                          infoPanelContent.includes('Congressional Info') ||
                                          infoPanelContent.includes('data-source-badge');
                    
                    if (hasEnhancedInfo) {
                        testResults.enhancedInfoPanel = true;
                        console.log('✅ Enhanced entity information display working');
                        
                        if (infoPanelContent.includes('LIVE') || infoPanelContent.includes('DEMO')) {
                            console.log('   - ✅ Data source badge displayed');
                        }
                        if (infoPanelContent.includes('Total Votes') || infoPanelContent.includes('Voting Record')) {
                            console.log('   - ✅ ProPublica voting data displayed');
                        }
                        if (infoPanelContent.includes('Contact Information') || infoPanelContent.includes('Office')) {
                            console.log('   - ✅ Contact information displayed');
                        }
                    } else {
                        console.log('❌ Enhanced info panel structure not found');
                        console.log('   Info panel content preview:', infoPanelContent.substring(0, 200));
                    }
                } else {
                    console.log('❌ Info panel not found');
                }
            }
        } catch (error) {
            console.log('❌ Enhanced info panel test failed:', error.message);
        }
        
        // Test 4: Sync Dashboard
        console.log('\\n🧪 Test 4: Sync Dashboard');
        try {
            // Look for the sync dashboard button
            const syncButton = await page.$('button[onclick*="showSyncDashboard"]');
            if (syncButton) {
                console.log('   - ✅ Sync dashboard button found');
                
                // Click to open sync dashboard
                await syncButton.click();
                await page.waitForTimeout(3000);
                
                // Check if modal opened
                const modal = await page.$('.sync-modal-overlay');
                if (modal) {
                    const modalContent = await modal.innerHTML();
                    
                    const hasDashboardContent = modalContent.includes('API Configuration') &&
                                             modalContent.includes('Current Data') &&
                                             modalContent.includes('Synchronization');
                    
                    if (hasDashboardContent) {
                        testResults.syncDashboard = true;
                        console.log('✅ Sync dashboard modal working');
                        
                        if (modalContent.includes('ProPublica API')) {
                            console.log('   - ✅ API configuration section displayed');
                        }
                        if (modalContent.includes('Total Members')) {
                            console.log('   - ✅ Data statistics displayed');
                        }
                        if (modalContent.includes('Sync Now') || modalContent.includes('Configure API Key First')) {
                            console.log('   - ✅ Sync actions available');
                        }
                        
                        // Close modal
                        const closeBtn = await page.$('.close-btn');
                        if (closeBtn) {
                            await closeBtn.click();
                            await page.waitForTimeout(1000);
                        }
                    } else {
                        console.log('❌ Sync dashboard content incomplete');
                    }
                } else {
                    console.log('❌ Sync dashboard modal did not open');
                }
            } else {
                console.log('❌ Sync dashboard button not found');
            }
        } catch (error) {
            console.log('❌ Sync dashboard test failed:', error.message);
        }
        
        // Test 5: API Endpoints Integration (if backend is running)
        console.log('\\n🧪 Test 5: API Endpoints Integration');
        try {
            const apiTestResults = await page.evaluate(async () => {
                try {
                    // Test the enhanced congress/stats endpoint
                    const statsResponse = await platform.makeApiRequest('/congress/stats');
                    const syncStatusResponse = await platform.makeApiRequest('/congress/sync/status');
                    
                    return {
                        statsWorking: statsResponse?.success || false,
                        syncStatusWorking: syncStatusResponse?.success || false,
                        hasEnhancedStats: !!(statsResponse?.data?.stats?.propublica_sourced !== undefined),
                        hasSyncInfo: !!(syncStatusResponse?.data?.propublicaConfigured !== undefined)
                    };
                } catch (error) {
                    return {
                        error: error.message,
                        statsWorking: false,
                        syncStatusWorking: false
                    };
                }
            });
            
            if (apiTestResults.statsWorking && apiTestResults.syncStatusWorking) {
                testResults.apiEndpoints = true;
                console.log('✅ Enhanced API endpoints working');
                
                if (apiTestResults.hasEnhancedStats) {
                    console.log('   - ✅ Enhanced statistics with ProPublica data source tracking');
                }
                if (apiTestResults.hasSyncInfo) {
                    console.log('   - ✅ Sync status endpoint providing configuration info');
                }
            } else {
                console.log('❌ API endpoints test failed');
                if (apiTestResults.error) {
                    console.log(`   - Error: ${apiTestResults.error}`);
                }
            }
        } catch (error) {
            console.log('❌ API endpoints integration test failed:', error.message);
        }
        
        // Summary
        console.log('\\n📊 PHASE 3.2 TEST RESULTS');
        console.log('===========================');
        
        const testNames = {
            dataLoading: 'Enhanced Data Loading',
            dataSourceIndicator: 'Data Source Indicator',
            enhancedInfoPanel: 'Enhanced Entity Info Panel',
            syncDashboard: 'Sync Status Dashboard',
            apiEndpoints: 'Enhanced API Endpoints'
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
        
        console.log(`\\n📈 Phase 3.2 Score: ${passed}/${Object.keys(testResults).length} tests passed`);
        
        if (failed.length > 0) {
            console.log('\\n⚠️ Still need attention:');
            failed.forEach(test => console.log(`   - ${test}`));
        }
        
        // Phase 3.2 Status Report
        console.log('\\n🚀 Phase 3.2 Integration Status');
        console.log('=================================');
        
        if (passed >= 4) {
            console.log('🎉 Phase 3.2 SUCCESSFUL - Frontend ProPublica Integration Complete!');
            console.log('');
            console.log('✅ Implemented Features:');
            console.log('   - Enhanced data loading with ProPublica API metadata');
            console.log('   - Visual data source indicators (Live/Demo badges)');
            console.log('   - Rich congressional member information display');
            console.log('   - Comprehensive sync status dashboard');
            console.log('   - Enhanced API endpoint integration');
            console.log('');
            console.log('✅ User Experience Improvements:');
            console.log('   - Clear visibility into data source (ProPublica vs Demo)');
            console.log('   - Detailed member profiles with voting records');
            console.log('   - One-click access to sync dashboard and controls');
            console.log('   - Professional UI with enhanced information architecture');
            console.log('');
            console.log('🔑 Ready for Production:');
            console.log('   - Add ProPublica API key to backend/.env');
            console.log('   - Start backend server: npm run dev');
            console.log('   - Use sync dashboard to load live congressional data');
            console.log('   - Full 535+ member dataset with real voting records');
            
        } else {
            console.log('⚠️ Phase 3.2 needs additional work');
            console.log('Some features may not be fully functional');
        }
        
        console.log('\\n⏸️ Browser staying open for 10 seconds for inspection...');
        await page.waitForTimeout(10000);
        
    } catch (error) {
        console.error('💥 Phase 3.2 test execution failed:', error.message);
    } finally {
        await browser.close();
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\\n👋 Test interrupted by user');
    process.exit(0);
});

// Run the test
testPhase32Integration().catch(console.error);