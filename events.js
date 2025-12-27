/**
 * EVENT SYSTEM
 * Deterministic event triggering and management
 * Each block triggers exactly one event after player entry
 */

class EventSystem {
    constructor(physicsEngine) {
        this.physics = physicsEngine;
        this.activeEvents = [];
        this.eventHistory = []; // Track which events fired on which blocks

        // Event type enum
        this.EVENT_TYPES = {
            NONE: 0,
            VERTICAL_SMASH: 1,
            FRAGILE_PLATFORM: 2,
            DISAPPEARING_BLOCK: 3
        };

        // Timing constants (in frames at 60fps)
        this.SMASH_DELAY_MIN = 12;  // ~200ms
        this.SMASH_DELAY_MAX = 24;  // ~400ms
        this.DISAPPEAR_DELAY_MIN = 18; // ~300ms
        this.DISAPPEAR_DELAY_MAX = 36; // ~600ms
    }

    /**
     * Generate deterministic event sequence
     * Uses block index as seed for reproducible randomness
     */
    generateEventForBlock(blockIndex, totalBlocks) {
        // Safe Zones: First 3 blocks (Start Platform) and Last 3 blocks (End Platform)
        // assuming 3 blocks per platform
        if (blockIndex < 3 || blockIndex >= totalBlocks - 3) {
            return this.EVENT_TYPES.NONE;
        }

        // Deterministic pseudo-random based on block index
        const seed = blockIndex * 2654435761; // Large prime for distribution
        const random = (seed % 1000) / 1000;

        // Get previous event to avoid repetition
        const prevEvent = this.eventHistory[blockIndex - 1] || this.EVENT_TYPES.NONE;

        // Distribute events evenly across 3 types
        let eventType;
        if (random < 0.33) {
            eventType = this.EVENT_TYPES.VERTICAL_SMASH;
        } else if (random < 0.66) {
            eventType = this.EVENT_TYPES.FRAGILE_PLATFORM;
        } else {
            eventType = this.EVENT_TYPES.DISAPPEARING_BLOCK;
        }

        // If same as previous, shift to next type (avoid consecutive)
        if (eventType === prevEvent) {
            eventType = ((eventType - 1) % 3) + 1;
        }

        this.eventHistory[blockIndex] = eventType;
        return eventType;
    }

    /**
     * Trigger event when player enters new block
     */
    triggerEvent(eventType, block, blockIndex) {
        const seed = blockIndex * 2654435761;

        switch (eventType) {
            case this.EVENT_TYPES.VERTICAL_SMASH:
                this.createVerticalSmash(block, seed);
                break;
            case this.EVENT_TYPES.FRAGILE_PLATFORM:
                this.createFragilePlatform(block, seed);
                break;
            case this.EVENT_TYPES.DISAPPEARING_BLOCK:
                this.createDisappearingBlock(block, seed);
                break;
        }
    }

    /**
     * EVENT TYPE 1: Vertical Smash Trap
     * Object spawns above and falls with gravity
     */
    createVerticalSmash(platform, seed) {
        const delay = this.SMASH_DELAY_MIN + (seed % (this.SMASH_DELAY_MAX - this.SMASH_DELAY_MIN));

        const event = {
            type: this.EVENT_TYPES.VERTICAL_SMASH,
            delay: delay,
            platform: platform,
            triggered: false,
            object: null
        };

        this.activeEvents.push(event);
    }

    /**
     * EVENT TYPE 2: Fragile Platform
     * Platform cracks and segment collapses on jump
     */
    createFragilePlatform(platform, seed) {
        const event = {
            type: this.EVENT_TYPES.FRAGILE_PLATFORM,
            platform: platform,
            triggered: false,
            crackSegment: seed % 3, // Which third of platform cracks
            fallingPiece: null
        };

        this.activeEvents.push(event);
    }

    /**
     * EVENT TYPE 3: Disappearing Block
     * Block fades and disappears after delay
     */
    createDisappearingBlock(block, seed) {
        const delay = this.DISAPPEAR_DELAY_MIN + (seed % (this.DISAPPEAR_DELAY_MAX - this.DISAPPEAR_DELAY_MIN));

        const event = {
            type: this.EVENT_TYPES.DISAPPEARING_BLOCK,
            delay: delay,
            block: block,
            triggered: false
        };

        this.activeEvents.push(event);
    }

    /**
     * Update all active events
     */
    update(player, blocks, fallingObjects) {
        for (let i = this.activeEvents.length - 1; i >= 0; i--) {
            const event = this.activeEvents[i];

            switch (event.type) {
                case this.EVENT_TYPES.VERTICAL_SMASH:
                    this.updateVerticalSmash(event, fallingObjects);
                    break;
                case this.EVENT_TYPES.FRAGILE_PLATFORM:
                    this.updateFragilePlatform(event, player, fallingObjects);
                    break;
                case this.EVENT_TYPES.DISAPPEARING_BLOCK:
                    this.updateDisappearingBlock(event);
                    break;
            }

            // Remove completed events
            if (event.completed) {
                this.activeEvents.splice(i, 1);
            }
        }
    }

    /**
     * Update vertical smash event
     * IMMEDIATE EFFECT: No delay, spawns and falls instantly
     */
    updateVerticalSmash(event, fallingObjects) {
        if (!event.triggered) {
            // IMMEDIATE: Spawn instantly, no delay countdown
            // Calculate block width (platform width / 3)
            const blockWidth = event.block ? event.block.width : 60;
            const blockHeight = event.block ? event.block.height : 30;

            // Spawn falling object above block, matching block size
            const obj = new FallingObject(
                event.block ? event.block.x : event.platform.x,
                event.block ? event.block.y - 200 : event.platform.y - 200,
                blockWidth,
                blockHeight
            );
            fallingObjects.push(obj);
            event.object = obj;
            event.triggered = true;
        } else {
            // Event completes when object falls off screen
            if (event.object && event.object.isOffScreen(1000)) {
                event.completed = true;
            }
        }
    }

    /**
     * Update fragile platform event
     */
    updateFragilePlatform(event, player, fallingObjects) {
        if (!event.triggered) {
            // Trigger when player jumps from this platform
            if (this.physics.isOnPlatform(player, event.platform) && player.velocityY < 0) {
                event.platform.cracked = true;

                // Create falling piece
                const segmentWidth = event.platform.width / 3;
                const segmentX = event.platform.x + (event.crackSegment * segmentWidth);

                const piece = new FallingObject(
                    segmentX,
                    event.platform.y,
                    segmentWidth,
                    event.platform.height
                );
                piece.color = event.platform.baseColor;
                piece.lethal = false; // Falling platform pieces don't kill
                fallingObjects.push(piece);

                event.fallingPiece = piece;
                event.triggered = true;
            }
        } else {
            // Event completes when piece falls off screen
            if (event.fallingPiece && event.fallingPiece.isOffScreen(1000)) {
                event.completed = true;
            }
        }
    }

    /**
     * Update disappearing block event
     * INSTANT: No delay, disappears immediately on trigger
     */
    updateDisappearingBlock(event) {
        if (!event.triggered) {
            // INSTANT: Remove block immediately, no delay
            event.block.startDisappear(0);
            event.triggered = true;
            event.completed = true; // Complete immediately
        }
    }

    /**
     * Check if player should trigger event on current platform
     */
    shouldTriggerForPlatform(platform, player) {
        // Only trigger once when player first lands on platform
        return this.physics.isOnPlatform(player, platform) && player.grounded;
    }

    /**
     * Clear all events (for game reset)
     */
    reset() {
        this.activeEvents = [];
        this.eventHistory = [];
    }

    /**
     * Get visual warning indicator for upcoming event
     */
    getWarningIndicator(event) {
        if (!event.triggered && event.delay !== undefined) {
            const progress = 1 - (event.delay / (event.type === this.EVENT_TYPES.VERTICAL_SMASH ?
                this.SMASH_DELAY_MAX : this.DISAPPEAR_DELAY_MAX));
            return {
                active: true,
                progress: progress,
                color: event.type === this.EVENT_TYPES.VERTICAL_SMASH ?
                    'hsl(330, 100%, 60%)' : 'hsl(280, 100%, 65%)'
            };
        }
        return { active: false };
    }
}

/**
 * SCORING SYSTEM
 * Physics-based scoring that rewards skill and precision
 */
class ScoringSystem {
    constructor() {
        this.score = 0;
        this.combo = 1.0;
        this.precisionPoints = 0;

        // Scoring constants
        this.PERFECT_ESCAPE_BONUS = 100;
        this.PRECISION_BONUS = 50;
        this.COMBO_INCREMENT = 0.1;
        this.COMBO_MAX = 3.0;
        this.COMBO_DECAY_RATE = 0.02;

        // Tracking
        this.lastActionTime = 0;
        this.idleFrames = 0;
        this.IDLE_THRESHOLD = 60; // 1 second at 60fps
    }

    /**
     * Award points for perfect timing escape
     */
    awardPerfectEscape() {
        const points = Math.floor(this.PERFECT_ESCAPE_BONUS * this.combo);
        this.score += points;
        this.increaseCombo();
        return points;
    }

    /**
     * Award points for mid-air precision
     */
    awardPrecision() {
        const points = Math.floor(this.PRECISION_BONUS * this.combo);
        this.score += points;
        this.precisionPoints += points;
        return points;
    }

    /**
     * Award points for clean landing (NEW)
     * Rewards landing precisely on platform center
     */
    awardCleanLanding(landingAccuracy) {
        // landingAccuracy: 0.0 (edge) to 1.0 (center)
        if (landingAccuracy > 0.7) {
            const points = Math.floor(30 * this.combo * landingAccuracy);
            this.score += points;
            this.increaseCombo();
            return points;
        }
        return 0;
    }

    /**
     * Award points for mid-air trajectory correction (NEW)
     * Rewards skillful air control
     */
    awardTrajectoryCorrection() {
        const points = Math.floor(25 * this.combo);
        this.score += points;
        this.precisionPoints += points;
        return points;
    }

    /**
     * Award points for reaching checkpoint
     */
    awardCheckpoint(blockIndex) {
        const points = Math.floor(50 * this.combo);
        this.score += points;
        return points;
    }

    /**
     * Increase combo multiplier
     */
    increaseCombo() {
        this.combo = Math.min(this.combo + this.COMBO_INCREMENT, this.COMBO_MAX);
        this.lastActionTime = 0;
    }

    /**
     * Decay combo over time if idle
     */
    updateCombo(playerVelocityX, playerVelocityY) {
        // Track idle time
        if (Math.abs(playerVelocityX) < 0.5 && Math.abs(playerVelocityY) < 0.5) {
            this.idleFrames++;
        } else {
            this.idleFrames = 0;
        }

        // Decay combo if idle too long
        if (this.idleFrames > this.IDLE_THRESHOLD) {
            this.combo = Math.max(1.0, this.combo - this.COMBO_DECAY_RATE);
        }
    }

    /**
     * Reset combo on death
     */
    resetCombo() {
        this.combo = 1.0;
        this.idleFrames = 0;
    }

    /**
     * Get current stats
     */
    getStats() {
        return {
            score: this.score,
            combo: this.combo.toFixed(1),
            precision: this.precisionPoints
        };
    }

    /**
     * Reset scoring
     */
    reset() {
        this.score = 0;
        this.combo = 1.0;
        this.precisionPoints = 0;
        this.idleFrames = 0;
    }
}
