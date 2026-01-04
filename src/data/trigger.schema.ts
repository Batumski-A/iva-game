import { z } from 'zod'
import { TRIGGER_TYPES } from './trigger.types'

const zMs = z.number().int().min(0)

const zGridVec2 = z.object({
  x: z.number().int(),
  y: z.number().int(),
})

const zGridSize2 = z.object({
  w: z.number().int().min(1),
  h: z.number().int().min(1),
})

const zVec2 = z.object({
  x: z.number(),
  y: z.number(),
})

const zTriggerType = z.enum(TRIGGER_TYPES)

const zTriggerHookName = z.enum(['onEnter', 'onExit', 'onTimer'])
const zTriggerLinkAction = z.enum(['pulse', 'enable', 'disable', 'toggle'])

const zTriggerLink = z.object({
  hook: zTriggerHookName,
  action: zTriggerLinkAction,
  targetId: z.string().min(1),
  delayMs: zMs,
  durationMs: zMs.optional(),
})

const zTriggerAction = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('EnableTrigger'), targetId: z.string().min(1), delayMs: zMs }),
  z.object({ kind: z.literal('DisableTrigger'), targetId: z.string().min(1), delayMs: zMs }),
  z.object({ kind: z.literal('ToggleTrigger'), targetId: z.string().min(1), delayMs: zMs }),
  z.object({
    kind: z.literal('PulseTrigger'),
    targetId: z.string().min(1),
    delayMs: zMs,
    durationMs: zMs,
  }),
  z.object({ kind: z.literal('EmitSignal'), signal: z.string().min(1), delayMs: zMs }),
])

const zTriggerHooks = z.object({
  onEnter: z.array(zTriggerAction),
  onExit: z.array(zTriggerAction),
  onTimer: z.array(zTriggerAction),
})

const zTriggerCommon = z.object({
  kind: z.literal('trigger'),
  id: z.string().min(1),
  layerId: z.literal('Triggers'),
  type: zTriggerType,
  name: z.string().optional(),
  enabled: z.boolean(),
  pos: zGridVec2,
  size: zGridSize2,
  rotationDeg: z.number(),
  links: z.array(zTriggerLink),
  hooks: zTriggerHooks,
})

export const zTriggerInstance = z.discriminatedUnion('type', [
  zTriggerCommon.extend({
    type: z.literal('SpikeTrap'),
    params: z.object({
      mode: z.enum(['static', 'timed']),
      onMs: zMs,
      offMs: zMs,
      offsetMs: zMs,
      lethal: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('MovingPlatform'),
    params: z.object({
      a: zVec2,
      b: zVec2,
      travelMs: zMs,
      waitMs: zMs,
      easing: z.enum(['linear', 'easeInOut']),
      loop: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('FallingFloor'),
    params: z.object({
      armDelayMs: zMs,
      fallMs: zMs,
      resetMs: zMs,
      lethal: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('LaserBeam'),
    params: z.object({
      direction: z.enum(['up', 'down', 'left', 'right']),
      lengthCells: z.number().int().min(1),
      warmupMs: zMs,
      onMs: zMs,
      offMs: zMs,
      offsetMs: zMs,
      lethal: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('Crusher'),
    params: z.object({
      direction: z.enum(['up', 'down', 'left', 'right']),
      travelCells: z.number().int().min(1),
      slamMs: zMs,
      holdMs: zMs,
      returnMs: zMs,
      lethal: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('TimedGate'),
    params: z.object({
      initialState: z.enum(['open', 'closed']),
      openMs: zMs,
      closedMs: zMs,
      offsetMs: zMs,
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('Checkpoint'),
    params: z.object({
      order: z.number().int().min(0),
      label: z.string(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('FakePlatform'),
    params: z.object({
      collapseOnEnter: z.boolean(),
      collapseDelayMs: zMs,
      fallMs: zMs,
      resetMs: zMs,
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('DelayedSpike'),
    params: z.object({
      delayMs: zMs,
      activeMs: zMs,
      cooldownMs: zMs,
      jitterMs: zMs,
      lethal: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('ChainTrigger'),
    params: z.object({
      mode: z.enum(['sequence', 'parallel']),
      repeat: z.boolean(),
      repeatDelayMs: zMs,
      steps: z.array(
        z.object({
          targetId: z.string().min(1),
          action: zTriggerLinkAction,
          delayMs: zMs,
          durationMs: zMs.optional(),
        }),
      ),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('AlternatingTrap'),
    params: z.object({
      periodMs: zMs.min(1),
      dutyPct: z.number().min(0).max(100),
      offsetMs: zMs,
      groupA: z.array(z.string().min(1)),
      groupB: z.array(z.string().min(1)),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('PhaseShiftTrap'),
    params: z.object({
      loop: z.boolean(),
      phases: z.array(
        z.object({
          name: z.string().min(1),
          durationMs: zMs.min(1),
          enable: z.array(z.string().min(1)),
          disable: z.array(z.string().min(1)),
        }),
      ),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('DisappearingPlatform'),
    params: z.object({
      disappearDelayMs: zMs,
      disappearMs: zMs,
      resetMs: zMs,
      warningFlashMs: zMs,
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('ReverseGravityZone'),
    params: z.object({
      strength: z.number().min(0),
      durationMs: zMs,
      cooldownMs: zMs,
      affectOnEnter: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('WindForceZone'),
    params: z.object({
      force: zVec2,
      durationMs: zMs,
      cooldownMs: zMs,
      alwaysOn: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('ConveyorBelt'),
    params: z.object({
      direction: z.enum(['left', 'right']),
      speed: z.number().min(0),
      onMs: zMs,
      offMs: zMs,
      offsetMs: zMs,
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('PrecisionTimingGate'),
    params: z.object({
      cycleMs: zMs.min(1),
      openWindowMs: zMs.min(1),
      offsetMs: zMs,
      penaltyMs: zMs,
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('IllusionPlatform'),
    params: z.object({
      revealOnEnter: z.boolean(),
      revealMs: zMs,
      solidForMs: zMs,
      resetMs: zMs,
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('MemoryTrap'),
    params: z.object({
      patternId: z.string(),
      stepMs: zMs.min(1),
      scrambleOnFail: z.boolean(),
      punishOnFail: z.boolean(),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('PunishmentTrap'),
    params: z.object({
      penaltyMs: zMs,
      escalation: z.enum(['linear', 'exponential']),
      maxStacks: z.number().int().min(1),
    }),
  }),
  zTriggerCommon.extend({
    type: z.literal('SoftFailTrap'),
    params: z.object({
      delayMs: zMs,
      teleportTo: zGridVec2,
      stunMs: zMs,
      message: z.string(),
    }),
  }),
])


