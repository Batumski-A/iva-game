import { z } from 'zod'
import { LAYER_ORDER, SCHEMA_VERSION } from './level.types'
import { TILE_IDS } from './tile.types'
import { zTriggerInstance } from './trigger.schema'

const zMs = z.number().int().min(0)

const zGridVec2 = z.object({
  x: z.number().int(),
  y: z.number().int(),
})

const zGridSize2 = z.object({
  w: z.number().int().min(1),
  h: z.number().int().min(1),
})

const zLayerId = z.enum(LAYER_ORDER)

const zLevelLayer = z.object({
  id: zLayerId,
  name: z.string(),
  visible: z.boolean(),
  locked: z.boolean(),
})

const zLevelGrid = z.object({
  cellSizePx: z.union([z.literal(16), z.literal(32)]),
  width: z.number().int().min(1),
  height: z.number().int().min(1),
})

const zLevelMeta = z.object({
  name: z.string(),
  createdAtMs: zMs,
  updatedAtMs: zMs,
})

const zBaseItem = z.object({
  id: z.string().min(1),
  pos: zGridVec2,
  size: zGridSize2,
  rotationDeg: z.number(),
})

const zTileItem = zBaseItem.extend({
  kind: z.literal('tile'),
  layerId: z.enum(['Ground', 'Platforms', 'Decorations']),
  tileId: z.enum(TILE_IDS),
})

const zColliderItem = zBaseItem.extend({
  kind: z.literal('collider'),
  layerId: z.literal('Colliders'),
  colliderKind: z.enum(['solid', 'oneWay', 'sensor']),
})

export const zLevelItem = z.union([zTileItem, zColliderItem, zTriggerInstance])

export const zLevel = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  meta: zLevelMeta,
  grid: zLevelGrid,
  layers: z.array(zLevelLayer),
  items: z.array(zLevelItem),
})


