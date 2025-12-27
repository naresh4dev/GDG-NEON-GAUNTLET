/**
 * PHYSICS ENGINE
 * Deterministic, frame-independent physics system
 * Handles gravity, collision detection, and momentum
 */

class PhysicsEngine {
    constructor() {
        // Physics constants (tuned for tight, responsive feel)
        this.GRAVITY = 0.8;
        this.TERMINAL_VELOCITY = 15;
        this.FRICTION = 0.75; // Increased friction for tighter control
        this.AIR_RESISTANCE = 0.98;
    }

    /**
     * Apply gravity to an entity
     */
    applyGravity(entity) {
        if (!entity.grounded) {
            entity.velocityY += this.GRAVITY;
            // Cap at terminal velocity
            if (entity.velocityY > this.TERMINAL_VELOCITY) {
                entity.velocityY = this.TERMINAL_VELOCITY;
            }
        }
    }

    /**
     * Apply friction (ground) or air resistance
     * STRICT: No momentum creep when no input
     */
    applyFriction(entity, hasInput = false) {
        if (entity.grounded) {
            if (!hasInput) {
                // STRICT: Instant stop when no input on ground
                entity.velocityX = 0;
            } else {
                entity.velocityX *= this.FRICTION;
            }
        } else {
            entity.velocityX *= this.AIR_RESISTANCE;
        }

        // Stop micro-movements (tighter threshold)
        if (Math.abs(entity.velocityX) < 0.05) {
            entity.velocityX = 0;
        }
    }

    /**
     * Update entity position based on velocity
     */
    updatePosition(entity) {
        entity.x += entity.velocityX;
        entity.y += entity.velocityY;
    }

    /**
     * AABB Collision Detection
     * Returns true if two rectangles overlap
     */
    checkAABB(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y;
    }

    /**
     * Resolve collision between entity and platform
     * Determines collision side and adjusts position/velocity
     */
    resolveCollision(entity, platform) {
        // Calculate overlap on each axis
        const overlapX = Math.min(
            entity.x + entity.width - platform.x,
            platform.x + platform.width - entity.x
        );
        const overlapY = Math.min(
            entity.y + entity.height - platform.y,
            platform.y + platform.height - entity.y
        );

        // Resolve on the axis with smallest overlap
        if (overlapX < overlapY) {
            // Horizontal collision
            if (entity.x < platform.x) {
                entity.x = platform.x - entity.width;
            } else {
                entity.x = platform.x + platform.width;
            }
            entity.velocityX = 0;
        } else {
            // Vertical collision
            if (entity.y < platform.y) {
                // Landing on top
                entity.y = platform.y - entity.height;
                entity.velocityY = 0;
                entity.grounded = true;
                entity.canDoubleJump = true;
            } else {
                // Hit from below
                entity.y = platform.y + platform.height;
                entity.velocityY = 0;
            }
        }
    }

    /**
     * Check if entity is standing on a platform
     */
    isOnPlatform(entity, platform) {
        return entity.y + entity.height >= platform.y &&
            entity.y + entity.height <= platform.y + 10 &&
            entity.x + entity.width > platform.x &&
            entity.x < platform.x + platform.width;
    }

    /**
     * Check if entity has fallen off screen (death condition)
     */
    hasFallenOffScreen(entity, screenHeight) {
        return entity.y > screenHeight + 100;
    }

    /**
     * Point-in-rectangle collision (for precise hit detection)
     */
    pointInRect(px, py, rect) {
        return px >= rect.x &&
            px <= rect.x + rect.width &&
            py >= rect.y &&
            py <= rect.y + rect.height;
    }
}

/**
 * PLAYER ENTITY
 * Represents the player character with physics properties
 */
class Player {
    constructor(x, y, width, height) {
        // Position
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;

        // Physics
        this.velocityX = 0;
        this.velocityY = 0;
        this.grounded = false;
        this.canDoubleJump = false;

        // Movement constants
        this.MOVE_SPEED = 5;
        this.JUMP_POWER = -15; // Increased power for better reach
        this.JUMP_POWER_MIN = -8;
        this.jumpHoldTime = 0;
        this.MAX_JUMP_HOLD = 15; // frames

        // State
        this.alive = true;
        this.currentBlockIndex = 0;
        this.lastBlockIndex = -1;

        // Visual
        this.color = 'hsl(180, 100%, 50%)'; // Neon cyan
        this.glowColor = 'rgba(0, 255, 255, 0.6)';
    }

    /**
     * Move left
     */
    moveLeft() {
        this.velocityX = -this.MOVE_SPEED;
    }

    /**
     * Move right
     */
    moveRight() {
        this.velocityX = this.MOVE_SPEED;
    }

    /**
     * Start jump (variable height based on hold duration)
     */
    startJump() {
        if (this.grounded) {
            this.velocityY = this.JUMP_POWER;
            this.grounded = false;
            this.jumpHoldTime = 0;
            return true;
        }
        return false;
    }

    /**
     * Continue holding jump for higher jump
     */
    holdJump() {
        if (this.jumpHoldTime < this.MAX_JUMP_HOLD && this.velocityY < 0) {
            this.jumpHoldTime++;
            // Reduce gravity effect while holding (counteract gravity)
            this.velocityY -= 0.4;
        }
    }

    /**
     * Release jump early for short hop
     */
    releaseJump() {
        if (this.velocityY < this.JUMP_POWER_MIN) {
            this.velocityY = this.JUMP_POWER_MIN;
        }
        this.jumpHoldTime = this.MAX_JUMP_HOLD;
    }

    /**
     * Get bounding box for collision
     */
    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    /**
     * Kill the player
     */
    die() {
        this.alive = false;
    }

    /**
     * Reset player state
     */
    reset(x, y) {
        this.x = x;
        this.y = y;
        this.velocityX = 0;
        this.velocityY = 0;
        this.grounded = false;
        this.alive = true;
        this.currentBlockIndex = 0;
        this.lastBlockIndex = -1;
        this.jumpHoldTime = 0;
    }
}

/**
 * BLOCK ENTITY
 * Smallest interactive unit - each block can trigger one event
 * Platforms are composed of multiple blocks
 */
class Block {
    constructor(x, y, width, height, platformIndex, blockIndex) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.platformIndex = platformIndex;
        this.blockIndex = blockIndex;
        this.globalIndex = 0; // Set by game manager

        // State
        this.active = true;
        this.opacity = 1;
        this.eventTriggered = false;
        this.eventType = 0; // Set by event system

        // Visual
        this.baseColor = 'hsl(200, 100%, 50%)';
        this.warningGlow = 0;
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    /**
     * Start disappearing animation
     * INSTANT: No transition, immediate removal
     */
    startDisappear(duration = 0) {
        // Instant removal - no animation
        this.active = false;
        this.opacity = 0;
    }

    /**
     * Update disappearing state
     * (Not needed for instant removal, kept for compatibility)
     */
    updateDisappear() {
        // Instant removal - nothing to update
    }
}

/**
 * PLATFORM ENTITY
 * Represents a platform composed of multiple blocks
 */
class Platform {
    constructor(x, y, width, height, type = 'normal', blocksPerPlatform = 3) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type; // 'normal', 'start', 'end'

        // Block composition
        this.blocks = [];
        this.blocksPerPlatform = blocksPerPlatform;
        this.createBlocks();

        // State
        this.active = true;
        this.cracked = false;

        // Visual
        this.baseColor = this.getColorForType();
        this.glowIntensity = 1;
    }

    createBlocks() {
        const blockWidth = this.width / this.blocksPerPlatform;
        for (let i = 0; i < this.blocksPerPlatform; i++) {
            const block = new Block(
                this.x + i * blockWidth,
                this.y,
                blockWidth,
                this.height,
                -1, // Will be set by game manager
                i
            );
            this.blocks.push(block);
        }
    }

    getColorForType() {
        switch (this.type) {
            case 'start': return 'hsl(120, 100%, 50%)'; // Green
            case 'end': return 'hsl(330, 100%, 60%)'; // Pink
            default:
                // Random neon color for normal platforms
                const neonHues = [180, 200, 220, 260, 280, 300]; // Cyan, Blue, Purple, Magenta
                const hue = neonHues[Math.floor(Math.random() * neonHues.length)];
                return `hsl(${hue}, 100%, 50%)`;
        }
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    /**
     * Get all active blocks
     */
    getActiveBlocks() {
        return this.blocks.filter(b => b.active);
    }

    /**
     * Check if platform has any active blocks
     */
    hasActiveBlocks() {
        return this.blocks.some(b => b.active);
    }
}

/**
 * FALLING OBJECT (Smash Trap)
 * Physics-driven hazard that falls from above
 */
class FallingObject {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;

        this.velocityY = 0;
        this.active = true;
        this.lethal = true;

        this.color = 'hsl(330, 100%, 60%)'; // Neon pink (danger)
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    /**
     * Check if object has fallen off screen
     */
    isOffScreen(screenHeight) {
        return this.y > screenHeight + 100;
    }
}
