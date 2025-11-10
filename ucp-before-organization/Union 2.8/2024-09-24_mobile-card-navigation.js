/**
 * Union v2.8 - Mobile Card Navigation System
 *
 * Enhanced 3-card stack navigation with touch gestures, animations,
 * and accessibility features for federal representatives
 *
 * Built: 2024-09-24
 * Integrates with: 2024-09-24_union-v2.8-federal-integration.html
 */

class MobileCardNavigation {
    constructor(options = {}) {
        this.options = {
            containerSelector: '.representatives-stack',
            cardSelector: '.representative-card',
            enableSwipe: true,
            enableKeyboard: true,
            autoPlay: false,
            autoPlayInterval: 5000,
            animationDuration: 600,
            swipeThreshold: 50,
            ...options
        };

        this.currentIndex = 0;
        this.totalCards = 0;
        this.cards = [];
        this.container = null;
        this.isAnimating = false;
        this.touchStartX = 0;
        this.touchEndX = 0;
        this.autoPlayTimer = null;

        console.log('MobileCardNavigation initialized with options:', this.options);
    }

    /**
     * Initialize the navigation system
     */
    init() {
        this.container = document.querySelector(this.options.containerSelector);
        if (!this.container) {
            console.error('Card navigation container not found:', this.options.containerSelector);
            return;
        }

        this.cards = Array.from(document.querySelectorAll(this.options.cardSelector));
        this.totalCards = this.cards.length;

        if (this.totalCards === 0) {
            console.warn('No cards found for navigation');
            return;
        }

        this.setupEventListeners();
        this.updateCards();

        if (this.options.autoPlay) {
            this.startAutoPlay();
        }

        console.log(`Card navigation initialized with ${this.totalCards} cards`);
    }

    /**
     * Set up all event listeners
     */
    setupEventListeners() {
        // Touch events for mobile swiping
        if (this.options.enableSwipe) {
            this.setupTouchEvents();
        }

        // Keyboard navigation
        if (this.options.enableKeyboard) {
            this.setupKeyboardEvents();
        }

        // Mouse wheel navigation (for desktop)
        this.setupWheelEvents();

        // Window resize handling
        window.addEventListener('resize', this.debounce(() => {
            this.updateCards();
        }, 250));

        // Focus management for accessibility
        this.setupFocusEvents();
    }

    /**
     * Set up touch event handlers for swipe navigation
     */
    setupTouchEvents() {
        // Prevent default touch behaviors that might interfere
        this.container.addEventListener('touchstart', (e) => {
            this.handleTouchStart(e);
        }, { passive: false });

        this.container.addEventListener('touchmove', (e) => {
            this.handleTouchMove(e);
        }, { passive: false });

        this.container.addEventListener('touchend', (e) => {
            this.handleTouchEnd(e);
        }, { passive: false });

        // Mouse events for desktop drag simulation
        this.container.addEventListener('mousedown', (e) => {
            this.handleTouchStart(e);
        });

        this.container.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                this.handleTouchMove(e);
            }
        });

        this.container.addEventListener('mouseup', (e) => {
            this.handleTouchEnd(e);
        });

        this.container.addEventListener('mouseleave', (e) => {
            this.handleTouchEnd(e);
        });
    }

    /**
     * Handle touch/drag start
     */
    handleTouchStart(e) {
        if (this.isAnimating) return;

        const clientX = e.type === 'mousedown' ? e.clientX : e.touches[0].clientX;
        this.touchStartX = clientX;
        this.touchEndX = clientX;
        this.isDragging = true;

        // Stop auto-play when user interacts
        this.stopAutoPlay();

        // Add visual feedback
        this.container.style.cursor = 'grabbing';
        this.container.classList.add('dragging');

        // Prevent text selection during drag
        e.preventDefault();
    }

    /**
     * Handle touch/drag move
     */
    handleTouchMove(e) {
        if (!this.isDragging || this.isAnimating) return;

        const clientX = e.type === 'mousemove' ? e.clientX : e.touches[0].clientX;
        this.touchEndX = clientX;

        const deltaX = this.touchEndX - this.touchStartX;
        const threshold = 10; // Minimum movement to start visual feedback

        if (Math.abs(deltaX) > threshold) {
            this.updateCardsWithDrag(deltaX);
            e.preventDefault(); // Prevent scrolling while dragging
        }
    }

    /**
     * Handle touch/drag end
     */
    handleTouchEnd(e) {
        if (!this.isDragging) return;

        this.isDragging = false;
        this.container.style.cursor = '';
        this.container.classList.remove('dragging');

        const deltaX = this.touchEndX - this.touchStartX;
        const threshold = this.options.swipeThreshold;

        if (Math.abs(deltaX) > threshold) {
            if (deltaX > 0 && this.currentIndex > 0) {
                // Swipe right - go to previous card
                this.goToPrevious();
            } else if (deltaX < 0 && this.currentIndex < this.totalCards - 1) {
                // Swipe left - go to next card
                this.goToNext();
            } else {
                // Bounce back to current position
                this.updateCards();
            }
        } else {
            // Return to original position
            this.updateCards();
        }

        // Reset touch positions
        this.touchStartX = 0;
        this.touchEndX = 0;
    }

    /**
     * Update cards with drag visual feedback
     */
    updateCardsWithDrag(deltaX) {
        const progress = Math.min(Math.abs(deltaX) / 100, 1);
        const direction = deltaX > 0 ? 1 : -1;

        this.cards.forEach((card, index) => {
            const position = this.getCardPosition(index);
            const dragOffset = deltaX * 0.5; // Reduce drag sensitivity

            if (position === 'active') {
                card.style.transform = `translateX(${dragOffset}px) scale(${1 - progress * 0.1})`;
                card.style.opacity = 1 - progress * 0.3;
            } else if (position === 'prev' && direction > 0) {
                card.style.transform = `translateX(${-70 + dragOffset * 0.8}px) scale(${0.9 + progress * 0.1})`;
                card.style.opacity = 0.7 + progress * 0.3;
            } else if (position === 'next' && direction < 0) {
                card.style.transform = `translateX(${70 + dragOffset * 0.8}px) scale(${0.9 + progress * 0.1})`;
                card.style.opacity = 0.7 + progress * 0.3;
            }
        });
    }

    /**
     * Set up keyboard event handlers
     */
    setupKeyboardEvents() {
        document.addEventListener('keydown', (e) => {
            // Only handle keyboard events when representatives section is visible
            if (!document.getElementById('representatives-section').classList.contains('show')) {
                return;
            }

            switch (e.key) {
                case 'ArrowLeft':
                case 'ArrowUp':
                    e.preventDefault();
                    this.goToPrevious();
                    break;
                case 'ArrowRight':
                case 'ArrowDown':
                    e.preventDefault();
                    this.goToNext();
                    break;
                case 'Home':
                    e.preventDefault();
                    this.goToCard(0);
                    break;
                case 'End':
                    e.preventDefault();
                    this.goToCard(this.totalCards - 1);
                    break;
                case ' ': // Spacebar
                    e.preventDefault();
                    this.toggleAutoPlay();
                    break;
            }
        });
    }

    /**
     * Set up mouse wheel navigation
     */
    setupWheelEvents() {
        let wheelTimeout;

        this.container.addEventListener('wheel', (e) => {
            e.preventDefault();

            // Throttle wheel events
            if (wheelTimeout) return;

            wheelTimeout = setTimeout(() => {
                wheelTimeout = null;
            }, 200);

            if (e.deltaY > 0) {
                this.goToNext();
            } else {
                this.goToPrevious();
            }
        }, { passive: false });
    }

    /**
     * Set up focus management for accessibility
     */
    setupFocusEvents() {
        this.cards.forEach((card, index) => {
            card.setAttribute('tabindex', index === this.currentIndex ? '0' : '-1');
            card.setAttribute('role', 'tabpanel');
            card.setAttribute('aria-label', `Representative ${index + 1} of ${this.totalCards}`);

            card.addEventListener('focus', () => {
                if (index !== this.currentIndex) {
                    this.goToCard(index);
                }
            });

            // Handle Enter key on focused cards
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.handleCardAction(index);
                }
            });
        });
    }

    /**
     * Handle card-specific actions (e.g., show more info)
     */
    handleCardAction(index) {
        // This could trigger a detailed view or contact modal
        const card = this.cards[index];
        const repName = card.querySelector('.rep-name')?.textContent || 'Representative';

        console.log('Card action for:', repName);

        // Add visual feedback
        card.classList.add('card-activated');
        setTimeout(() => {
            card.classList.remove('card-activated');
        }, 200);

        // Emit custom event for parent application to handle
        this.container.dispatchEvent(new CustomEvent('cardAction', {
            detail: { index, card, representativeName: repName }
        }));
    }

    /**
     * Navigation methods
     */
    goToNext() {
        if (this.currentIndex < this.totalCards - 1) {
            this.goToCard(this.currentIndex + 1);
        }
    }

    goToPrevious() {
        if (this.currentIndex > 0) {
            this.goToCard(this.currentIndex - 1);
        }
    }

    goToCard(index) {
        if (index < 0 || index >= this.totalCards || index === this.currentIndex || this.isAnimating) {
            return;
        }

        this.isAnimating = true;
        this.currentIndex = index;

        this.updateCards();
        this.updateAccessibility();
        this.updateNavigation();

        // Emit change event
        this.container.dispatchEvent(new CustomEvent('cardChange', {
            detail: { currentIndex: this.currentIndex, totalCards: this.totalCards }
        }));

        // Reset animation flag
        setTimeout(() => {
            this.isAnimating = false;
        }, this.options.animationDuration);
    }

    /**
     * Update card positions and states
     */
    updateCards() {
        this.cards.forEach((card, index) => {
            const position = this.getCardPosition(index);
            card.className = `representative-card ${position}`;

            // Reset any drag transforms
            card.style.transform = '';
            card.style.opacity = '';

            // Add position-specific attributes
            card.setAttribute('data-position', position);
            card.setAttribute('aria-hidden', position === 'hidden' ? 'true' : 'false');
        });
    }

    /**
     * Get the position class for a card based on its index
     */
    getCardPosition(index) {
        if (index === this.currentIndex) {
            return 'active';
        } else if (index === this.currentIndex - 1) {
            return 'prev';
        } else if (index === this.currentIndex + 1) {
            return 'next';
        } else {
            return 'hidden';
        }
    }

    /**
     * Update accessibility attributes
     */
    updateAccessibility() {
        this.cards.forEach((card, index) => {
            const isActive = index === this.currentIndex;
            card.setAttribute('tabindex', isActive ? '0' : '-1');
            card.setAttribute('aria-selected', isActive ? 'true' : 'false');

            if (isActive) {
                card.focus();
            }
        });

        // Announce the change to screen readers
        const activeCard = this.cards[this.currentIndex];
        const repName = activeCard.querySelector('.rep-name')?.textContent;
        if (repName) {
            this.announceToScreenReader(
                `Now viewing ${repName}, ${this.currentIndex + 1} of ${this.totalCards}`
            );
        }
    }

    /**
     * Update external navigation controls
     */
    updateNavigation() {
        // Update navigation buttons
        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');

        if (prevBtn) {
            prevBtn.disabled = this.currentIndex === 0;
            prevBtn.setAttribute('aria-label',
                this.currentIndex === 0 ? 'Previous representative (disabled)' : 'Previous representative'
            );
        }

        if (nextBtn) {
            nextBtn.disabled = this.currentIndex === this.totalCards - 1;
            nextBtn.setAttribute('aria-label',
                this.currentIndex === this.totalCards - 1 ? 'Next representative (disabled)' : 'Next representative'
            );
        }

        // Update position indicators
        const indicators = document.querySelectorAll('.position-dot');
        indicators.forEach((dot, index) => {
            dot.className = `position-dot ${index === this.currentIndex ? 'active' : ''}`;
            dot.setAttribute('aria-label', `Go to representative ${index + 1}`);
            dot.setAttribute('aria-pressed', index === this.currentIndex ? 'true' : 'false');
        });
    }

    /**
     * Auto-play functionality
     */
    startAutoPlay() {
        if (this.totalCards <= 1) return;

        this.autoPlayTimer = setInterval(() => {
            const nextIndex = (this.currentIndex + 1) % this.totalCards;
            this.goToCard(nextIndex);
        }, this.options.autoPlayInterval);

        console.log('Auto-play started');
    }

    stopAutoPlay() {
        if (this.autoPlayTimer) {
            clearInterval(this.autoPlayTimer);
            this.autoPlayTimer = null;
        }
    }

    toggleAutoPlay() {
        if (this.autoPlayTimer) {
            this.stopAutoPlay();
            this.announceToScreenReader('Auto-play stopped');
        } else {
            this.startAutoPlay();
            this.announceToScreenReader('Auto-play started');
        }
    }

    /**
     * Utility functions
     */
    announceToScreenReader(message) {
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('aria-atomic', 'true');
        announcement.className = 'sr-only';
        announcement.textContent = message;

        document.body.appendChild(announcement);

        setTimeout(() => {
            document.body.removeChild(announcement);
        }, 1000);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Public API methods
     */
    getCurrentIndex() {
        return this.currentIndex;
    }

    getTotalCards() {
        return this.totalCards;
    }

    isAutoPlaying() {
        return !!this.autoPlayTimer;
    }

    destroy() {
        this.stopAutoPlay();
        // Remove event listeners and clean up
        this.container = null;
        this.cards = [];
        console.log('MobileCardNavigation destroyed');
    }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Wait for representatives to be loaded before initializing navigation
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.classList && node.classList.contains('representative-card')) {
                    // Cards have been added, initialize navigation
                    setTimeout(() => {
                        if (window.mobileCardNav) {
                            window.mobileCardNav.destroy();
                        }
                        window.mobileCardNav = new MobileCardNavigation();
                        window.mobileCardNav.init();
                    }, 100);
                }
            });
        });
    });

    const representativesStack = document.querySelector('.representatives-stack');
    if (representativesStack) {
        observer.observe(representativesStack, { childList: true });
    }
});

// Add CSS for additional visual states
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    .representatives-stack.dragging {
        cursor: grabbing !important;
    }

    .representative-card.card-activated {
        transform: scale(1.05) !important;
        transition: transform 0.2s ease !important;
    }

    .representative-card:focus {
        outline: 3px solid var(--color-civic-blue);
        outline-offset: 4px;
    }

    @media (prefers-reduced-motion: reduce) {
        .representative-card,
        .representatives-stack * {
            transition-duration: 0.1s !important;
            animation-duration: 0.1s !important;
        }
    }

    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
    }
`;

document.head.appendChild(additionalStyles);

// Export for module systems if available
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MobileCardNavigation;
}

console.log('Union v2.8 Mobile Card Navigation System loaded');