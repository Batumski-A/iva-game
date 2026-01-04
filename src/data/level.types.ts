import type { Ms, Size2, Vec2 } from './shared.types'
import type { TileId } from './tile.types'
import type { TriggerInstance } from './trigger.types'

export type SchemaVersion = 1
export const SCHEMA_VERSION: SchemaVersion = 1

export type LayerId = 'Ground' | 'Platforms' | 'Decorations' | 'Colliders' | 'Triggers'

export const LAYER_ORDER: LayerId[] = [
  'Ground',
  'Platforms',
  'Decorations',
  'Colliders',
  'Triggers',
]

export type GridCellSizePx = 16 | 32

export type LevelLayer = {
  id: LayerId
  name: string
  visible: boolean
  locked: boolean
}

export type LevelGrid = {
  cellSizePx: GridCellSizePx
  width: number
  height: number
}

export type LevelMeta = {
  name: string
  createdAtMs: Ms
  updatedAtMs: Ms
}

export type ItemId = string

export type ItemKind = 'tile' | 'collider' | 'trigger'

export type BaseItem = {
  id: ItemId
  kind: ItemKind
  layerId: LayerId
  pos: Vec2
  size: Size2
  rotationDeg: number
}

export type TileLayerId = 'Ground' | 'Platforms' | 'Decorations'

export type TileItem = BaseItem & {
  kind: 'tile'
  layerId: TileLayerId
  tileId: TileId
}

export type ColliderKind = 'solid' | 'oneWay' | 'sensor'

export type ColliderItem = BaseItem & {
  kind: 'collider'
  layerId: 'Colliders'
  colliderKind: ColliderKind
}

export type LevelItem = TileItem | ColliderItem | TriggerInstance

export type Level = {
  schemaVersion: SchemaVersion
  meta: LevelMeta
  grid: LevelGrid
  layers: LevelLayer[]
  items: LevelItem[]
}


