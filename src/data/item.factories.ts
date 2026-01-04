import { nanoid } from 'nanoid'
import type { ColliderItem, ColliderKind, TileItem, TileLayerId } from './level.types'
import type { Size2, Vec2 } from './shared.types'
import type { TileId } from './tile.types'
import { TRIGGER_DEF_BY_TYPE } from './trigger.defs'
import type { TriggerInstance, TriggerType } from './trigger.types'
import { createEmptyTriggerHooks } from './trigger.types'

export function newId(prefix: string): string {
  return `${prefix}_${nanoid(10)}`
}

export function createTileItem(input: {
  id?: string
  layerId: TileLayerId
  tileId: TileId
  pos: Vec2
  size?: Size2
  rotationDeg?: number
}): TileItem {
  return {
    id: input.id ?? newId('tile'),
    kind: 'tile',
    layerId: input.layerId,
    tileId: input.tileId,
    pos: { x: input.pos.x, y: input.pos.y },
    size: input.size ? { w: input.size.w, h: input.size.h } : { w: 1, h: 1 },
    rotationDeg: input.rotationDeg ?? 0,
  }
}

export function createColliderItem(input: {
  id?: string
  colliderKind: ColliderKind
  pos: Vec2
  size: Size2
  rotationDeg?: number
}): ColliderItem {
  return {
    id: input.id ?? newId('col'),
    kind: 'collider',
    layerId: 'Colliders',
    colliderKind: input.colliderKind,
    pos: { x: input.pos.x, y: input.pos.y },
    size: { w: input.size.w, h: input.size.h },
    rotationDeg: input.rotationDeg ?? 0,
  }
}

function deepClone<T>(v: T): T {
  // Trigger default params are plain JSON-like objects: this is deterministic and backend-safe.
  return JSON.parse(JSON.stringify(v)) as T
}

export function createTriggerItem(input: {
  id?: string
  type: TriggerType
  pos: Vec2
  size?: Size2
  rotationDeg?: number
  enabled?: boolean
  name?: string
}): TriggerInstance {
  const def = TRIGGER_DEF_BY_TYPE[input.type]
  return {
    kind: 'trigger',
    id: input.id ?? newId('trg'),
    layerId: 'Triggers',
    type: input.type,
    name: input.name,
    enabled: input.enabled ?? true,
    pos: { x: input.pos.x, y: input.pos.y },
    size: input.size ? { w: input.size.w, h: input.size.h } : { ...def.defaultSize },
    rotationDeg: input.rotationDeg ?? 0,
    links: [],
    hooks: createEmptyTriggerHooks(),
    params: deepClone(def.defaultParams),
  } as TriggerInstance
}


