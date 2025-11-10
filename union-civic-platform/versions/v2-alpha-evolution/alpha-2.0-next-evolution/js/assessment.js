// Assessment Module - Handles values selection interface
export class Assessment {
    constructor() {
        this.selectedValues = new Set();
        this.selectedRefinements = new Map(); // valueId -> refinementId
        this.valuesData = null;
        this.agreementCallback = null;
        
        this.initializeElements();
        this.loadValuesData();
    }

    initializeElements() {
        this.valuesContainer = document.getElementById('valuesContainer');
        this.refinementsContainer = document.getElementById('refinementsContainer');
        this.selectionCount = document.getElementById('selectionCount');
        this.continueBtn = document.getElementById('continueBtn');
        this.agreementPercentage = document.getElementById('agreementPercentage');
        this.agreementRadius = document.getElementById('agreementRadius');
    }

    async loadValuesData() {
        try {
            const response = await fetch('data/values.json');
            this.valuesData = await response.json();
            this.renderValueCards();
        } catch (error) {
            console.error('Failed to load values data:', error);
            this.renderFallbackValues();
        }
    }

    renderValueCards() {
        if (!this.valuesData || !this.valuesData.baseValues) return;

        this.valuesContainer.innerHTML = '';

        this.valuesData.baseValues.forEach(value => {
            const card = this.createValueCard(value);
            this.valuesContainer.appendChild(card);
        });
    }

    createValueCard(value) {
        const card = document.createElement('div');
        card.className = 'value-card';
        card.dataset.valueId = value.id;
        
        const agreementPercent = Math.round(value.baseAgreement * 100);
        
        card.innerHTML = `
            <div class="value-agreement">${agreementPercent}%</div>
            <span class="value-icon">${value.icon}</span>
            <h3 class="value-title">${value.label}</h3>
            <p class="value-description">${value.description}</p>
        `;

        card.addEventListener('click', () => this.toggleValue(value.id, card));
        
        return card;
    }

    toggleValue(valueId, cardElement) {
        if (this.selectedValues.has(valueId)) {
            // Deselect value
            this.selectedValues.delete(valueId);
            this.selectedRefinements.delete(valueId);
            cardElement.classList.remove('selected');
        } else {
            // Select value
            this.selectedValues.add(valueId);
            cardElement.classList.add('selected');
        }

        this.updateUI();
        this.showRefinements();
    }

    showRefinements() {
        if (this.selectedValues.size === 0) {
            this.refinementsContainer.classList.remove('active');
            return;
        }

        const availableRefinements = this.getAvailableRefinements();
        if (availableRefinements.length === 0) {
            this.refinementsContainer.classList.remove('active');
            return;
        }

        this.renderRefinements(availableRefinements);
        this.refinementsContainer.classList.add('active');
    }

    getAvailableRefinements() {
        if (!this.valuesData || !this.valuesData.refinements) return [];

        return this.valuesData.refinements.filter(refinement =>
            refinement.appliesTo.some(valueId => this.selectedValues.has(valueId))
        );
    }

    renderRefinements(refinements) {
        const title = document.createElement('h3');
        title.className = 'refinements-title';
        title.textContent = 'Refine your position:';

        const grid = document.createElement('div');
        grid.className = 'refinements-grid';

        refinements.forEach(refinement => {
            const option = this.createRefinementOption(refinement);
            grid.appendChild(option);
        });

        this.refinementsContainer.innerHTML = '';
        this.refinementsContainer.appendChild(title);
        this.refinementsContainer.appendChild(grid);
    }

    createRefinementOption(refinement) {
        const option = document.createElement('div');
        option.className = 'refinement-option';
        option.dataset.refinementId = refinement.id;

        const impactPercent = Math.abs(Math.round(refinement.impact * 100));
        const isSelected = Array.from(this.selectedRefinements.values()).includes(refinement.id);
        
        if (isSelected) {
            option.classList.add('selected');
        }

        option.innerHTML = `
            <div class="refinement-title">${refinement.label}</div>
            <div class="refinement-description">${refinement.description}</div>
            <div class="refinement-impact">-${impactPercent}% agreement</div>
        `;

        option.addEventListener('click', () => this.toggleRefinement(refinement, option));

        return option;
    }

    toggleRefinement(refinement, optionElement) {
        // Find which selected value this refinement applies to
        const applicableValue = refinement.appliesTo.find(valueId => 
            this.selectedValues.has(valueId)
        );

        if (!applicableValue) return;

        if (optionElement.classList.contains('selected')) {
            // Deselect refinement
            this.selectedRefinements.delete(applicableValue);
            optionElement.classList.remove('selected');
        } else {
            // Clear other refinements for this value and select this one
            this.selectedRefinements.set(applicableValue, refinement.id);
            
            // Update UI to show only this refinement as selected
            const allOptions = this.refinementsContainer.querySelectorAll('.refinement-option');
            allOptions.forEach(opt => {
                const refId = opt.dataset.refinementId;
                const ref = this.valuesData.refinements.find(r => r.id === refId);
                if (ref && ref.appliesTo.includes(applicableValue)) {
                    opt.classList.remove('selected');
                }
            });
            optionElement.classList.add('selected');
        }

        this.updateUI();
    }

    updateUI() {
        // Update selection count
        this.selectionCount.textContent = this.selectedValues.size;

        // Update continue button
        this.continueBtn.disabled = this.selectedValues.size < 3;

        // Calculate and update agreement percentage
        this.updateAgreementDisplay();

        // Update agreement radius visualization
        this.updateAgreementRadius();
    }

    updateAgreementDisplay() {
        if (this.selectedValues.size === 0) {
            this.agreementPercentage.textContent = '--';
            return;
        }

        const agreement = this.calculateCurrentAgreement();
        const percentage = Math.round(agreement * 100);
        
        this.agreementPercentage.textContent = `${percentage}%`;
        
        // Animate the number change
        this.agreementPercentage.style.transform = 'scale(1.1)';
        setTimeout(() => {
            this.agreementPercentage.style.transform = 'scale(1)';
        }, 200);

        // Call external callback if provided
        if (this.agreementCallback) {
            this.agreementCallback(agreement);
        }
    }

    calculateCurrentAgreement() {
        if (this.selectedValues.size === 0) return 0;
        if (!this.valuesData) return 0;

        let totalAgreement = 0;

        // Start with base agreement for selected values
        this.selectedValues.forEach(valueId => {
            const value = this.valuesData.baseValues.find(v => v.id === valueId);
            if (value) {
                totalAgreement += value.baseAgreement;
            }
        });

        // Apply refinement impacts
        this.selectedRefinements.forEach((refinementId, valueId) => {
            const refinement = this.valuesData.refinements.find(r => r.id === refinementId);
            if (refinement) {
                totalAgreement += refinement.impact; // impact is negative
            }
        });

        // Average and ensure bounds
        const avgAgreement = totalAgreement / this.selectedValues.size;
        return Math.max(0, Math.min(1, avgAgreement));
    }

    updateAgreementRadius() {
        const agreement = this.calculateCurrentAgreement();
        
        // Remove existing state classes
        this.agreementRadius.classList.remove('high', 'medium', 'low');
        
        // Add appropriate class based on agreement level
        if (agreement > 0.7) {
            this.agreementRadius.classList.add('high');
        } else if (agreement > 0.3) {
            this.agreementRadius.classList.add('medium');
        } else {
            this.agreementRadius.classList.add('low');
        }
    }

    // Public methods for external access
    getSelectedValues() {
        return Array.from(this.selectedValues);
    }

    getSelectedRefinements() {
        return Object.fromEntries(this.selectedRefinements);
    }

    getCurrentAgreement() {
        return this.calculateCurrentAgreement();
    }

    getPosition() {
        if (this.selectedValues.size === 0) return { x: 0, y: 0 };

        let x = 0, y = 0, count = 0;

        // Calculate base position from selected values
        this.selectedValues.forEach(valueId => {
            const value = this.valuesData.baseValues.find(v => v.id === valueId);
            if (value && value.position) {
                x += value.position.x;
                y += value.position.y;
                count++;
            }
        });

        // Apply refinement position shifts
        this.selectedRefinements.forEach((refinementId, valueId) => {
            const refinement = this.valuesData.refinements.find(r => r.id === refinementId);
            if (refinement && refinement.positionShift) {
                x += refinement.positionShift.x;
                y += refinement.positionShift.y;
            }
        });

        if (count === 0) return { x: 0, y: 0 };

        return {
            x: x / count,
            y: y / count
        };
    }

    setAgreementCallback(callback) {
        this.agreementCallback = callback;
    }

    renderFallbackValues() {
        // Fallback values if JSON fails to load
        const fallbackValues = [
            { id: 'justice', label: 'Justice', icon: '⚖️', description: 'Fair treatment for all', baseAgreement: 0.72 },
            { id: 'sustainability', label: 'Sustainability', icon: '🌱', description: 'Environmental responsibility', baseAgreement: 0.68 },
            { id: 'security', label: 'Security', icon: '🛡️', description: 'Safety and protection', baseAgreement: 0.75 },
            { id: 'freedom', label: 'Freedom', icon: '🗽', description: 'Individual liberty', baseAgreement: 0.73 },
            { id: 'equality', label: 'Equality', icon: '🤝', description: 'Equal opportunities', baseAgreement: 0.70 },
            { id: 'community', label: 'Community', icon: '👥', description: 'Social connection', baseAgreement: 0.66 }
        ];

        this.valuesData = { baseValues: fallbackValues, refinements: [] };
        this.renderValueCards();
    }
}