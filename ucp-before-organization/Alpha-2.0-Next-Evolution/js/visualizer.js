// Visualizer Module - Handles 2D map visualization and position display
export class Visualizer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.canvas = null;
        this.ctx = null;
        this.width = 400;
        this.height = 400;
        this.scale = 180; // Scale factor for positioning
        this.centerX = this.width / 2;
        this.centerY = this.height / 2;
        
        this.userPosition = { x: 0, y: 0 };
        this.communities = [];
        this.simulatedUsers = [];
        this.hoveredItem = null;
        
        this.initializeCanvas();
        this.bindEvents();
    }

    initializeCanvas() {
        this.canvas = document.createElement('canvas');
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.canvas.style.borderRadius = '15px';
        
        this.ctx = this.canvas.getContext('2d');
        this.container.appendChild(this.canvas);
        
        this.drawBackground();
    }

    bindEvents() {
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseleave', () => this.handleMouseLeave());
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
    }

    drawBackground() {
        // Clear canvas
        this.ctx.fillStyle = '#f8f9fa';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw grid
        this.drawGrid();
        
        // Draw axes labels
        this.drawAxesLabels();
        
        // Draw quadrant labels
        this.drawQuadrantLabels();
    }

    drawGrid() {
        this.ctx.strokeStyle = '#e0e6ed';
        this.ctx.lineWidth = 1;
        
        // Vertical lines
        for (let x = 0; x <= this.width; x += this.width / 8) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        
        // Horizontal lines  
        for (let y = 0; y <= this.height; y += this.height / 8) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
        
        // Center axes (stronger)
        this.ctx.strokeStyle = '#667eea';
        this.ctx.lineWidth = 2;
        
        // Vertical center line
        this.ctx.beginPath();
        this.ctx.moveTo(this.centerX, 0);
        this.ctx.lineTo(this.centerX, this.height);
        this.ctx.stroke();
        
        // Horizontal center line
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.centerY);
        this.ctx.lineTo(this.width, this.centerY);
        this.ctx.stroke();
    }

    drawAxesLabels() {
        this.ctx.fillStyle = '#666';
        this.ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
        this.ctx.textAlign = 'center';
        
        // X-axis labels
        this.ctx.fillText('Individual Focus', this.width * 0.15, this.height - 10);
        this.ctx.fillText('Collective Focus', this.width * 0.85, this.height - 10);
        
        // Y-axis labels
        this.ctx.save();
        this.ctx.translate(15, this.height * 0.15);
        this.ctx.rotate(-Math.PI / 2);
        this.ctx.fillText('Progressive', 0, 0);
        this.ctx.restore();
        
        this.ctx.save();
        this.ctx.translate(15, this.height * 0.85);
        this.ctx.rotate(-Math.PI / 2);
        this.ctx.fillText('Traditional', 0, 0);
        this.ctx.restore();
    }

    drawQuadrantLabels() {
        this.ctx.fillStyle = '#999';
        this.ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
        this.ctx.textAlign = 'center';
        
        const quarterX = this.width / 4;
        const quarterY = this.height / 4;
        
        // Quadrant labels
        this.ctx.fillText('Progressive', quarterX, quarterY);
        this.ctx.fillText('Individualist', quarterX * 3, quarterY);
        this.ctx.fillText('Progressive', quarterX, quarterY);
        this.ctx.fillText('Collectivist', quarterX * 3, quarterY);
        this.ctx.fillText('Traditional', quarterX, quarterY * 3);
        this.ctx.fillText('Individualist', quarterX * 3, quarterY * 3);
        this.ctx.fillText('Traditional', quarterX, quarterY * 3);
        this.ctx.fillText('Collectivist', quarterX * 3, quarterY * 3);
    }

    // Convert logical position (-1 to 1) to canvas coordinates
    positionToCanvas(position) {
        return {
            x: this.centerX + (position.x * this.scale),
            y: this.centerY - (position.y * this.scale) // Invert Y for screen coordinates
        };
    }

    // Convert canvas coordinates to logical position
    canvasToPosition(canvasPos) {
        return {
            x: (canvasPos.x - this.centerX) / this.scale,
            y: -(canvasPos.y - this.centerY) / this.scale
        };
    }

    setUserPosition(position) {
        this.userPosition = position;
        this.render();
    }

    setCommunities(communities) {
        this.communities = communities;
        this.render();
    }

    setSimulatedUsers(users) {
        // Only show a sample of simulated users to avoid clutter
        this.simulatedUsers = users.slice(0, 20);
        this.render();
    }

    render() {
        this.drawBackground();
        
        // Draw simulated users first (background layer)
        this.drawSimulatedUsers();
        
        // Draw communities (middle layer)
        this.drawCommunities();
        
        // Draw user position last (foreground)
        this.drawUserPosition();
        
        // Draw hover tooltip if needed
        if (this.hoveredItem) {
            this.drawTooltip();
        }
    }

    drawSimulatedUsers() {
        this.simulatedUsers.forEach(user => {
            const canvasPos = this.positionToCanvas(user.position);
            
            if (this.isPositionVisible(canvasPos)) {
                this.ctx.fillStyle = 'rgba(102, 126, 234, 0.3)';
                this.ctx.beginPath();
                this.ctx.arc(canvasPos.x, canvasPos.y, 3, 0, 2 * Math.PI);
                this.ctx.fill();
            }
        });
    }

    drawCommunities() {
        this.communities.forEach((community, index) => {
            if (!community.position) return;
            
            const canvasPos = this.positionToCanvas(community.position);
            
            if (this.isPositionVisible(canvasPos)) {
                const radius = Math.max(8, Math.min(20, community.members / 3));
                
                // Draw community circle
                this.ctx.fillStyle = this.hoveredItem?.id === community.id ? 
                    'rgba(102, 126, 234, 0.8)' : 'rgba(102, 126, 234, 0.6)';
                this.ctx.strokeStyle = '#667eea';
                this.ctx.lineWidth = 2;
                
                this.ctx.beginPath();
                this.ctx.arc(canvasPos.x, canvasPos.y, radius, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.stroke();
                
                // Draw community name
                this.ctx.fillStyle = '#2c3e50';
                this.ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
                this.ctx.textAlign = 'center';
                
                const maxWidth = 80;
                const words = community.name.split(' ');
                let line = '';
                let y = canvasPos.y + radius + 15;
                
                words.forEach((word, i) => {
                    const testLine = line + word + ' ';
                    const metrics = this.ctx.measureText(testLine);
                    
                    if (metrics.width > maxWidth && i > 0) {
                        this.ctx.fillText(line, canvasPos.x, y);
                        line = word + ' ';
                        y += 12;
                    } else {
                        line = testLine;
                    }
                });
                
                this.ctx.fillText(line, canvasPos.x, y);
            }
        });
    }

    drawUserPosition() {
        const canvasPos = this.positionToCanvas(this.userPosition);
        
        if (this.isPositionVisible(canvasPos)) {
            // Draw outer ring (glow effect)
            this.ctx.fillStyle = 'rgba(231, 76, 60, 0.3)';
            this.ctx.beginPath();
            this.ctx.arc(canvasPos.x, canvasPos.y, 15, 0, 2 * Math.PI);
            this.ctx.fill();
            
            // Draw main circle
            this.ctx.fillStyle = '#e74c3c';
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 3;
            
            this.ctx.beginPath();
            this.ctx.arc(canvasPos.x, canvasPos.y, 8, 0, 2 * Math.PI);
            this.ctx.fill();
            this.ctx.stroke();
            
            // Draw "YOU" label
            this.ctx.fillStyle = '#e74c3c';
            this.ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('YOU', canvasPos.x, canvasPos.y - 25);
        }
    }

    isPositionVisible(canvasPos) {
        return canvasPos.x >= -20 && canvasPos.x <= this.width + 20 &&
               canvasPos.y >= -20 && canvasPos.y <= this.height + 20;
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const mouseX = (e.clientX - rect.left) * scaleX;
        const mouseY = (e.clientY - rect.top) * scaleY;
        
        // Check if hovering over any community
        let newHoveredItem = null;
        
        this.communities.forEach(community => {
            if (!community.position) return;
            
            const canvasPos = this.positionToCanvas(community.position);
            const radius = Math.max(8, Math.min(20, community.members / 3));
            const distance = Math.sqrt(
                Math.pow(mouseX - canvasPos.x, 2) + 
                Math.pow(mouseY - canvasPos.y, 2)
            );
            
            if (distance <= radius) {
                newHoveredItem = {
                    type: 'community',
                    id: community.id,
                    data: community,
                    x: mouseX,
                    y: mouseY
                };
            }
        });
        
        if (newHoveredItem !== this.hoveredItem) {
            this.hoveredItem = newHoveredItem;
            this.render();
        }
    }

    handleMouseLeave() {
        if (this.hoveredItem) {
            this.hoveredItem = null;
            this.render();
        }
    }

    handleClick(e) {
        if (this.hoveredItem && this.hoveredItem.type === 'community') {
            // Trigger community selection event
            const event = new CustomEvent('communitySelected', {
                detail: this.hoveredItem.data
            });
            this.container.dispatchEvent(event);
        }
    }

    drawTooltip() {
        if (!this.hoveredItem) return;
        
        const community = this.hoveredItem.data;
        const x = this.hoveredItem.x;
        const y = this.hoveredItem.y;
        
        // Tooltip content
        const lines = [
            community.name,
            `${community.members} members`,
            community.values.join(', ')
        ];
        
        // Measure tooltip dimensions
        this.ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
        const lineHeight = 16;
        const padding = 10;
        
        let maxWidth = 0;
        lines.forEach(line => {
            const metrics = this.ctx.measureText(line);
            maxWidth = Math.max(maxWidth, metrics.width);
        });
        
        const tooltipWidth = maxWidth + padding * 2;
        const tooltipHeight = lines.length * lineHeight + padding * 2;
        
        // Position tooltip to avoid edges
        let tooltipX = x + 15;
        let tooltipY = y - tooltipHeight / 2;
        
        if (tooltipX + tooltipWidth > this.width) {
            tooltipX = x - tooltipWidth - 15;
        }
        if (tooltipY < 0) {
            tooltipY = 0;
        }
        if (tooltipY + tooltipHeight > this.height) {
            tooltipY = this.height - tooltipHeight;
        }
        
        // Draw tooltip background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(tooltipX, tooltipY, tooltipWidth, tooltipHeight);
        
        // Draw tooltip text
        this.ctx.fillStyle = '#fff';
        this.ctx.textAlign = 'left';
        
        lines.forEach((line, index) => {
            const weight = index === 0 ? 'bold ' : '';
            this.ctx.font = `${weight}12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`;
            this.ctx.fillText(line, tooltipX + padding, tooltipY + padding + (index + 1) * lineHeight);
        });
    }

    // Animation methods for smooth transitions
    animateToPosition(newPosition, duration = 1000) {
        const startPosition = { ...this.userPosition };
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function (ease-out)
            const easeOut = 1 - Math.pow(1 - progress, 3);
            
            this.userPosition = {
                x: startPosition.x + (newPosition.x - startPosition.x) * easeOut,
                y: startPosition.y + (newPosition.y - startPosition.y) * easeOut
            };
            
            this.render();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }

    // Export canvas as image
    exportAsImage() {
        return this.canvas.toDataURL();
    }

    // Resize canvas to fit container
    resize() {
        const rect = this.container.getBoundingClientRect();
        this.width = Math.min(rect.width, 600);
        this.height = Math.min(rect.height, 600);
        
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        
        this.centerX = this.width / 2;
        this.centerY = this.height / 2;
        this.scale = Math.min(this.width, this.height) * 0.45;
        
        this.render();
    }
}