# GAME UPDATE - Vertical Constraints

## Changes Made

### 1. **Reachability Guarantee (< 3 blocks)**
- **User Constraint**: Vertical platform difference must be `< 3 block heights`.
- **Block Height**: 30 pixels.
- **Limit**: `< 90 pixels`.
- **Implementation**: 
  - Vertical step multiplier set to `25px`.
  - Max variation step difference is 3 units.
  - Max height difference: `3 * 25 = 75px`.
  - **Result**: Vertical difference is always safe and within limits.

### 2. **Current Settings**
- **Jump Power**: -30 (Super High Jump).
- **Block Spacing**: 250px.
- **Total Platforms**: 5 (Short Level).
- **Friction**: 0.75.
- **Terminal Velocity**: 20.

## Testing Checklist
- [ ] Confirm adjacent platforms are close in height (within ~2.5 blocks).
- [ ] Confirm no platforms overlap.
- [ ] Jump power (-30) makes traversing overly easy (user requested).
