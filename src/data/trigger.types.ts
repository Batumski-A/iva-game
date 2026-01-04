import type { Ms, Size2, Vec2 } from './shared.types'

export type TriggerId = string

export const TRIGGER_TYPES = [
  'SpikeTrap',
  'MovingPlatform',
  'FallingFloor',
  'LaserBeam',
  'Crusher',
  'TimedGate',
  'Checkpoint',
  'FakePlatform',
  'DelayedSpike',
  'ChainTrigger',
  'AlternatingTrap',
  'PhaseShiftTrap',
  'DisappearingPlatform',
  'ReverseGravityZone',
  'WindForceZone',
  'ConveyorBelt',
  'PrecisionTimingGate',
  'IllusionPlatform',
  'MemoryTrap',
  'PunishmentTrap',
  'SoftFailTrap',
] as const

export type TriggerType = (typeof TRIGGER_TYPES)[number]

export type TriggerHookName = 'onEnter' | 'onExit' | 'onTimer'

export type TriggerLinkAction = 'pulse' | 'enable' | 'disable' | 'toggle'

export type TriggerLink = {
  hook: TriggerHookName
  action: TriggerLinkAction
  targetId: TriggerId
  delayMs: Ms
  durationMs?: Ms
}

export type TriggerAction =
  | { kind: 'EnableTrigger'; targetId: TriggerId; delayMs: Ms }
  | { kind: 'DisableTrigger'; targetId: TriggerId; delayMs: Ms }
  | { kind: 'ToggleTrigger'; targetId: TriggerId; delayMs: Ms }
  | { kind: 'PulseTrigger'; targetId: TriggerId; delayMs: Ms; durationMs: Ms }
  | { kind: 'EmitSignal'; signal: string; delayMs: Ms }

export type TriggerHooks = {
  onEnter: TriggerAction[]
  onExit: TriggerAction[]
  onTimer: TriggerAction[]
}

export function createEmptyTriggerHooks(): TriggerHooks {
  return { onEnter: [], onExit: [], onTimer: [] }
}

export type SpikeTrapParams = {
  mode: 'static' | 'timed'
  onMs: Ms
  offMs: Ms
  offsetMs: Ms
  lethal: boolean
}

export type MovingPlatformParams = {
  a: Vec2
  b: Vec2
  travelMs: Ms
  waitMs: Ms
  easing: 'linear' | 'easeInOut'
  loop: boolean
}

export type FallingFloorParams = {
  armDelayMs: Ms
  fallMs: Ms
  resetMs: Ms
  lethal: boolean
}

export type LaserBeamParams = {
  direction: 'up' | 'down' | 'left' | 'right'
  lengthCells: number
  warmupMs: Ms
  onMs: Ms
  offMs: Ms
  offsetMs: Ms
  lethal: boolean
}

export type CrusherParams = {
  direction: 'up' | 'down' | 'left' | 'right'
  travelCells: number
  slamMs: Ms
  holdMs: Ms
  returnMs: Ms
  lethal: boolean
}

export type TimedGateParams = {
  initialState: 'open' | 'closed'
  openMs: Ms
  closedMs: Ms
  offsetMs: Ms
}

export type CheckpointParams = {
  order: number
  label: string
}

export type FakePlatformParams = {
  collapseOnEnter: boolean
  collapseDelayMs: Ms
  fallMs: Ms
  resetMs: Ms
}

export type DelayedSpikeParams = {
  delayMs: Ms
  activeMs: Ms
  cooldownMs: Ms
  jitterMs: Ms
  lethal: boolean
}

export type ChainTriggerStep = {
  targetId: TriggerId
  action: TriggerLinkAction
  delayMs: Ms
  durationMs?: Ms
}

export type ChainTriggerParams = {
  mode: 'sequence' | 'parallel'
  repeat: boolean
  repeatDelayMs: Ms
  steps: ChainTriggerStep[]
}

export type AlternatingTrapParams = {
  periodMs: Ms
  dutyPct: number
  offsetMs: Ms
  groupA: TriggerId[]
  groupB: TriggerId[]
}

export type PhaseShiftPhase = {
  name: string
  durationMs: Ms
  enable: TriggerId[]
  disable: TriggerId[]
}

export type PhaseShiftTrapParams = {
  loop: boolean
  phases: PhaseShiftPhase[]
}

export type DisappearingPlatformParams = {
  disappearDelayMs: Ms
  disappearMs: Ms
  resetMs: Ms
  warningFlashMs: Ms
}

export type ReverseGravityZoneParams = {
  strength: number
  durationMs: Ms
  cooldownMs: Ms
  affectOnEnter: boolean
}

export type WindForceZoneParams = {
  force: Vec2
  durationMs: Ms
  cooldownMs: Ms
  alwaysOn: boolean
}

export type ConveyorBeltParams = {
  direction: 'left' | 'right'
  speed: number
  onMs: Ms
  offMs: Ms
  offsetMs: Ms
}

export type PrecisionTimingGateParams = {
  cycleMs: Ms
  openWindowMs: Ms
  offsetMs: Ms
  penaltyMs: Ms
}

export type IllusionPlatformParams = {
  revealOnEnter: boolean
  revealMs: Ms
  solidForMs: Ms
  resetMs: Ms
}

export type MemoryTrapParams = {
  patternId: string
  stepMs: Ms
  scrambleOnFail: boolean
  punishOnFail: boolean
}

export type PunishmentTrapParams = {
  penaltyMs: Ms
  escalation: 'linear' | 'exponential'
  maxStacks: number
}

export type SoftFailTrapParams = {
  delayMs: Ms
  teleportTo: Vec2
  stunMs: Ms
  message: string
}

export type TriggerParamsByType = {
  SpikeTrap: SpikeTrapParams
  MovingPlatform: MovingPlatformParams
  FallingFloor: FallingFloorParams
  LaserBeam: LaserBeamParams
  Crusher: CrusherParams
  TimedGate: TimedGateParams
  Checkpoint: CheckpointParams
  FakePlatform: FakePlatformParams
  DelayedSpike: DelayedSpikeParams
  ChainTrigger: ChainTriggerParams
  AlternatingTrap: AlternatingTrapParams
  PhaseShiftTrap: PhaseShiftTrapParams
  DisappearingPlatform: DisappearingPlatformParams
  ReverseGravityZone: ReverseGravityZoneParams
  WindForceZone: WindForceZoneParams
  ConveyorBelt: ConveyorBeltParams
  PrecisionTimingGate: PrecisionTimingGateParams
  IllusionPlatform: IllusionPlatformParams
  MemoryTrap: MemoryTrapParams
  PunishmentTrap: PunishmentTrapParams
  SoftFailTrap: SoftFailTrapParams
}

export type TriggerCommon = {
  kind: 'trigger'
  id: TriggerId
  layerId: 'Triggers'
  type: TriggerType
  name?: string
  enabled: boolean
  pos: Vec2
  size: Size2
  rotationDeg: number
  links: TriggerLink[]
  hooks: TriggerHooks
}

export type TriggerInstance = {
  [K in TriggerType]: TriggerCommon & { type: K; params: TriggerParamsByType[K] }
}[TriggerType]


