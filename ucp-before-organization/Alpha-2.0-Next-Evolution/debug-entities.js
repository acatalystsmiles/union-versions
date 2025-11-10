import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

async function debugEntities() {
    console.log('🔍 Debug Entity Rendering...');
    
    const browser = await chromium.launch({ 
        headless: false, 
        slowMo: 500
    });
    
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });
    
    const page = await context.newPage();
    
    // Capture all console messages
    page.on('console', msg => {
        const text = msg.text();
        if (text.includes('🎯') || text.includes('📍') || text.includes('✅') || text.includes('❌') || text.includes('⚠️')) {
            console.log('🖥️ ', text);
        }
    });
    
    try {
        // Navigate to the HTML file
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);
        const htmlPath = path.resolve(__dirname, 'union-civic-platform-v3-2-0.html');
        await page.goto(`file://${htmlPath}`);
        
        // Wait for initialization
        console.log('⏳ Waiting for platform initialization...');
        await page.waitForTimeout(8000);
        
        // Check data and entity status
        const debugInfo = await page.evaluate(() => {
            if (!platform) return { error: 'Platform not initialized' };
            
            const congress = platform.data.congress;
            const entities = platform.entities;
            const scene = platform.scene;
            
            // Count objects in scene
            let entityCount = 0;
            scene.traverse((child) => {
                if (child.userData && child.userData.isEntity) {
                    entityCount++;
                }
            });
            
            // Check first congress member data
            let firstMember = null;
            if (congress && congress.size > 0) {
                firstMember = Array.from(congress.values())[0];
            }
            
            return {
                congressData: {
                    count: congress ? congress.size : 0,
                    hasData: congress && congress.size > 0,
                    firstMember: firstMember ? {
                        id: firstMember.id,
                        name: firstMember.name,
                        hasPosition: !!firstMember.position,
                        position: firstMember.position
                    } : null
                },
                entities: {
                    mapSize: entities ? entities.size : 0,
                    inScene: entityCount
                },
                currentMode: platform.currentMode
            };
        });
        
        console.log('\n📊 Debug Information:');
        console.log('====================');
        console.log('Congress Data:', debugInfo.congressData);
        console.log('Entities:', debugInfo.entities);
        console.log('Current Mode:', debugInfo.currentMode);
        
        // Try to manually trigger entity creation
        console.log('\n🔄 Manually refreshing visualization...');
        await page.evaluate(() => {
            if (platform && platform.currentMode) {
                console.log('🔄 Manual refresh triggered');
                platform.clearScene();
                platform.loadModeVisualization(platform.currentMode);
            }
        });
        
        await page.waitForTimeout(3000);
        
        // Check again after manual refresh
        const afterRefresh = await page.evaluate(() => {
            let entityCount = 0;
            platform.scene.traverse((child) => {
                if (child.userData && child.userData.isEntity) {
                    entityCount++;
                }
            });
            
            return {
                entitiesInScene: entityCount,
                entitiesInMap: platform.entities.size
            };
        });
        
        console.log('\n📊 After Manual Refresh:');
        console.log('Entity count in scene:', afterRefresh.entitiesInScene);
        console.log('Entity count in map:', afterRefresh.entitiesInMap);
        
        if (afterRefresh.entitiesInScene === 0) {
            console.log('\n❌ ISSUE CONFIRMED: Entities not rendering in scene');
        } else {
            console.log('\n✅ SUCCESS: Entities are now rendering');
        }
        
        // Keep browser open for manual inspection
        console.log('\n⏸️ Browser kept open for inspection. Press Ctrl+C to close.');
        await new Promise(() => {}); // Wait indefinitely
        
    } catch (error) {
        console.error('💥 Debug failed:', error);
    } finally {
        setTimeout(async () => {
            await browser.close();
        }, 3000);
    }
}

debugEntities().catch(console.error);