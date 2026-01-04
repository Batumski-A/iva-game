import type { Level, LevelItem } from '../data/level.types'
import type { Vec2 } from '../data/shared.types'
import type { TriggerId, TriggerInstance, TriggerType } from '../data/trigger.types'
import type { TriggerVisualState } from '../assets/assetMapping'
import type { SoundEventId } from '../assets/soundMapping'

// ============================================================
// PHASE 7: RUNTIME DESIGN ONLY (NO EXECUTION IMPLEMENTATION)
// ============================================================
//
// This file defines interfaces and event contracts for the future runtime.
// Do NOT implement gameplay, physics, or simulation here yet.

// --- Time model ---
export type Ms = number

export type EngineTick = {
  nowMs: Ms
  dtMs: Ms
}

// --- Geometry ---
export type Aabb = {
  x: number
  y: number
  w: number
  h: number
}

// --- Entities (future) ---
export type EntityId = string

export type Entity = {
  id: EntityId
  aabb: Aabb
  vel: Vec2
}

// --- Collision design ---
export type CollisionContact = {
  normal: Vec2
  penetration: number
  colliderItemId: string
}

export type CollisionResult = {
  resolvedAabb: Aabb
  contacts: CollisionContact[]
  grounded: boolean
}

export interface CollisionResolver {
  // Resolve collisions between an entity AABB and level colliders/solid tiles.
  // NOTE: Implementation will come later (phase >7).
  resolve(level: Level, entity: Entity, tick: EngineTick): CollisionResult
}

// --- Trigger runtime design ---
export type TriggerRuntimeState = {
  enabled: boolean
  // Additional per-trigger-type runtime fields will exist later (timers, phase indices, etc.)
  // Keep this backend-ready and deterministic.
  data: Record<string, unknown>
}

export type TriggerEvent =
  | { kind: 'OnEnter'; triggerId: TriggerId; entityId: EntityId }
  | { kind: 'OnExit'; triggerId: TriggerId; entityId: EntityId }
  | { kind: 'OnTimer'; triggerId: TriggerId }
  | { kind: 'Signal'; signal: string }

export type TriggerExecutionContext = {
  tick: EngineTick
  level: Level
  // Current trigger states by id (mutable via returned diffs only).
  triggerStateById: Record<TriggerId, TriggerRuntimeState>
}

export type TriggerCommand =
  | { kind: 'SetEnabled'; targetId: TriggerId; enabled: boolean; delayMs: Ms }
  | { kind: 'PulseEnabled'; targetId: TriggerId; delayMs: Ms; durationMs: Ms }
  | { kind: 'EmitSignal'; signal: string; delayMs: Ms }
  | { kind: 'PlaySound'; soundEvent: SoundEventId; volume?: number; delayMs: Ms }

export type TriggerStepResult = {
  // Pure, deterministic list of commands to be scheduled/applied by the runtime.
  commands: TriggerCommand[]
  // Optional state patch, keyed by triggerId.
  statePatch?: Record<TriggerId, TriggerRuntimeState>
}

export interface TriggerExecutor {
  // Create default runtime state for a trigger instance.
  init(trigger: TriggerInstance): TriggerRuntimeState

  // Advance internal timers/state and emit commands based on time.
  tick(ctx: TriggerExecutionContext): TriggerStepResult

  // Handle discrete events: OnEnter/OnExit/Signal/etc.
  handleEvent(ctx: TriggerExecutionContext, event: TriggerEvent): TriggerStepResult

  // Validate trigger references (links/hooks/chain refs) at runtime load time.
  // Should mirror editor validation but be strict in runtime.
  validate(level: Level): { ok: true } | { ok: false; errors: string[] }
}

// --- Visual state design (asset selection) ---
export type VisualStateContext = {
  tick: EngineTick
  level: Level
  triggerStateById: Record<TriggerId, TriggerRuntimeState>
}

export type ItemVisual =
  | { kind: 'tile'; itemId: string; state: 'default' }
  | { kind: 'trigger'; itemId: string; type: TriggerType; state: TriggerVisualState }

export interface VisualStateResolver {
  // Decide which visual state should be shown for a given item based on runtime state/time.
  // IMPORTANT: This must be deterministic.
  resolveItem(level: Level, item: LevelItem, ctx: VisualStateContext): ItemVisual | null
}

// --- Sound hooks design (no implementation) ---
export type SoundEvent =
  | { kind: 'Play'; soundEvent: SoundEventId; filename: string; volume?: number }
  | { kind: 'Stop'; soundEvent: SoundEventId }

export interface SoundEventSink {
  emit(event: SoundEvent): void
}

export interface SoundEventRouter {
  // Deterministically choose which file/variation to play for a given sound event.
  // Example filenames: var_01.wav, var_02.wav, ...
  //
  // `availableFiles` comes from the asset pipeline (or virtual overrides).
  route(event: SoundEventId, availableFiles: string[], tick: EngineTick): { filename: string; volume?: number } | null
}

// --- Stream / AI extension points (design only) ---
export type LiveInjectionEvent =
  | { kind: 'EnableTrigger'; triggerId: TriggerId }
  | { kind: 'DisableTrigger'; triggerId: TriggerId }
  | { kind: 'SetParam'; triggerId: TriggerId; path: string; value: unknown }
  | { kind: 'InjectTrigger'; trigger: TriggerInstance }

export interface LiveEventSource {
  // Future: TikTok live, websocket, replay logs, etc.
  // Returns buffered events since last poll.
  poll(nowMs: Ms): LiveInjectionEvent[]
}


