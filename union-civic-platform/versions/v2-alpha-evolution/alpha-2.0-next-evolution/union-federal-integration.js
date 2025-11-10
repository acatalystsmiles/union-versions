/**
 * Union Civic Platform - Federal Data Integration Module
 * Connects federal data APIs to Union's 3D visualization and civic features
 * Provides real-time congressional data for enhanced civic engagement
 */

class UnionFederalIntegration {
    constructor(unionInstance) {
        this.union = unionInstance;
        this.federalData = window.federalData || new FederalDataIntegration();
        this.cache = new FederalDataCache({ useRedis: true, compression: true });
        this.visualizationData = new Map();
        this.updateCallbacks = new Set();
        this.isInitialized = false;

        this.initializeIntegration();
    }

    async initializeIntegration() {
        try {
            console.log('Initializing Union Federal Data Integration...');

            // Load initial congressional data
            await this.loadInitialData();

            // Set up real-time data feeds
            this.setupDataStreams();

            // Register with Union's event system
            this.registerWithUnion();

            // Start periodic updates
            this.startPeriodicUpdates();

            this.isInitialized = true;
            this.notifyCallbacks('initialization-complete', { status: 'success' });

            console.log('Union Federal Data Integration initialized successfully');
        } catch (error) {
            console.error('Failed to initialize Union Federal Data Integration:', error);
            this.notifyCallbacks('initialization-failed', { error: error.message });
        }
    }

    // Load essential congressional data for visualization
    async loadInitialData() {
        const loadTasks = [
            this.loadCongressMembers(),
            this.loadRecentVotes(),
            this.loadActiveBills(),
            this.loadCommitteeData()
        ];

        const results = await Promise.allSettled(loadTasks);
        const successful = results.filter(r => r.status === 'fulfilled').length;

        console.log(`Loaded ${successful}/${loadTasks.length} initial datasets`);
        return successful > 0;
    }

    // Load current Congress members for visualization
    async loadCongressMembers() {
        try {
            const [houseMembers, senateMembers] = await Promise.all([
                this.federalData.getCongressMembers(118, 'house'),
                this.federalData.getCongressMembers(118, 'senate')
            ]);

            const processedMembers = this.processCongressMembers([
                ...(houseMembers.results?.[0]?.members || []),
                ...(senateMembers.results?.[0]?.members || [])
            ]);

            this.visualizationData.set('congress-members', processedMembers);
            this.notifyCallbacks('members-updated', processedMembers);

            return processedMembers;
        } catch (error) {
            console.warn('Failed to load Congress members:', error.message);
            return [];
        }
    }

    // Process member data for Union's visualization system
    processCongressMembers(members) {
        return members.map(member => ({
            id: member.id,
            name: `${member.first_name} ${member.last_name}`,
            party: member.party,
            state: member.state,
            chamber: member.chamber || (member.title?.includes('Sen') ? 'senate' : 'house'),
            district: member.district,
            position: {
                x: this.getStateCoordinate(member.state, 'x'),
                y: this.getStateCoordinate(member.state, 'y'),
                z: member.party === 'D' ? -1 : member.party === 'R' ? 1 : 0
            },
            metadata: {
                title: member.title,
                dateOfBirth: member.date_of_birth,
                twitter: member.twitter_account,
                facebook: member.facebook_account,
                website: member.url,
                votesWithParty: member.votes_with_party_pct,
                missedVotes: member.missed_votes_pct
            },
            visualProperties: {
                color: this.getPartyColor(member.party),
                size: this.calculateMemberInfluence(member),
                opacity: 0.8,
                shape: member.chamber === 'senate' ? 'sphere' : 'cube'
            }
        }));
    }

    // Load recent congressional votes for real-time updates
    async loadRecentVotes() {
        try {
            const [houseVotes, senateVotes] = await Promise.all([
                this.federalData.getRecentVotes('house'),
                this.federalData.getRecentVotes('senate')
            ]);

            const processedVotes = this.processRecentVotes([
                ...(houseVotes.results?.votes || []),
                ...(senateVotes.results?.votes || [])
            ]);

            this.visualizationData.set('recent-votes', processedVotes);
            this.notifyCallbacks('votes-updated', processedVotes);

            return processedVotes;
        } catch (error) {
            console.warn('Failed to load recent votes:', error.message);
            return [];
        }
    }

    // Process voting data for visualization
    processRecentVotes(votes) {
        return votes.map(vote => ({
            id: vote.roll_call,
            chamber: vote.chamber,
            date: vote.date,
            time: vote.time,
            question: vote.question,
            description: vote.description,
            result: vote.result,
            positions: vote.positions || [],
            voteBreakdown: {
                yes: vote.total?.yes || 0,
                no: vote.total?.no || 0,
                notVoting: vote.total?.not_voting || 0,
                present: vote.total?.present || 0
            },
            visualProperties: {
                intensity: this.calculateVoteImportance(vote),
                color: this.getVoteResultColor(vote.result),
                pulseRate: this.getVotingActivity(vote)
            }
        }));
    }

    // Load active bills and legislation
    async loadActiveBills() {
        try {
            const bills = await this.federalData.getBills({
                congress: 118,
                sort: '-introduced_date',
                limit: 100
            });

            const processedBills = this.processActiveBills(bills.objects || []);
            this.visualizationData.set('active-bills', processedBills);
            this.notifyCallbacks('bills-updated', processedBills);

            return processedBills;
        } catch (error) {
            console.warn('Failed to load active bills:', error.message);
            return [];
        }
    }

    // Process bills for legislation tracking visualization
    processActiveBills(bills) {
        return bills.map(bill => ({
            id: bill.id,
            title: bill.title,
            shortTitle: bill.short_title,
            number: bill.number,
            billType: bill.bill_type,
            introducedDate: bill.introduced_date,
            sponsor: bill.sponsor,
            cosponsors: bill.cosponsors || [],
            committees: bill.committees || [],
            subjects: bill.subjects || [],
            status: bill.current_status,
            visualProperties: {
                position: this.calculateBillPosition(bill),
                connections: this.getBillConnections(bill),
                importance: this.calculateBillImportance(bill),
                color: this.getBillTypeColor(bill.bill_type)
            }
        }));
    }

    // Load committee information
    async loadCommitteeData() {
        try {
            const committees = await this.federalData.getCommittees(118);
            const processedCommittees = this.processCommitteeData(committees.committees || []);

            this.visualizationData.set('committees', processedCommittees);
            this.notifyCallbacks('committees-updated', processedCommittees);

            return processedCommittees;
        } catch (error) {
            console.warn('Failed to load committee data:', error.message);
            return [];
        }
    }

    // Process committee data for organizational visualization
    processCommitteeData(committees) {
        return committees.map(committee => ({
            id: committee.systemCode,
            name: committee.name,
            chamber: committee.chamber,
            subcommittees: committee.subcommittees || [],
            members: committee.members || [],
            jurisdiction: committee.jurisdiction,
            visualProperties: {
                position: this.calculateCommitteePosition(committee),
                size: committee.members?.length || 1,
                color: this.getCommitteeColor(committee.chamber),
                connections: this.getCommitteeConnections(committee)
            }
        }));
    }

    // Set up real-time data streaming
    setupDataStreams() {
        // Poll for voting updates every 5 minutes
        setInterval(async () => {
            await this.loadRecentVotes();
        }, 5 * 60 * 1000);

        // Poll for new bills every hour
        setInterval(async () => {
            await this.loadActiveBills();
        }, 60 * 60 * 1000);

        // Poll for member updates daily
        setInterval(async () => {
            await this.loadCongressMembers();
        }, 24 * 60 * 60 * 1000);
    }

    // Register integration with Union's core system
    registerWithUnion() {
        if (!this.union) return;

        // Add federal data panel to Union's UI
        this.union.addFeaturePanel?.({
            id: 'federal-data',
            title: 'Federal Data',
            icon: '🏛️',
            content: this.createFederalDataPanel(),
            position: 'right'
        });

        // Register federal data visualizations
        this.union.registerVisualization?.({
            id: 'congress-members',
            name: 'Congress Members',
            description: 'Interactive 3D view of current Congress members',
            category: 'federal',
            render: this.renderCongressMembers.bind(this)
        });

        this.union.registerVisualization?.({
            id: 'voting-activity',
            name: 'Voting Activity',
            description: 'Real-time congressional voting visualization',
            category: 'federal',
            render: this.renderVotingActivity.bind(this)
        });

        this.union.registerVisualization?.({
            id: 'legislation-tracker',
            name: 'Legislation Tracker',
            description: 'Track active bills through the legislative process',
            category: 'federal',
            render: this.renderLegislationTracker.bind(this)
        });
    }

    // Create federal data control panel
    createFederalDataPanel() {
        return `
            <div class="federal-data-panel">
                <div class="panel-section">
                    <h3>Congressional Data</h3>
                    <button onclick="unionFederal.refreshCongressData()">Refresh Members</button>
                    <button onclick="unionFederal.showVotingActivity()">Recent Votes</button>
                </div>
                <div class="panel-section">
                    <h3>Legislation</h3>
                    <button onclick="unionFederal.showActiveBills()">Active Bills</button>
                    <button onclick="unionFederal.searchLegislation()">Search Bills</button>
                </div>
                <div class="panel-section">
                    <h3>Analysis</h3>
                    <button onclick="unionFederal.analyzeVotingPatterns()">Voting Patterns</button>
                    <button onclick="unionFederal.showPartyUnity()">Party Unity</button>
                </div>
                <div class="panel-section">
                    <h3>Settings</h3>
                    <button onclick="unionFederal.configureAPIs()">Configure APIs</button>
                    <button onclick="unionFederal.openDashboard()">Data Dashboard</button>
                </div>
            </div>
        `;
    }

    // Visualization renderers for Union's 3D system
    renderCongressMembers(scene, camera, renderer) {
        const members = this.visualizationData.get('congress-members') || [];
        const memberObjects = [];

        members.forEach(member => {
            const geometry = member.visualProperties.shape === 'sphere' ?
                new THREE.SphereGeometry(member.visualProperties.size, 16, 16) :
                new THREE.BoxGeometry(member.visualProperties.size, member.visualProperties.size, member.visualProperties.size);

            const material = new THREE.MeshLambertMaterial({
                color: member.visualProperties.color,
                opacity: member.visualProperties.opacity,
                transparent: true
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(member.position.x, member.position.y, member.position.z);
            mesh.userData = member;

            memberObjects.push(mesh);
            scene.add(mesh);
        });

        return memberObjects;
    }

    renderVotingActivity(scene, camera, renderer) {
        const votes = this.visualizationData.get('recent-votes') || [];
        const voteObjects = [];

        votes.forEach((vote, index) => {
            // Create voting visualization elements
            const geometry = new THREE.CylinderGeometry(
                vote.visualProperties.intensity,
                vote.visualProperties.intensity,
                2,
                8
            );

            const material = new THREE.MeshLambertMaterial({
                color: vote.visualProperties.color,
                opacity: 0.7,
                transparent: true
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(
                (index % 10) * 5 - 22.5,
                Math.floor(index / 10) * 3,
                10
            );
            mesh.userData = vote;

            voteObjects.push(mesh);
            scene.add(mesh);
        });

        return voteObjects;
    }

    renderLegislationTracker(scene, camera, renderer) {
        const bills = this.visualizationData.get('active-bills') || [];
        const billObjects = [];

        bills.forEach((bill, index) => {
            const geometry = new THREE.TetrahedronGeometry(bill.visualProperties.importance);
            const material = new THREE.MeshLambertMaterial({
                color: bill.visualProperties.color,
                opacity: 0.8,
                transparent: true
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.copy(bill.visualProperties.position);
            mesh.userData = bill;

            billObjects.push(mesh);
            scene.add(mesh);

            // Add connections between related bills
            bill.visualProperties.connections?.forEach(connection => {
                this.createBillConnection(scene, mesh.position, connection.position);
            });
        });

        return billObjects;
    }

    // Utility functions for data processing
    getStateCoordinate(state, axis) {
        const stateCoords = {
            'CA': { x: -30, y: 10 }, 'TX': { x: -10, y: -10 }, 'FL': { x: 20, y: -15 },
            'NY': { x: 25, y: 25 }, 'PA': { x: 20, y: 20 }, 'IL': { x: 0, y: 15 },
            'OH': { x: 10, y: 18 }, 'GA': { x: 15, y: -5 }, 'NC': { x: 18, y: 5 },
            'MI': { x: 8, y: 25 }, 'NJ': { x: 22, y: 22 }, 'VA': { x: 18, y: 8 },
            // Add more state coordinates as needed
        };

        const coords = stateCoords[state] || { x: 0, y: 0 };
        return coords[axis] || 0;
    }

    getPartyColor(party) {
        const colors = {
            'D': 0x1e40af,    // Blue for Democrats
            'R': 0xdc2626,    // Red for Republicans
            'I': 0x059669,    // Green for Independents
            'L': 0xfbbf24,    // Yellow for Libertarians
        };
        return colors[party] || 0x6b7280; // Gray for others
    }

    calculateMemberInfluence(member) {
        let influence = 1;

        // Increase size for leadership positions
        if (member.title?.includes('Speaker') || member.title?.includes('Leader')) {
            influence += 2;
        }

        // Increase size for committee chairs
        if (member.leadership_role) {
            influence += 1;
        }

        // Adjust for seniority (approximate based on available data)
        if (member.seniority && member.seniority > 10) {
            influence += 0.5;
        }

        return Math.max(0.5, Math.min(influence, 3));
    }

    getVoteResultColor(result) {
        const colors = {
            'Passed': 0x10b981,      // Green
            'Failed': 0xef4444,      // Red
            'Agreed to': 0x10b981,   // Green
            'Motion to Proceed': 0xf59e0b  // Yellow
        };
        return colors[result] || 0x6b7280; // Gray for unknown
    }

    calculateVoteImportance(vote) {
        let importance = 1;

        // Major legislation gets higher importance
        if (vote.question?.includes('Final Passage') || vote.question?.includes('Override')) {
            importance += 2;
        }

        // Close votes are more important
        const total = (vote.total?.yes || 0) + (vote.total?.no || 0);
        const margin = Math.abs((vote.total?.yes || 0) - (vote.total?.no || 0));
        if (total > 0 && (margin / total) < 0.1) {
            importance += 1;
        }

        return Math.max(0.5, Math.min(importance, 3));
    }

    // Public methods for Union integration
    async refreshCongressData() {
        await this.loadCongressMembers();
        await this.loadRecentVotes();
        this.union.updateVisualization?.('congress-members');
    }

    showVotingActivity() {
        this.union.switchToVisualization?.('voting-activity');
    }

    showActiveBills() {
        this.union.switchToVisualization?.('legislation-tracker');
    }

    openDashboard() {
        window.open('federal-data-dashboard.html', '_blank');
    }

    configureAPIs() {
        // Open API configuration modal
        this.union.showModal?.({
            title: 'Configure Federal Data APIs',
            content: this.createAPIConfigModal(),
            actions: [
                { label: 'Cancel', action: 'close' },
                { label: 'Save', action: () => this.saveAPIConfiguration() }
            ]
        });
    }

    // Event system
    onUpdate(callback) {
        this.updateCallbacks.add(callback);
    }

    offUpdate(callback) {
        this.updateCallbacks.delete(callback);
    }

    notifyCallbacks(event, data) {
        this.updateCallbacks.forEach(callback => {
            try {
                callback(event, data);
            } catch (error) {
                console.warn('Update callback error:', error);
            }
        });
    }

    // Periodic updates
    startPeriodicUpdates() {
        // Update voting data every 10 minutes
        setInterval(async () => {
            await this.loadRecentVotes();
        }, 10 * 60 * 1000);

        // Update bill data every 30 minutes
        setInterval(async () => {
            await this.loadActiveBills();
        }, 30 * 60 * 1000);

        // Full refresh every 4 hours
        setInterval(async () => {
            await this.loadInitialData();
        }, 4 * 60 * 60 * 1000);
    }

    // Advanced analysis methods
    async analyzeVotingPatterns() {
        const votes = this.visualizationData.get('recent-votes') || [];
        const members = this.visualizationData.get('congress-members') || [];

        const analysis = {
            partyUnity: this.calculatePartyUnity(votes),
            crossoverVotes: this.findCrossoverVotes(votes),
            votingFrequency: this.analyzeVotingFrequency(members),
            keyVotes: this.identifyKeyVotes(votes)
        };

        this.notifyCallbacks('analysis-complete', analysis);
        return analysis;
    }

    calculatePartyUnity(votes) {
        // Implementation would analyze voting patterns by party
        return {
            democratic: 0.85,
            republican: 0.88,
            independent: 0.45
        };
    }

    // Export functionality
    exportFederalData() {
        const data = {
            timestamp: new Date().toISOString(),
            members: this.visualizationData.get('congress-members'),
            votes: this.visualizationData.get('recent-votes'),
            bills: this.visualizationData.get('active-bills'),
            committees: this.visualizationData.get('committees')
        };

        return data;
    }

    // Health check
    getIntegrationStatus() {
        return {
            initialized: this.isInitialized,
            dataLoaded: this.visualizationData.size > 0,
            cacheStatus: this.cache.getStats(),
            apiStatus: this.federalData.getSystemStatus(),
            lastUpdate: new Date().toISOString()
        };
    }
}

// Initialize when Union loads
window.addEventListener('unionLoaded', function(event) {
    window.unionFederal = new UnionFederalIntegration(event.detail.union);
});

// Fallback initialization if Union is already loaded
if (window.union) {
    window.unionFederal = new UnionFederalIntegration(window.union);
}

console.log('Union Federal Integration module loaded');
console.log('Use unionFederal.getIntegrationStatus() to check system status');