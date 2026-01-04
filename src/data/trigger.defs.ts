import type { Size2 } from './shared.types'
import type { TriggerParamsByType, TriggerType } from './trigger.types'

export type TriggerCategory = 'base' | 'extreme'

export type TriggerPresetName = 'Normal' | 'Hard' | 'Insane'

export type FieldSpec =
  | {
      kind: 'ms'
      path: string
      label: string
      min?: number
      max?: number
      step?: number
      slider?: boolean
    }
  | {
      kind: 'number'
      path: string
      label: string
      min?: number
      max?: number
      step?: number
      slider?: boolean
    }
  | { kind: 'text'; path: string; label: string; placeholder?: string }
  | { kind: 'boolean'; path: string; label: string }
  | { kind: 'select'; path: string; label: string; options: Array<{ label: string; value: string }> }
  | { kind: 'vec2'; path: string; label: string; step?: number }

type DefBase = {
  category: TriggerCategory
  label: string
  color: string
  defaultSize: Size2
  fields: FieldSpec[]
}

export type TriggerDef = {
  [K in TriggerType]: DefBase & {
    type: K
    defaultParams: TriggerParamsByType[K]
    presets: Record<TriggerPresetName, TriggerParamsByType[K]>
  }
}[TriggerType]

export const TRIGGER_DEFS: TriggerDef[] = [
  {
    type: 'SpikeTrap',
    category: 'base',
    label: 'Spike Trap',
    color: '#e53e3e',
    defaultSize: { w: 1, h: 1 },
    defaultParams: { mode: 'timed', onMs: 140, offMs: 240, offsetMs: 0, lethal: true },
    presets: {
      Normal: { mode: 'timed', onMs: 220, offMs: 420, offsetMs: 0, lethal: true },
      Hard: { mode: 'timed', onMs: 140, offMs: 240, offsetMs: 0, lethal: true },
      Insane: { mode: 'timed', onMs: 70, offMs: 180, offsetMs: 0, lethal: true },
    },
    fields: [
      { kind: 'select', path: 'params.mode', label: 'Mode', options: [
        { label: 'Static', value: 'static' },
        { label: 'Timed', value: 'timed' },
      ] },
      { kind: 'ms', path: 'params.onMs', label: 'On (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offMs', label: 'Off (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offsetMs', label: 'Offset (ms)', min: 0, step: 1 },
      { kind: 'boolean', path: 'params.lethal', label: 'Lethal' },
    ],
  },
  {
    type: 'MovingPlatform',
    category: 'base',
    label: 'Moving Platform',
    color: '#38a169',
    defaultSize: { w: 3, h: 1 },
    defaultParams: {
      a: { x: 0, y: 0 },
      b: { x: 8, y: 0 },
      travelMs: 900,
      waitMs: 120,
      easing: 'easeInOut',
      loop: true,
    },
    presets: {
      Normal: {
        a: { x: 0, y: 0 },
        b: { x: 8, y: 0 },
        travelMs: 1200,
        waitMs: 180,
        easing: 'easeInOut',
        loop: true,
      },
      Hard: {
        a: { x: 0, y: 0 },
        b: { x: 8, y: 0 },
        travelMs: 900,
        waitMs: 120,
        easing: 'easeInOut',
        loop: true,
      },
      Insane: {
        a: { x: 0, y: 0 },
        b: { x: 8, y: 0 },
        travelMs: 520,
        waitMs: 0,
        easing: 'linear',
        loop: true,
      },
    },
    fields: [
      { kind: 'vec2', path: 'params.a', label: 'Offset A (cells)', step: 1 },
      { kind: 'vec2', path: 'params.b', label: 'Offset B (cells)', step: 1 },
      { kind: 'ms', path: 'params.travelMs', label: 'Travel (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.waitMs', label: 'Wait (ms)', min: 0, step: 1 },
      { kind: 'select', path: 'params.easing', label: 'Easing', options: [
        { label: 'Linear', value: 'linear' },
        { label: 'Ease In/Out', value: 'easeInOut' },
      ] },
      { kind: 'boolean', path: 'params.loop', label: 'Loop' },
    ],
  },
  {
    type: 'FallingFloor',
    category: 'base',
    label: 'Falling Floor',
    color: '#dd6b20',
    defaultSize: { w: 2, h: 1 },
    defaultParams: { armDelayMs: 120, fallMs: 220, resetMs: 1800, lethal: false },
    presets: {
      Normal: { armDelayMs: 220, fallMs: 300, resetMs: 2200, lethal: false },
      Hard: { armDelayMs: 120, fallMs: 220, resetMs: 1800, lethal: false },
      Insane: { armDelayMs: 60, fallMs: 160, resetMs: 1400, lethal: false },
    },
    fields: [
      { kind: 'ms', path: 'params.armDelayMs', label: 'Arm delay (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.fallMs', label: 'Fall (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.resetMs', label: 'Reset (ms)', min: 0, step: 1 },
      { kind: 'boolean', path: 'params.lethal', label: 'Lethal' },
    ],
  },
  {
    type: 'LaserBeam',
    category: 'base',
    label: 'Laser Beam',
    color: '#805ad5',
    defaultSize: { w: 1, h: 1 },
    defaultParams: {
      direction: 'right',
      lengthCells: 12,
      warmupMs: 120,
      onMs: 380,
      offMs: 380,
      offsetMs: 0,
      lethal: true,
    },
    presets: {
      Normal: {
        direction: 'right',
        lengthCells: 12,
        warmupMs: 250,
        onMs: 650,
        offMs: 650,
        offsetMs: 0,
        lethal: true,
      },
      Hard: {
        direction: 'right',
        lengthCells: 12,
        warmupMs: 150,
        onMs: 450,
        offMs: 380,
        offsetMs: 0,
        lethal: true,
      },
      Insane: {
        direction: 'right',
        lengthCells: 12,
        warmupMs: 90,
        onMs: 300,
        offMs: 260,
        offsetMs: 0,
        lethal: true,
      },
    },
    fields: [
      { kind: 'select', path: 'params.direction', label: 'Direction', options: [
        { label: 'Up', value: 'up' },
        { label: 'Down', value: 'down' },
        { label: 'Left', value: 'left' },
        { label: 'Right', value: 'right' },
      ] },
      { kind: 'number', path: 'params.lengthCells', label: 'Length (cells)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.warmupMs', label: 'Warmup (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.onMs', label: 'On (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offMs', label: 'Off (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offsetMs', label: 'Offset (ms)', min: 0, step: 1 },
      { kind: 'boolean', path: 'params.lethal', label: 'Lethal' },
    ],
  },
  {
    type: 'Crusher',
    category: 'base',
    label: 'Crusher',
    color: '#718096',
    defaultSize: { w: 2, h: 2 },
    defaultParams: {
      direction: 'down',
      travelCells: 6,
      slamMs: 140,
      holdMs: 90,
      returnMs: 420,
      lethal: true,
    },
    presets: {
      Normal: {
        direction: 'down',
        travelCells: 6,
        slamMs: 200,
        holdMs: 140,
        returnMs: 600,
        lethal: true,
      },
      Hard: {
        direction: 'down',
        travelCells: 6,
        slamMs: 140,
        holdMs: 90,
        returnMs: 420,
        lethal: true,
      },
      Insane: {
        direction: 'down',
        travelCells: 6,
        slamMs: 90,
        holdMs: 60,
        returnMs: 320,
        lethal: true,
      },
    },
    fields: [
      { kind: 'select', path: 'params.direction', label: 'Direction', options: [
        { label: 'Up', value: 'up' },
        { label: 'Down', value: 'down' },
        { label: 'Left', value: 'left' },
        { label: 'Right', value: 'right' },
      ] },
      { kind: 'number', path: 'params.travelCells', label: 'Travel (cells)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.slamMs', label: 'Slam (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.holdMs', label: 'Hold (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.returnMs', label: 'Return (ms)', min: 1, step: 1 },
      { kind: 'boolean', path: 'params.lethal', label: 'Lethal' },
    ],
  },
  {
    type: 'TimedGate',
    category: 'base',
    label: 'Timed Gate',
    color: '#4299e1',
    defaultSize: { w: 2, h: 3 },
    defaultParams: { initialState: 'closed', openMs: 180, closedMs: 680, offsetMs: 0 },
    presets: {
      Normal: { initialState: 'closed', openMs: 350, closedMs: 650, offsetMs: 0 },
      Hard: { initialState: 'closed', openMs: 180, closedMs: 680, offsetMs: 0 },
      Insane: { initialState: 'closed', openMs: 90, closedMs: 900, offsetMs: 0 },
    },
    fields: [
      { kind: 'select', path: 'params.initialState', label: 'Initial', options: [
        { label: 'Open', value: 'open' },
        { label: 'Closed', value: 'closed' },
      ] },
      { kind: 'ms', path: 'params.openMs', label: 'Open (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.closedMs', label: 'Closed (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offsetMs', label: 'Offset (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'Checkpoint',
    category: 'base',
    label: 'Checkpoint',
    color: '#ecc94b',
    defaultSize: { w: 1, h: 2 },
    defaultParams: { order: 0, label: '' },
    presets: {
      Normal: { order: 0, label: '' },
      Hard: { order: 0, label: '' },
      Insane: { order: 0, label: '' },
    },
    fields: [
      { kind: 'number', path: 'params.order', label: 'Order', min: 0, step: 1 },
      { kind: 'text', path: 'params.label', label: 'Label', placeholder: 'optional' },
    ],
  },
  {
    type: 'FakePlatform',
    category: 'base',
    label: 'Fake Platform',
    color: '#b83280',
    defaultSize: { w: 3, h: 1 },
    defaultParams: { collapseOnEnter: true, collapseDelayMs: 120, fallMs: 520, resetMs: 2200 },
    presets: {
      Normal: { collapseOnEnter: true, collapseDelayMs: 250, fallMs: 650, resetMs: 2600 },
      Hard: { collapseOnEnter: true, collapseDelayMs: 120, fallMs: 520, resetMs: 2200 },
      Insane: { collapseOnEnter: true, collapseDelayMs: 60, fallMs: 420, resetMs: 2000 },
    },
    fields: [
      { kind: 'boolean', path: 'params.collapseOnEnter', label: 'Collapse on enter' },
      { kind: 'ms', path: 'params.collapseDelayMs', label: 'Delay (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.fallMs', label: 'Fall (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.resetMs', label: 'Reset (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'DelayedSpike',
    category: 'extreme',
    label: 'Delayed Spike',
    color: '#fc8181',
    defaultSize: { w: 1, h: 1 },
    defaultParams: { delayMs: 90, activeMs: 70, cooldownMs: 520, jitterMs: 0, lethal: true },
    presets: {
      Normal: { delayMs: 140, activeMs: 120, cooldownMs: 600, jitterMs: 0, lethal: true },
      Hard: { delayMs: 90, activeMs: 70, cooldownMs: 520, jitterMs: 0, lethal: true },
      Insane: { delayMs: 45, activeMs: 45, cooldownMs: 450, jitterMs: 10, lethal: true },
    },
    fields: [
      { kind: 'ms', path: 'params.delayMs', label: 'Delay (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.activeMs', label: 'Active (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.cooldownMs', label: 'Cooldown (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.jitterMs', label: 'Jitter (ms)', min: 0, step: 1 },
      { kind: 'boolean', path: 'params.lethal', label: 'Lethal' },
    ],
  },
  {
    type: 'ChainTrigger',
    category: 'extreme',
    label: 'Chain Trigger',
    color: '#00d1b2',
    defaultSize: { w: 1, h: 1 },
    defaultParams: { mode: 'sequence', repeat: false, repeatDelayMs: 0, steps: [] },
    presets: {
      Normal: { mode: 'sequence', repeat: false, repeatDelayMs: 0, steps: [] },
      Hard: { mode: 'sequence', repeat: true, repeatDelayMs: 0, steps: [] },
      Insane: { mode: 'parallel', repeat: true, repeatDelayMs: 0, steps: [] },
    },
    fields: [
      { kind: 'select', path: 'params.mode', label: 'Mode', options: [
        { label: 'Sequence', value: 'sequence' },
        { label: 'Parallel', value: 'parallel' },
      ] },
      { kind: 'boolean', path: 'params.repeat', label: 'Repeat' },
      { kind: 'ms', path: 'params.repeatDelayMs', label: 'Repeat delay (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'AlternatingTrap',
    category: 'extreme',
    label: 'Alternating Trap',
    color: '#f6ad55',
    defaultSize: { w: 2, h: 2 },
    defaultParams: { periodMs: 800, dutyPct: 50, offsetMs: 0, groupA: [], groupB: [] },
    presets: {
      Normal: { periodMs: 1200, dutyPct: 50, offsetMs: 0, groupA: [], groupB: [] },
      Hard: { periodMs: 800, dutyPct: 50, offsetMs: 0, groupA: [], groupB: [] },
      Insane: { periodMs: 500, dutyPct: 50, offsetMs: 0, groupA: [], groupB: [] },
    },
    fields: [
      { kind: 'ms', path: 'params.periodMs', label: 'Period (ms)', min: 1, step: 1 },
      { kind: 'number', path: 'params.dutyPct', label: 'Duty (%)', min: 0, max: 100, step: 1, slider: true },
      { kind: 'ms', path: 'params.offsetMs', label: 'Offset (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'PhaseShiftTrap',
    category: 'extreme',
    label: 'Phase Shift Trap',
    color: '#9f7aea',
    defaultSize: { w: 3, h: 2 },
    defaultParams: {
      loop: true,
      phases: [
        { name: 'PhaseA', durationMs: 500, enable: [], disable: [] },
        { name: 'PhaseB', durationMs: 500, enable: [], disable: [] },
      ],
    },
    presets: {
      Normal: {
        loop: true,
        phases: [
          { name: 'PhaseA', durationMs: 800, enable: [], disable: [] },
          { name: 'PhaseB', durationMs: 800, enable: [], disable: [] },
        ],
      },
      Hard: {
        loop: true,
        phases: [
          { name: 'PhaseA', durationMs: 500, enable: [], disable: [] },
          { name: 'PhaseB', durationMs: 500, enable: [], disable: [] },
        ],
      },
      Insane: {
        loop: true,
        phases: [
          { name: 'PhaseA', durationMs: 300, enable: [], disable: [] },
          { name: 'PhaseB', durationMs: 300, enable: [], disable: [] },
        ],
      },
    },
    fields: [{ kind: 'boolean', path: 'params.loop', label: 'Loop phases' }],
  },
  {
    type: 'DisappearingPlatform',
    category: 'extreme',
    label: 'Disappearing Platform',
    color: '#f687b3',
    defaultSize: { w: 3, h: 1 },
    defaultParams: { disappearDelayMs: 120, disappearMs: 900, resetMs: 2200, warningFlashMs: 80 },
    presets: {
      Normal: { disappearDelayMs: 250, disappearMs: 1200, resetMs: 2500, warningFlashMs: 120 },
      Hard: { disappearDelayMs: 120, disappearMs: 900, resetMs: 2200, warningFlashMs: 80 },
      Insane: { disappearDelayMs: 60, disappearMs: 650, resetMs: 2000, warningFlashMs: 60 },
    },
    fields: [
      { kind: 'ms', path: 'params.disappearDelayMs', label: 'Delay (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.disappearMs', label: 'Disappear (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.resetMs', label: 'Reset (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.warningFlashMs', label: 'Warning flash (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'ReverseGravityZone',
    category: 'extreme',
    label: 'Reverse Gravity Zone',
    color: '#63b3ed',
    defaultSize: { w: 6, h: 4 },
    defaultParams: { strength: 1, durationMs: 420, cooldownMs: 0, affectOnEnter: true },
    presets: {
      Normal: { strength: 0.7, durationMs: 600, cooldownMs: 400, affectOnEnter: true },
      Hard: { strength: 1, durationMs: 420, cooldownMs: 0, affectOnEnter: true },
      Insane: { strength: 1.3, durationMs: 260, cooldownMs: 0, affectOnEnter: true },
    },
    fields: [
      { kind: 'number', path: 'params.strength', label: 'Strength', min: 0, step: 0.1 },
      { kind: 'ms', path: 'params.durationMs', label: 'Duration (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.cooldownMs', label: 'Cooldown (ms)', min: 0, step: 1 },
      { kind: 'boolean', path: 'params.affectOnEnter', label: 'Affect on enter' },
    ],
  },
  {
    type: 'WindForceZone',
    category: 'extreme',
    label: 'Wind Force Zone',
    color: '#68d391',
    defaultSize: { w: 8, h: 4 },
    defaultParams: { force: { x: 3, y: 0 }, durationMs: 400, cooldownMs: 0, alwaysOn: true },
    presets: {
      Normal: { force: { x: 2, y: 0 }, durationMs: 600, cooldownMs: 0, alwaysOn: true },
      Hard: { force: { x: 3, y: 0 }, durationMs: 400, cooldownMs: 0, alwaysOn: true },
      Insane: { force: { x: 4.5, y: 0 }, durationMs: 260, cooldownMs: 0, alwaysOn: true },
    },
    fields: [
      { kind: 'vec2', path: 'params.force', label: 'Force (units)', step: 0.5 },
      { kind: 'ms', path: 'params.durationMs', label: 'Duration (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.cooldownMs', label: 'Cooldown (ms)', min: 0, step: 1 },
      { kind: 'boolean', path: 'params.alwaysOn', label: 'Always on' },
    ],
  },
  {
    type: 'ConveyorBelt',
    category: 'extreme',
    label: 'Conveyor Belt',
    color: '#4fd1c5',
    defaultSize: { w: 6, h: 1 },
    defaultParams: { direction: 'right', speed: 1, onMs: 650, offMs: 280, offsetMs: 0 },
    presets: {
      Normal: { direction: 'right', speed: 0.6, onMs: 800, offMs: 400, offsetMs: 0 },
      Hard: { direction: 'right', speed: 1, onMs: 650, offMs: 280, offsetMs: 0 },
      Insane: { direction: 'right', speed: 1.6, onMs: 520, offMs: 200, offsetMs: 0 },
    },
    fields: [
      { kind: 'select', path: 'params.direction', label: 'Direction', options: [
        { label: 'Left', value: 'left' },
        { label: 'Right', value: 'right' },
      ] },
      { kind: 'number', path: 'params.speed', label: 'Speed', min: 0, step: 0.1 },
      { kind: 'ms', path: 'params.onMs', label: 'On (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offMs', label: 'Off (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offsetMs', label: 'Offset (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'PrecisionTimingGate',
    category: 'extreme',
    label: 'Precision Timing Gate',
    color: '#faf089',
    defaultSize: { w: 2, h: 3 },
    defaultParams: { cycleMs: 1000, openWindowMs: 60, offsetMs: 0, penaltyMs: 800 },
    presets: {
      Normal: { cycleMs: 1000, openWindowMs: 120, offsetMs: 0, penaltyMs: 800 },
      Hard: { cycleMs: 1000, openWindowMs: 60, offsetMs: 0, penaltyMs: 800 },
      Insane: { cycleMs: 1000, openWindowMs: 30, offsetMs: 0, penaltyMs: 1200 },
    },
    fields: [
      { kind: 'ms', path: 'params.cycleMs', label: 'Cycle (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.openWindowMs', label: 'Open window (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.offsetMs', label: 'Offset (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.penaltyMs', label: 'Penalty (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'IllusionPlatform',
    category: 'extreme',
    label: 'Illusion Platform',
    color: '#b794f4',
    defaultSize: { w: 3, h: 1 },
    defaultParams: { revealOnEnter: true, revealMs: 120, solidForMs: 120, resetMs: 2200 },
    presets: {
      Normal: { revealOnEnter: true, revealMs: 180, solidForMs: 250, resetMs: 2400 },
      Hard: { revealOnEnter: true, revealMs: 120, solidForMs: 120, resetMs: 2200 },
      Insane: { revealOnEnter: true, revealMs: 80, solidForMs: 80, resetMs: 2000 },
    },
    fields: [
      { kind: 'boolean', path: 'params.revealOnEnter', label: 'Reveal on enter' },
      { kind: 'ms', path: 'params.revealMs', label: 'Reveal (ms)', min: 0, step: 1 },
      { kind: 'ms', path: 'params.solidForMs', label: 'Solid for (ms)', min: 1, step: 1 },
      { kind: 'ms', path: 'params.resetMs', label: 'Reset (ms)', min: 0, step: 1 },
    ],
  },
  {
    type: 'MemoryTrap',
    category: 'extreme',
    label: 'Memory Trap',
    color: '#cbd5e0',
    defaultSize: { w: 4, h: 2 },
    defaultParams: { patternId: 'default', stepMs: 250, scrambleOnFail: true, punishOnFail: true },
    presets: {
      Normal: { patternId: 'default', stepMs: 350, scrambleOnFail: true, punishOnFail: false },
      Hard: { patternId: 'default', stepMs: 250, scrambleOnFail: true, punishOnFail: true },
      Insane: { patternId: 'default', stepMs: 140, scrambleOnFail: true, punishOnFail: true },
    },
    fields: [
      { kind: 'text', path: 'params.patternId', label: 'Pattern ID', placeholder: 'default' },
      { kind: 'ms', path: 'params.stepMs', label: 'Step (ms)', min: 1, step: 1 },
      { kind: 'boolean', path: 'params.scrambleOnFail', label: 'Scramble on fail' },
      { kind: 'boolean', path: 'params.punishOnFail', label: 'Punish on fail' },
    ],
  },
  {
    type: 'PunishmentTrap',
    category: 'extreme',
    label: 'Punishment Trap',
    color: '#feb2b2',
    defaultSize: { w: 2, h: 2 },
    defaultParams: { penaltyMs: 1200, escalation: 'linear', maxStacks: 5 },
    presets: {
      Normal: { penaltyMs: 800, escalation: 'linear', maxStacks: 3 },
      Hard: { penaltyMs: 1200, escalation: 'linear', maxStacks: 5 },
      Insane: { penaltyMs: 1600, escalation: 'exponential', maxStacks: 8 },
    },
    fields: [
      { kind: 'ms', path: 'params.penaltyMs', label: 'Penalty (ms)', min: 0, step: 1 },
      { kind: 'select', path: 'params.escalation', label: 'Escalation', options: [
        { label: 'Linear', value: 'linear' },
        { label: 'Exponential', value: 'exponential' },
      ] },
      { kind: 'number', path: 'params.maxStacks', label: 'Max stacks', min: 1, step: 1 },
    ],
  },
  {
    type: 'SoftFailTrap',
    category: 'extreme',
    label: 'Soft Fail Trap',
    color: '#81e6d9',
    defaultSize: { w: 2, h: 2 },
    defaultParams: { delayMs: 120, teleportTo: { x: 0, y: 0 }, stunMs: 250, message: 'soft fail' },
    presets: {
      Normal: { delayMs: 200, teleportTo: { x: 0, y: 0 }, stunMs: 250, message: 'soft fail' },
      Hard: { delayMs: 120, teleportTo: { x: 0, y: 0 }, stunMs: 250, message: 'soft fail' },
      Insane: { delayMs: 60, teleportTo: { x: 0, y: 0 }, stunMs: 350, message: 'soft fail' },
    },
    fields: [
      { kind: 'ms', path: 'params.delayMs', label: 'Delay (ms)', min: 0, step: 1 },
      { kind: 'vec2', path: 'params.teleportTo', label: 'Teleport to (cells)', step: 1 },
      { kind: 'ms', path: 'params.stunMs', label: 'Stun (ms)', min: 0, step: 1 },
      { kind: 'text', path: 'params.message', label: 'Message', placeholder: 'optional' },
    ],
  },
] as const

export const TRIGGER_DEF_BY_TYPE: Record<TriggerType, TriggerDef> = Object.fromEntries(
  TRIGGER_DEFS.map((d) => [d.type, d]),
) as Record<TriggerType, TriggerDef>


