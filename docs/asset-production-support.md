# Phase 7 — Asset Production Support (NO ASSET GENERATION)

This project is **editor-only** right now. Assets are **drop-in** and the editor will automatically pick them up.

Source of truth for IDs/states:
- `src/assets/assetMapping.ts`
- (trigger default sizes) `src/data/trigger.defs.ts`

---

## Global rules

- **Grid alignment**: all visuals are **grid-aligned** and rendered into an axis-aligned bounding box.
- **Anchor/pivot**: **top-left anchored** to the item’s grid position:
  - grid cell position \((x,y)\) maps to the **top-left** of the image draw.
  - there is **no per-asset pivot** system yet.
- **Rotation**: `rotationDeg` exists in data but is **not used for rendering** yet (assets should be authored as axis-aligned).
- **Scaling**: the editor **stretches** the image to the item’s bounds in cells.
  - Best results: author at **default sizes** for each trigger.
- **Authoring resolution**: **32 px per cell** (recommended).
  - If the editor grid is set to 16px, assets will be scaled down by 0.5 (nearest-neighbor).
- **Transparency**: use transparent backgrounds (PNG/WebP).

---

## Folder + naming contract (drop-in)

Tiles:
- `src/assets/tiles/<assetId>/<state>.png`
- Example: `src/assets/tiles/tile_ground_solid/default.png`

Triggers:
- `src/assets/triggers/<assetId>/<state>.png`
- Example: `src/assets/triggers/spike_basic/idle.png`

Supported extensions: `.png`, `.webp`, `.svg` (renderer will prefer whichever exists).

If a file is missing, the editor falls back to debug rendering.

---

## Sprite sheet & animation standards (DOCUMENTATION ONLY — NOT EXECUTED YET)

Even though the editor currently renders a **single image**, you can author a **sprite sheet** per state now.

### Sprite sheet layout
- Store frames **horizontally** in a single file:
  - `state.png` is a horizontal strip: frame0 | frame1 | frame2 | ...
- Frame size (in pixels) is defined by the item’s expected size:
  - \(frameW = cellsW * 32\)
  - \(frameH = cellsH * 32\)
- File constraints:
  - `imageHeight == frameH`
  - `imageWidth % frameW == 0` (integer frame count)

### Frame order
- Left-to-right, starting at frame 0 (idle start / first pose).

### Looping expectations (future runtime)
Recommended defaults (runtime will decide later):
- **idle**: loop
- **active**: loop (or loop while active)
- **warning**: loop (fast) or non-loop (single flash) depending on style
- **cooldown**: non-loop (usually)
- **opening/closing**: non-loop
- **triggered/fail/success**: non-loop

---

## Tile requirements (exact)

All tiles are **1x1 cell** (expected pixel size: **32x32**).

| tileId | assetId | requiredStates |
|---|---|---|
| `ground_solid` | `tile_ground_solid` | `default` |
| `ground_dark` | `tile_ground_dark` | `default` |
| `platform` | `tile_platform` | `default` |
| `platform_ice` | `tile_platform_ice` | `default` |
| `deco_marker` | `tile_deco_marker` | `default` |
| `deco_warning` | `tile_deco_warning` | `default` |

---

## Trigger requirements (exact)

Expected pixel size = **(defaultSizeCells.w × 32) × (defaultSizeCells.h × 32)**.

| triggerType | assetId | requiredStates | defaultSizeCells |
|---|---|---|---|
| `SpikeTrap` | `spike_basic` | `idle, warning, active, cooldown` | `1x1` |
| `MovingPlatform` | `platform_moving` | `idle, moving, waiting` | `3x1` |
| `FallingFloor` | `floor_falling` | `idle, armed, warning, falling, resetting` | `2x1` |
| `LaserBeam` | `laser_beam` | `idle, warning, active, cooldown` | `1x1` |
| `Crusher` | `crusher_block` | `idle, warning, slamming, holding, returning` | `2x2` |
| `TimedGate` | `gate_timed` | `closed, opening, open, closing` | `2x3` |
| `Checkpoint` | `checkpoint_flag` | `inactive, active` | `1x2` |
| `FakePlatform` | `platform_fake` | `idle, warning, collapsing, fallen, resetting` | `3x1` |
| `DelayedSpike` | `spike_delayed` | `idle, warning, active, cooldown` | `1x1` |
| `ChainTrigger` | `trigger_chain` | `idle, armed, active, cooldown` | `1x1` |
| `AlternatingTrap` | `trigger_alternating` | `phaseA, phaseB` | `2x2` |
| `PhaseShiftTrap` | `trigger_phase_shift` | `phaseA, phaseB` | `3x2` |
| `DisappearingPlatform` | `platform_disappearing` | `idle, warning, collapsing, gone, resetting` | `3x1` |
| `ReverseGravityZone` | `zone_reverse_gravity` | `idle, active, cooldown` | `6x4` |
| `WindForceZone` | `zone_wind` | `idle, active, cooldown` | `8x4` |
| `ConveyorBelt` | `belt_conveyor` | `idle, active, cooldown` | `6x1` |
| `PrecisionTimingGate` | `gate_precision` | `closed, warning, open, closing` | `2x3` |
| `IllusionPlatform` | `platform_illusion` | `idle, revealed, solid, resetting` | `3x1` |
| `MemoryTrap` | `trap_memory` | `idle, active, success, fail` | `4x2` |
| `PunishmentTrap` | `trap_punishment` | `idle, warning, active` | `2x2` |
| `SoftFailTrap` | `trap_soft_fail` | `idle, triggered, cooldown` | `2x2` |

---

## What the editor will warn about (dev console)

Dev-only audit runs from `src/main.tsx`:
- **Missing states**: warns only when at least **one** state file exists for an assetId, but some required states are missing.
- **Mismatched dimensions**: warns if:
  - image height ≠ expected frame height
  - image width is not a multiple of expected frame width (sprite sheets allowed)


