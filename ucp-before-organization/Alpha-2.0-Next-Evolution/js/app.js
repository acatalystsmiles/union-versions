// Main App Module - Orchestrates the entire Union platform experience
import { Assessment } from './assessment.js';
import { Calculator } from './calculator.js';
import { Visualizer } from './visualizer.js';

class UnionApp {
    constructor() {
        this.assessment = null;
        this.calculator = null;
        this.visualizer = null;
        
        this.currentScreen = 'welcome';
        this.userProfile = {
            values: [],
            refinements: {},
            position: { x: 0, y: 0 },
            agreement: 0
        };
        
        this.initializeApp();
    }

    async initializeApp() {
        // Initialize modules
        this.assessment = new Assessment();
        this.calculator = new Calculator();
        
        // Set up assessment callback for real-time updates
        this.assessment.setAgreementCallback((agreement) => {
            this.userProfile.agreement = agreement;
            this.updateCommunityAgreement();
        });
        
        // Bind event listeners
        this.bindEvents();
        
        // Load user data from localStorage if available
        this.loadUserData();
        
        console.log('Union platform initialized');
    }

    bindEvents() {
        // Navigation between screens
        const startBtn = document.getElementById('startAssessment');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                console.log('Start assessment clicked');
                this.showScreen('values');
            });
        } else {
            console.error('Start assessment button not found!');
        }
        
        const continueBtn = document.getElementById('continueBtn');
        if (continueBtn) {
            continueBtn.addEventListener('click', () => {
                this.completeAssessment();
            });
        } else {
            console.error('Continue button not found!');
        }
        
        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            if (e.state && e.state.screen) {
                this.showScreen(e.state.screen, false);
            }
        });
        
        // Handle window resize for visualizer
        window.addEventListener('resize', () => {
            if (this.visualizer) {
                this.visualizer.resize();
            }
        });
        
        // Handle community selection from map
        document.getElementById('positionViz').addEventListener('communitySelected', (e) => {
            this.handleCommunitySelection(e.detail);
        });
    }

    showScreen(screenName, updateHistory = true) {
        // Hide all screens
        const screens = document.querySelectorAll('.assessment-container section');
        screens.forEach(screen => screen.classList.remove('active'));
        
        // Show target screen
        const targetScreen = document.getElementById(`${screenName}Screen`);
        if (targetScreen) {
            targetScreen.classList.add('active');
            targetScreen.classList.add('fade-in');
            
            this.currentScreen = screenName;
            
            // Update browser history
            if (updateHistory) {
                history.pushState({ screen: screenName }, '', `#${screenName}`);
            }
            
            // Screen-specific initialization
            this.handleScreenChange(screenName);
        }
    }

    handleScreenChange(screenName) {
        switch (screenName) {
            case 'values':
                // Assessment screen is already initialized
                break;
                
            case 'results':
                this.initializeResults();
                break;
        }
    }

    completeAssessment() {
        // Gather user selections
        this.userProfile.values = this.assessment.getSelectedValues();
        this.userProfile.refinements = this.assessment.getSelectedRefinements();
        this.userProfile.agreement = this.assessment.getCurrentAgreement();
        this.userProfile.position = this.assessment.getPosition();
        
        // Save to localStorage
        this.saveUserData();
        
        // Show results screen
        this.showScreen('results');
        
        console.log('Assessment completed:', this.userProfile);
    }

    async initializeResults() {
        // Initialize visualizer if not already done
        if (!this.visualizer) {
            this.visualizer = new Visualizer('positionViz');
            
            // Set up simulated data
            this.visualizer.setSimulatedUsers(this.calculator.getSimulatedUsers());
            this.visualizer.setCommunities(this.calculator.getCommunities());
        }
        
        // Update user position with animation
        this.visualizer.animateToPosition(this.userProfile.position);
        
        // Find and display nearby communities
        this.displayNearbyCommunities();
        
        // Show recommended actions
        this.displayActionOptions();
        
        // Update document title
        document.title = 'Your Position - Union Platform';
    }

    displayNearbyCommunities() {
        const nearbyCommunities = this.calculator.findNearbyCommunities(
            this.userProfile.values,
            this.userProfile.refinements,
            this.userProfile.position,
            5
        );
        
        const container = document.getElementById('nearbyCommunities');
        const existingContent = container.querySelector('h3');
        
        // Clear previous results but keep title
        container.innerHTML = '';
        if (existingContent) {
            container.appendChild(existingContent);
        }
        
        if (nearbyCommunities.length === 0) {
            const noResults = document.createElement('p');
            noResults.textContent = 'No nearby communities found. Consider creating your own!';
            noResults.style.textAlign = 'center';
            noResults.style.color = '#666';
            container.appendChild(noResults);
            return;
        }
        
        nearbyCommunities.forEach(community => {
            const card = this.createCommunityCard(community);
            container.appendChild(card);
        });
    }

    createCommunityCard(community) {
        const card = document.createElement('div');
        card.className = 'community-card';
        card.dataset.communityId = community.id;
        
        const agreementPercent = Math.round(community.agreement * 100);
        
        card.innerHTML = `
            <div class="community-name">${community.name}</div>
            <div class="community-agreement">${agreementPercent}% agreement</div>
            <div class="community-values">Values: ${community.values.join(', ')}</div>
            <div class="community-members">${community.members} members</div>
        `;
        
        card.addEventListener('click', () => {
            this.handleCommunitySelection(community);
        });
        
        return card;
    }

    displayActionOptions() {
        const actions = this.calculator.getRecommendedActions(
            this.userProfile.values,
            this.userProfile.refinements,
            this.userProfile.position
        );
        
        const container = document.getElementById('actionOptions');
        container.innerHTML = '';
        
        if (actions.length === 0) {
            const createBtn = document.createElement('button');
            createBtn.className = 'action-btn primary';
            createBtn.textContent = 'Create New Community';
            createBtn.addEventListener('click', () => this.handleCreateCommunity());
            container.appendChild(createBtn);
            return;
        }
        
        actions.forEach(action => {
            const btn = document.createElement('button');
            btn.className = `action-btn ${action.primary ? 'primary' : ''}`;
            btn.innerHTML = `
                <div>${action.label}</div>
                <small>${action.description}</small>
            `;
            
            btn.addEventListener('click', () => this.handleAction(action));
            container.appendChild(btn);
        });
    }

    updateCommunityAgreement() {
        // Calculate agreement with broader community during assessment
        const communityAgreement = this.calculator.calculateCommunityAgreement(
            this.assessment.getSelectedValues(),
            this.assessment.getSelectedRefinements()
        );
        
        // Update percentage display
        const percentage = Math.round(communityAgreement * 100);
        this.assessment.agreementPercentage.textContent = `${percentage}%`;
    }

    handleCommunitySelection(community) {
        console.log('Community selected:', community);
        
        // Highlight selected community
        const communityCards = document.querySelectorAll('.community-card');
        communityCards.forEach(card => card.classList.remove('selected'));
        
        const selectedCard = document.querySelector(`[data-community-id="${community.id}"]`);
        if (selectedCard) {
            selectedCard.classList.add('selected');
        }
        
        // Show detailed community information (could expand this)
        this.showCommunityDetails(community);
    }

    showCommunityDetails(community) {
        // Create a modal or expanded view for community details
        // For now, just log the details
        console.log('Showing details for:', community);
        
        // Could implement a modal here showing:
        // - Full community description
        // - Member profiles
        // - Recent discussions
        // - Join/Bridge options
    }

    handleAction(action) {
        console.log('Action selected:', action);
        
        switch (action.type) {
            case 'join':
                this.handleJoinCommunity(action.target);
                break;
            case 'bridge':
                this.handleBridgeCommunity(action.target);
                break;
            case 'create':
                this.handleCreateCommunity();
                break;
            default:
                console.warn('Unknown action type:', action.type);
        }
    }

    handleJoinCommunity(community) {
        // Simulate joining a community
        console.log(`Joining community: ${community.name}`);
        
        // In a real app, this would:
        // - Send request to server
        // - Update user's community memberships
        // - Redirect to community page
        
        alert(`Welcome to ${community.name}! 🎉\n\nYou're now connected with ${community.members} like-minded members.`);
    }

    handleBridgeCommunity(community) {
        // Simulate bridging with a community
        console.log(`Bridging with community: ${community.name}`);
        
        alert(`Bridge proposal sent to ${community.name}! 🌉\n\nYour initiative to find common ground has been noted. Community representatives will be notified.`);
    }

    handleCreateCommunity() {
        // Simulate creating a new community
        console.log('Creating new community with values:', this.userProfile.values);
        
        const communityName = prompt('What would you like to name your community?', 
            `${this.userProfile.values.join(' & ')} Alliance`);
        
        if (communityName) {
            alert(`"${communityName}" created! 🏛️\n\nYou're now the founding member of a new community. Share your values and invite others to join.`);
            
            // In a real app, this would:
            // - Create community in database  
            // - Set user as founder/admin
            // - Generate shareable invite links
        }
    }

    saveUserData() {
        try {
            localStorage.setItem('union_user_profile', JSON.stringify(this.userProfile));
            localStorage.setItem('union_last_visit', new Date().toISOString());
        } catch (error) {
            console.warn('Could not save user data to localStorage:', error);
        }
    }

    loadUserData() {
        try {
            const savedProfile = localStorage.getItem('union_user_profile');
            if (savedProfile) {
                this.userProfile = { ...this.userProfile, ...JSON.parse(savedProfile) };
                console.log('Loaded user data from localStorage');
                
                // If user has completed assessment before, could offer to skip to results
                if (this.userProfile.values.length > 0) {
                    this.showReturnUserOptions();
                }
            }
        } catch (error) {
            console.warn('Could not load user data from localStorage:', error);
        }
    }

    showReturnUserOptions() {
        // Show options for returning users
        const welcomeScreen = document.getElementById('welcomeScreen');
        
        const returnUserDiv = document.createElement('div');
        returnUserDiv.className = 'return-user-options';
        returnUserDiv.innerHTML = `
            <p>Welcome back! You've completed an assessment before.</p>
            <div class="return-options">
                <button class="action-btn" id="viewPreviousResults">View Previous Results</button>
                <button class="action-btn" id="retakeAssessment">Retake Assessment</button>
            </div>
        `;
        
        welcomeScreen.appendChild(returnUserDiv);
        
        document.getElementById('viewPreviousResults').addEventListener('click', () => {
            this.showScreen('results');
        });
        
        document.getElementById('retakeAssessment').addEventListener('click', () => {
            this.resetUserData();
            this.showScreen('values');
        });
    }

    resetUserData() {
        this.userProfile = {
            values: [],
            refinements: {},
            position: { x: 0, y: 0 },
            agreement: 0
        };
        localStorage.removeItem('union_user_profile');
    }

    // Utility method to share results
    shareResults() {
        const shareUrl = window.location.href;
        const shareText = `I found my place in the civic landscape! ${Math.round(this.userProfile.agreement * 100)}% community alignment on Union Platform.`;
        
        if (navigator.share) {
            navigator.share({
                title: 'My Union Platform Results',
                text: shareText,
                url: shareUrl
            });
        } else {
            // Fallback to clipboard
            navigator.clipboard.writeText(`${shareText} ${shareUrl}`).then(() => {
                alert('Results copied to clipboard!');
            });
        }
    }

    // Export user data (for debugging or backup)
    exportUserData() {
        const dataBlob = new Blob([JSON.stringify(this.userProfile, null, 2)], {
            type: 'application/json'
        });
        
        const url = URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'union_profile.json';
        a.click();
        
        URL.revokeObjectURL(url);
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded, initializing Union App...');
    try {
        window.unionApp = new UnionApp();
        console.log('Union App initialized successfully');
    } catch (error) {
        console.error('Failed to initialize Union App:', error);
        
        // Fallback: Simple button binding without modules
        const startBtn = document.getElementById('startAssessment');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                console.log('Fallback: Start button clicked');
                document.getElementById('welcomeScreen').classList.remove('active');
                document.getElementById('valuesScreen').classList.add('active');
            });
        }
    }
});

// Handle initial page load based on hash
window.addEventListener('load', () => {
    const hash = window.location.hash.slice(1);
    if (hash && ['welcome', 'values', 'results'].includes(hash) && window.unionApp) {
        window.unionApp.showScreen(hash);
    }
});

// Export for debugging
window.UnionApp = UnionApp;