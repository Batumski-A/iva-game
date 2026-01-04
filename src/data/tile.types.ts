export const TILE_IDS = [
  'ground_solid',
  'ground_dark',
  'platform',
  'platform_ice',
  'deco_marker',
  'deco_warning',
] as const

export type TileId = (typeof TILE_IDS)[number]

export type TileDef = {
  id: TileId
  name: string
  color: string
}


