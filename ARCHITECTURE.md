# TECHNICAL ARCHITECTURE DOCUMENT
## Neon Gauntlet - 2D Physics Platformer

---

## 1. SYSTEM OVERVIEW

### 1.1 Core Architecture
```
┌─────────────────────────────────────────────────────────┐
│                     GAME LOOP (60 FPS)                  │
├─────────────────────────────────────────────────────────┤
│  Input → Physics → Events → Collision → Camera → Render │
└─────────────────────────────────────────────────────────┘
```

### 1.2 Module Dependency Graph
```
game.js
  ├── physics.js
  │     ├── PhysicsEngine
  │     ├── Player
  │     ├── Platform
  │     └── FallingObject
  └── events.js
        ├── EventSystem
        └── ScoringSystem
```

---

## 2. PHYSICS ENGINE IMPLEMENTATION

### 2.1 Physics Constants
```javascript
GRAVITY = 0.8              // Acceleration per frame
TERMINAL_VELOCITY = 15     // Max fall speed
FRICTION = 0.85            // Ground friction multiplier
AIR_RESISTANCE = 0.98      // Air friction multiplier
```

**Rationale:**
- Gravity tuned for "tight" feel (not floaty)
- Terminal velocity prevents infinite acceleration
- Friction creates natural deceleration
- Air resistance allows mid-air control without breaking physics

### 2.2 Variable Jump Mechanics

**Implementation:**
```javascript
startJump() {
    if (grounded) {
        velocityY = JUMP_POWER (-14)
        jumpHoldTime = 0
    }
}

holdJump() {
    if (jumpHoldTime < MAX_JUMP_HOLD && velocityY < 0) {
        jumpHoldTime++
        velocityY += 0.3  // Reduce gravity effect
    }
}

releaseJump() {
    if (velocityY < JUMP_POWER_MIN) {
        velocityY = JUMP_POWER_MIN (-8)
    }
}
```

**Physics Explanation:**
- Initial jump applies full upward force (-14)
- Holding jump reduces gravity effect (adds +0.3 per frame)
- Releasing early caps upward velocity (min -8)
- Result: 15 frames of hold = ~40% higher jump

**Skill Expression:**
- Short tap = short hop (quick repositioning)
- Full hold = max height (clearing gaps)
- Timing matters (no auto-correct)

### 2.3 AABB Collision Detection

**Algorithm:**
```javascript
checkAABB(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}
```

**Complexity:** O(1) per pair
**Accuracy:** Pixel-perfect for rectangular entities

### 2.4 Collision Resolution

**Algorithm:**
```javascript
resolveCollision(entity, platform) {
    // Calculate overlap on each axis
    overlapX = min(
        entity.right - platform.left,
        platform.right - entity.left
    )
    overlapY = min(
        entity.bottom - platform.top,
        platform.bottom - entity.top
    )
    
    // Resolve on axis with smallest overlap
    if (overlapX < overlapY) {
        // Horizontal collision
        if (entity.x < platform.x) {
            entity.x = platform.x - entity.width
        } else {
            entity.x = platform.x + platform.width
        }
        entity.velocityX = 0
    } else {
        // Vertical collision
        if (entity.y < platform.y) {
            // Landing on top
            entity.y = platform.y - entity.height
            entity.velocityY = 0
            entity.grounded = true
        } else {
            // Hit from below
            entity.y = platform.y + platform.height
            entity.velocityY = 0
        }
    }
}
```

**Key Features:**
- No tunneling (entity can't pass through)
- No teleportation (minimal displacement)
- Deterministic (same collision = same result)
- Grounded state set only on top collision

---

## 3. EVENT SYSTEM ARCHITECTURE

### 3.1 Deterministic Event Generation

**Pseudo-Random Seeding:**
```javascript
generateEventForBlock(blockIndex) {
    // Large prime for good distribution
    seed = blockIndex * 2654435761
    random = (seed % 1000) / 1000
    
    // Map to event type
    if (random < 0.33) return VERTICAL_SMASH
    if (random < 0.66) return FRAGILE_PLATFORM
    return DISAPPEARING_BLOCK
}
```

**Properties:**
- Same block index = same event (deterministic)
- Even distribution across event types
- No true randomness (reproducible)

**Anti-Repetition Logic:**
```javascript
if (eventType === prevEvent) {
    eventType = (eventType % 3) + 1  // Shift to next type
}
```

### 3.2 Event Type Implementations

#### 3.2.1 Vertical Smash Trap
```
Timeline:
t=0    : Player enters block
t=200ms: Warning indicator appears
t=400ms: Object spawns above platform
t=400ms+: Object falls with gravity
t=death: Player hit = instant death
```

**Physics:**
- Object starts at platform.y - 200
- Falls with same gravity as player (0.8)
- Terminal velocity applies (15)
- Collision is lethal

**Player Strategy:**
- Recognize warning glow
- Move backward OR jump forward
- Timing window: ~400ms

#### 3.2.2 Fragile Platform
```
Timeline:
t=0    : Player lands on platform
t=jump : Player initiates jump
t=jump : Platform cracks visually
t=jump : One segment falls with physics
t=jump+: Segment falls (non-lethal)
```

**Physics:**
- Platform divided into 3 segments
- Crack segment determined by seed
- Falling piece has gravity
- Piece is non-lethal (visual feedback only)

**Player Strategy:**
- Commit to jump immediately
- No hesitation allowed
- Land cleanly on next platform

#### 3.2.3 Disappearing Block
```
Timeline:
t=0    : Player enters block
t=300ms: Countdown starts
t=300ms: Block begins fading (opacity)
t=600ms: Block fully disappears
t=600ms+: Player falls if still on block
```

**Physics:**
- Opacity: 1.0 → 0.0 over 30 frames
- Active flag: true → false
- No collision when inactive
- Gravity pulls player down

**Player Strategy:**
- Immediate repositioning required
- Jump to next block
- No standing still

### 3.3 Event State Machine

```
Event States:
1. PENDING   → delay > 0, not triggered
2. ACTIVE    → delay = 0, triggered = true
3. COMPLETED → object off-screen or platform gone
```

**Update Loop:**
```javascript
for each event:
    if PENDING:
        delay--
        if delay <= 0:
            trigger event
            state = ACTIVE
    if ACTIVE:
        update event logic
        if completion condition:
            state = COMPLETED
    if COMPLETED:
        remove from activeEvents
```

---

## 4. SCORING ALGORITHM

### 4.1 Combo System

**Combo Multiplier:**
```javascript
combo = 1.0  // Base
combo += 0.1 per skillful action
combo = min(combo, 3.0)  // Cap at 3x
```

**Decay:**
```javascript
if (idleFrames > 60) {  // 1 second
    combo -= 0.02 per frame
    combo = max(combo, 1.0)
}
```

**Idle Detection:**
```javascript
if (|velocityX| < 0.5 && |velocityY| < 0.5) {
    idleFrames++
} else {
    idleFrames = 0
}
```

### 4.2 Point Awards

| Action | Base Points | Multiplied By Combo |
|--------|-------------|---------------------|
| Checkpoint | 50 | Yes |
| Perfect Escape | 100 | Yes |
| Precision | 50 | Yes |

**Perfect Escape Criteria:**
- Event triggered
- Player escapes within timing window
- No damage taken

**Precision Criteria:**
- Mid-air velocity change
- Successful landing
- No idle time before action

### 4.3 Anti-Cheese Mechanics

**No Points For:**
- Standing still (idle detection)
- Dying and retrying (combo reset on death)
- Speed alone (no time bonus)

**Points Only For:**
- Skillful movement
- Precise timing
- Continuous action

---

## 5. CAMERA SYSTEM

### 5.1 Smooth Follow Algorithm

```javascript
updateCamera() {
    // Target is ahead of player
    targetX = player.x - canvas.width / 3
    
    // Smooth interpolation (lag)
    camera.x += (targetX - camera.x) * smoothing
    
    // Clamp to level bounds
    camera.x = clamp(camera.x, 0, maxCameraX)
}
```

**Parameters:**
- `smoothing = 0.1` (10% per frame)
- `offset = canvas.width / 3` (player at 1/3 screen)

**Effect:**
- Cinematic lag (not instant)
- Player has room to move forward
- No sudden jumps

### 5.2 Strategic Positioning

**Design Goal:** Don't reveal upcoming traps

**Implementation:**
- Player positioned at 1/3 screen (left side)
- Camera shows 2/3 screen ahead
- Events trigger on entry (not visibility)
- Player must react, not pre-plan

---

## 6. RENDERING PIPELINE

### 6.1 Render Order (Back to Front)
```
1. Background grid
2. Platforms
3. Falling objects
4. Player
5. Event warnings
6. HUD (no camera transform)
```

### 6.2 Visual Effects

**Neon Glow:**
```javascript
ctx.shadowBlur = 20
ctx.shadowColor = color
ctx.strokeStyle = color
ctx.lineWidth = 2
```

**Warning Indicator:**
```javascript
alpha = 0.3 + progress * 0.5  // Pulse effect
shadowBlur = 30
```

**Disappearing Animation:**
```javascript
opacity = timer / maxTimer
ctx.globalAlpha = opacity
```

---

## 7. PERFORMANCE OPTIMIZATION

### 7.1 Collision Optimization
- Only check active platforms
- Skip inactive falling objects
- Early exit on no collision

### 7.2 Memory Management
- Remove off-screen falling objects
- Reuse event objects (object pooling)
- No dynamic allocation in game loop

### 7.3 Rendering Optimization
- Single canvas context
- Batch draw calls
- No unnecessary clears

---

## 8. GAME STATE MACHINE

```
States:
┌──────┐  START  ┌─────────┐  REACH END  ┌─────────┐
│ MENU │────────→│ PLAYING │────────────→│ VICTORY │
└──────┘         └─────────┘             └─────────┘
   ↑                  │                        │
   │                  │ DIE                    │
   │                  ↓                        │
   │             ┌──────────┐                  │
   └─────────────│ GAMEOVER │←─────────────────┘
      RETRY      └──────────┘      RETRY
```

**State Transitions:**
- `menu → playing`: Click START GAME
- `playing → gameover`: Player dies
- `playing → victory`: Reach end platform
- `gameover → menu`: Click RETRY
- `victory → menu`: Click RETRY

---

## 9. INPUT HANDLING

### 9.1 Keyboard State
```javascript
keys = {}  // State map

keydown: keys[e.key] = true
keyup:   keys[e.key] = false
```

### 9.2 Jump Input Special Handling
```javascript
jumpPressed = false  // Prevent key repeat

keydown:
    if (!jumpPressed) {
        jumpPressed = true
        player.startJump()
    }

keyup:
    jumpPressed = false
    player.releaseJump()
```

**Rationale:**
- Prevents OS key repeat from triggering multiple jumps
- Allows variable jump height detection
- Clean state management

---

## 10. DETERMINISM GUARANTEES

### 10.1 Frame Independence
- Physics uses fixed timestep (60 FPS assumed)
- No delta time (consistent behavior)
- Same inputs = same outputs

### 10.2 Seeded Randomness
- Block index as seed
- Large prime multiplier (2654435761)
- Modulo for distribution

### 10.3 No External Randomness
- No Math.random()
- No Date.now() in logic
- No network calls

---

## 11. FAILURE MODES & EDGE CASES

### 11.1 Handled Edge Cases
- Player falls off screen → death
- Object falls off screen → cleanup
- Platform disappears while player on it → fall
- Multiple simultaneous collisions → resolve smallest overlap first

### 11.2 Unhandled (By Design)
- Player moves too fast → physics still works (no tunneling)
- Multiple events on same block → impossible (one event per block)
- Negative velocity overflow → clamped by terminal velocity

---

## 12. TESTING STRATEGY

### 12.1 Physics Tests
- Jump height consistency
- Collision resolution accuracy
- Grounded state correctness
- Velocity clamping

### 12.2 Event Tests
- Deterministic generation
- No consecutive repeats
- Timing accuracy
- Completion detection

### 12.3 Scoring Tests
- Combo increment/decay
- Point calculation
- Idle detection
- Death reset

---

## 13. FUTURE ENHANCEMENTS

### 13.1 Possible Additions
- Level editor
- Replay system (determinism enables this)
- Leaderboards (score + time)
- Additional event types
- Power-ups (carefully balanced)

### 13.2 Performance Improvements
- Spatial partitioning for collisions
- Object pooling for all entities
- WebGL rendering

---

## 14. CONCLUSION

This architecture prioritizes:
1. **Determinism** - Reproducible gameplay
2. **Physics Accuracy** - No cheating
3. **Skill Expression** - Player mastery visible
4. **Code Quality** - Maintainable, documented
5. **Performance** - 60 FPS target

**Design Philosophy:**
> "If the player dies, it must feel fair. If the player survives, it must feel earned."

Every system is built to support this core principle.
