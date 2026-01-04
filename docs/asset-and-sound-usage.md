# Phase 9 — Asset & Sound Usage (lightweight)

This is **documentation only**. Runtime execution is **not implemented** yet.

Sources of truth:
- Visual states per trigger: `src/assets/assetMapping.ts`
- Sound events list/descriptions: `src/assets/soundMapping.ts`

---

## Visual state semantics (meaning)

These names are **semantic contracts** used by AI generation + future runtime:

- **idle**: safe / neutral / off (default)
- **warning**: a clear telegraph that danger is imminent
- **active**: dangerous / on / lethal / enabled
- **cooldown**: post-action recovery / inactive after active
- **moving**: platform or part is currently moving
- **waiting**: platform or part is paused between moves
- **armed**: trap is primed after onEnter or timing setup
- **falling**: falling floor/platform is dropping
- **resetting**: returning to default state
- **slamming / holding / returning**: crusher motion phases
- **open / closed / opening / closing**: gates
- **inactive**: checkpoint not yet activated
- **triggered**: one-shot trap activation moment (soft fail)
- **phaseA / phaseB**: alternating/phase traps visual phase indicators
- **success / fail**: memory/puzzle feedback

---

## Trigger → visual states used (exact)

Use the states exactly as defined in `assetMapping.ts`:

- SpikeTrap: `idle, warning, active, cooldown`
- DelayedSpike: `idle, warning, active, cooldown`
- LaserBeam: `idle, warning, active, cooldown`
- Crusher: `idle, warning, slamming, holding, returning`
- TimedGate: `closed, opening, open, closing`
- PrecisionTimingGate: `closed, warning, open, closing`
- MovingPlatform: `idle, moving, waiting`
- FallingFloor: `idle, armed, warning, falling, resetting`
- FakePlatform: `idle, warning, collapsing, fallen, resetting`
- DisappearingPlatform: `idle, warning, collapsing, gone, resetting`
- IllusionPlatform: `idle, revealed, solid, resetting`
- ChainTrigger: `idle, armed, active, cooldown`
- AlternatingTrap: `phaseA, phaseB`
- PhaseShiftTrap: `phaseA, phaseB`
- ReverseGravityZone: `idle, active, cooldown`
- WindForceZone: `idle, active, cooldown`
- ConveyorBelt: `idle, active, cooldown`
- MemoryTrap: `idle, active, success, fail`
- PunishmentTrap: `idle, warning, active`
- SoftFailTrap: `idle, triggered, cooldown`
- Checkpoint: `inactive, active`

---

## Sound events (required set)

The editor defines these sound events (see `src/assets/soundMapping.ts`):

- spike_warning
- spike_activate
- level_fail
- level_complete
- laser_warning
- laser_activate
- gate_open
- gate_close
- checkpoint
- trap_trigger

### Timing assumptions (future runtime)
- **warning** sounds should be short and readable (typically 50–250ms)
- **activate** sounds should be sharp/impactful (50–250ms)
- **level_fail** can be slightly longer (150–400ms), no music/vocals
- **level_complete** can be 150–400ms, still “SFX”, not a song

---

## Dimensions + anchors (recap)

See `docs/asset-production-support.md` for the complete contract.

Key points:
- Assets are **top-left anchored** to the grid cell position.
- Recommended authoring is **16 or 32 px-per-cell**.
- All states for the same `assetId` should use the **same** px-per-cell.
- Sprite sheets are allowed (horizontal strips); frame order is left-to-right.


