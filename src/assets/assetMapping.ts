import type { TileId } from '../data/tile.types'
import type { TriggerType } from '../data/trigger.types'

export const TILE_VISUAL_STATES = ['default'] as const
export type TileVisualState = (typeof TILE_VISUAL_STATES)[number]

export const TRIGGER_VISUAL_STATES = [
  'idle',
  'warning',
  'active',
  'cooldown',
  'moving',
  'waiting',
  'armed',
  'falling',
  'resetting',
  'slamming',
  'holding',
  'returning',
  'open',
  'closed',
  'opening',
  'closing',
  'inactive',
  'collapsing',
  'fallen',
  'gone',
  'revealed',
  'solid',
  'phaseA',
  'phaseB',
  'success',
  'fail',
  'triggered',
] as const

export type TriggerVisualState = (typeof TRIGGER_VISUAL_STATES)[number]

export type TileAssetSpec = {
  assetId: string
  states: readonly TileVisualState[]
  defaultState: TileVisualState
}

export type TriggerAssetSpec = {
  assetId: string
  states: readonly TriggerVisualState[]
  defaultState: TriggerVisualState
}

// NOTE: This is the asset contract the external asset pipeline should follow.
// Put final images under:
// - src/assets/tiles/<assetId>/<state>.png
// - src/assets/triggers/<assetId>/<state>.png

export const TILE_ASSETS = {
  ground_solid: { assetId: 'tile_ground_solid', states: ['default'], defaultState: 'default' },
  ground_dark: { assetId: 'tile_ground_dark', states: ['default'], defaultState: 'default' },
  platform: { assetId: 'tile_platform', states: ['default'], defaultState: 'default' },
  platform_ice: { assetId: 'tile_platform_ice', states: ['default'], defaultState: 'default' },
  deco_marker: { assetId: 'tile_deco_marker', states: ['default'], defaultState: 'default' },
  deco_warning: { assetId: 'tile_deco_warning', states: ['default'], defaultState: 'default' },
} satisfies Record<TileId, TileAssetSpec>

export const TRIGGER_ASSETS = {
  SpikeTrap: { assetId: 'spike_basic', states: ['idle', 'warning', 'active', 'cooldown'], defaultState: 'idle' },
  MovingPlatform: { assetId: 'platform_moving', states: ['idle', 'moving', 'waiting'], defaultState: 'idle' },
  FallingFloor: {
    assetId: 'floor_falling',
    states: ['idle', 'armed', 'warning', 'falling', 'resetting'],
    defaultState: 'idle',
  },
  LaserBeam: { assetId: 'laser_beam', states: ['idle', 'warning', 'active', 'cooldown'], defaultState: 'idle' },
  Crusher: { assetId: 'crusher_block', states: ['idle', 'warning', 'slamming', 'holding', 'returning'], defaultState: 'idle' },
  TimedGate: { assetId: 'gate_timed', states: ['closed', 'opening', 'open', 'closing'], defaultState: 'closed' },
  Checkpoint: { assetId: 'checkpoint_flag', states: ['inactive', 'active'], defaultState: 'inactive' },
  FakePlatform: { assetId: 'platform_fake', states: ['idle', 'warning', 'collapsing', 'fallen', 'resetting'], defaultState: 'idle' },

  DelayedSpike: { assetId: 'spike_delayed', states: ['idle', 'warning', 'active', 'cooldown'], defaultState: 'idle' },
  ChainTrigger: { assetId: 'trigger_chain', states: ['idle', 'armed', 'active', 'cooldown'], defaultState: 'idle' },
  AlternatingTrap: { assetId: 'trigger_alternating', states: ['phaseA', 'phaseB'], defaultState: 'phaseA' },
  PhaseShiftTrap: { assetId: 'trigger_phase_shift', states: ['phaseA', 'phaseB'], defaultState: 'phaseA' },
  DisappearingPlatform: {
    assetId: 'platform_disappearing',
    states: ['idle', 'warning', 'collapsing', 'gone', 'resetting'],
    defaultState: 'idle',
  },
  ReverseGravityZone: { assetId: 'zone_reverse_gravity', states: ['idle', 'active', 'cooldown'], defaultState: 'idle' },
  WindForceZone: { assetId: 'zone_wind', states: ['idle', 'active', 'cooldown'], defaultState: 'idle' },
  ConveyorBelt: { assetId: 'belt_conveyor', states: ['idle', 'active', 'cooldown'], defaultState: 'active' },
  PrecisionTimingGate: { assetId: 'gate_precision', states: ['closed', 'warning', 'open', 'closing'], defaultState: 'closed' },
  IllusionPlatform: { assetId: 'platform_illusion', states: ['idle', 'revealed', 'solid', 'resetting'], defaultState: 'idle' },
  MemoryTrap: { assetId: 'trap_memory', states: ['idle', 'active', 'success', 'fail'], defaultState: 'idle' },
  PunishmentTrap: { assetId: 'trap_punishment', states: ['idle', 'warning', 'active'], defaultState: 'idle' },
  SoftFailTrap: { assetId: 'trap_soft_fail', states: ['idle', 'triggered', 'cooldown'], defaultState: 'idle' },
} satisfies Record<TriggerType, TriggerAssetSpec>

export function getTileAssetSpec(tileId: TileId): TileAssetSpec {
  return TILE_ASSETS[tileId]
}

export function getTriggerAssetSpec(type: TriggerType): TriggerAssetSpec {
  return TRIGGER_ASSETS[type]
}


