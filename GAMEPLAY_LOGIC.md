# NEON GAUNTLET - COMPLETE GAMEPLAY LOGIC

## 🎮 GAME OVERVIEW

**Genre**: 2D Physics-Based Platformer  
**Theme**: Neon Futuristic Cyberpunk  
**Core Philosophy**: Every movement matters. Every block triggers a consequence. Skill, timing, and memory determine survival.

---

## 🎯 OBJECTIVE

**Win Condition**: Navigate from the **Start Point** (green platform) to the **End Point** (pink platform) while surviving all physics-driven obstacles.

**Lose Conditions**:
- Crushed by falling objects
- Fall into the void (off-screen)
- Stand on a disappearing block when it vanishes
- Stand on a memory trap block (instant death)

---

## 🕹️ CONTROLS & MOVEMENT

### Input Controls
| Key | Action |
|-----|--------|
| `←` or `A` | Move Left |
| `→` or `D` | Move Right |
| `Space` or `↑` | Jump (ONLY when grounded) |

### Movement Physics

#### **Grounded Movement**
- Character can ONLY jump when standing on a block
- Attempting to jump while airborne does nothing
- **High Friction**: Character stops **immediately** when no input is provided (no sliding/momentum creep)
- Move speed: 5 pixels/frame
- Friction coefficient: 0.75 (tight, responsive control)

#### **Jump Mechanics (Variable Height)**
```
Short Tap:  Jump height ~80 pixels  (quick repositioning)
Full Hold:  Jump height ~120 pixels (clearing gaps)
```

**How it works**:
1. Press jump → Initial upward force applied (-14 velocity)
2. Hold jump → Gravity effect reduced for up to 15 frames (+0.3 per frame)
3. Release early → Velocity capped at minimum (-8 velocity)
4. Result: Skill-expressive jump control

#### **Gravity & Physics**
- Gravity: 0.8 pixels/frame²
- Terminal velocity: 15 pixels/frame (prevents infinite acceleration)
- Air resistance: 0.98 multiplier (allows slight mid-air control)
- **No air control abuse**: Momentum is preserved, not created

#### **Idle Behavior (STRICT)**
- If no control input is provided on ground: **velocityX = 0** (instant stop)
- No auto-walk, no sliding, no momentum creep
- Standing still = completely stationary

---

## 🏗️ LEVEL STRUCTURE

### Platform Composition
- **Total Platforms**: 20
- **Blocks per Platform**: 3 (each platform is divided into 3 blocks)
- **Total Blocks**: 60 interactive blocks

### Sizing
- **Character**: 30×40 pixels
- **Block**: 60×30 pixels (exactly **2× character width**)
- **Platform**: 180×30 pixels (3 blocks combined)

### Spacing & Layout
- **Horizontal Spacing**: 250 pixels between platforms (prevents overlap)
- **Vertical Variation**: ±100 pixels (range of 5 height levels)
- **Height Pattern**: Deterministic based on platform index
  - Heights: -100px, -50px, 0px, +50px, +100px from baseline
  - Creates challenging but reachable jumps

### Camera System
- **Type**: Smooth horizontal follow with lag
- **Player Position**: 1/3 from left edge of screen
- **Smoothing**: 10% interpolation per frame (cinematic feel)
- **Background**: FIXED (does not scroll with camera)
- **No vertical tracking**: Camera stays at fixed Y position

---

## ⚡ BLOCK-LEVEL EVENT SYSTEM

### Core Principle
**Every block triggers exactly ONE event when the player enters it.**

### Event Triggering Rules
1. Events trigger when player **lands on a new block** (grounded state)
2. Each block has a **unique, deterministic event** (same block = same event every time)
3. **No consecutive repeats**: Adjacent blocks never have the same event type
4. **First and last blocks**: No events (safe zones)
5. Events are **block-specific**, not platform-specific

---

## 🎲 EVENT TYPES (4 Total)

### **EVENT 1: Vertical Smash Trap**
**Frequency**: ~33% of blocks  
**Trigger**: Player enters block  
**Effect**: 
- Falling object spawns **immediately** above the block (no delay)
- Object size: **60×30 pixels** (matches block size exactly)
- Falls with gravity (0.8 acceleration, max 15 velocity)
- **Lethal**: Instant death on contact

**Player Strategy**:
- Move backward quickly OR
- Jump forward to next block
- Timing window: ~1-2 seconds before impact

**Visual Indicator**: None (immediate spawn)

---

### **EVENT 2: Fragile Platform**
**Frequency**: ~33% of blocks  
**Trigger**: Player **jumps** from the block  
**Effect**:
- Platform cracks visually
- One segment (1/3 of platform) falls with physics
- Falling piece is **non-lethal** (visual feedback only)
- Remaining blocks stay intact

**Player Strategy**:
- Commit to jump immediately
- No hesitation allowed
- Land cleanly on next platform

**Visual Indicator**: Crack lines appear on jump

---

### **EVENT 3: Disappearing Block**
**Frequency**: ~33% of blocks  
**Trigger**: Player enters block  
**Effect**:
- Block disappears **INSTANTLY** (no fade, no transition)
- Player falls if still standing on it
- Block becomes non-collidable immediately

**Player Strategy**:
- Immediate repositioning required
- Jump to next block within ~0.5 seconds
- No standing still

**Visual Indicator**: None (instant removal)

**IMPORTANT**: On retry, disappeared blocks **COME BACK** (reset to visible)

---

### **EVENT 4: Instant Memory Trap** ⚠️ NEW
**Frequency**: ~15% of blocks (sparse)  
**Trigger**: Player enters block  
**Effect**:
- Block disappears **INSTANTLY** on first contact
- **NO warning, NO delay, NO visual indicator**
- Block is **permanently removed** for the rest of the run
- **Persists across retries** (stays gone even after death)

**Player Strategy**:
- **Memorization required**: Remember which blocks are traps
- On first encounter: Unavoidable death (learning experience)
- On retry: Must remember and skip the trap block
- Jump over or avoid the missing block

**Visual Indicator**: 
- Before trigger: None (looks like normal block)
- After trigger: Red tint if not yet triggered (subtle warning)
- After permanent removal: Empty space

**Memory Testing**:
- Victory clears all memory traps
- Death does NOT clear memory traps
- Forces player to learn and remember trap locations

---

## 🎯 SCORING SYSTEM (Skill-Based Only)

### Point Awards

| Action | Base Points | Multiplied by Combo |
|--------|-------------|---------------------|
| **Checkpoint** | 50 | Yes |
| **Clean Landing** | 30 × accuracy | Yes |
| **Trajectory Correction** | 25 | Yes |
| **Perfect Escape** | 100 | Yes |

### Checkpoint Points
- Awarded when entering a **new block** for the first time
- Points: `50 × combo`
- Encourages forward progress

### Clean Landing
- Awarded when landing precisely on a block
- **Accuracy**: 0.0 (edge) to 1.0 (center)
- Points: `30 × combo × accuracy`
- Minimum accuracy: 0.7 (70% from center)
- Rewards precise jump control

### Trajectory Correction
- Awarded for skillful mid-air adjustments
- Points: `25 × combo`
- Detects velocity changes while airborne

### Perfect Escape
- Awarded for escaping events with good timing
- Points: `100 × combo`
- Requires no damage and quick reaction

### Combo Multiplier System

**Range**: 1.0× to 3.0×

**Increases**:
- +0.1 per skillful action
- Clean landings, escapes, precision moves

**Decreases**:
- -0.02 per frame when idle (>1 second)
- Resets to 1.0 on death

**Idle Detection**:
- Idle if: `|velocityX| < 0.5 AND |velocityY| < 0.5`
- Idle threshold: 60 frames (1 second)

### Anti-Cheese Mechanics
**NO points awarded for**:
- Standing still (idle detection)
- Dying and retrying (combo reset)
- Speed alone (no time bonus)
- Trial-and-error deaths

**Points ONLY for**:
- Skillful movement
- Precise timing
- Continuous action
- Memory mastery

---

## 🔄 GAME STATE FLOW

```
┌──────────┐
│   MENU   │ ← Start here
└─────┬────┘
      │ Click START GAME
      ↓
┌──────────┐
│ PLAYING  │ ← Active gameplay
└─────┬────┘
      │
      ├─→ Reach End Platform → VICTORY → Clear memory traps → MENU
      │
      └─→ Die → GAME OVER → Keep memory traps → MENU (RETRY)
```

### State Transitions

**MENU → PLAYING**:
- Reset level (except memory traps)
- Reset score and combo
- Reset camera position
- **Restore disappeared blocks** (except memory traps)
- Player spawns at start platform

**PLAYING → VICTORY**:
- Reached end platform while alive
- **Clear all memory traps** (fresh start)
- Display final score and stats
- Show RETRY button

**PLAYING → GAME OVER**:
- Player died (fell, crushed, or trapped)
- **Keep memory traps** (persist for next attempt)
- Reset combo to 1.0
- Display final score and stats
- Show RETRY button

---

## 🧠 MEMORY MECHANICS

### Regular Disappeared Blocks
- Disappear during gameplay (Event Type 3)
- **Reset on retry**: Become visible again
- Purpose: Test reaction time, not memory

### Memory Trap Blocks
- Disappear on first contact (Event Type 4)
- **Persist across retries**: Stay gone forever
- **Clear on victory**: Fresh start after winning
- Purpose: Test memorization and learning

### Memory Testing Flow
```
Attempt 1: Step on memory trap → Dies → Learns location
Attempt 2: Remembers trap → Avoids it → Progresses further
Attempt 3: Encounters new trap → Dies → Learns new location
Attempt 4: Remembers both traps → Avoids both → Continues
...
Victory: All memory traps cleared → Start fresh
```

---

## 🎨 VISUAL DESIGN

### Theme: Neon Futuristic Cyberpunk
- **Color Palette**: Neon blue, pink, purple, cyan
- **Background**: Fixed cyberpunk grid (doesn't scroll)
- **Character**: Glowing cyan sprite (30×40px)
- **Blocks**: Neon glow with color coding

### Color Coding
| Element | Color | Meaning |
|---------|-------|---------|
| Start Platform | Green | Safe spawn point |
| End Platform | Pink | Victory goal |
| Normal Blocks | Blue | Standard platforms |
| Memory Traps | Red tint | Danger (if visible) |
| Falling Objects | Pink | Lethal hazard |

### Visual Feedback
- **Block Separators**: Subtle white lines between blocks
- **Crack Effect**: Red lines on fragile platforms
- **Glow Effects**: Neon shadows on all elements
- **Warning Indicators**: None (instant effects)

---

## 🎲 DETERMINISM

### Reproducible Gameplay
- **Same block index** = **same event type** (always)
- **Seeded randomness**: Uses block index × large prime (2654435761)
- **No true randomness**: No Math.random(), no Date.now()
- **Frame-independent**: Physics uses fixed timestep

### Event Distribution Algorithm
```javascript
seed = blockIndex × 2654435761
random = (seed % 1000) / 1000

if (random < 0.15 && blockIndex > 3 && !prevWasMemoryTrap):
    event = INSTANT_MEMORY_TRAP
else:
    adjustedRandom = (seed % 100) / 100
    if (adjustedRandom < 0.33): event = VERTICAL_SMASH
    elif (adjustedRandom < 0.66): event = FRAGILE_PLATFORM
    else: event = DISAPPEARING_BLOCK
    
    if (event == prevEvent):
        event = shift_to_next_type(event)
```

---

## 🏆 VICTORY & DEFEAT

### Victory Requirements
1. Reach the **End Platform** (pink, last platform)
2. Be **alive** (not crushed or fallen)
3. Be **grounded** on any block of the end platform

### Victory Rewards
- Final score displayed
- Max combo shown
- Precision points tallied
- **Memory traps cleared** (fresh start)

### Defeat Conditions
1. **Crushed**: Hit by falling object
2. **Fallen**: Y position > screen height + 100
3. **Trapped**: Standing on disappearing/memory trap block

### Defeat Consequences
- Combo reset to 1.0
- **Memory traps persist** (must remember)
- Score preserved (for display)
- Retry from start platform

---

## 📊 DIFFICULTY CURVE

### Early Game (Blocks 1-20)
- Lower event frequency
- No memory traps (first 3 blocks safe)
- Simpler jump patterns
- Learning phase

### Mid Game (Blocks 21-40)
- All event types active
- Memory traps introduced
- Varied platform heights
- Skill testing phase

### Late Game (Blocks 41-60)
- High event density
- Multiple memory traps
- Complex jump sequences
- Mastery required

---

## 🎯 SKILL EXPRESSION

### Beginner Skills
- Basic jump timing
- Horizontal movement control
- Recognizing event types

### Intermediate Skills
- Variable jump height control
- Clean landing precision
- Quick reaction to events
- Combo maintenance

### Advanced Skills
- Memory trap memorization
- Trajectory correction mid-air
- Perfect escape timing
- Route optimization

### Master Skills
- Flawless memory recall
- Maximum combo maintenance (3.0×)
- Zero-death runs
- High score optimization

---

## 🔧 TECHNICAL SPECIFICATIONS

### Physics Engine
- **Collision Detection**: AABB (Axis-Aligned Bounding Box)
- **Collision Resolution**: Minimum overlap displacement
- **Grounded Detection**: Y-position threshold check
- **No tunneling**: Proper collision resolution prevents pass-through

### Performance
- **Target FPS**: 60
- **Canvas Size**: 1200×600 pixels
- **Entity Count**: ~60 blocks + 1 player + variable falling objects
- **Collision Checks**: O(n) per entity per frame
- **Memory**: Minimal (object pooling for falling objects)

### Browser Requirements
- Modern browser with Canvas API support
- JavaScript enabled
- Recommended: Chrome, Firefox, Safari, Edge

---

## 📝 GAMEPLAY LOOP (Per Frame)

```
1. Handle Input
   ├─ Read keyboard state
   ├─ Update player velocity based on input
   └─ Track if input is provided (for friction)

2. Update Physics
   ├─ Apply gravity to player
   ├─ Apply friction (strict: instant stop if no input)
   ├─ Update player position
   └─ Apply gravity to falling objects

3. Check Collisions
   ├─ Player vs Blocks (AABB)
   ├─ Resolve collisions (set grounded state)
   ├─ Player vs Falling Objects (death check)
   └─ Detect clean landings

4. Check Block Transitions
   ├─ Detect which block player is on
   ├─ If new block: Generate and trigger event
   ├─ Store memory trap state if applicable
   └─ Award checkpoint points

5. Update Events
   ├─ Vertical Smash: Spawn falling object instantly
   ├─ Fragile Platform: Crack on jump
   ├─ Disappearing Block: Remove instantly
   └─ Memory Trap: Remove permanently

6. Update Scoring
   ├─ Track idle time
   ├─ Decay combo if idle
   ├─ Award points for skillful actions
   └─ Update HUD display

7. Update Camera
   ├─ Calculate target position (player - offset)
   ├─ Smooth interpolation (10% per frame)
   └─ Clamp to level bounds

8. Check Win/Lose Conditions
   ├─ If on end platform: Victory
   ├─ If fallen off screen: Game Over
   └─ If crushed: Game Over

9. Render
   ├─ Clear canvas
   ├─ Draw FIXED background (no camera transform)
   ├─ Apply camera transform
   ├─ Draw blocks (with opacity)
   ├─ Draw falling objects
   ├─ Draw player sprite
   └─ Draw HUD (no camera transform)
```

---

## 🎮 PLAYER EXPERIENCE GOALS

### Feel
- **Tight**: Responsive controls with minimal input lag
- **Punishing**: Mistakes are lethal, no forgiveness
- **Fair**: Deaths feel deserved, not random
- **Skill-Expressive**: Mastery is visible through movement

### Learning Curve
1. **First Attempt**: Learn controls and event types (will die)
2. **Second Attempt**: Recognize patterns, remember first memory trap
3. **Third Attempt**: Improve timing, learn more traps
4. **Nth Attempt**: Master physics, memorize all traps, achieve victory

### Reward Loop
- **Short-term**: Combo multiplier increases with skill
- **Medium-term**: Checkpoint progress, score accumulation
- **Long-term**: Memory trap mastery, victory achievement

---

## 🏁 SUMMARY

**Neon Gauntlet** is a deterministic, physics-based 2D platformer that tests:
- **Reflexes**: Instant event responses
- **Precision**: Clean landings and jump control
- **Memory**: Remembering trap locations across retries
- **Mastery**: Combining all skills for flawless runs

Every death is a learning opportunity. Every retry is a memory test. Every victory is earned through skill and persistence.

**Core Message**: "If you die, it's fair. If you survive, you earned it. Master physics. Perfect timing. Remember everything."
