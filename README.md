# NEON GAUNTLET - 2D Physics-Based Platformer

A production-ready 2D side-scrolling platformer with deterministic physics, skill-based gameplay, and a stunning neon futuristic aesthetic.

## 🎮 Game Overview

**Objective:** Navigate from the Start Point to the End Point while surviving physics-driven obstacles.

**Core Philosophy:** Every movement matters. Every block triggers a consequence. Skill and timing determine survival.

## 🎯 Game Features

### Physics System
- **Deterministic Physics Engine**: Frame-independent, reproducible physics
- **AABB Collision Detection**: Axis-aligned bounding box collision with proper resolution
- **Variable Jump Height**: Hold jump longer for higher jumps (skill-expressive)
- **Momentum Preservation**: Mid-air momentum is preserved (no air control abuse)
- **Gravity & Friction**: Realistic gravity (0.8), terminal velocity (15), ground friction (0.85)

### Event System
Three deterministic event types trigger when player enters a new block:

1. **Vertical Smash Trap**
   - Object spawns above platform
   - Falls using real gravity
   - 200-400ms delay before drop
   - Player must dodge or jump forward

2. **Fragile Platform**
   - Platform appears normal
   - Cracks when player jumps
   - One segment collapses with physics
   - Requires precise jump timing

3. **Disappearing Block**
   - Block exists initially
   - Fades after 300-600ms delay
   - Player must reposition immediately
   - Standing still = death

**Event Rules:**
- No consecutive blocks have the same event type
- Events are deterministic (same seed = same events)
- Each block triggers exactly ONE event
- First and last blocks never have events

### Scoring System
Points awarded for **skillful play only**:

- **Checkpoint Points**: 50 × combo (reaching new blocks)
- **Perfect Escape**: 100 × combo (precise timing)
- **Precision Bonus**: 50 × combo (mid-air corrections)
- **Combo Multiplier**: 1.0x - 3.0x (increases with skill, decays with idle time)

**No points for:**
- Standing still
- Trial-and-error deaths
- Speed alone

### Camera System
- **Smooth horizontal follow** with lag (cinematic feel)
- **No vertical snapping** (maintains player awareness)
- **Strategic positioning** (doesn't reveal upcoming traps)

## 🎨 Visual Design

### Neon Futuristic Theme
- **Color Palette**: Neon blues, pinks, purples, cyans
- **High Contrast**: Silhouettes with glowing outlines
- **Visual Feedback**: 
  - Subtle glow on danger zones
  - Warning indicators before events trigger
  - Micro-animations for state changes
- **Typography**: Orbitron (headers), Rajdhani (body)

### Player Feel
- **Tight**: Responsive controls with minimal input lag
- **Punishing**: Mistakes are lethal
- **Skill-Expressive**: Mastery is visible through movement

## 🏗️ Architecture

### File Structure
```
neon-platformer/
├── index.html          # Main HTML structure
├── styles.css          # Neon design system
├── physics.js          # Physics engine & entities
├── events.js           # Event system & scoring
└── game.js             # Main game loop & rendering
```

### Core Systems

#### 1. Physics Engine (`physics.js`)
```javascript
class PhysicsEngine {
    applyGravity(entity)           // Apply gravity force
    applyFriction(entity)          // Ground/air resistance
    updatePosition(entity)         // Update based on velocity
    checkAABB(rect1, rect2)        // Collision detection
    resolveCollision(entity, plat) // Collision resolution
    isOnPlatform(entity, platform) // Platform standing check
}
```

**Entity Classes:**
- `Player`: Player character with movement & jump mechanics
- `Platform`: Static/dynamic platforms with state management
- `FallingObject`: Physics-driven hazards

#### 2. Event System (`events.js`)
```javascript
class EventSystem {
    generateEventForBlock(index)  // Deterministic event generation
    triggerEvent(type, platform)  // Activate event
    update(player, platforms)     // Update active events
}

class ScoringSystem {
    awardPerfectEscape()          // Timing-based points
    awardPrecision()              // Skill-based points
    updateCombo(velocities)       // Combo management
}
```

#### 3. Game Engine (`game.js`)
```javascript
class Game {
    update()                      // Game logic update
    render()                      // Canvas rendering
    handleInput()                 // Keyboard input
    checkBlockTransitions()       // Event triggering
    updateCamera()                // Smooth camera follow
}
```

## 🎮 Controls

| Key | Action |
|-----|--------|
| `←` or `A` | Move Left |
| `→` or `D` | Move Right |
| `Space` or `↑` | Jump (hold for higher jump) |

## 🚀 Running the Game

### Local Development
1. Clone or download the files
2. Open `index.html` in a modern web browser
3. Click "START GAME"
4. Master physics and timing to survive!

### Browser Requirements
- Modern browser with Canvas support
- JavaScript enabled
- Recommended: Chrome, Firefox, Safari, Edge

## 🎯 Game Design Principles

### 1. Deterministic Gameplay
- Same inputs = same outputs
- Events are seeded by block index
- No random unfairness

### 2. Physics-First Design
- All movement governed by physics
- No teleportation or animation hacks
- Collision resolution is mathematically correct

### 3. Skill-Based Progression
- Deaths feel fair (player error, not RNG)
- Victories feel earned (mastery required)
- Scoring rewards precision over speed

### 4. Visual Clarity
- Danger zones have clear indicators
- Event warnings provide reaction time
- Player state is always visible

## 🔧 Customization

### Difficulty Tuning
Edit constants in `physics.js`:
```javascript
this.GRAVITY = 0.8;              // Higher = harder jumps
this.JUMP_POWER = -14;           // Lower = shorter jumps
this.MOVE_SPEED = 5;             // Higher = faster movement
```

### Event Timing
Edit constants in `events.js`:
```javascript
this.SMASH_DELAY_MIN = 12;       // Faster reactions needed
this.DISAPPEAR_DELAY_MIN = 18;   // Less time to react
```

### Level Design
Edit in `game.js`:
```javascript
this.TOTAL_BLOCKS = 20;          // More blocks = longer game
this.BLOCK_SPACING = 150;        // Wider gaps = harder jumps
```

## 📊 Performance

- **Target FPS**: 60
- **Canvas Size**: 1200×600
- **Physics Updates**: Per-frame
- **Collision Checks**: O(n) per entity
- **Memory**: Minimal (entity pooling for falling objects)

## 🎓 Learning Outcomes

This game demonstrates:
- ✅ Deterministic physics simulation
- ✅ AABB collision detection & resolution
- ✅ Variable jump mechanics (skill-expressive)
- ✅ Event-driven game architecture
- ✅ Smooth camera systems
- ✅ Skill-based scoring algorithms
- ✅ Modern web game development

## 🏆 Victory Condition

Reach the pink **END** platform without dying.

## ☠️ Defeat Conditions

- Crushed by falling object
- Fall into void
- Stand on disappearing block

## 🎨 Credits

**Design Philosophy**: Senior game engine developer mindset
**Physics**: Deterministic, production-ready
**Aesthetics**: Neon futuristic with premium feel
**Code Quality**: Clean, documented, maintainable

---

**Remember**: If you die, it's fair. If you survive, you earned it. Master physics. Perfect timing. Survive.
