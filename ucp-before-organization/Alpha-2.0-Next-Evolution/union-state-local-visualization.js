/**
 * Union Civic Platform - State & Local Government Data Visualization Integration
 * Integrates comprehensive state and local government data with Union's 3D visualization system
 * Provides interactive maps, hierarchical government structures, and real-time civic engagement
 */

class UnionStateLocalVisualization {
    constructor(unionInstance) {
        this.union = unionInstance;
        this.stateLocalData = window.stateLocalData || new StateLocalDataIntegration();
        this.visualizationData = new Map();
        this.renderingObjects = new Map();
        this.interactionHandlers = new Map();
        this.animationQueue = [];
        this.isInitialized = false;

        this.initializeVisualization();
    }

    async initializeVisualization() {
        try {
            console.log('Initializing Union State & Local Visualization...');

            // Load comprehensive government data
            await this.loadGovernmentHierarchy();

            // Setup 3D visualization layers
            this.setupVisualizationLayers();

            // Register with Union's visualization system
            this.registerVisualizationModes();

            // Setup interaction handlers
            this.setupInteractionSystem();

            // Start real-time updates
            this.startRealTimeUpdates();

            this.isInitialized = true;
            console.log('Union State & Local Visualization initialized successfully');

        } catch (error) {
            console.error('Failed to initialize State & Local Visualization:', error);
        }
    }

    // Load comprehensive government data for all levels
    async loadGovernmentHierarchy() {
        const loadPromises = [
            this.loadAllStatesData(),
            this.loadSampleLocalData(),
            this.loadCommunityContributions()
        ];

        const results = await Promise.allSettled(loadPromises);
        const successful = results.filter(r => r.status === 'fulfilled').length;

        console.log(`Loaded ${successful}/${loadPromises.length} government data layers`);
    }

    async loadAllStatesData() {
        try {
            // Load all 50 state legislatures
            const jurisdictions = await this.stateLocalData.getStateLegislatures();
            this.visualizationData.set('state-jurisdictions', jurisdictions);

            // Load sample state data for key states
            const keyStates = ['CA', 'TX', 'NY', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI'];
            const stateDataPromises = keyStates.map(async state => {
                try {
                    const [legislators, bills, votes] = await Promise.allSettled([
                        this.stateLocalData.getStateLegislators(state),
                        this.stateLocalData.getStateBills(state, { limit: 50 }),
                        this.stateLocalData.getStateVotes(state, { limit: 25 })
                    ]);

                    return {
                        state: state,
                        legislators: legislators.status === 'fulfilled' ? legislators.value : [],
                        bills: bills.status === 'fulfilled' ? bills.value : [],
                        votes: votes.status === 'fulfilled' ? votes.value : []
                    };
                } catch (error) {
                    console.warn(`Failed to load data for ${state}:`, error.message);
                    return { state: state, legislators: [], bills: [], votes: [] };
                }
            });

            const stateData = await Promise.all(stateDataPromises);
            this.visualizationData.set('state-data', stateData);

            return stateData;
        } catch (error) {
            console.warn('Failed to load states data:', error.message);
            return [];
        }
    }

    async loadSampleLocalData() {
        try {
            // Load sample local government data for major cities
            const majorCities = [
                { city: 'Los Angeles', state: 'CA', county: 'Los Angeles County' },
                { city: 'New York', state: 'NY', county: 'New York County' },
                { city: 'Chicago', state: 'IL', county: 'Cook County' },
                { city: 'Houston', state: 'TX', county: 'Harris County' },
                { city: 'Phoenix', state: 'AZ', county: 'Maricopa County' },
                { city: 'Philadelphia', state: 'PA', county: 'Philadelphia County' },
                { city: 'San Antonio', state: 'TX', county: 'Bexar County' },
                { city: 'San Diego', state: 'CA', county: 'San Diego County' },
                { city: 'Dallas', state: 'TX', county: 'Dallas County' },
                { city: 'Austin', state: 'TX', county: 'Travis County' }
            ];

            const localDataPromises = majorCities.map(async location => {
                try {
                    const localData = await this.stateLocalData.getLocalGovernmentData(
                        location.city, location.state, location.county
                    );
                    return { ...location, data: localData };
                } catch (error) {
                    console.warn(`Failed to load local data for ${location.city}:`, error.message);
                    return { ...location, data: null };
                }
            });

            const localData = await Promise.all(localDataPromises);
            this.visualizationData.set('local-data', localData);

            return localData;
        } catch (error) {
            console.warn('Failed to load local data:', error.message);
            return [];
        }
    }

    async loadCommunityContributions() {
        try {
            // Load community-contributed data
            const communityData = Array.from(this.stateLocalData.communityData.entries()).map(([location, contributions]) => ({
                location: location,
                contributions: contributions.filter(c => c.verified),
                totalContributions: contributions.length,
                qualityScore: this.calculateLocationQualityScore(contributions)
            }));

            this.visualizationData.set('community-data', communityData);
            return communityData;
        } catch (error) {
            console.warn('Failed to load community data:', error.message);
            return [];
        }
    }

    // Setup 3D visualization layers
    setupVisualizationLayers() {
        // Create visualization layers for different government levels
        this.visualizationLayers = {
            federal: new THREE.Group(),
            state: new THREE.Group(),
            county: new THREE.Group(),
            city: new THREE.Group(),
            community: new THREE.Group(),
            connections: new THREE.Group()
        };

        // Position layers in 3D space
        this.visualizationLayers.federal.position.set(0, 20, 0);
        this.visualizationLayers.state.position.set(0, 10, 0);
        this.visualizationLayers.county.position.set(0, 0, 0);
        this.visualizationLayers.city.position.set(0, -10, 0);
        this.visualizationLayers.community.position.set(0, -20, 0);
        this.visualizationLayers.connections.position.set(0, 0, 0);
    }

    // Register visualization modes with Union
    registerVisualizationModes() {
        if (!this.union || !this.union.registerVisualization) return;

        // Government Hierarchy View
        this.union.registerVisualization({
            id: 'government-hierarchy',
            name: 'Government Hierarchy',
            description: 'Multi-level view of federal, state, and local government structures',
            category: 'civic',
            render: this.renderGovernmentHierarchy.bind(this)
        });

        // State Legislature Explorer
        this.union.registerVisualization({
            id: 'state-legislature',
            name: 'State Legislatures',
            description: 'Interactive 3D view of all 50 state legislatures',
            category: 'state',
            render: this.renderStateLegislatures.bind(this)
        });

        // Local Government Network
        this.union.registerVisualization({
            id: 'local-government',
            name: 'Local Government Network',
            description: 'City and county government visualization with real-time data',
            category: 'local',
            render: this.renderLocalGovernments.bind(this)
        });

        // Community Contribution Map
        this.union.registerVisualization({
            id: 'community-contributions',
            name: 'Community Data Map',
            description: 'Visualize community-contributed government data',
            category: 'community',
            render: this.renderCommunityContributions.bind(this)
        });

        // Civic Engagement Flow
        this.union.registerVisualization({
            id: 'civic-engagement',
            name: 'Civic Engagement Flow',
            description: 'Real-time civic participation and government interaction',
            category: 'engagement',
            render: this.renderCivicEngagement.bind(this)
        });

        // Geographic Government Map
        this.union.registerVisualization({
            id: 'geographic-government',
            name: 'Geographic Government Map',
            description: '3D geographic representation of government jurisdictions',
            category: 'geographic',
            render: this.renderGeographicGovernment.bind(this)
        });
    }

    // Render Government Hierarchy
    renderGovernmentHierarchy(scene, camera, renderer) {
        const hierarchyObjects = [];

        // Clear existing objects
        this.clearVisualizationLayer('government-hierarchy');

        // Create federal layer
        const federalObjects = this.createFederalLayer();
        hierarchyObjects.push(...federalObjects);

        // Create state layer
        const stateObjects = this.createStateLayer();
        hierarchyObjects.push(...stateObjects);

        // Create local layer
        const localObjects = this.createLocalLayer();
        hierarchyObjects.push(...localObjects);

        // Create connections between layers
        const connectionObjects = this.createHierarchyConnections();
        hierarchyObjects.push(...connectionObjects);

        // Add all objects to scene
        hierarchyObjects.forEach(obj => {
            scene.add(obj);
        });

        // Store for interaction handling
        this.renderingObjects.set('government-hierarchy', hierarchyObjects);

        return hierarchyObjects;
    }

    createFederalLayer() {
        const federalObjects = [];

        // Create federal representation (simplified)
        const federalGeometry = new THREE.SphereGeometry(3, 16, 16);
        const federalMaterial = new THREE.MeshLambertMaterial({
            color: 0x1e40af,
            opacity: 0.8,
            transparent: true
        });

        const federalSphere = new THREE.Mesh(federalGeometry, federalMaterial);
        federalSphere.position.set(0, 20, 0);
        federalSphere.userData = {
            type: 'federal',
            level: 'federal',
            name: 'Federal Government',
            data: { branches: ['Executive', 'Legislative', 'Judicial'] }
        };

        federalObjects.push(federalSphere);

        // Add federal branches
        const branches = [
            { name: 'Executive', position: [-5, 22, 0], color: 0x059669 },
            { name: 'Legislative', position: [0, 24, 0], color: 0xdc2626 },
            { name: 'Judicial', position: [5, 22, 0], color: 0x7c3aed }
        ];

        branches.forEach(branch => {
            const branchGeometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
            const branchMaterial = new THREE.MeshLambertMaterial({
                color: branch.color,
                opacity: 0.7,
                transparent: true
            });

            const branchMesh = new THREE.Mesh(branchGeometry, branchMaterial);
            branchMesh.position.set(...branch.position);
            branchMesh.userData = {
                type: 'federal-branch',
                level: 'federal',
                name: branch.name,
                parent: 'federal'
            };

            federalObjects.push(branchMesh);
        });

        return federalObjects;
    }

    createStateLayer() {
        const stateObjects = [];
        const stateData = this.visualizationData.get('state-data') || [];

        // Create state representations in a circular pattern
        const radius = 15;
        const angleStep = (Math.PI * 2) / 50; // 50 states

        stateData.forEach((state, index) => {
            const angle = index * angleStep;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;

            // State legislature building
            const stateGeometry = new THREE.CylinderGeometry(0.8, 1.2, 2, 8);
            const stateColor = this.getStateColor(state.state);
            const stateMaterial = new THREE.MeshLambertMaterial({
                color: stateColor,
                opacity: 0.8,
                transparent: true
            });

            const stateMesh = new THREE.Mesh(stateGeometry, stateMaterial);
            stateMesh.position.set(x, 10, z);
            stateMesh.userData = {
                type: 'state',
                level: 'state',
                state: state.state,
                data: state,
                legislators: state.legislators.length,
                bills: state.bills.length,
                votes: state.votes.length
            };

            stateObjects.push(stateMesh);

            // Add state activity indicators
            if (state.bills.length > 0 || state.votes.length > 0) {
                const activityGeometry = new THREE.SphereGeometry(0.3, 8, 8);
                const activityMaterial = new THREE.MeshLambertMaterial({
                    color: 0xfbbf24,
                    opacity: 0.9,
                    transparent: true
                });

                const activitySphere = new THREE.Mesh(activityGeometry, activityMaterial);
                activitySphere.position.set(x, 12, z);
                activitySphere.userData = {
                    type: 'state-activity',
                    level: 'state',
                    state: state.state,
                    activity: {
                        bills: state.bills.length,
                        votes: state.votes.length
                    }
                };

                stateObjects.push(activitySphere);
            }
        });

        return stateObjects;
    }

    createLocalLayer() {
        const localObjects = [];
        const localData = this.visualizationData.get('local-data') || [];

        localData.forEach((location, index) => {
            if (!location.data) return;

            // Position local governments around their state
            const statePosition = this.getStatePosition(location.state);
            const localRadius = 5;
            const angle = (index % 8) * (Math.PI * 2 / 8);
            const x = statePosition.x + Math.cos(angle) * localRadius;
            const z = statePosition.z + Math.sin(angle) * localRadius;

            // City representation
            const cityGeometry = new THREE.BoxGeometry(1, 1, 1);
            const cityMaterial = new THREE.MeshLambertMaterial({
                color: 0x06b6d4,
                opacity: 0.7,
                transparent: true
            });

            const cityMesh = new THREE.Mesh(cityGeometry, cityMaterial);
            cityMesh.position.set(x, -10, z);
            cityMesh.userData = {
                type: 'city',
                level: 'local',
                city: location.city,
                state: location.state,
                county: location.county,
                data: location.data
            };

            localObjects.push(cityMesh);

            // Add local government departments
            if (location.data && location.data.city && location.data.city.data) {
                const departments = location.data.city.data.departments || [];
                departments.slice(0, 4).forEach((dept, deptIndex) => {
                    const deptAngle = deptIndex * (Math.PI * 2 / 4);
                    const deptRadius = 2;
                    const deptX = x + Math.cos(deptAngle) * deptRadius;
                    const deptZ = z + Math.sin(deptAngle) * deptRadius;

                    const deptGeometry = new THREE.TetrahedronGeometry(0.5);
                    const deptMaterial = new THREE.MeshLambertMaterial({
                        color: 0x8b5cf6,
                        opacity: 0.6,
                        transparent: true
                    });

                    const deptMesh = new THREE.Mesh(deptGeometry, deptMaterial);
                    deptMesh.position.set(deptX, -8, deptZ);
                    deptMesh.userData = {
                        type: 'department',
                        level: 'local',
                        department: dept.name || 'Department',
                        city: location.city,
                        state: location.state
                    };

                    localObjects.push(deptMesh);
                });
            }
        });

        return localObjects;
    }

    createHierarchyConnections() {
        const connectionObjects = [];

        // Create connections between federal and state levels
        const stateData = this.visualizationData.get('state-data') || [];
        stateData.forEach((state, index) => {
            const statePosition = this.getStatePositionByIndex(index);

            // Connection from federal to state
            const connectionGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, 18, 0), // Federal position
                new THREE.Vector3(statePosition.x, 12, statePosition.z) // State position
            ]);

            const connectionMaterial = new THREE.LineBasicMaterial({
                color: 0x6366f1,
                opacity: 0.3,
                transparent: true
            });

            const connectionLine = new THREE.Line(connectionGeometry, connectionMaterial);
            connectionLine.userData = {
                type: 'connection',
                from: 'federal',
                to: 'state',
                state: state.state
            };

            connectionObjects.push(connectionLine);
        });

        return connectionObjects;
    }

    // Render State Legislatures
    renderStateLegislatures(scene, camera, renderer) {
        const stateObjects = [];
        this.clearVisualizationLayer('state-legislature');

        const jurisdictions = this.visualizationData.get('state-jurisdictions') || [];
        const stateData = this.visualizationData.get('state-data') || [];

        // Create detailed state legislature visualization
        jurisdictions.forEach((jurisdiction, index) => {
            const position = this.calculateStatePosition(jurisdiction.abbreviation, index);

            // Main legislature building
            const buildingGeometry = new THREE.BoxGeometry(2, 3, 2);
            const buildingMaterial = new THREE.MeshLambertMaterial({
                color: this.getStateColor(jurisdiction.abbreviation),
                opacity: 0.8,
                transparent: true
            });

            const buildingMesh = new THREE.Mesh(buildingGeometry, buildingMaterial);
            buildingMesh.position.set(position.x, 1.5, position.z);
            buildingMesh.userData = {
                type: 'state-legislature',
                jurisdiction: jurisdiction,
                data: stateData.find(s => s.state === jurisdiction.abbreviation)
            };

            stateObjects.push(buildingMesh);

            // Add chambers if bicameral
            if (jurisdiction.chambers && jurisdiction.chambers.length > 1) {
                jurisdiction.chambers.forEach((chamber, chamberIndex) => {
                    const chamberGeometry = new THREE.CylinderGeometry(0.8, 0.8, 1, 8);
                    const chamberMaterial = new THREE.MeshLambertMaterial({
                        color: chamberIndex === 0 ? 0x059669 : 0xdc2626,
                        opacity: 0.7,
                        transparent: true
                    });

                    const chamberMesh = new THREE.Mesh(chamberGeometry, chamberMaterial);
                    chamberMesh.position.set(
                        position.x + (chamberIndex === 0 ? -1.5 : 1.5),
                        4,
                        position.z
                    );
                    chamberMesh.userData = {
                        type: 'chamber',
                        chamber: chamber,
                        state: jurisdiction.abbreviation
                    };

                    stateObjects.push(chamberMesh);
                });
            }

            // Add legislative activity indicators
            const stateInfo = stateData.find(s => s.state === jurisdiction.abbreviation);
            if (stateInfo && (stateInfo.bills.length > 0 || stateInfo.votes.length > 0)) {
                const activitySize = Math.min(stateInfo.bills.length / 10, 2);
                const activityGeometry = new THREE.SphereGeometry(activitySize, 16, 16);
                const activityMaterial = new THREE.MeshLambertMaterial({
                    color: 0xfbbf24,
                    opacity: 0.6,
                    transparent: true
                });

                const activitySphere = new THREE.Mesh(activityGeometry, activityMaterial);
                activitySphere.position.set(position.x, 6, position.z);
                activitySphere.userData = {
                    type: 'legislative-activity',
                    state: jurisdiction.abbreviation,
                    bills: stateInfo.bills.length,
                    votes: stateInfo.votes.length
                };

                stateObjects.push(activitySphere);

                // Animate activity indicator
                this.animateActivityIndicator(activitySphere);
            }
        });

        // Add to scene
        stateObjects.forEach(obj => scene.add(obj));
        this.renderingObjects.set('state-legislature', stateObjects);

        return stateObjects;
    }

    // Render Local Governments
    renderLocalGovernments(scene, camera, renderer) {
        const localObjects = [];
        this.clearVisualizationLayer('local-government');

        const localData = this.visualizationData.get('local-data') || [];

        localData.forEach((location, index) => {
            if (!location.data) return;

            const position = this.calculateLocalPosition(location, index);

            // City hall representation
            const cityHallGeometry = new THREE.ConeGeometry(1, 2, 6);
            const cityHallMaterial = new THREE.MeshLambertMaterial({
                color: 0x06b6d4,
                opacity: 0.8,
                transparent: true
            });

            const cityHallMesh = new THREE.Mesh(cityHallGeometry, cityHallMaterial);
            cityHallMesh.position.set(position.x, 1, position.z);
            cityHallMesh.userData = {
                type: 'city-hall',
                location: location,
                data: location.data
            };

            localObjects.push(cityHallMesh);

            // Add government departments
            if (location.data.city && location.data.city.data && location.data.city.data.departments) {
                const departments = location.data.city.data.departments;
                departments.slice(0, 6).forEach((dept, deptIndex) => {
                    const deptAngle = (deptIndex * Math.PI * 2) / 6;
                    const deptRadius = 3;
                    const deptX = position.x + Math.cos(deptAngle) * deptRadius;
                    const deptZ = position.z + Math.sin(deptAngle) * deptRadius;

                    const deptGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
                    const deptMaterial = new THREE.MeshLambertMaterial({
                        color: this.getDepartmentColor(dept.name || 'Department'),
                        opacity: 0.7,
                        transparent: true
                    });

                    const deptMesh = new THREE.Mesh(deptGeometry, deptMaterial);
                    deptMesh.position.set(deptX, 0.4, deptZ);
                    deptMesh.userData = {
                        type: 'department',
                        department: dept,
                        city: location.city,
                        state: location.state
                    };

                    localObjects.push(deptMesh);

                    // Connection to city hall
                    const connectionGeometry = new THREE.BufferGeometry().setFromPoints([
                        new THREE.Vector3(position.x, 0.5, position.z),
                        new THREE.Vector3(deptX, 0.4, deptZ)
                    ]);

                    const connectionMaterial = new THREE.LineBasicMaterial({
                        color: 0x6366f1,
                        opacity: 0.4,
                        transparent: true
                    });

                    const connectionLine = new THREE.Line(connectionGeometry, connectionMaterial);
                    localObjects.push(connectionLine);
                });
            }

            // Add meeting indicators
            if (location.data.city && location.data.city.data && location.data.city.data.meetings) {
                const meetings = location.data.city.data.meetings;
                if (meetings.length > 0) {
                    const meetingGeometry = new THREE.RingGeometry(1.5, 2, 8);
                    const meetingMaterial = new THREE.MeshLambertMaterial({
                        color: 0xf59e0b,
                        opacity: 0.5,
                        transparent: true,
                        side: THREE.DoubleSide
                    });

                    const meetingRing = new THREE.Mesh(meetingGeometry, meetingMaterial);
                    meetingRing.position.set(position.x, 0.1, position.z);
                    meetingRing.rotation.x = -Math.PI / 2;
                    meetingRing.userData = {
                        type: 'meeting-indicator',
                        meetings: meetings,
                        city: location.city
                    };

                    localObjects.push(meetingRing);

                    // Animate meeting ring
                    this.animateMeetingIndicator(meetingRing);
                }
            }
        });

        // Add to scene
        localObjects.forEach(obj => scene.add(obj));
        this.renderingObjects.set('local-government', localObjects);

        return localObjects;
    }

    // Render Community Contributions
    renderCommunityContributions(scene, camera, renderer) {
        const communityObjects = [];
        this.clearVisualizationLayer('community-contributions');

        const communityData = this.visualizationData.get('community-data') || [];

        communityData.forEach((location, index) => {
            const position = this.calculateCommunityPosition(location.location, index);

            // Community contribution node
            const contributionSize = Math.min(location.totalContributions / 5, 2);
            const nodeGeometry = new THREE.OctahedronGeometry(contributionSize);
            const nodeColor = this.getQualityColor(location.qualityScore);
            const nodeMaterial = new THREE.MeshLambertMaterial({
                color: nodeColor,
                opacity: 0.8,
                transparent: true
            });

            const nodeMesh = new THREE.Mesh(nodeGeometry, nodeMaterial);
            nodeMesh.position.set(position.x, position.y, position.z);
            nodeMesh.userData = {
                type: 'community-node',
                location: location.location,
                contributions: location.contributions,
                totalContributions: location.totalContributions,
                qualityScore: location.qualityScore
            };

            communityObjects.push(nodeMesh);

            // Add contribution particles
            location.contributions.slice(0, 10).forEach((contribution, contribIndex) => {
                const particleAngle = (contribIndex * Math.PI * 2) / 10;
                const particleRadius = contributionSize + 1;
                const particleX = position.x + Math.cos(particleAngle) * particleRadius;
                const particleZ = position.z + Math.sin(particleAngle) * particleRadius;

                const particleGeometry = new THREE.SphereGeometry(0.2, 8, 8);
                const particleMaterial = new THREE.MeshLambertMaterial({
                    color: this.getDataTypeColor(contribution.data.type),
                    opacity: 0.7,
                    transparent: true
                });

                const particleMesh = new THREE.Mesh(particleGeometry, particleMaterial);
                particleMesh.position.set(particleX, position.y, particleZ);
                particleMesh.userData = {
                    type: 'contribution-particle',
                    contribution: contribution,
                    location: location.location
                };

                communityObjects.push(particleMesh);

                // Animate particles orbiting the node
                this.animateContributionParticle(particleMesh, nodeMesh, particleRadius, particleAngle);
            });

            // Quality indicator
            const qualityGeometry = new THREE.RingGeometry(contributionSize + 0.5, contributionSize + 1, 16);
            const qualityMaterial = new THREE.MeshLambertMaterial({
                color: nodeColor,
                opacity: location.qualityScore,
                transparent: true,
                side: THREE.DoubleSide
            });

            const qualityRing = new THREE.Mesh(qualityGeometry, qualityMaterial);
            qualityRing.position.set(position.x, position.y + 0.1, position.z);
            qualityRing.rotation.x = -Math.PI / 2;
            qualityRing.userData = {
                type: 'quality-indicator',
                qualityScore: location.qualityScore,
                location: location.location
            };

            communityObjects.push(qualityRing);
        });

        // Add to scene
        communityObjects.forEach(obj => scene.add(obj));
        this.renderingObjects.set('community-contributions', communityObjects);

        return communityObjects;
    }

    // Render Civic Engagement Flow
    renderCivicEngagement(scene, camera, renderer) {
        const engagementObjects = [];
        this.clearVisualizationLayer('civic-engagement');

        // Create flow visualization between government levels
        const flowPaths = this.calculateEngagementFlows();

        flowPaths.forEach(path => {
            // Create flow particles
            const particleCount = path.intensity * 10;
            const pathGeometry = new THREE.BufferGeometry();
            const pathPositions = [];
            const pathColors = [];

            for (let i = 0; i < particleCount; i++) {
                const t = i / particleCount;
                const position = this.interpolateFlowPath(path.from, path.to, t);

                pathPositions.push(position.x, position.y, position.z);

                const color = new THREE.Color().setHSL(
                    path.type === 'input' ? 0.3 : 0.6,
                    0.8,
                    0.7
                );
                pathColors.push(color.r, color.g, color.b);
            }

            pathGeometry.setAttribute('position', new THREE.Float32BufferAttribute(pathPositions, 3));
            pathGeometry.setAttribute('color', new THREE.Float32BufferAttribute(pathColors, 3));

            const pathMaterial = new THREE.PointsMaterial({
                size: 0.5,
                vertexColors: true,
                transparent: true,
                opacity: 0.8
            });

            const pathPoints = new THREE.Points(pathGeometry, pathMaterial);
            pathPoints.userData = {
                type: 'engagement-flow',
                flowPath: path
            };

            engagementObjects.push(pathPoints);

            // Animate flow
            this.animateEngagementFlow(pathPoints, path);
        });

        // Add to scene
        engagementObjects.forEach(obj => scene.add(obj));
        this.renderingObjects.set('civic-engagement', engagementObjects);

        return engagementObjects;
    }

    // Render Geographic Government Map
    renderGeographicGovernment(scene, camera, renderer) {
        const geoObjects = [];
        this.clearVisualizationLayer('geographic-government');

        // Create 3D geographic representation
        const stateData = this.visualizationData.get('state-data') || [];

        stateData.forEach(state => {
            const stateCoords = this.stateLocalData.getStateCoordinates(state.state);
            if (!stateCoords) return;

            // Convert lat/lng to 3D coordinates
            const position = this.latLngTo3D(stateCoords.lat, stateCoords.lng);

            // State outline (simplified)
            const stateGeometry = new THREE.PlaneGeometry(2, 2);
            const stateMaterial = new THREE.MeshLambertMaterial({
                color: this.getStateColor(state.state),
                opacity: 0.7,
                transparent: true,
                side: THREE.DoubleSide
            });

            const stateMesh = new THREE.Mesh(stateGeometry, stateMaterial);
            stateMesh.position.copy(position);
            stateMesh.lookAt(0, 0, 0); // Face center
            stateMesh.userData = {
                type: 'geographic-state',
                state: state.state,
                data: state,
                coordinates: stateCoords
            };

            geoObjects.push(stateMesh);

            // Add capital city indicator
            const capitalGeometry = new THREE.SphereGeometry(0.3, 16, 16);
            const capitalMaterial = new THREE.MeshLambertMaterial({
                color: 0xfbbf24,
                opacity: 0.9,
                transparent: true
            });

            const capitalMesh = new THREE.Mesh(capitalGeometry, capitalMaterial);
            capitalMesh.position.copy(position);
            capitalMesh.position.y += 1; // Slightly above state plane
            capitalMesh.userData = {
                type: 'state-capital',
                state: state.state
            };

            geoObjects.push(capitalMesh);
        });

        // Add local government markers
        const localData = this.visualizationData.get('local-data') || [];
        localData.forEach(location => {
            // Estimate coordinates for major cities
            const cityCoords = this.estimateCityCoordinates(location.city, location.state);
            if (!cityCoords) return;

            const position = this.latLngTo3D(cityCoords.lat, cityCoords.lng);

            const cityGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
            const cityMaterial = new THREE.MeshLambertMaterial({
                color: 0x06b6d4,
                opacity: 0.8,
                transparent: true
            });

            const cityMesh = new THREE.Mesh(cityGeometry, cityMaterial);
            cityMesh.position.copy(position);
            cityMesh.userData = {
                type: 'geographic-city',
                city: location.city,
                state: location.state,
                data: location.data
            };

            geoObjects.push(cityMesh);
        });

        // Add to scene
        geoObjects.forEach(obj => scene.add(obj));
        this.renderingObjects.set('geographic-government', geoObjects);

        return geoObjects;
    }

    // Interaction System
    setupInteractionSystem() {
        // Register click handlers for different object types
        this.interactionHandlers.set('state-legislature', this.handleStateLegislatureClick.bind(this));
        this.interactionHandlers.set('city-hall', this.handleCityHallClick.bind(this));
        this.interactionHandlers.set('community-node', this.handleCommunityNodeClick.bind(this));
        this.interactionHandlers.set('department', this.handleDepartmentClick.bind(this));

        // Setup raycasting for object selection
        if (this.union && this.union.onObjectClick) {
            this.union.onObjectClick(this.handleObjectClick.bind(this));
        }
    }

    handleObjectClick(intersectedObject) {
        if (!intersectedObject || !intersectedObject.userData) return;

        const objectType = intersectedObject.userData.type;
        const handler = this.interactionHandlers.get(objectType);

        if (handler) {
            handler(intersectedObject);
        } else {
            this.handleGenericClick(intersectedObject);
        }
    }

    handleStateLegislatureClick(object) {
        const stateData = object.userData.data;
        if (!stateData) return;

        const infoPanel = {
            title: `${stateData.state} State Legislature`,
            content: [
                `Legislators: ${stateData.legislators.length}`,
                `Active Bills: ${stateData.bills.length}`,
                `Recent Votes: ${stateData.votes.length}`,
                `Chambers: ${object.userData.jurisdiction?.chambers?.length || 'N/A'}`
            ],
            actions: [
                { label: 'View Legislators', action: () => this.showStateLegislators(stateData.state) },
                { label: 'View Bills', action: () => this.showStateBills(stateData.state) },
                { label: 'View Votes', action: () => this.showStateVotes(stateData.state) }
            ]
        };

        this.showInfoPanel(infoPanel);
    }

    handleCityHallClick(object) {
        const location = object.userData.location;
        const data = object.userData.data;

        const infoPanel = {
            title: `${location.city}, ${location.state}`,
            content: [
                `County: ${location.county}`,
                `Officials: ${data.city?.data?.officials?.length || 'N/A'}`,
                `Departments: ${data.city?.data?.departments?.length || 'N/A'}`,
                `Services: ${data.city?.data?.services?.length || 'N/A'}`,
                `Meetings: ${data.city?.data?.meetings?.length || 'N/A'}`
            ],
            actions: [
                { label: 'View Officials', action: () => this.showCityOfficials(location) },
                { label: 'View Departments', action: () => this.showCityDepartments(location) },
                { label: 'View Services', action: () => this.showCityServices(location) }
            ]
        };

        this.showInfoPanel(infoPanel);
    }

    handleCommunityNodeClick(object) {
        const nodeData = object.userData;

        const infoPanel = {
            title: `Community Data: ${nodeData.location}`,
            content: [
                `Total Contributions: ${nodeData.totalContributions}`,
                `Verified Contributions: ${nodeData.contributions.length}`,
                `Quality Score: ${Math.round(nodeData.qualityScore * 100)}%`,
                `Data Types: ${this.getContributionTypes(nodeData.contributions).join(', ')}`
            ],
            actions: [
                { label: 'View Contributions', action: () => this.showCommunityContributions(nodeData.location) },
                { label: 'Add Data', action: () => this.openContributionForm(nodeData.location) },
                { label: 'Verify Data', action: () => this.openVerificationInterface(nodeData.location) }
            ]
        };

        this.showInfoPanel(infoPanel);
    }

    // Animation System
    animateActivityIndicator(sphere) {
        const originalY = sphere.position.y;

        const animate = () => {
            sphere.position.y = originalY + Math.sin(Date.now() * 0.002) * 0.5;
            sphere.rotation.y += 0.01;

            requestAnimationFrame(animate);
        };

        animate();
    }

    animateMeetingIndicator(ring) {
        const animate = () => {
            ring.rotation.z += 0.005;
            ring.material.opacity = 0.3 + Math.sin(Date.now() * 0.003) * 0.2;

            requestAnimationFrame(animate);
        };

        animate();
    }

    animateContributionParticle(particle, center, radius, baseAngle) {
        const animate = () => {
            const time = Date.now() * 0.001;
            const angle = baseAngle + time * 0.5;

            particle.position.x = center.position.x + Math.cos(angle) * radius;
            particle.position.z = center.position.z + Math.sin(angle) * radius;
            particle.position.y = center.position.y + Math.sin(time * 2) * 0.2;

            requestAnimationFrame(animate);
        };

        animate();
    }

    animateEngagementFlow(points, path) {
        const animate = () => {
            const time = Date.now() * 0.001;
            points.rotation.y = time * 0.1;

            // Pulse effect
            points.material.opacity = 0.5 + Math.sin(time * 3) * 0.3;

            requestAnimationFrame(animate);
        };

        animate();
    }

    // Real-time Updates
    startRealTimeUpdates() {
        // Update state legislature data every hour
        setInterval(async () => {
            await this.updateStateLegislatureData();
        }, 60 * 60 * 1000);

        // Update local government data every 30 minutes
        setInterval(async () => {
            await this.updateLocalGovernmentData();
        }, 30 * 60 * 1000);

        // Update community contributions every 5 minutes
        setInterval(async () => {
            await this.updateCommunityData();
        }, 5 * 60 * 1000);
    }

    async updateStateLegislatureData() {
        try {
            const keyStates = ['CA', 'TX', 'NY', 'FL'];
            const updatePromises = keyStates.map(state =>
                this.stateLocalData.getStateBills(state, { limit: 10 })
            );

            const results = await Promise.allSettled(updatePromises);
            results.forEach((result, index) => {
                if (result.status === 'fulfilled') {
                    console.log(`Updated bills for ${keyStates[index]}: ${result.value.length} bills`);
                }
            });

            // Trigger visualization update
            this.refreshActiveVisualization();
        } catch (error) {
            console.warn('Failed to update state legislature data:', error.message);
        }
    }

    async updateLocalGovernmentData() {
        try {
            // Update meeting schedules for major cities
            const localData = this.visualizationData.get('local-data') || [];
            const updatePromises = localData.slice(0, 3).map(location =>
                this.stateLocalData.scrapeMeetingSchedules(location.city, location.state)
            );

            await Promise.allSettled(updatePromises);
            this.refreshActiveVisualization();
        } catch (error) {
            console.warn('Failed to update local government data:', error.message);
        }
    }

    async updateCommunityData() {
        try {
            const communityData = Array.from(this.stateLocalData.communityData.entries()).map(([location, contributions]) => ({
                location: location,
                contributions: contributions.filter(c => c.verified),
                totalContributions: contributions.length,
                qualityScore: this.calculateLocationQualityScore(contributions)
            }));

            this.visualizationData.set('community-data', communityData);
            this.refreshActiveVisualization();
        } catch (error) {
            console.warn('Failed to update community data:', error.message);
        }
    }

    // Utility Methods
    getStateColor(stateCode) {
        const colors = {
            'CA': 0x1e40af, 'TX': 0xdc2626, 'NY': 0x059669, 'FL': 0xf59e0b,
            'IL': 0x7c3aed, 'PA': 0x06b6d4, 'OH': 0xef4444, 'GA': 0x10b981,
            'NC': 0x8b5cf6, 'MI': 0xf97316
        };
        return colors[stateCode] || 0x6b7280;
    }

    getDepartmentColor(deptName) {
        const name = deptName.toLowerCase();
        if (name.includes('police') || name.includes('safety')) return 0xef4444;
        if (name.includes('fire')) return 0xf97316;
        if (name.includes('health')) return 0x10b981;
        if (name.includes('education') || name.includes('school')) return 0x3b82f6;
        if (name.includes('public') || name.includes('works')) return 0x8b5cf6;
        if (name.includes('finance') || name.includes('budget')) return 0xfbbf24;
        return 0x6b7280;
    }

    getQualityColor(score) {
        if (score >= 0.9) return 0x10b981; // Excellent - Green
        if (score >= 0.7) return 0x3b82f6; // Good - Blue
        if (score >= 0.5) return 0xf59e0b; // Fair - Yellow
        return 0xef4444; // Poor - Red
    }

    getDataTypeColor(dataType) {
        const colors = {
            official: 0x6366f1,
            department: 0x10b981,
            meeting: 0xf59e0b,
            budget: 0xef4444,
            service: 0x8b5cf6,
            election: 0x06b6d4,
            policy: 0xfbbf24,
            contact: 0x059669
        };
        return colors[dataType] || 0x6b7280;
    }

    calculateLocationQualityScore(contributions) {
        if (contributions.length === 0) return 0;

        const totalScore = contributions.reduce((sum, contrib) =>
            sum + (contrib.qualityScore || 0.5), 0);
        return totalScore / contributions.length;
    }

    getContributionTypes(contributions) {
        const types = new Set(contributions.map(c => c.data.type).filter(t => t));
        return Array.from(types);
    }

    calculateStatePosition(stateCode, index) {
        const coords = this.stateLocalData.getStateCoordinates(stateCode);
        if (coords) {
            return {
                x: (coords.lng + 100) * 0.5, // Normalize longitude
                y: 0,
                z: (coords.lat - 40) * 0.5   // Normalize latitude
            };
        }

        // Fallback to circular arrangement
        const angle = (index * Math.PI * 2) / 50;
        const radius = 15;
        return {
            x: Math.cos(angle) * radius,
            y: 0,
            z: Math.sin(angle) * radius
        };
    }

    calculateLocalPosition(location, index) {
        // Position relative to state
        const statePosition = this.calculateStatePosition(location.state, 0);
        const localRadius = 5;
        const angle = (index % 8) * (Math.PI * 2 / 8);

        return {
            x: statePosition.x + Math.cos(angle) * localRadius,
            y: 0,
            z: statePosition.z + Math.sin(angle) * localRadius
        };
    }

    calculateCommunityPosition(locationString, index) {
        // Hash location string to get consistent position
        const hash = this.hashLocationString(locationString);
        const radius = 20;
        const angle = (hash % 360) * (Math.PI / 180);

        return {
            x: Math.cos(angle) * radius,
            y: Math.sin(index * 0.5) * 2, // Vary height slightly
            z: Math.sin(angle) * radius
        };
    }

    hashLocationString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash);
    }

    latLngTo3D(lat, lng) {
        const radius = 20;
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lng + 180) * (Math.PI / 180);

        return new THREE.Vector3(
            radius * Math.sin(phi) * Math.cos(theta),
            radius * Math.cos(phi),
            radius * Math.sin(phi) * Math.sin(theta)
        );
    }

    estimateCityCoordinates(city, state) {
        // Simple city coordinate estimation
        const cityCoords = {
            'Los Angeles': { lat: 34.0522, lng: -118.2437 },
            'New York': { lat: 40.7128, lng: -74.0060 },
            'Chicago': { lat: 41.8781, lng: -87.6298 },
            'Houston': { lat: 29.7604, lng: -95.3698 },
            'Phoenix': { lat: 33.4484, lng: -112.0740 },
            'Philadelphia': { lat: 39.9526, lng: -75.1652 },
            'San Antonio': { lat: 29.4241, lng: -98.4936 },
            'San Diego': { lat: 32.7157, lng: -117.1611 },
            'Dallas': { lat: 32.7767, lng: -96.7970 },
            'Austin': { lat: 30.2672, lng: -97.7431 }
        };

        return cityCoords[city] || null;
    }

    clearVisualizationLayer(layerName) {
        const objects = this.renderingObjects.get(layerName);
        if (objects) {
            objects.forEach(obj => {
                if (obj.parent) {
                    obj.parent.remove(obj);
                }
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                    if (Array.isArray(obj.material)) {
                        obj.material.forEach(material => material.dispose());
                    } else {
                        obj.material.dispose();
                    }
                }
            });
            this.renderingObjects.delete(layerName);
        }
    }

    refreshActiveVisualization() {
        // Refresh the currently active visualization
        if (this.union && this.union.refreshVisualization) {
            this.union.refreshVisualization();
        }
    }

    showInfoPanel(panelData) {
        if (this.union && this.union.showInfoPanel) {
            this.union.showInfoPanel(panelData);
        }
    }

    // Public API methods for external integration
    getVisualizationStatus() {
        return {
            initialized: this.isInitialized,
            dataLoaded: this.visualizationData.size,
            activeObjects: Array.from(this.renderingObjects.entries()).reduce((sum, [key, objects]) => sum + objects.length, 0),
            layers: Object.keys(this.visualizationLayers),
            lastUpdate: new Date().toISOString()
        };
    }

    getGovernmentData(level, location = null) {
        switch (level) {
            case 'state':
                return this.visualizationData.get('state-data');
            case 'local':
                return this.visualizationData.get('local-data');
            case 'community':
                return this.visualizationData.get('community-data');
            default:
                return null;
        }
    }

    // Integration points for external systems
    onDataUpdate(callback) {
        // Register callback for data updates
        this.updateCallbacks = this.updateCallbacks || new Set();
        this.updateCallbacks.add(callback);
    }

    offDataUpdate(callback) {
        if (this.updateCallbacks) {
            this.updateCallbacks.delete(callback);
        }
    }
}

// Initialize when Union loads
window.addEventListener('unionLoaded', function(event) {
    window.unionStateLocal = new UnionStateLocalVisualization(event.detail.union);
});

// Fallback initialization if Union is already loaded
if (window.union) {
    window.unionStateLocal = new UnionStateLocalVisualization(window.union);
}

console.log('Union State & Local Visualization module loaded');
console.log('Use unionStateLocal.getVisualizationStatus() to check system status');