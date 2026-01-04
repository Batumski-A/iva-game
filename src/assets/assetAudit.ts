import { TRIGGER_ASSETS, TILE_ASSETS } from './assetMapping'
import { getTileAssetUrl, getTriggerAssetUrl } from './assetLoader'
import { TRIGGER_DEF_BY_TYPE } from '../data/trigger.defs'
import type { TriggerType } from '../data/trigger.types'
import type { TileId } from '../data/tile.types'

// Authoring resolution expectation for external asset generation.
// The editor will scale assets to the current grid cell size at runtime.
export const ASSET_PX_PER_CELL = 32

let didRun = false
const warnedMissingByAsset = new Set<string>()
const warnedDimByUrl = new Set<string>()
const warnedGridMismatchByAsset = new Set<string>()

function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr))
}

function checkDefaultStateInStates(label: string, states: readonly string[], defaultState: string) {
  if (!states.includes(defaultState)) {
    console.error(`[IVA][assets] ${label}: defaultState="${defaultState}" is not in states=[${states.join(', ')}]`)
  }
  if (uniq([...states]).length !== states.length) {
    console.warn(`[IVA][assets] ${label}: duplicate state names in [${states.join(', ')}]`)
  }
}

function preloadAndInspect(url: string, cellsW: number, cellsH: number, label: string, assetKey: string, pxPerCellSet: Set<number>) {
  if (warnedDimByUrl.has(url)) return
  warnedDimByUrl.add(url)

  const img = new Image()
  img.onload = () => {
    const w = img.naturalWidth
    const h = img.naturalHeight

    if (cellsH <= 0 || cellsW <= 0) return
    if (h % cellsH !== 0) {
      console.warn(
        `[IVA][assets] Dimension mismatch for ${label} (${url}) ` +
          `got ${w}x${h}px, expected height multiple of ${cellsH} cells.`,
      )
      return
    }

    const pxPerCell = Math.trunc(h / cellsH)
    pxPerCellSet.add(pxPerCell)
    if (pxPerCell !== 16 && pxPerCell !== 32) {
      console.warn(
        `[IVA][assets] Unexpected px-per-cell for ${label}: ${pxPerCell}px (recommended: 16 or 32).`,
      )
    }

    const frameW = Math.max(1, Math.trunc(cellsW * pxPerCell))
    const frameOk = w % frameW === 0
    if (!frameOk) {
      console.warn(
        `[IVA][assets] Dimension mismatch for ${label} (${url}) ` +
          `got ${w}x${h}px, expected width multiple of ${frameW}px (sprite sheet allowed).`,
      )
      return
    }

    const frames = Math.max(1, Math.trunc(w / frameW))
    if (frames > 1) {
      console.info(
        `[IVA][assets] Detected sprite sheet for ${label}: ${frames} frames (${frameW}x${h}px each).`,
      )
    }

    // Grid-size mismatch warning (per-assetId): if different states have different pxPerCell.
    if (pxPerCellSet.size > 1 && !warnedGridMismatchByAsset.has(assetKey)) {
      warnedGridMismatchByAsset.add(assetKey)
      console.warn(
        `[IVA][assets] Grid-size mismatch for ${assetKey}: states appear to use mixed px-per-cell values: ${Array.from(pxPerCellSet).sort((a, b) => a - b).join(', ')}`,
      )
    }
  }
  img.onerror = () => {
    // If Vite served a URL but the browser failed to load, surface it once.
    console.warn(`[IVA][assets] Failed to load image for ${label}: ${url}`)
  }
  img.src = url
}

export function auditAssetsDev(): void {
  if (didRun) return
  didRun = true

  console.groupCollapsed('[IVA][assets] Audit (dev-only)')

  // Tiles
  for (const [tileId, spec] of Object.entries(TILE_ASSETS) as Array<[TileId, (typeof TILE_ASSETS)[TileId]]>) {
    checkDefaultStateInStates(`tile:${tileId}`, spec.states, spec.defaultState)

    const present = spec.states.filter((s) => getTileAssetUrl(spec.assetId, s) != null)
    if (present.length === 0) continue

    const missing = spec.states.filter((s) => getTileAssetUrl(spec.assetId, s) == null)
    if (missing.length > 0) {
      const key = `tile:${spec.assetId}`
      if (!warnedMissingByAsset.has(key)) {
        warnedMissingByAsset.add(key)
        console.warn(
          `[IVA][assets] Missing tile states for tileId=${tileId} assetId=${spec.assetId}: ${missing.join(', ')}`,
        )
      }
    }

    const assetKey = `tile:${spec.assetId}`
    const pxPerCellSet = new Set<number>()
    for (const s of present) {
      const url = getTileAssetUrl(spec.assetId, s)
      if (!url) continue
      preloadAndInspect(url, 1, 1, `tile:${tileId}:${spec.assetId}:${s}`, assetKey, pxPerCellSet)
    }
  }

  // Triggers
  for (const [type, spec] of Object.entries(TRIGGER_ASSETS) as Array<[TriggerType, (typeof TRIGGER_ASSETS)[TriggerType]]>) {
    checkDefaultStateInStates(`trigger:${type}`, spec.states, spec.defaultState)

    const present = spec.states.filter((s) => getTriggerAssetUrl(spec.assetId, s) != null)
    if (present.length === 0) continue

    const missing = spec.states.filter((s) => getTriggerAssetUrl(spec.assetId, s) == null)
    if (missing.length > 0) {
      const key = `trigger:${spec.assetId}`
      if (!warnedMissingByAsset.has(key)) {
        warnedMissingByAsset.add(key)
        console.warn(
          `[IVA][assets] Missing trigger states for type=${type} assetId=${spec.assetId}: ${missing.join(', ')}`,
        )
      }
    }

    const defSize = TRIGGER_DEF_BY_TYPE[type]?.defaultSize ?? { w: 1, h: 1 }
    const assetKey = `trigger:${spec.assetId}`
    const pxPerCellSet = new Set<number>()
    for (const s of present) {
      const url = getTriggerAssetUrl(spec.assetId, s)
      if (!url) continue
      preloadAndInspect(url, defSize.w, defSize.h, `trigger:${type}:${spec.assetId}:${s}`, assetKey, pxPerCellSet)
    }
  }

  console.groupEnd()
}


