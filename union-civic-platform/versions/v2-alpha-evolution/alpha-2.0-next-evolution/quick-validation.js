import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

async function quickValidationTest() {
    console.log('⚡ Quick Validation Test - Focus on Fixed Issues');
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 500
    });
    
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });
    
    const page = await context.newPage();
    
    // Capture console messages
    page.on('console', msg => {
        const text = msg.text();
        if (text.includes('🎯') || text.includes('❌') || text.includes('✅') || text.includes('⚠️')) {
            console.log('🖥️ ', text);
        }
    });
    
    try {
        // Navigate to the HTML file
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);
        const htmlPath = path.resolve(__dirname, 'union-civic-platform-v3-2-0.html');
        await page.goto(`file://${htmlPath}`);
        
        // Wait for initialization and data loading
        console.log('⏳ Waiting for platform and data loading...');
        await page.waitForTimeout(8000);
        
        // Test 1: Verify entities exist
        console.log('\n🧪 Test 1: Entity Rendering Check');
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
        
        console.log(`Found ${entityCount} entities in scene`);
        
        if (entityCount === 0) {
            console.log('❌ CRITICAL: No entities found - cannot test interactions');
            return;
        }
        
        // Test 2: Entity Click Test
        console.log('\n🧪 Test 2: Entity Click Interaction');
        const canvas = await page.$('canvas');
        if (canvas) {
            // Click in the center area where entities should be
            await canvas.click({ position: { x: 500, y: 400 } });
            await page.waitForTimeout(2000);
            
            const selectionResult = await page.evaluate(() => {
                return {
                    hasSelection: platform?.selectedEntity !== null,
                    infoPanelExists: !!document.getElementById('selectionInfo'),
                    infoPanelContent: document.getElementById('selectionInfo')?.innerHTML || 'not found'
                };
            });
            
            console.log('Selection result:', selectionResult);
            
            if (selectionResult.hasSelection) {
                console.log('✅ Entity click interaction works');
            } else {
                console.log('❌ Entity click interaction still failing');
            }
        }
        
        // Test 3: Filter Controls Test
        console.log('\n🧪 Test 3: Filter Controls');
        try {
            const partyFilter = await page.$('#partyFilter');
            if (partyFilter) {
                console.log('Attempting to select Democratic filter...');
                await partyFilter.selectOption('Democratic');
                await page.waitForTimeout(2000);
                
                const filterResult = await page.evaluate(() => {
                    return {
                        currentFilter: platform?.currentFilter,
                        filterValue: document.getElementById('partyFilter')?.value
                    };
                });
                
                console.log('Filter result:', filterResult);
                
                if (filterResult.currentFilter === 'Democratic') {
                    console.log('✅ Filter controls work');
                } else {
                    console.log('❌ Filter controls not working properly');
                }
                
                // Reset filter
                await partyFilter.selectOption('all');
            }
        } catch (error) {
            console.log('❌ Filter test error:', error.message);
        }
        
        console.log('\n📊 Quick Validation Complete');
        console.log('Browser will stay open for 10 seconds for inspection...');
        await page.waitForTimeout(10000);
        
    } catch (error) {
        console.error('💥 Validation test failed:', error);
    } finally {
        await browser.close();
    }
}

quickValidationTest().catch(console.error);