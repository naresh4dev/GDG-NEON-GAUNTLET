/**
 * NEON PLATFORMER - MAIN GAME LOGIC (ENHANCED)
 * Production-ready 2D physics-based platformer with block-level events
 * NEW: Instant Memory Traps, Clean Landing Detection, Stricter Physics
 */

class Game {
    constructor() {
        // Canvas setup
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();

        // Core systems
        this.physics = new PhysicsEngine();
        this.physics = new PhysicsEngine();
        this.audio = new AudioController(); // Audio system
        this.eventSystem = new EventSystem(this.physics);
        this.scoring = new ScoringSystem();

        // Game entities
        this.player = null;
        this.platforms = [];
        this.allBlocks = []; // All blocks from all platforms
        this.fallingObjects = [];

        // Camera
        this.camera = {
            x: 0,
            y: 0,
            targetX: 0,
            smoothing: 0.1
        };

        // Level configuration
        // Character size: 30x40
        // Block size: 60x30 (2x character width)
        this.CHARACTER_WIDTH = 30;
        this.CHARACTER_HEIGHT = 40;
        this.BLOCK_WIDTH = 180; // Total platform width (3 blocks of 60 each)
        this.BLOCK_HEIGHT = 30;
        // Reachability tuning:
        // Max Jump Height ~230px
        // Max Horizontal Reach at +100px height ~220px
        // Spacing 200px assures reachability even with +120px vertical diff
        this.BLOCK_SPACING = 250;
        this.TOTAL_PLATFORMS = 5;
        this.BLOCKS_PER_PLATFORM = 3;

        // Input state
        this.keys = {};
        this.jumpPressed = false;
        this.hasInput = false; // Track if player is providing input

        // Game state
        this.gameState = 'menu'; // 'menu', 'playing', 'gameover', 'victory'
        this.frameCount = 0;
        this.blockEvents = new Map(); // Track which blocks have triggered events
        this.lastGroundedBlock = null;
        this.wasAirborne = false;

        // UI elements
        this.overlay = document.getElementById('gameOverlay');
        this.startButton = document.getElementById('startButton');
        this.scoreDisplay = document.getElementById('score');
        this.comboDisplay = document.getElementById('combo');
        this.precisionDisplay = document.getElementById('precision');

        this.setupEventListeners();

        // Load images
        this.images = {
            character: new Image(),
            background: new Image(),
            loaded: false
        };

        this.loadImages().then(() => {
            this.images.loaded = true;
            this.setupLevel();
        });
    }

    async loadImages() {
        return new Promise((resolve) => {
            let loadedCount = 0;
            const totalImages = 2;

            const checkLoaded = () => {
                loadedCount++;
                if (loadedCount === totalImages) {
                    resolve();
                }
            };

            this.images.character.onload = checkLoaded;
            this.images.character.src = 'character.png';

            this.images.background.onload = checkLoaded;
            this.images.background.src = 'background.png';
        });
    }

    setupCanvas() {
        this.canvas.width = 1200;
        this.canvas.height = 600;
    }

    setupEventListeners() {
        // Keyboard input
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;

            // Jump on space or up arrow (ONLY when grounded)
            if ((e.key === ' ' || e.key === 'ArrowUp') && !this.jumpPressed) {
                this.jumpPressed = true;
                if (this.gameState === 'playing' && this.player.alive && this.player.grounded) {
                    this.player.startJump();
                    this.audio.playJump();
                    this.wasAirborne = true;
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;

            if (e.key === ' ' || e.key === 'ArrowUp') {
                this.jumpPressed = false;
                if (this.gameState === 'playing' && this.player.alive) {
                    this.player.releaseJump();
                }
            }
        });

        // Start button
        this.startButton.addEventListener('click', () => {
            this.startGame();
        });
    }

    setupLevel() {
        this.platforms = [];
        this.allBlocks = [];
        const startY = this.canvas.height - 150;
        let globalBlockIndex = 0;

        // Create platform sequence with varying heights
        for (let i = 0; i < this.TOTAL_PLATFORMS; i++) {
            const x = i * this.BLOCK_SPACING;

            // Vary height: Keep diff < 3 Block Heights (90px)
            let y = startY;
            if (i > 0 && i < this.TOTAL_PLATFORMS - 1) {
                // Variation: -2, -1, 0, 1, 2 = range [-50px to +50px] relative to baseline
                // Max step difference is 3 units (e.g. -1 to +2)
                // 3 units * 25px = 75px (Safe < 90px)
                const heightVariation = ((i * 7) % 5) - 2;
                y = startY + (heightVariation * 25);
            }

            let type = 'normal';
            if (i === 0) type = 'start';
            else if (i === this.TOTAL_PLATFORMS - 1) type = 'end';

            const platform = new Platform(x, y, this.BLOCK_WIDTH, this.BLOCK_HEIGHT, type, this.BLOCKS_PER_PLATFORM);

            // Set global indices for blocks
            for (const block of platform.blocks) {
                block.platformIndex = i;
                block.globalIndex = globalBlockIndex++;

                // Reset all blocks to active state
                block.active = true;
                block.opacity = 1;

                this.allBlocks.push(block);
            }

            this.platforms.push(platform);
        }

        // Create player at start position
        const startPlatform = this.platforms[0];
        this.player = new Player(
            startPlatform.x + startPlatform.width / 2 - this.CHARACTER_WIDTH / 2,
            startPlatform.y - this.CHARACTER_HEIGHT,
            this.CHARACTER_WIDTH,
            this.CHARACTER_HEIGHT
        );
    }

    startGame() {
        // Initialize audio (user gesture)
        this.audio.init();

        // Reset everything EXCEPT memory traps (they persist!)
        this.setupLevel();
        this.eventSystem.reset();
        this.scoring.reset();
        this.fallingObjects = [];
        this.blockEvents.clear();
        this.camera.x = 0;
        this.camera.targetX = 0;
        this.frameCount = 0;
        this.lastGroundedBlock = null;
        this.wasAirborne = false;

        // Change state
        this.gameState = 'playing';
        this.overlay.classList.add('hidden');

        // Start game loop if not running
        if (!this.running) {
            this.running = true;
            this.gameLoop();
        }
    }

    gameLoop() {
        if (!this.running) return;

        this.update();
        this.render();
        this.frameCount++;

        requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        if (this.gameState !== 'playing') return;
        if (!this.player.alive) {
            this.handleGameOver();
            return;
        }

        // Handle input and track if player is providing input
        this.hasInput = this.handleInput();

        // Update player physics (pass hasInput for strict friction)
        this.updatePlayer();

        // Update blocks
        this.updateBlocks();

        // Update falling objects
        this.updateFallingObjects();

        // Update events (pass blocks instead of platforms)
        this.eventSystem.update(this.player, this.allBlocks, this.fallingObjects);

        // Check block transitions and trigger events
        this.checkBlockTransitions();

        // Update camera
        this.updateCamera();

        // Update scoring
        this.scoring.updateCombo(this.player.velocityX, this.player.velocityY);

        // Check win condition
        this.checkWinCondition();

        // Update HUD
        this.updateHUD();
    }

    handleInput() {
        let hasInput = false;

        // Horizontal movement
        if (this.keys['ArrowLeft'] || this.keys['a']) {
            this.player.moveLeft();
            hasInput = true;
        } else if (this.keys['ArrowRight'] || this.keys['d']) {
            this.player.moveRight();
            hasInput = true;
        }

        // Variable jump height
        if (this.jumpPressed && this.player.velocityY < 0) {
            this.player.holdJump();
        }

        return hasInput;
    }

    updatePlayer() {
        // Reset grounded state
        const wasGrounded = this.player.grounded;
        this.player.grounded = false;

        // Apply physics (with strict friction control)
        this.physics.applyGravity(this.player);
        this.physics.applyFriction(this.player, this.hasInput);
        this.physics.updatePosition(this.player);

        // Check block collisions (not platform collisions)
        for (const block of this.allBlocks) {
            if (!block.active) continue;

            if (this.physics.checkAABB(this.player.getBounds(), block.getBounds())) {
                this.physics.resolveCollision(this.player, block);
            }
        }

        // Detect clean landing
        if (!wasGrounded && this.player.grounded && this.wasAirborne) {
            this.audio.playLand();
            this.detectCleanLanding();
            this.wasAirborne = false;
        }

        // Check falling object collisions
        for (const obj of this.fallingObjects) {
            if (!obj.active || !obj.lethal) continue;

            if (this.physics.checkAABB(this.player.getBounds(), obj.getBounds())) {
                this.player.die();
                return;
            }
        }

        // Check death conditions
        if (this.physics.hasFallenOffScreen(this.player, this.canvas.height)) {
            this.player.die();
        }
    }

    detectCleanLanding() {
        // Find which block player landed on
        for (const block of this.allBlocks) {
            if (!block.active) continue;

            if (this.physics.isOnPlatform(this.player, block)) {
                // Calculate landing accuracy (0.0 = edge, 1.0 = center)
                const playerCenter = this.player.x + this.player.width / 2;
                const blockCenter = block.x + block.width / 2;
                const distanceFromCenter = Math.abs(playerCenter - blockCenter);
                const maxDistance = block.width / 2;
                const accuracy = 1.0 - (distanceFromCenter / maxDistance);

                // Award points for clean landing
                this.scoring.awardCleanLanding(accuracy);
                break;
            }
        }
    }

    updateBlocks() {
        for (const block of this.allBlocks) {
            if (block.disappearTimer !== undefined) {
                block.updateDisappear();
            }
        }
    }

    updateFallingObjects() {
        for (let i = this.fallingObjects.length - 1; i >= 0; i--) {
            const obj = this.fallingObjects[i];

            // Apply gravity
            obj.velocityY += this.physics.GRAVITY;
            if (obj.velocityY > this.physics.TERMINAL_VELOCITY) {
                obj.velocityY = this.physics.TERMINAL_VELOCITY;
            }
            obj.y += obj.velocityY;

            // Remove if off screen
            if (obj.isOffScreen(this.canvas.height)) {
                this.fallingObjects.splice(i, 1);
            }
        }
    }

    checkBlockTransitions() {
        // Find which block player is currently on
        for (const block of this.allBlocks) {
            if (!block.active) continue;

            if (this.physics.isOnPlatform(this.player, block) && this.player.grounded) {
                const blockId = block.globalIndex;

                // Trigger event if this is a new block
                if (this.lastGroundedBlock !== blockId && !this.blockEvents.has(blockId)) {
                    const eventType = this.eventSystem.generateEventForBlock(
                        blockId,
                        this.allBlocks.length
                    );

                    if (eventType !== this.eventSystem.EVENT_TYPES.NONE) {
                        this.eventSystem.triggerEvent(eventType, block, blockId);
                        this.blockEvents.set(blockId, eventType);
                        this.audio.playWarning(); // Visual + Audio warning

                        // Award checkpoint points
                        this.audio.playScore();
                        this.scoring.awardCheckpoint(blockId);
                    }

                    this.lastGroundedBlock = blockId;
                }
                break;
            }
        }
    }

    updateCamera() {
        // Camera follows player horizontally with smoothing
        this.camera.targetX = this.player.x - this.canvas.width / 3;
        this.camera.x += (this.camera.targetX - this.camera.x) * this.camera.smoothing;

        // Clamp camera
        this.camera.x = Math.max(0, this.camera.x);
        const maxCameraX = (this.TOTAL_PLATFORMS * this.BLOCK_SPACING) - this.canvas.width;
        this.camera.x = Math.min(this.camera.x, maxCameraX);
    }

    checkWinCondition() {
        const endPlatform = this.platforms[this.platforms.length - 1];
        // Check if on any block of end platform
        for (const block of endPlatform.blocks) {
            if (this.physics.isOnPlatform(this.player, block) && this.player.grounded) {
                this.handleVictory();
                return;
            }
        }
    }

    handleGameOver() {
        this.gameState = 'gameover';
        this.audio.playDeath();
        this.scoring.resetCombo();

        setTimeout(() => {
            this.showOverlay('GAME OVER', 'Physics defeated you. Memory persists.', true);
        }, 500);
    }

    handleVictory() {
        this.gameState = 'victory';
        this.audio.playVictory();

        setTimeout(() => {
            this.showOverlay('VICTORY!', 'You mastered physics and memory.', true);
        }, 500);
    }

    showOverlay(title, message, showStats) {
        document.getElementById('overlayTitle').textContent = title;
        document.getElementById('overlayMessage').textContent = message;

        if (showStats) {
            const stats = this.scoring.getStats();
            document.getElementById('overlayStats').innerHTML = `
                <p>Final Score: <span class="highlight">${stats.score}</span></p>
                <p>Max Combo: <span class="highlight">x${stats.combo}</span></p>
                <p>Precision Points: <span class="highlight">${stats.precision}</span></p>
            `;
        } else {
            document.getElementById('overlayStats').innerHTML = '';
        }

        this.startButton.textContent = this.gameState === 'menu' ? 'START GAME' : 'RETRY';
        this.overlay.classList.remove('hidden');
    }

    updateHUD() {
        const stats = this.scoring.getStats();
        this.scoreDisplay.textContent = stats.score;
        this.comboDisplay.textContent = `x${stats.combo}`;
        this.precisionDisplay.textContent = stats.precision;
    }

    render() {
        // Clear canvas
        this.ctx.fillStyle = '#0a0a14';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Render FIXED background (before camera transform)
        if (this.images.loaded) {
            this.ctx.drawImage(this.images.background, 0, 0, this.canvas.width, this.canvas.height);
        } else {
            // Fallback: render grid background
            this.renderBackground();
        }

        // Save context and apply camera transform
        this.ctx.save();
        this.ctx.translate(-this.camera.x, 0);

        // Render blocks
        this.renderBlocks();

        // Render falling objects
        this.renderFallingObjects();

        // Render player
        this.renderPlayer();

        // Render event warnings
        this.renderEventWarnings();

        this.ctx.restore();
    }

    renderBackground() {
        // Neon grid lines
        this.ctx.strokeStyle = 'rgba(0, 100, 200, 0.1)';
        this.ctx.lineWidth = 1;

        // Vertical lines
        for (let x = 0; x < this.TOTAL_PLATFORMS * this.BLOCK_SPACING; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }

        // Horizontal lines
        for (let y = 0; y < this.canvas.height; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.TOTAL_PLATFORMS * this.BLOCK_SPACING, y);
            this.ctx.stroke();
        }
    }

    renderBlocks() {
        for (const platform of this.platforms) {
            for (const block of platform.blocks) {
                if (!block.active && block.opacity <= 0) continue;

                this.ctx.save();
                this.ctx.globalAlpha = block.opacity;

                // Use platform base color
                const blockColor = platform.baseColor;

                // Block body
                this.ctx.fillStyle = blockColor;
                this.ctx.fillRect(block.x, block.y, block.width, block.height);

                // Neon glow
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = blockColor;
                this.ctx.strokeStyle = blockColor;
                this.ctx.lineWidth = 2;
                this.ctx.strokeRect(block.x, block.y, block.width, block.height);

                // Block separators (subtle)
                if (platform.blocks.length > 1) {
                    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
                    this.ctx.lineWidth = 1;
                    this.ctx.shadowBlur = 0;
                    this.ctx.strokeRect(block.x, block.y, block.width, block.height);
                }

                this.ctx.restore();
            }

            // Crack effect for fragile platforms
            if (platform.cracked) {
                this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
                this.ctx.lineWidth = 3;
                const segmentWidth = platform.width / 3;
                for (let i = 1; i < 3; i++) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(platform.x + i * segmentWidth, platform.y);
                    this.ctx.lineTo(platform.x + i * segmentWidth, platform.y + platform.height);
                    this.ctx.stroke();
                }
            }
        }
    }

    renderFallingObjects() {
        for (const obj of this.fallingObjects) {
            this.ctx.fillStyle = obj.color;
            this.ctx.fillRect(obj.x, obj.y, obj.width, obj.height);

            // Danger glow for lethal objects
            if (obj.lethal) {
                this.ctx.shadowBlur = 30;
                this.ctx.shadowColor = obj.color;
                this.ctx.strokeStyle = obj.color;
                this.ctx.lineWidth = 3;
                this.ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);
            }
        }
    }

    renderPlayer() {
        if (!this.player.alive) return;

        if (this.images.loaded) {
            // Disable image smoothing for pixel-perfect scaling
            this.ctx.imageSmoothingEnabled = false;

            // Add glow effect for character
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = 'rgba(0, 255, 255, 0.8)';

            // Draw character sprite with optimized scaling
            this.ctx.drawImage(
                this.images.character,
                this.player.x,
                this.player.y,
                this.player.width,
                this.player.height
            );

            // Reset shadow
            this.ctx.shadowBlur = 0;

            // Re-enable smoothing for other elements
            this.ctx.imageSmoothingEnabled = true;
        } else {
            // Fallback: colored rectangle
            this.ctx.fillStyle = this.player.color;
            this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);

            // Player glow
            this.ctx.shadowBlur = 25;
            this.ctx.shadowColor = this.player.color;
            this.ctx.strokeStyle = this.player.color;
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(this.player.x, this.player.y, this.player.width, this.player.height);
        }
    }

    renderEventWarnings() {
        // Render warning indicators for upcoming events
        for (const event of this.eventSystem.activeEvents) {
            const warning = this.eventSystem.getWarningIndicator(event);

            if (warning.active && event.block) {
                const block = event.block;

                // Pulsing warning glow
                this.ctx.save();
                this.ctx.globalAlpha = 0.3 + warning.progress * 0.5;
                this.ctx.strokeStyle = warning.color;
                this.ctx.lineWidth = 4;
                this.ctx.shadowBlur = 30;
                this.ctx.shadowColor = warning.color;
                this.ctx.strokeRect(
                    block.x - 5,
                    block.y - 5,
                    block.width + 10,
                    block.height + 10
                );
                this.ctx.restore();
            }
        }
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    const game = new Game();
});
