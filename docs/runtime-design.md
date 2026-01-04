# Phase 7 — Runtime Execution Design (DESIGN ONLY)

This document specifies the **future runtime architecture**. There is **no gameplay execution implemented yet**.

Related design code (interfaces only):
- `src/engine/runtime.interfaces.ts`

---

## High-level runtime data flow (future)

```mermaid
flowchart LR
  levelJson[LevelJSON] --> levelModel[LevelModel]
  levelModel --> collision[CollisionResolver]
  levelModel --> triggers[TriggerExecutor]
  triggers --> commandQueue[CommandScheduler]
  commandQueue --> triggers
  triggers --> visualState[VisualStateResolver]
  visualState --> renderer[Renderer]
  triggers --> sound[SoundEventSink]
  live[LiveEventSource] --> triggers
```

---

## Core principles

- **Determinism**: Runtime must be deterministic given:
  - level JSON
  - input timeline
  - tick timeline
  - live injection event timeline (if enabled in future)
- **Separation of concerns**:
  - Collision is isolated from trigger execution
  - Trigger execution produces **commands**, not side effects
  - Visuals are resolved by **state**, not by ad-hoc drawing logic
- **Backend-ready**:
  - All trigger state changes are representable as JSON diffs/events (for persistence/replay)

---

## Interfaces (summary)

### TriggerExecutor (design)
Responsibilities:
- Initialize per-trigger runtime state
- Advance timers each tick
- Apply events (`OnEnter`, `OnExit`, `Signal`, etc.)
- Emit scheduled commands (enable/disable/pulse/emit signal/play sound)
- Validate references strictly at load time

See: `src/engine/runtime.interfaces.ts` (`TriggerExecutor`, `TriggerCommand`, `TriggerEvent`).

### CollisionResolver (design)
Responsibilities:
- Resolve entity AABB against solid colliders/tiles
- Produce contacts + grounded state

See: `src/engine/runtime.interfaces.ts` (`CollisionResolver`, `CollisionResult`).

### VisualStateResolver (design)
Responsibilities:
- Compute **visual state** for each item:
  - Trigger: `idle/warning/active/cooldown/...`
  - Tile: `default`
- Must be deterministic
- Renderer becomes a thin layer: `(assetId,state) -> image`

See: `src/engine/runtime.interfaces.ts` (`VisualStateResolver`, `ItemVisual`).

### Sound hooks (design)
Responsibilities:
- Trigger execution can request sound via commands
- **SoundEventRouter** chooses which variation/file to play (deterministic)
- Sink decides how to play (WebAudio, Howler, etc.) later
- Sound events are defined in `src/assets/soundMapping.ts`

See: `src/engine/runtime.interfaces.ts` (`SoundEventRouter`, `SoundEventSink`, `SoundEvent`).

---

## Stream & AI extension points (design only)

### TikTok LIVE trigger injection (future)
`LiveEventSource.poll(nowMs)` yields events like:
- enable/disable trigger
- set parameter (path/value)
- inject a new trigger instance

Rules (future):
- Live events are appended to a deterministic event log
- Rate limits + sandbox rules prevent “softlocks” (e.g., disabling all checkpoints)

### AI asset generator / AI sound generator (future)
Non-runtime tooling concepts:
- Asset generation tool reads `docs/asset-production-support.md` + `src/assets/assetMapping.ts`
- Produces the required folder/file structure automatically
- Optional metadata (future) for animation FPS, loops, etc.

---

## What is explicitly NOT included yet

- Player controller
- Physics
- Trigger simulation/activation logic
- Camera follow logic
- Checkpoint / respawn execution


