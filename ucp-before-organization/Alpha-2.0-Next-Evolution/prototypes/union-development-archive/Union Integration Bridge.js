/**
 * Union Integration Bridge - Connects Core System with Community Interior Module
 * Enables seamless transition between galaxy exploration and community participation
 */

const UnionIntegration = {
    // Integration state management
    state: {
        coreSystem: null,
        communityModules: {},
        currentMode: 'galaxy', // 'galaxy', 'community_interior'
        transitionData: null
    },

    // Initialize integration system
    init: function(coreSystem) {
        console.log('🔗 Union Integration Bridge Initializing...');
        
        this.state.coreSystem = coreSystem;
        this.setupCoreIntegration();
        this.loadAvailableModules();
        
        console.log('✅ Integration bridge established');
    },

    // Setup integration with core system
    setupCoreIntegration: function() {
        const originalEnterCommunity = this.state.coreSystem.enterCommunity;
        
        // Override core system's enterCommunity method
        this.state.coreSystem.enterCommunity = (communityData) => {
            console.log('🏘️ Enhanced community entry triggered:', communityData.name);
            
            // Store transition data
            this.state.transitionData = {
                community: communityData,
                userProfile: this.state.coreSystem.state.userProfile,
                entryTime: new Date().toISOString()
            };
            
            // Check if community interior module is available
            if (this.hasCommunityInterior()) {
                this.transitionToCommunityInterior(communityData);
            } else {
                // Fall back to basic community view
                originalEnterCommunity.call(this.state.coreSystem, communityData);
            }
        };
    },

    // Check if community interior module is available
    hasCommunityInterior: function() {
        return typeof window.CommunityInterior !== 'undefined' || 
               this.state.communityModules.interior !== undefined;
    },

    // Load available community modules
    loadAvailableModules: function() {
        // Check for community interior module
        if (typeof window.CommunityInterior !== 'undefined') {
            this.state.communityModules.interior = window.CommunityInterior;
            console.log('✅ Community Interior module detected');
        }

        // Check for bridge discovery module
        if (typeof window.BridgeDiscovery !== 'undefined') {
            this.state.communityModules.bridgeDiscovery = window.BridgeDiscovery;
            console.log('✅ Bridge Discovery module detected');
        }

        // Check for progressive access module
        if (typeof window.ProgressiveAccess !== 'undefined') {
            this.state.communityModules.progressiveAccess = window.ProgressiveAccess;
            console.log('✅ Progressive Access module detected');
        }

        // Check for resource coordination module
        if (typeof window.ResourceCoordination !== 'undefined') {
            this.state.communityModules.resourceCoordination = window.ResourceCoordination;
            console.log('✅ Resource Coordination module detected');
        }

        // Check for Phase 3A modules
        if (typeof window.CommunityEvolution !== 'undefined') {
            this.state.communityModules.communityEvolution = window.CommunityEvolution;
            console.log('✅ Community Evolution Engine module detected');
        }

        if (typeof window.NetworkDynamics !== 'undefined') {
            this.state.communityModules.networkDynamics = window.NetworkDynamics;
            console.log('✅ Living Network Dynamics module detected');
        }

        if (typeof window.TimelapseDemo !== 'undefined') {
            this.state.communityModules.timelapseDemocracy = window.TimelapseDemo;
            console.log('✅ Time-lapse Democracy module detected');
        }

        // Check for Phase 3B modules
        if (typeof window.AIFacilitator !== 'undefined') {
            this.state.communityModules.aiFacilitator = window.AIFacilitator;
            console.log('✅ AI Democratic Facilitator module detected');
        }

        if (typeof window.CrossNetworkFederation !== 'undefined') {
            this.state.communityModules.crossNetworkFederation = window.CrossNetworkFederation;
            console.log('✅ Cross-Network Federation module detected');
        }

        // Check for Phase 4 modules
        if (typeof window.GlobalDemocraticNetwork !== 'undefined') {
            this.state.communityModules.globalDemocraticNetwork = window.GlobalDemocraticNetwork;
            console.log('✅ Global Democratic Network module detected');
        }

        if (typeof window.AdvancedConsensusAlgorithms !== 'undefined') {
            this.state.communityModules.advancedConsensusAlgorithms = window.AdvancedConsensusAlgorithms;
            console.log('✅ Advanced Consensus Algorithms module detected');
        }

        if (typeof window.EconomicCooperationPlatform !== 'undefined') {
            this.state.communityModules.economicCooperationPlatform = window.EconomicCooperationPlatform;
            console.log('✅ Economic Cooperation Platform module detected');
        }

        if (typeof window.DemocraticEducationCenter !== 'undefined') {
            this.state.communityModules.democraticEducationCenter = window.DemocraticEducationCenter;
            console.log('✅ Democratic Education Center module detected');
        }
    },

    // Transition to community interior mode
    transitionToCommunityInterior: function(communityData) {
        console.log('🚀 Transitioning to Community Interior for:', communityData.name);
        
        try {
            // Open community interior in new window/tab for modular approach
            const interiorWindow = window.open(
                'Union Community Interior Module.html',
                'community_interior',
                'width=1400,height=900,scrollbars=yes,resizable=yes'
            );

            // Wait for interior window to load, then initialize with community data
            interiorWindow.addEventListener('load', () => {
                this.initializeCommunityInterior(interiorWindow, communityData);
            });

            // Update core system state
            this.state.currentMode = 'community_interior';
            this.updateCoreSystemForInteriorMode();
            
        } catch (error) {
            console.error('❌ Failed to open Community Interior:', error);
            // Fall back to basic community view
            this.state.coreSystem.showView('community');
        }
    },

    // Initialize community interior with data
    initializeCommunityInterior: function(interiorWindow, communityData) {
        const interiorSystem = interiorWindow.CommunityInterior;
        
        if (interiorSystem) {
            // Customize interior based on community data
            this.customizeInteriorForCommunity(interiorWindow, communityData);
            
            // Setup bidirectional communication
            this.setupInteriorCommunication(interiorWindow);
            
            console.log('✅ Community Interior initialized with community data');
        }
    },

    // Customize interior appearance and content based on community
    customizeInteriorForCommunity: function(interiorWindow, communityData) {
        const doc = interiorWindow.document;
        
        try {
            // Update community-specific information
            const nameElement = doc.getElementById('community-name');
            const descriptionElement = doc.getElementById('community-description');
            const memberCountElement = doc.getElementById('member-count');
            const compatibilityElement = doc.getElementById('compatibility-score');
            
            if (nameElement) nameElement.textContent = communityData.name;
            if (descriptionElement) {
                descriptionElement.textContent = `A ${communityData.chakra}-focused democratic community dedicated to ${this.getChakraDescription(communityData.chakra)}`;
            }
            if (memberCountElement) memberCountElement.textContent = communityData.members;
            if (compatibilityElement) compatibilityElement.textContent = communityData.compatibility;

            // Apply chakra-based theming
            this.applyChakraTheming(doc, communityData.chakra);
            
            // Generate community-specific content
            this.generateCommunityContent(interiorWindow, communityData);
            
        } catch (error) {
            console.error('❌ Error customizing interior:', error);
        }
    },

    // Get description for chakra focus
    getChakraDescription: function(chakra) {
        const descriptions = {
            'security': 'building safe foundations and trust',
            'creativity': 'fostering innovation and creative expression', 
            'power': 'empowering action and systemic change',
            'connection': 'building relationships and community bonds',
            'truth': 'seeking clarity and honest communication',
            'wisdom': 'cultivating understanding and long-term thinking',
            'purpose': 'serving higher meaning and shared mission'
        };
        return descriptions[chakra] || 'democratic participation and collaboration';
    },

    // Apply chakra-based visual theming
    applyChakraTheming: function(doc, chakra) {
        const chakraColors = {
            'security': { primary: '#ff4444', accent: '#ff6666' },
            'creativity': { primary: '#ff8800', accent: '#ffaa33' },
            'power': { primary: '#ffff00', accent: '#ffff66' },
            'connection': { primary: '#44ff44', accent: '#66ff66' },
            'truth': { primary: '#4488ff', accent: '#66aaff' },
            'wisdom': { primary: '#8844ff', accent: '#aa66ff' },
            'purpose': { primary: '#ff44ff', accent: '#ff66ff' }
        };

        const colors = chakraColors[chakra] || chakraColors.connection;
        
        // Update CSS custom properties for theming
        doc.documentElement.style.setProperty('--primary-color', colors.primary);
        doc.documentElement.style.setProperty('--accent-color', colors.accent);
    },

    // Generate community-specific discussions and proposals
    generateCommunityContent: function(interiorWindow, communityData) {
        const interior = interiorWindow.CommunityInterior;
        
        if (interior && interior.generateCommunitySpecificContent) {
            // If the interior module has this capability
            interior.generateCommunitySpecificContent(communityData);
        } else {
            // Fallback: Use existing sample data but customize titles/content
            this.customizeSampleContent(interiorWindow, communityData);
        }
    },

    // Customize sample content for specific community
    customizeSampleContent: function(interiorWindow, communityData) {
        const doc = interiorWindow.document;
        
        // Update thread titles to be community-relevant
        const threadTitles = doc.querySelectorAll('.thread-title');
        if (threadTitles.length > 0 && communityData.chakra) {
            this.updateThreadsForChakra(threadTitles, communityData.chakra);
        }
    },

    // Update discussion threads to match chakra focus
    updateThreadsForChakra: function(threadElements, chakra) {
        const chakraThreads = {
            'security': [
                'Community Emergency Response Planning',
                'Building Trust in Uncertain Times',
                'Resource Security and Mutual Aid Networks'
            ],
            'creativity': [
                'Collaborative Art Project for Community Space',
                'Innovation Lab: New Democratic Processes',
                'Creative Expression and Cultural Healing'
            ],
            'power': [
                'Coalition Building for Policy Change',
                'Community Organizing Training Series',
                'Systemic Change Through Collective Action'
            ],
            'wisdom': [
                'Elder Council Formation and Structure',
                'Long-term Community Visioning Process',
                'Learning from Ancestral Governance Models'
            ],
            'purpose': [
                'Defining Our Community Mission Statement',
                'Service Projects and Community Impact',
                'Spiritual Practices in Democratic Process'
            ]
        };

        const threads = chakraThreads[chakra] || chakraThreads.connection;
        
        threadElements.forEach((element, index) => {
            if (threads[index]) {
                element.textContent = threads[index];
            }
        });
    },

    // Setup bidirectional communication between core and interior
    setupInteriorCommunication: function(interiorWindow) {
        // Listen for messages from community interior
        window.addEventListener('message', (event) => {
            if (event.source === interiorWindow) {
                this.handleInteriorMessage(event.data);
            }
        });

        // Setup heartbeat to maintain connection
        this.setupHeartbeat(interiorWindow);
    },

    // Handle messages from community interior
    handleInteriorMessage: function(message) {
        console.log('📨 Message from Community Interior:', message);
        
        switch (message.type) {
            case 'bridge_points_earned':
                this.updateBridgePoints(message.points);
                break;
            case 'discovery_made':
                this.updateDiscoveryCount();
                break;
            case 'community_exit':
                this.handleCommunityExit();
                break;
            case 'bridge_opportunity':
                this.handleBridgeOpportunity(message.data);
                break;
        }
    },

    // Update bridge points in core system
    updateBridgePoints: function(points) {
        if (this.state.coreSystem && this.state.coreSystem.state) {
            this.state.coreSystem.state.bridgePoints += points;
            const displayElement = document.getElementById('bridge-points-display');
            if (displayElement) {
                displayElement.textContent = this.state.coreSystem.state.bridgePoints;
            }
        }
    },

    // Update discovery count
    updateDiscoveryCount: function() {
        if (this.state.coreSystem && this.state.coreSystem.state) {
            this.state.coreSystem.state.discoveryCount++;
            const displayElement = document.getElementById('discovery-count');
            if (displayElement) {
                displayElement.textContent = this.state.coreSystem.state.discoveryCount;
            }
        }
    },

    // Handle community exit
    handleCommunityExit: function() {
        console.log('🚪 Exiting community interior mode');
        this.state.currentMode = 'galaxy';
        this.state.transitionData = null;
        
        // Return focus to core system
        window.focus();
    },

    // Handle bridge opportunity detected in community
    handleBridgeOpportunity: function(opportunityData) {
        console.log('🌉 Bridge opportunity detected:', opportunityData);
        
        // This would trigger bridge discovery features in the core system
        // For now, just log and potentially show notification
        if (this.state.coreSystem.showBridgeOpportunity) {
            this.state.coreSystem.showBridgeOpportunity(opportunityData);
        }
    },

    // Update core system UI for interior mode
    updateCoreSystemForInteriorMode: function() {
        // Add visual indicator that community interior is active
        const nav = document.querySelector('.navigation');
        if (nav) {
            const indicator = document.createElement('div');
            indicator.id = 'community-active-indicator';
            indicator.style.cssText = `
                position: absolute;
                top: 0;
                right: 0;
                background: var(--accent-color);
                color: white;
                padding: 5px 10px;
                font-size: 0.8rem;
                border-radius: 0 0 0 10px;
            `;
            indicator.textContent = 'Community Interior Active';
            nav.appendChild(indicator);
        }
    },

    // Setup heartbeat to monitor interior window
    setupHeartbeat: function(interiorWindow) {
        const heartbeat = setInterval(() => {
            if (interiorWindow.closed) {
                console.log('❤️ Community Interior window closed');
                this.handleCommunityExit();
                clearInterval(heartbeat);
                
                // Remove active indicator
                const indicator = document.getElementById('community-active-indicator');
                if (indicator) indicator.remove();
            }
        }, 1000);
    },

    // Enhanced community entry with multiple options
    showCommunityOptions: function(communityData) {
        const options = `
            <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); 
                        background: var(--glass-bg); border: 2px solid var(--glass-border); 
                        border-radius: 20px; padding: 30px; backdrop-filter: blur(10px); 
                        z-index: 10001; color: white; text-align: center;">
                <h3>Enter ${communityData.name}</h3>
                <p style="margin: 15px 0; color: var(--text-secondary);">Choose your engagement level:</p>
                <div style="display: flex; gap: 15px; margin-top: 20px;">
                    <button onclick="UnionIntegration.enterBasicView('${communityData.name}')" 
                            style="padding: 10px 20px; background: var(--glass-bg); border: 1px solid var(--glass-border); 
                                   border-radius: 8px; color: white; cursor: pointer;">
                        Quick View
                    </button>
                    <button onclick="UnionIntegration.enterFullInterior('${communityData.name}')" 
                            style="padding: 10px 20px; background: var(--primary-color); border: none; 
                                   border-radius: 8px; color: white; cursor: pointer; font-weight: 600;">
                        Full Participation
                    </button>
                </div>
                <button onclick="this.parentElement.remove()" 
                        style="position: absolute; top: 10px; right: 10px; background: none; 
                               border: none; color: var(--text-secondary); cursor: pointer; font-size: 20px;">
                    ×
                </button>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', options);
    },

    // Enter basic community view
    enterBasicView: function(communityName) {
        document.querySelector('[style*="position: fixed"]').remove();
        // Use original community view
        this.state.coreSystem.showView('community');
    },

    // Enter full community interior
    enterFullInterior: function(communityName) {
        document.querySelector('[style*="position: fixed"]').remove();
        const communityData = { name: communityName }; // Simplified for demo
        this.transitionToCommunityInterior(communityData);
    },

    // Enhanced module access methods
    openBridgeDiscovery: function() {
        if (this.state.communityModules.bridgeDiscovery) {
            const bridgeWindow = window.open(
                'Union/Union Bridge Discovery Engine.html',
                'bridge_discovery',
                'width=1600,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(bridgeWindow, 'bridge_discovery');
        } else {
            alert('🌉 Bridge Discovery Engine not available. This module helps identify collaboration opportunities between communities.');
        }
    },

    openProgressiveAccess: function() {
        if (this.state.communityModules.progressiveAccess) {
            const accessWindow = window.open(
                'Union/Union Progressive Access System.html',
                'progressive_access',
                'width=1600,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(accessWindow, 'progressive_access');
        } else {
            alert('🎯 Progressive Access System not available. This module tracks your democratic skill development and participation level.');
        }
    },

    openResourceCoordination: function() {
        if (this.state.communityModules.resourceCoordination) {
            const resourceWindow = window.open(
                'Union/Union Resource Coordination Platform.html',
                'resource_coordination',
                'width=1600,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(resourceWindow, 'resource_coordination');
        } else {
            alert('🤝 Resource Coordination Platform not available. This module enables community mutual aid and resource sharing.');
        }
    },

    // Phase 3A module access methods
    openCommunityEvolution: function() {
        if (this.state.communityModules.communityEvolution) {
            const evolutionWindow = window.open(
                'Union/Union Community Evolution Engine.html',
                'community_evolution',
                'width=1800,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(evolutionWindow, 'community_evolution');
        } else {
            alert('🧬 Community Evolution Engine not available. This module manages community lifecycle and democratic health monitoring.');
        }
    },

    openNetworkDynamics: function() {
        if (this.state.communityModules.networkDynamics) {
            const networkWindow = window.open(
                'Union/Union Living Network Dynamics.html',
                'network_dynamics',
                'width=1800,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(networkWindow, 'network_dynamics');
        } else {
            alert('🌐 Living Network Dynamics not available. This module visualizes real-time community flows and coalition formation.');
        }
    },

    openTimelapseDemo: function() {
        if (this.state.communityModules.timelapseDemocracy) {
            const timelapseWindow = window.open(
                'Union/Union Time-lapse Democracy Visualization.html',
                'timelapse_democracy',
                'width=1900,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(timelapseWindow, 'timelapse_democracy');
        } else {
            alert('⏰ Time-lapse Democracy Visualization not available. This module shows how democratic consensus evolves over time.');
        }
    },

    // Phase 3B Module Access Methods
    openAIFacilitator: function() {
        if (this.state.communityModules.aiFacilitator) {
            const aiWindow = window.open(
                'Union/Union AI Democratic Facilitator.html',
                'ai_facilitator',
                'width=1800,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(aiWindow, 'ai_facilitator');
        } else {
            alert('🤖 AI Democratic Facilitator not available. This module provides intelligent consensus building and democratic process enhancement.');
        }
    },

    openCrossNetworkFederation: function() {
        if (this.state.communityModules.crossNetworkFederation) {
            const federationWindow = window.open(
                'Union/Union Cross-Network Federation.html',
                'cross_network_federation',
                'width=1900,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(federationWindow, 'cross_network_federation');
        } else {
            alert('🌐 Cross-Network Federation not available. This module manages inter-community alliances and democratic cooperation networks.');
        }
    },

    // Phase 4 Module Access Methods
    openGlobalDemocraticNetwork: function() {
        if (this.state.communityModules.globalDemocraticNetwork) {
            const globalWindow = window.open(
                'Union/Union Global Democratic Network.html',
                'global_democratic_network',
                'width=1900,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(globalWindow, 'global_democratic_network');
        } else {
            alert('🌍 Global Democratic Network not available. This module manages planetary federation and 6-continent democratic cooperation.');
        }
    },

    openAdvancedConsensusAlgorithms: function() {
        if (this.state.communityModules.advancedConsensusAlgorithms) {
            const algorithmsWindow = window.open(
                'Union/Union Advanced Consensus Algorithms.html',
                'advanced_consensus_algorithms',
                'width=1900,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(algorithmsWindow, 'advanced_consensus_algorithms');
        } else {
            alert('⚡ Advanced Consensus Algorithms not available. This module provides quantum-enhanced democratic computing and neural consensus optimization.');
        }
    },

    openEconomicCooperationPlatform: function() {
        if (this.state.communityModules.economicCooperationPlatform) {
            const economicWindow = window.open(
                'Union/Union Economic Cooperation Platform.html',
                'economic_cooperation_platform',
                'width=1900,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(economicWindow, 'economic_cooperation_platform');
        } else {
            alert('💰 Economic Cooperation Platform not available. This module manages post-scarcity economics through democratic cooperation and resource sharing.');
        }
    },

    openDemocraticEducationCenter: function() {
        if (this.state.communityModules.democraticEducationCenter) {
            const educationWindow = window.open(
                'Union/Union Democratic Education Center.html',
                'democratic_education_center',
                'width=1900,height=900,scrollbars=yes,resizable=yes'
            );
            this.setupModuleIntegration(educationWindow, 'democratic_education_center');
        } else {
            alert('🎓 Democratic Education Center not available. This module provides lifelong learning for democratic citizenship and community leadership.');
        }
    },

    // Setup integration for any module window
    setupModuleIntegration: function(moduleWindow, moduleType) {
        moduleWindow.addEventListener('load', () => {
            // Pass user profile and community context to module
            if (this.state.transitionData) {
                this.customizeModuleForUser(moduleWindow, this.state.transitionData);
            }
            
            // Setup bidirectional communication
            this.setupModuleCommunication(moduleWindow, moduleType);
        });
    },

    // Customize module based on user data
    customizeModuleForUser: function(moduleWindow, userData) {
        // This would customize the module based on user's profile, current community, etc.
        console.log('🔧 Customizing module for user:', userData.userProfile?.signature);
    },

    // Setup communication with any module
    setupModuleCommunication: function(moduleWindow, moduleType) {
        window.addEventListener('message', (event) => {
            if (event.source === moduleWindow) {
                this.handleModuleMessage(event.data, moduleType);
            }
        });
    },

    // Handle messages from any module
    handleModuleMessage: function(message, moduleType) {
        console.log(`📨 Message from ${moduleType}:`, message);
        
        // Common message types across all modules
        switch (message.type) {
            case 'bridge_points_earned':
                this.updateBridgePoints(message.points);
                break;
            case 'discovery_made':
                this.updateDiscoveryCount();
                break;
            case 'skill_developed':
                this.handleSkillDevelopment(message.skill, message.level);
                break;
            case 'module_exit':
                this.handleModuleExit(moduleType);
                break;
        }
    },

    // Handle skill development across modules
    handleSkillDevelopment: function(skill, level) {
        console.log(`📈 Skill developed: ${skill} at level ${level}`);
        // Update user's skill profile
        if (this.state.coreSystem?.state?.userProfile) {
            if (!this.state.coreSystem.state.userProfile.skills) {
                this.state.coreSystem.state.userProfile.skills = {};
            }
            this.state.coreSystem.state.userProfile.skills[skill] = level;
            
            // Save to localStorage
            localStorage.setItem('unionCoreProfile', JSON.stringify(this.state.coreSystem.state.userProfile));
        }
    },

    // Handle module exit
    handleModuleExit: function(moduleType) {
        console.log(`🚪 Exiting ${moduleType} module`);
        this.state.currentMode = 'galaxy';
        
        // Remove any module-specific UI indicators
        const indicators = document.querySelectorAll('[id*="module-active-indicator"]');
        indicators.forEach(indicator => indicator.remove());
    }
};

// Auto-initialize when core system is available
if (typeof window.UnionCore !== 'undefined') {
    UnionIntegration.init(window.UnionCore);
} else {
    // Wait for core system to load
    document.addEventListener('DOMContentLoaded', () => {
        if (typeof window.UnionCore !== 'undefined') {
            setTimeout(() => {
                UnionIntegration.init(window.UnionCore);
            }, 1000);
        }
    });
}

// Make integration bridge globally available
window.UnionIntegration = UnionIntegration;