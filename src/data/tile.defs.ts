import type { TileDef, TileId } from './tile.types'

export const TILE_DEFS: TileDef[] = [
  { id: 'ground_solid', name: 'Ground Solid', color: '#6b4f3a' },
  { id: 'ground_dark', name: 'Ground Dark', color: '#3f2d21' },
  { id: 'platform', name: 'Platform', color: '#2f855a' },
  { id: 'platform_ice', name: 'Platform (Ice)', color: '#63b3ed' },
  { id: 'deco_marker', name: 'Decoration (Marker)', color: '#d69e2e' },
  { id: 'deco_warning', name: 'Decoration (Warning)', color: '#e53e3e' },
]

export const TILE_DEF_BY_ID: Record<TileId, TileDef> = Object.fromEntries(
  TILE_DEFS.map((d) => [d.id, d]),
) as Record<TileId, TileDef>


