import type { GridCellSizePx, LayerId, Level, LevelLayer } from './level.types'
import { LAYER_ORDER, SCHEMA_VERSION } from './level.types'

const DEFAULT_LAYER_NAMES: Record<LayerId, string> = {
  Ground: 'Ground',
  Platforms: 'Platforms',
  Decorations: 'Decorations',
  Colliders: 'Colliders',
  Triggers: 'Triggers',
}

export function createDefaultLayers(): LevelLayer[] {
  return LAYER_ORDER.map((id) => ({
    id,
    name: DEFAULT_LAYER_NAMES[id],
    visible: true,
    locked: false,
  }))
}

export function createEmptyLevel(input?: {
  name?: string
  cellSizePx?: GridCellSizePx
  width?: number
  height?: number
}): Level {
  const now = Date.now()
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: {
      name: input?.name ?? 'untitled',
      createdAtMs: now,
      updatedAtMs: now,
    },
    grid: {
      cellSizePx: input?.cellSizePx ?? 32,
      width: input?.width ?? 80,
      height: input?.height ?? 45,
    },
    layers: createDefaultLayers(),
    items: [],
  }
}


