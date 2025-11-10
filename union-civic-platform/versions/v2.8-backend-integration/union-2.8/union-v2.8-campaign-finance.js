/* ===================================================================
   UNION V2.8 - CAMPAIGN FINANCE VISUALIZATION JAVASCRIPT
   Interactive functionality for AI-powered campaign finance data
   =================================================================== */

class CampaignFinanceVisualization {
    constructor() {
        this.currentTooltip = null;
        this.activeModal = null;
        this.animationObserver = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupIntersectionObserver();
        this.setupTooltips();
        this.setupAccessibility();
        this.animateOnLoad();
    }

    /* ===================================================================
       EVENT LISTENERS
       =================================================================== */

    setupEventListeners() {
        // View toggle functionality
        document.querySelectorAll('.view-toggle').forEach(toggle => {
            toggle.addEventListener('click', (e) => this.toggleView(e));
        });

        // Timeline period selection
        document.querySelectorAll('.timeline-period').forEach(period => {
            period.addEventListener('click', (e) => this.changePeriod(e));
        });

        // Peer comparison selection
        const peerSelect = document.getElementById('peer-selection');
        if (peerSelect) {
            peerSelect.addEventListener('change', (e) => this.updateComparison(e));
        }

        // Donut segment interactions
        document.querySelectorAll('.donut-segment').forEach(segment => {
            segment.addEventListener('mouseenter', (e) => this.highlightSegment(e));
            segment.addEventListener('mouseleave', (e) => this.unhighlightSegment(e));
            segment.addEventListener('click', (e) => this.selectSegment(e));
        });

        // Legend interactions
        document.querySelectorAll('.legend-item').forEach(item => {
            item.addEventListener('mouseenter', (e) => this.highlightLegend(e));
            item.addEventListener('mouseleave', (e) => this.unhighlightLegend(e));
            item.addEventListener('click', (e) => this.selectLegend(e));
        });

        // Timeline bar interactions
        document.querySelectorAll('.timeline-month').forEach(month => {
            month.addEventListener('click', (e) => this.showMonthDetails(e));
        });

        // Help triggers
        document.querySelectorAll('.help-trigger').forEach(trigger => {
            trigger.addEventListener('click', (e) => this.showHelp(e));
        });

        // Tooltip triggers
        document.querySelectorAll('.tooltip-trigger').forEach(trigger => {
            trigger.addEventListener('mouseenter', (e) => this.showTooltip(e));
            trigger.addEventListener('mouseleave', (e) => this.hideTooltip(e));
            trigger.addEventListener('focus', (e) => this.showTooltip(e));
            trigger.addEventListener('blur', (e) => this.hideTooltip(e));
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));

        // Close modals on background click
        document.addEventListener('click', (e) => this.handleBackgroundClick(e));
    }

    /* ===================================================================
       PROGRESSIVE DISCLOSURE
       =================================================================== */

    expandFinanceDetails() {
        const detailsSection = document.getElementById('detailed-analysis');
        if (detailsSection) {
            detailsSection.style.display = 'block';
            detailsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

            // Animate the bars and charts
            setTimeout(() => {
                this.animateCharts();
            }, 300);

            // Update button text
            const expandButton = document.querySelector('[onclick="expandFinanceDetails()"]');
            if (expandButton) {
                expandButton.textContent = 'Hide Detailed Analysis';
                expandButton.setAttribute('onclick', 'collapseFinanceDetails()');
            }

            // Announce to screen readers
            this.announceToScreenReader('Detailed financial analysis expanded');
        }
    }

    collapseFinanceDetails() {
        const detailsSection = document.getElementById('detailed-analysis');
        if (detailsSection) {
            detailsSection.style.display = 'none';

            // Update button text
            const expandButton = document.querySelector('[onclick="collapseFinanceDetails()"]');
            if (expandButton) {
                expandButton.textContent = 'View Detailed Analysis';
                expandButton.setAttribute('onclick', 'expandFinanceDetails()');
            }

            // Announce to screen readers
            this.announceToScreenReader('Detailed financial analysis collapsed');
        }
    }

    /* ===================================================================
       VISUALIZATION INTERACTIONS
       =================================================================== */

    toggleView(event) {
        const viewType = event.target.dataset.view;
        const container = event.target.closest('.visualization-container');

        // Update active toggle
        container.querySelectorAll('.view-toggle').forEach(toggle => {
            toggle.classList.remove('active');
        });
        event.target.classList.add('active');

        // Show/hide views
        const donutView = container.querySelector('#donut-view');
        const barView = container.querySelector('#bar-view');

        if (viewType === 'donut') {
            donutView.style.display = 'grid';
            barView.style.display = 'none';
            this.announceToScreenReader('Switched to donut chart view');
        } else {
            donutView.style.display = 'none';
            barView.style.display = 'block';
            this.announceToScreenReader('Switched to bar chart view');
        }

        // Re-animate the newly visible chart
        setTimeout(() => {
            this.animateCharts();
        }, 100);
    }

    changePeriod(event) {
        const period = event.target.dataset.period;

        // Update active period
        document.querySelectorAll('.timeline-period').forEach(p => {
            p.classList.remove('active');
        });
        event.target.classList.add('active');

        // Update chart data (simulate data loading)
        this.updateTimelineData(period);
        this.announceToScreenReader(`Timeline updated to show ${period} data`);
    }

    updateTimelineData(period) {
        // Simulate different data for different periods
        const timelineMonths = document.querySelectorAll('.timeline-month');
        const datasets = {
            '2024': [45, 62, 38, 75, 55, 88, 42, 67, 100],
            '2023': [35, 52, 28, 65, 45, 78, 32, 57, 90],
            'all': [40, 57, 33, 70, 50, 83, 37, 62, 95]
        };

        const amounts = {
            '2024': ['$145K', '$198K', '$122K', '$241K', '$176K', '$282K', '$134K', '$215K', '$320K'],
            '2023': ['$112K', '$167K', '$98K', '$210K', '$145K', '$251K', '$103K', '$184K', '$289K'],
            'all': ['$128K', '$182K', '$110K', '$225K', '$160K', '$266K', '$118K', '$199K', '$304K']
        };

        timelineMonths.forEach((month, index) => {
            if (index < datasets[period].length) {
                const bar = month.querySelector('.month-bar');
                if (bar) {
                    bar.style.height = datasets[period][index] + '%';
                    bar.setAttribute('data-amount', amounts[period][index]);
                }
            }
        });
    }

    updateComparison(event) {
        const comparisonType = event.target.value;

        // Simulate updating comparison data
        this.announceToScreenReader(`Comparison updated to ${comparisonType}`);

        // In a real implementation, this would fetch new data
        // and update the comparison bars
    }

    /* ===================================================================
       CHART INTERACTIONS
       =================================================================== */

    highlightSegment(event) {
        const segment = event.target;
        const industry = segment.dataset.industry;

        // Highlight corresponding legend item
        const legendItem = document.querySelector(`[data-industry="${industry}"]`);
        if (legendItem) {
            legendItem.classList.add('highlighted');
        }

        // Show hover information
        this.showSegmentInfo(segment);
    }

    unhighlightSegment(event) {
        const segment = event.target;
        const industry = segment.dataset.industry;

        // Remove highlight from legend
        const legendItem = document.querySelector(`[data-industry="${industry}"]`);
        if (legendItem) {
            legendItem.classList.remove('highlighted');
        }

        // Hide hover information
        this.hideSegmentInfo();
    }

    selectSegment(event) {
        const segment = event.target;
        const industry = segment.dataset.industry;
        const amount = segment.dataset.amount;
        const percentage = segment.dataset.percentage;

        // Show detailed industry breakdown
        this.showIndustryDetails(industry, amount, percentage);
    }

    highlightLegend(event) {
        const legendItem = event.target.closest('.legend-item');
        const industry = legendItem.dataset.industry;

        // Highlight corresponding donut segment
        const segment = document.querySelector(`.donut-segment[data-industry="${industry}"]`);
        if (segment) {
            segment.style.strokeWidth = '45';
        }
    }

    unhighlightLegend(event) {
        const legendItem = event.target.closest('.legend-item');
        const industry = legendItem.dataset.industry;

        // Remove highlight from donut segment
        const segment = document.querySelector(`.donut-segment[data-industry="${industry}"]`);
        if (segment) {
            segment.style.strokeWidth = '40';
        }
    }

    selectLegend(event) {
        const legendItem = event.target.closest('.legend-item');
        const industry = legendItem.dataset.industry;

        // Same as segment selection
        const segment = document.querySelector(`.donut-segment[data-industry="${industry}"]`);
        if (segment) {
            this.selectSegment({ target: segment });
        }
    }

    showSegmentInfo(segment) {
        const industry = segment.dataset.industry;
        const amount = segment.dataset.amount;
        const percentage = segment.dataset.percentage;

        // Update center display
        const centerAmount = document.querySelector('.center-amount');
        const centerLabel = document.querySelector('.center-label');

        if (centerAmount && centerLabel) {
            centerAmount.textContent = amount;
            centerLabel.textContent = industry;
        }
    }

    hideSegmentInfo() {
        // Reset center display
        const centerAmount = document.querySelector('.center-amount');
        const centerLabel = document.querySelector('.center-label');

        if (centerAmount && centerLabel) {
            centerAmount.textContent = '$3.2M';
            centerLabel.textContent = 'Total Raised';
        }
    }

    showIndustryDetails(industry, amount, percentage) {
        // Create detailed industry modal
        this.showModal('Industry Details', `
            <div class="industry-detail-content">
                <h3>${industry} Contributions</h3>
                <div class="detail-stats">
                    <div class="stat-item">
                        <span class="stat-value">${amount}</span>
                        <span class="stat-label">Total Amount</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-value">${percentage}</span>
                        <span class="stat-label">Of Total</span>
                    </div>
                </div>
                <p>This represents ${percentage} of Senator Smith's total campaign contributions,
                indicating ${this.getIndustryInsight(industry)}.</p>
                <div class="related-votes">
                    <h4>Related Voting Record</h4>
                    <p>Based on AI analysis of voting patterns...</p>
                </div>
            </div>
        `);
    }

    getIndustryInsight(industry) {
        const insights = {
            'Technology': 'strong support from the tech sector, often correlating with pro-innovation and digital rights positions',
            'Healthcare': 'significant healthcare industry backing, typically associated with healthcare policy influence',
            'Finance': 'financial sector support, often linked to economic and regulatory policy positions',
            'Energy': 'energy industry contributions, potentially influencing environmental and energy policy stances',
            'Other': 'diverse support from various smaller industry sectors'
        };
        return insights[industry] || 'support from this industry sector';
    }

    showMonthDetails(event) {
        const month = event.target.closest('.timeline-month');
        const monthName = month.dataset.month;
        const amount = month.querySelector('.month-bar').dataset.amount;

        this.showModal(`${monthName} 2024 Contributions`, `
            <div class="month-detail-content">
                <h3>Fundraising Activity</h3>
                <div class="detail-stats">
                    <div class="stat-item">
                        <span class="stat-value">${amount}</span>
                        <span class="stat-label">Total Raised</span>
                    </div>
                </div>
                <div class="monthly-breakdown">
                    <h4>Top Contributors This Month</h4>
                    <ul>
                        <li>Tech Industry PACs - 35%</li>
                        <li>Individual Donors - 28%</li>
                        <li>Healthcare Organizations - 20%</li>
                        <li>Other Sources - 17%</li>
                    </ul>
                </div>
                <p><strong>Notable Events:</strong> Major fundraising activity coincided with technology policy announcements.</p>
            </div>
        `);
    }

    /* ===================================================================
       TOOLTIP SYSTEM
       =================================================================== */

    setupTooltips() {
        // Create tooltip container if it doesn't exist
        if (!document.getElementById('tooltip-container')) {
            const container = document.createElement('div');
            container.id = 'tooltip-container';
            container.className = 'tooltip-container';
            document.body.appendChild(container);
        }
    }

    showTooltip(event) {
        const trigger = event.target;
        const tooltipId = trigger.dataset.tooltip;

        if (tooltipId) {
            const tooltipElement = document.getElementById(`tooltip-${tooltipId}`);
            if (tooltipElement) {
                this.positionTooltip(tooltipElement, trigger);
                tooltipElement.classList.add('active');
                this.currentTooltip = tooltipElement;

                // Announce to screen readers
                const content = tooltipElement.querySelector('.tooltip-content p');
                if (content) {
                    this.announceToScreenReader(content.textContent);
                }
            }
        }
    }

    hideTooltip(event) {
        if (this.currentTooltip) {
            this.currentTooltip.classList.remove('active');
            this.currentTooltip = null;
        }
    }

    positionTooltip(tooltip, trigger) {
        const triggerRect = trigger.getBoundingClientRect();
        const tooltipRect = tooltip.getBoundingClientRect();

        // Position above the trigger by default
        let top = triggerRect.top - tooltipRect.height - 10;
        let left = triggerRect.left + (triggerRect.width / 2) - (tooltipRect.width / 2);

        // Adjust if tooltip would go off screen
        if (top < 0) {
            top = triggerRect.bottom + 10;
        }

        if (left < 0) {
            left = 10;
        } else if (left + tooltipRect.width > window.innerWidth) {
            left = window.innerWidth - tooltipRect.width - 10;
        }

        tooltip.style.position = 'fixed';
        tooltip.style.top = top + 'px';
        tooltip.style.left = left + 'px';
    }

    /* ===================================================================
       HELP SYSTEM
       =================================================================== */

    showHelp(event) {
        const helpType = event.target.getAttribute('onclick')?.match(/showHelp\('(.+?)'\)/)?.[1] ||
                        event.target.closest('[onclick*="showHelp"]')?.getAttribute('onclick')?.match(/showHelp\('(.+?)'\)/)?.[1];

        if (helpType) {
            this.displayHelpModal(helpType);
        }
    }

    displayHelpModal(helpType) {
        const helpContent = this.getHelpContent(helpType);
        const modal = document.getElementById('help-modal');
        const title = document.getElementById('help-title');
        const body = document.getElementById('help-body');

        if (modal && title && body) {
            title.textContent = helpContent.title;
            body.innerHTML = helpContent.content;
            modal.classList.add('active');
            this.activeModal = modal;

            // Focus management
            const closeButton = modal.querySelector('.close-help');
            if (closeButton) {
                closeButton.focus();
            }
        }
    }

    getHelpContent(helpType) {
        const helpData = {
            'industry-breakdown': {
                title: 'Industry Contribution Breakdown',
                content: `
                    <h4>Understanding Campaign Finance by Industry</h4>
                    <p>This visualization shows how much money each industry sector has contributed to the representative's campaigns.</p>

                    <h5>Why This Matters</h5>
                    <ul>
                        <li>Industry contributions can indicate potential policy influences</li>
                        <li>Large contributions from specific sectors may correlate with voting patterns</li>
                        <li>Transparency helps voters understand potential conflicts of interest</li>
                    </ul>

                    <h5>How to Read This Chart</h5>
                    <ul>
                        <li><strong>Donut Chart:</strong> Larger segments represent higher contribution amounts</li>
                        <li><strong>Bar Chart:</strong> Longer bars show industries with more contributions</li>
                        <li><strong>Percentages:</strong> Show proportion of total campaign funding</li>
                    </ul>

                    <h5>Data Sources</h5>
                    <p>Information compiled from Federal Election Commission filings, analyzed by Union's AI systems for accuracy and completeness.</p>
                `
            },
            'ai-confidence': {
                title: 'AI Analysis Confidence Levels',
                content: `
                    <h4>Understanding Our AI Confidence Metrics</h4>
                    <p>Union's AI systems provide confidence levels to help you understand how reliable each analysis is.</p>

                    <h5>Confidence Factors</h5>
                    <ul>
                        <li><strong>Data Completeness:</strong> How much of the available data we have access to</li>
                        <li><strong>Industry Classification:</strong> How accurately we can categorize contributions</li>
                        <li><strong>Voting Prediction:</strong> Statistical confidence in behavioral predictions</li>
                    </ul>

                    <h5>Confidence Levels</h5>
                    <ul>
                        <li><strong>90%+:</strong> High confidence - very reliable data</li>
                        <li><strong>70-89%:</strong> Medium confidence - generally reliable</li>
                        <li><strong>50-69%:</strong> Lower confidence - use with caution</li>
                        <li><strong>Below 50%:</strong> Limited data - preliminary analysis only</li>
                    </ul>

                    <p><strong>Transparency:</strong> We always show our confidence levels so you can make informed decisions about the data.</p>
                `
            },
            'voting-prediction': {
                title: 'Voting Prediction Analysis',
                content: `
                    <h4>How We Predict Voting Behavior</h4>
                    <p>Our AI analyzes historical patterns between campaign contributions and voting records to predict likely policy positions.</p>

                    <h5>Our Methodology</h5>
                    <ul>
                        <li>Analyze contributions from similar representatives</li>
                        <li>Compare voting records on key policy areas</li>
                        <li>Identify statistical correlations between funding and votes</li>
                        <li>Account for party affiliation, district characteristics, and other factors</li>
                    </ul>

                    <h5>Policy Categories</h5>
                    <ul>
                        <li><strong>Economic Policy:</strong> Business regulation, taxation, trade</li>
                        <li><strong>Environmental Policy:</strong> Climate action, energy policy, conservation</li>
                        <li><strong>Social Issues:</strong> Civil rights, healthcare, education</li>
                    </ul>

                    <h5>Important Limitations</h5>
                    <p>Predictions are based on statistical patterns, not certainties. Representatives may vote differently than predicted due to:</p>
                    <ul>
                        <li>Personal convictions and constituent needs</li>
                        <li>New information or changing circumstances</li>
                        <li>Coalition building and compromise</li>
                    </ul>
                `
            }
        };

        return helpData[helpType] || {
            title: 'Information',
            content: '<p>Help information for this topic is being developed.</p>'
        };
    }

    closeHelp() {
        if (this.activeModal) {
            this.activeModal.classList.remove('active');
            this.activeModal = null;
        }
    }

    /* ===================================================================
       ANIMATIONS
       =================================================================== */

    setupIntersectionObserver() {
        const options = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        this.animationObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.animateElement(entry.target);
                }
            });
        }, options);

        // Observe all chart elements
        document.querySelectorAll('.visualization-container').forEach(el => {
            this.animationObserver.observe(el);
        });
    }

    animateElement(element) {
        // Animate bars
        const bars = element.querySelectorAll('.bar-fill, .confidence-fill, .meter-fill, .comparison-fill');
        bars.forEach((bar, index) => {
            setTimeout(() => {
                bar.style.transition = 'width 1.2s ease-out';
                const targetWidth = bar.style.width || bar.dataset.width || '100%';
                bar.style.width = '0%';
                setTimeout(() => {
                    bar.style.width = targetWidth;
                }, 50);
            }, index * 200);
        });

        // Animate donut segments
        const segments = element.querySelectorAll('.donut-segment');
        segments.forEach((segment, index) => {
            setTimeout(() => {
                segment.style.transition = 'stroke-dasharray 1.5s ease-out';
                const dashArray = segment.getAttribute('stroke-dasharray');
                segment.setAttribute('stroke-dasharray', '0 628');
                setTimeout(() => {
                    segment.setAttribute('stroke-dasharray', dashArray);
                }, 50);
            }, index * 300);
        });

        // Animate timeline bars
        const timelineBars = element.querySelectorAll('.month-bar');
        timelineBars.forEach((bar, index) => {
            setTimeout(() => {
                bar.style.transition = 'height 1s ease-out';
                const targetHeight = bar.style.height || '50%';
                bar.style.height = '0%';
                setTimeout(() => {
                    bar.style.height = targetHeight;
                }, 50);
            }, index * 100);
        });
    }

    animateOnLoad() {
        // Initial animations for visible elements
        setTimeout(() => {
            this.animateCharts();
        }, 500);
    }

    animateCharts() {
        const visibleCharts = document.querySelectorAll('.visualization-container');
        visibleCharts.forEach(chart => {
            if (this.isElementVisible(chart)) {
                this.animateElement(chart);
            }
        });
    }

    isElementVisible(element) {
        const rect = element.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0;
    }

    /* ===================================================================
       ACCESSIBILITY
       =================================================================== */

    setupAccessibility() {
        // Add ARIA labels to chart elements
        this.addAriaLabels();

        // Make charts keyboard navigable
        this.makeChartsKeyboardAccessible();
    }

    addAriaLabels() {
        // Add labels to donut segments
        document.querySelectorAll('.donut-segment').forEach(segment => {
            const industry = segment.dataset.industry;
            const percentage = segment.dataset.percentage;
            const amount = segment.dataset.amount;
            segment.setAttribute('aria-label', `${industry}: ${percentage} of total contributions, ${amount}`);
            segment.setAttribute('role', 'button');
            segment.setAttribute('tabindex', '0');
        });

        // Add labels to bars
        document.querySelectorAll('.bar-item').forEach(bar => {
            const industry = bar.querySelector('.industry-name')?.textContent;
            const amount = bar.querySelector('.bar-amount')?.textContent;
            const percentage = bar.querySelector('.bar-percentage')?.textContent;
            bar.setAttribute('aria-label', `${industry}: ${amount}, ${percentage} of total`);
            bar.setAttribute('role', 'button');
            bar.setAttribute('tabindex', '0');
        });

        // Add labels to timeline months
        document.querySelectorAll('.timeline-month').forEach(month => {
            const monthName = month.dataset.month;
            const amount = month.querySelector('.month-bar')?.dataset.amount;
            month.setAttribute('aria-label', `${monthName}: ${amount} raised`);
            month.setAttribute('role', 'button');
            month.setAttribute('tabindex', '0');
        });
    }

    makeChartsKeyboardAccessible() {
        // Add keyboard handlers for chart elements
        document.querySelectorAll('[role="button"]').forEach(element => {
            element.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    element.click();
                }
            });
        });
    }

    handleKeyboard(event) {
        // ESC to close modals
        if (event.key === 'Escape') {
            if (this.activeModal) {
                this.closeHelp();
            }
            if (this.currentTooltip) {
                this.hideTooltip(event);
            }
        }

        // Arrow key navigation for chart elements
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
            this.handleArrowNavigation(event);
        }
    }

    handleArrowNavigation(event) {
        const focusedElement = document.activeElement;
        const chartContainer = focusedElement.closest('.visualization-container');

        if (chartContainer) {
            const navigableElements = chartContainer.querySelectorAll('[role="button"]');
            const currentIndex = Array.from(navigableElements).indexOf(focusedElement);

            if (currentIndex !== -1) {
                let nextIndex;

                if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                    nextIndex = (currentIndex + 1) % navigableElements.length;
                } else {
                    nextIndex = (currentIndex - 1 + navigableElements.length) % navigableElements.length;
                }

                navigableElements[nextIndex].focus();
                event.preventDefault();
            }
        }
    }

    handleBackgroundClick(event) {
        // Close modal if clicking background
        if (event.target.classList.contains('help-modal')) {
            this.closeHelp();
        }
    }

    announceToScreenReader(message) {
        // Create or update screen reader announcement element
        let announcer = document.getElementById('sr-announcer');
        if (!announcer) {
            announcer = document.createElement('div');
            announcer.id = 'sr-announcer';
            announcer.className = 'sr-only';
            announcer.setAttribute('aria-live', 'polite');
            announcer.setAttribute('aria-atomic', 'true');
            document.body.appendChild(announcer);
        }

        // Clear and set new message
        announcer.textContent = '';
        setTimeout(() => {
            announcer.textContent = message;
        }, 100);
    }

    /* ===================================================================
       UTILITY METHODS
       =================================================================== */

    showModal(title, content) {
        // Use existing help modal infrastructure
        const modal = document.getElementById('help-modal');
        const titleElement = document.getElementById('help-title');
        const bodyElement = document.getElementById('help-body');

        if (modal && titleElement && bodyElement) {
            titleElement.textContent = title;
            bodyElement.innerHTML = content;
            modal.classList.add('active');
            this.activeModal = modal;

            // Focus management
            const closeButton = modal.querySelector('.close-help');
            if (closeButton) {
                closeButton.focus();
            }
        }
    }

    // Export for global access
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    formatPercentage(value) {
        return new Intl.NumberFormat('en-US', {
            style: 'percent',
            minimumFractionDigits: 0,
            maximumFractionDigits: 1
        }).format(value / 100);
    }
}

/* ===================================================================
   GLOBAL FUNCTIONS FOR INLINE EVENT HANDLERS
   =================================================================== */

let campaignFinanceViz;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    campaignFinanceViz = new CampaignFinanceVisualization();
});

// Global functions for inline handlers
function expandFinanceDetails() {
    if (campaignFinanceViz) {
        campaignFinanceViz.expandFinanceDetails();
    }
}

function collapseFinanceDetails() {
    if (campaignFinanceViz) {
        campaignFinanceViz.collapseFinanceDetails();
    }
}

function showComparison() {
    if (campaignFinanceViz) {
        campaignFinanceViz.announceToScreenReader('Comparison view activated');
        // Scroll to comparison section
        const comparisonSection = document.querySelector('.comparison-container');
        if (comparisonSection) {
            comparisonSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
}

function showHelp(helpType) {
    if (campaignFinanceViz) {
        campaignFinanceViz.displayHelpModal(helpType);
    }
}

function closeHelp() {
    if (campaignFinanceViz) {
        campaignFinanceViz.closeHelp();
    }
}

/* ===================================================================
   PERFORMANCE OPTIMIZATION
   =================================================================== */

// Debounce resize events
let resizeTimeout;
window.addEventListener('resize', function() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        if (campaignFinanceViz) {
            // Recalculate positions if needed
            campaignFinanceViz.hideTooltip({});
        }
    }, 250);
});

// Optimize scroll events
let scrollTimeout;
window.addEventListener('scroll', function() {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
        if (campaignFinanceViz && campaignFinanceViz.currentTooltip) {
            campaignFinanceViz.hideTooltip({});
        }
    }, 100);
});

/* ===================================================================
   END CAMPAIGN FINANCE VISUALIZATION JAVASCRIPT
   Comprehensive interaction layer that makes complex campaign finance
   data accessible and engaging for all users.
   =================================================================== */