// Calculator Module - Handles agreement calculations and user positioning
export class Calculator {
    constructor() {
        this.simulatedUsers = [];
        this.communities = [];
        this.generateSimulatedData();
    }

    // Calculate agreement between two users based on their value selections
    calculateAgreement(userA, userB) {
        if (!userA.values || !userB.values || 
            userA.values.length === 0 || userB.values.length === 0) {
            return 0;
        }

        // Find common values
        const commonValues = userA.values.filter(value => 
            userB.values.includes(value)
        );

        // Base agreement from common values
        let agreement = commonValues.length / Math.max(userA.values.length, userB.values.length);

        // Adjust for refinements
        const refinementPenalty = this.calculateRefinementPenalty(userA, userB);
        agreement = Math.max(0, agreement - refinementPenalty);

        // Consider position distance
        const positionDistance = this.calculatePositionDistance(userA.position, userB.position);
        const positionPenalty = Math.min(0.3, positionDistance * 0.2);
        agreement = Math.max(0, agreement - positionPenalty);

        return agreement;
    }

    calculateRefinementPenalty(userA, userB) {
        if (!userA.refinements || !userB.refinements) return 0;

        let penalty = 0;
        
        // Check for conflicting refinements on same values
        for (const [valueId, refinementA] of Object.entries(userA.refinements)) {
            if (userB.refinements[valueId] && userB.refinements[valueId] !== refinementA) {
                penalty += 0.2; // Penalty for different refinements on same value
            }
        }

        return Math.min(0.5, penalty); // Cap penalty
    }

    calculatePositionDistance(posA, posB) {
        if (!posA || !posB) return 0;
        
        const dx = posA.x - posB.x;
        const dy = posA.y - posB.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    // Calculate user's position in 2D space based on their values
    calculatePosition(selectedValues, selectedRefinements, valuesData) {
        if (!selectedValues || selectedValues.length === 0) {
            return { x: 0, y: 0 };
        }

        let x = 0, y = 0, count = 0;

        // Base position from selected values
        selectedValues.forEach(valueId => {
            const value = valuesData.baseValues.find(v => v.id === valueId);
            if (value && value.position) {
                x += value.position.x;
                y += value.position.y;
                count++;
            }
        });

        // Apply refinement shifts
        if (selectedRefinements) {
            Object.entries(selectedRefinements).forEach(([valueId, refinementId]) => {
                const refinement = valuesData.refinements.find(r => r.id === refinementId);
                if (refinement && refinement.positionShift) {
                    x += refinement.positionShift.x;
                    y += refinement.positionShift.y;
                }
            });
        }

        if (count === 0) return { x: 0, y: 0 };

        return {
            x: Math.max(-1, Math.min(1, x / count)), // Normalize to [-1, 1]
            y: Math.max(-1, Math.min(1, y / count))
        };
    }

    // Find nearby communities based on user's position and values
    findNearbyCommunities(userValues, userRefinements, userPosition, limit = 5) {
        const user = {
            values: userValues,
            refinements: userRefinements,
            position: userPosition
        };

        // Calculate agreements with all communities
        const communityAgreements = this.communities.map(community => ({
            ...community,
            agreement: this.calculateAgreement(user, {
                values: community.values,
                refinements: community.refinements || {},
                position: community.position
            })
        }));

        // Sort by agreement and return top matches
        return communityAgreements
            .sort((a, b) => b.agreement - a.agreement)
            .slice(0, limit);
    }

    // Determine what actions are available based on agreement levels
    getRecommendedActions(userValues, userRefinements, userPosition) {
        const nearbyCommunities = this.findNearbyCommunities(
            userValues, userRefinements, userPosition, 3
        );

        const actions = [];
        
        if (nearbyCommunities.length > 0) {
            const bestMatch = nearbyCommunities[0];
            
            if (bestMatch.agreement > 0.7) {
                actions.push({
                    type: 'join',
                    target: bestMatch,
                    label: `Join ${bestMatch.name}`,
                    description: `${Math.round(bestMatch.agreement * 100)}% alignment`,
                    primary: true
                });
            } else if (bestMatch.agreement > 0.4) {
                actions.push({
                    type: 'bridge',
                    target: bestMatch,
                    label: `Bridge with ${bestMatch.name}`,
                    description: 'Find common ground for collaboration',
                    primary: false
                });
            }
        }

        // Always offer option to create new community
        const hasHighAgreement = nearbyCommunities.some(c => c.agreement > 0.7);
        if (!hasHighAgreement) {
            actions.push({
                type: 'create',
                label: 'Create New Community',
                description: 'Start a group around your unique value combination',
                primary: nearbyCommunities.length === 0 || nearbyCommunities[0].agreement < 0.3
            });
        }

        return actions;
    }

    // Calculate agreement percentage with broader community
    calculateCommunityAgreement(userValues, userRefinements) {
        if (!userValues || userValues.length === 0) return 0;

        const user = {
            values: userValues,
            refinements: userRefinements || {}
        };

        // Calculate agreement with all simulated users
        let totalAgreement = 0;
        let count = 0;

        this.simulatedUsers.forEach(simulatedUser => {
            const agreement = this.calculateAgreement(user, simulatedUser);
            totalAgreement += agreement;
            count++;
        });

        return count > 0 ? totalAgreement / count : 0;
    }

    // Generate simulated users and communities for testing
    generateSimulatedData() {
        this.generateSimulatedUsers(100);
        this.generateSimulatedCommunities();
    }

    generateSimulatedUsers(count) {
        const valueIds = ['justice', 'sustainability', 'security', 'innovation', 
                         'tradition', 'equality', 'freedom', 'community'];
        
        const refinementOptions = {
            justice: ['restorative', 'punitive'],
            sustainability: ['local', 'global'],
            security: ['preventive', 'responsive'],
            innovation: ['disruptive', 'incremental'],
            tradition: ['cultural', 'institutional'],
            equality: ['outcome', 'opportunity'],
            freedom: ['economic', 'personal'],
            community: ['mutual', 'civic']
        };

        for (let i = 0; i < count; i++) {
            // Randomly select 2-4 values
            const numValues = 2 + Math.floor(Math.random() * 3);
            const selectedValues = this.shuffleArray(valueIds).slice(0, numValues);
            
            // Add refinements for some values
            const refinements = {};
            selectedValues.forEach(valueId => {
                if (Math.random() > 0.4 && refinementOptions[valueId]) {
                    const options = refinementOptions[valueId];
                    refinements[valueId] = options[Math.floor(Math.random() * options.length)];
                }
            });

            // Generate position based on values
            const position = this.generateRandomPosition(selectedValues);

            this.simulatedUsers.push({
                id: `user_${i}`,
                values: selectedValues,
                refinements: refinements,
                position: position
            });
        }
    }

    generateSimulatedCommunities() {
        const communityTemplates = [
            {
                name: 'Environmental Justice Coalition',
                values: ['sustainability', 'justice', 'community'],
                refinements: { justice: 'restorative', sustainability: 'local' },
                members: 45
            },
            {
                name: 'Innovation & Progress Alliance',
                values: ['innovation', 'freedom', 'equality'],
                refinements: { innovation: 'disruptive', freedom: 'economic' },
                members: 32
            },
            {
                name: 'Community Security Network',
                values: ['security', 'community', 'tradition'],
                refinements: { security: 'preventive', tradition: 'civic' },
                members: 28
            },
            {
                name: 'Equal Opportunity Advocates',
                values: ['equality', 'freedom', 'justice'],
                refinements: { equality: 'opportunity', freedom: 'personal' },
                members: 38
            },
            {
                name: 'Sustainable Traditions Society',
                values: ['tradition', 'sustainability', 'community'],
                refinements: { tradition: 'cultural', sustainability: 'local' },
                members: 22
            },
            {
                name: 'Digital Freedom Collective',
                values: ['freedom', 'innovation', 'security'],
                refinements: { freedom: 'personal', innovation: 'incremental' },
                members: 41
            }
        ];

        this.communities = communityTemplates.map((template, index) => ({
            id: `community_${index}`,
            name: template.name,
            values: template.values,
            refinements: template.refinements,
            members: template.members,
            position: this.generateRandomPosition(template.values),
            description: this.generateCommunityDescription(template)
        }));
    }

    generateCommunityDescription(template) {
        const descriptions = {
            'Environmental Justice Coalition': 'Working for environmental protection and social equity in underserved communities.',
            'Innovation & Progress Alliance': 'Promoting technological advancement and economic growth through free market solutions.',
            'Community Security Network': 'Building safer neighborhoods through community engagement and traditional values.',
            'Equal Opportunity Advocates': 'Ensuring fair access to education, employment, and civic participation for all.',
            'Sustainable Traditions Society': 'Preserving cultural heritage while promoting environmental stewardship.',
            'Digital Freedom Collective': 'Protecting privacy rights and digital liberties in the information age.'
        };
        
        return descriptions[template.name] || 'A community of like-minded individuals working toward shared goals.';
    }

    generateRandomPosition(values) {
        // Generate positions that roughly correlate with political dimensions
        // X-axis: individual (-1) to collective (+1) focus
        // Y-axis: progressive (-1) to traditional (+1) approaches
        
        let x = 0, y = 0;
        
        values.forEach(valueId => {
            switch (valueId) {
                case 'freedom':
                case 'innovation':
                    x -= 0.3; // More individual
                    y -= 0.2; // More progressive
                    break;
                case 'community':
                case 'equality':
                    x += 0.3; // More collective
                    y -= 0.1; // Slightly progressive
                    break;
                case 'tradition':
                case 'security':
                    x += 0.1; // Slightly collective
                    y += 0.4; // More traditional
                    break;
                case 'sustainability':
                    x += 0.2; // Collective solutions
                    y -= 0.3; // Progressive approach
                    break;
                case 'justice':
                    x += 0.1; // Collective concern
                    break;
            }
        });
        
        // Add some randomness
        x += (Math.random() - 0.5) * 0.4;
        y += (Math.random() - 0.5) * 0.4;
        
        return {
            x: Math.max(-1, Math.min(1, x / values.length)),
            y: Math.max(-1, Math.min(1, y / values.length))
        };
    }

    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    // Public API methods
    getSimulatedUsers() {
        return this.simulatedUsers;
    }

    getCommunities() {
        return this.communities;
    }
}