import type { Level, LevelItem, LevelLayer } from './level.types'
import { LAYER_ORDER } from './level.types'
import { zLevel } from './level.schema'
import { stableStringify } from './stableStringify'

function layerIndex(id: string): number {
  const idx = LAYER_ORDER.indexOf(id as any)
  return idx === -1 ? 999 : idx
}

function canonicalizeLayers(layers: LevelLayer[]): LevelLayer[] {
  const byId = new Map<string, LevelLayer>()
  for (const l of layers) if (!byId.has(l.id)) byId.set(l.id, l)
  return LAYER_ORDER.map((id) => byId.get(id) ?? { id, name: id, visible: true, locked: false })
}

function canonicalizeItems(items: LevelItem[]): LevelItem[] {
  const copy = [...items]
  copy.sort((a, b) => {
    const la = layerIndex(a.layerId)
    const lb = layerIndex(b.layerId)
    if (la !== lb) return la - lb
    if (a.pos.y !== b.pos.y) return a.pos.y - b.pos.y
    if (a.pos.x !== b.pos.x) return a.pos.x - b.pos.x
    if (a.kind !== b.kind) return a.kind.localeCompare(b.kind)
    return a.id.localeCompare(b.id)
  })
  return copy
}

export function canonicalizeLevel(level: Level): Level {
  return {
    ...level,
    layers: canonicalizeLayers(level.layers),
    items: canonicalizeItems(level.items),
  }
}

export function exportLevelJson(level: Level): string {
  return stableStringify(canonicalizeLevel(level), 2)
}

export function safeImportLevelJson(jsonText: string): { ok: true; level: Level } | { ok: false; error: string } {
  try {
    const raw = JSON.parse(jsonText) as unknown
    const parsed = zLevel.parse(raw)
    return { ok: true, level: canonicalizeLevel(parsed) }
  } catch (e: any) {
    const message =
      typeof e?.message === 'string'
        ? e.message
        : 'Failed to import level JSON (unknown error).'
    return { ok: false, error: message }
  }
}


