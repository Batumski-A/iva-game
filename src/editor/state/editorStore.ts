import { nanoid } from 'nanoid'
import { create } from 'zustand'
import { createColliderItem, createTileItem, createTriggerItem } from '../../data/item.factories'
import { createEmptyLevel } from '../../data/level.defaults'
import { LAYER_ORDER } from '../../data/level.types'
import type { GridCellSizePx, LayerId, Level, LevelItem, TileLayerId } from '../../data/level.types'
import type { Vec2 } from '../../data/shared.types'
import { TILE_DEFS } from '../../data/tile.defs'
import type { TileId } from '../../data/tile.types'
import type { TriggerType } from '../../data/trigger.types'
import { TRIGGER_TYPES } from '../../data/trigger.types'

export type EditorTool = 'select' | 'paint' | 'erase'

export type EditorCamera = {
  panX: number
  panY: number
  zoom: number
}

export type GridSettings = {
  show: boolean
  snap: boolean
}

export type ViewSettings = {
  showColliders: boolean
  showTriggerBounds: boolean
  showTriggerLabels: boolean
}

export type SafetySettings = {
  requireActiveLayerForEdits: boolean
}

type EditorStore = {
  level: Level
  tool: EditorTool
  activeLayerId: LayerId
  selectedItemId: string | null // kept for backward compatibility, but use selectedItemIds
  selectedItemIds: Set<string> // multi-select support
  selectedTileId: TileId
  selectedTriggerType: TriggerType
  camera: EditorCamera
  grid: GridSettings
  view: ViewSettings
  safety: SafetySettings
  clipboard: LevelItem[] // clipboard for copy/paste

  // UI/actions
  setLevel: (level: Level) => void
  setTool: (tool: EditorTool) => void
  setActiveLayerId: (layerId: LayerId) => void
  setSelectedItemId: (id: string | null) => void
  setSelectedItemIds: (ids: Set<string> | string[]) => void
  addToSelection: (id: string) => void
  removeFromSelection: (id: string) => void
  clearSelection: () => void
  setSelectedTileId: (tileId: TileId) => void
  setSelectedTriggerType: (type: TriggerType) => void
  setCamera: (patch: Partial<EditorCamera>) => void
  setGridCellSizePx: (px: GridCellSizePx) => void
  toggleGrid: () => void
  toggleSnap: () => void
  toggleShowColliders: () => void
  toggleShowTriggerBounds: () => void
  toggleShowTriggerLabels: () => void
  toggleRequireActiveLayerForEdits: () => void

  toggleLayerVisible: (layerId: LayerId) => void
  toggleLayerLocked: (layerId: LayerId) => void

  // item operations
  addItem: (item: LevelItem) => void
  updateItem: (id: string, updater: (item: LevelItem) => LevelItem) => void
  deleteItem: (id: string) => void
  deleteSelected: () => void
  deleteSelectedItems: () => void
  moveItem: (id: string, pos: Vec2) => void
  moveSelectedItems: (delta: Vec2) => void

  // clipboard operations
  copySelected: () => void
  cutSelected: () => void
  paste: (targetPos?: Vec2) => void

  upsertTileAt: (layerId: TileLayerId, tileId: TileId, pos: Vec2) => void
  placeColliderAt: (pos: Vec2) => void
  placeTriggerAt: (type: TriggerType, pos: Vec2) => void
}

const DEFAULT_TILE_ID: TileId = (TILE_DEFS[0]?.id ?? 'ground_solid') as TileId
const DEFAULT_TRIGGER_TYPE: TriggerType = (TRIGGER_TYPES[0] ?? 'SpikeTrap') as TriggerType

function touchLevel(level: Level): Level {
  return { ...level, meta: { ...level.meta, updatedAtMs: Date.now() } }
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  level: createEmptyLevel({ name: 'untitled' }),
  tool: 'paint',
  activeLayerId: 'Ground',
  selectedItemId: null,
  selectedItemIds: new Set<string>(),
  selectedTileId: DEFAULT_TILE_ID,
  selectedTriggerType: DEFAULT_TRIGGER_TYPE,
  camera: { panX: 40, panY: 40, zoom: 1 },
  grid: { show: true, snap: true },
  view: { showColliders: true, showTriggerBounds: true, showTriggerLabels: true },
  safety: { requireActiveLayerForEdits: true },
  clipboard: [],

  setLevel: (level) => set({ level, selectedItemId: null, selectedItemIds: new Set() }),
  setTool: (tool) => set({ tool }),
  setActiveLayerId: (activeLayerId) => set({ activeLayerId }),
  setSelectedItemId: (selectedItemId) =>
    set({ selectedItemId, selectedItemIds: selectedItemId ? new Set([selectedItemId]) : new Set() }),
  setSelectedItemIds: (ids) => {
    const idSet = ids instanceof Set ? ids : new Set(ids)
    const firstId = idSet.size > 0 ? Array.from(idSet)[0] : null
    set({ selectedItemIds: idSet, selectedItemId: firstId })
  },
  addToSelection: (id) =>
    set((s) => {
      const newSet = new Set(s.selectedItemIds)
      newSet.add(id)
      return { selectedItemIds: newSet, selectedItemId: id }
    }),
  removeFromSelection: (id) =>
    set((s) => {
      const newSet = new Set(s.selectedItemIds)
      newSet.delete(id)
      const firstId = newSet.size > 0 ? Array.from(newSet)[0] : null
      return { selectedItemIds: newSet, selectedItemId: firstId }
    }),
  clearSelection: () => set({ selectedItemIds: new Set(), selectedItemId: null }),
  setSelectedTileId: (selectedTileId) => set({ selectedTileId }),
  setSelectedTriggerType: (selectedTriggerType) => set({ selectedTriggerType }),
  setCamera: (patch) => set((s) => ({ camera: { ...s.camera, ...patch } })),
  setGridCellSizePx: (px) =>
    set((s) => ({ level: touchLevel({ ...s.level, grid: { ...s.level.grid, cellSizePx: px } }) })),
  toggleGrid: () => set((s) => ({ grid: { ...s.grid, show: !s.grid.show } })),
  toggleSnap: () => set((s) => ({ grid: { ...s.grid, snap: !s.grid.snap } })),
  toggleShowColliders: () => set((s) => ({ view: { ...s.view, showColliders: !s.view.showColliders } })),
  toggleShowTriggerBounds: () =>
    set((s) => ({ view: { ...s.view, showTriggerBounds: !s.view.showTriggerBounds } })),
  toggleShowTriggerLabels: () =>
    set((s) => ({ view: { ...s.view, showTriggerLabels: !s.view.showTriggerLabels } })),
  toggleRequireActiveLayerForEdits: () =>
    set((s) => ({ safety: { ...s.safety, requireActiveLayerForEdits: !s.safety.requireActiveLayerForEdits } })),

  toggleLayerVisible: (layerId) =>
    set((s) => ({
      level: touchLevel({
        ...s.level,
        layers: s.level.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l)),
      }),
    })),
  toggleLayerLocked: (layerId) =>
    set((s) => ({
      level: touchLevel({
        ...s.level,
        layers: s.level.layers.map((l) => (l.id === layerId ? { ...l, locked: !l.locked } : l)),
      }),
    })),

  addItem: (item) =>
    set((s) => ({
      level: touchLevel({ ...s.level, items: [...s.level.items, item] }),
      selectedItemId: item.id,
    })),

  updateItem: (id, updater) => {
    const state = get()
    const item = state.level.items.find((it) => it.id === id)
    if (!item) return
    const layer = state.level.layers.find((l) => l.id === item.layerId)
    if (layer?.locked) return
    if (state.safety.requireActiveLayerForEdits && item.layerId !== state.activeLayerId) return

    set({
      level: touchLevel({
        ...state.level,
        items: state.level.items.map((it) => (it.id === id ? updater(it) : it)),
      }),
    })
  },

  deleteItem: (id) =>
    set((s) => {
      const items = s.level.items.filter((it) => it.id !== id)
      const selectedItemId = s.selectedItemId === id ? null : s.selectedItemId
      return { level: touchLevel({ ...s.level, items }), selectedItemId }
    }),

  deleteSelected: () => {
    const id = get().selectedItemId
    if (!id) return
    const state = get()
    const item = state.level.items.find((it) => it.id === id)
    if (!item) return
    const layer = state.level.layers.find((l) => l.id === item.layerId)
    if (layer?.locked) return
    if (state.safety.requireActiveLayerForEdits && item.layerId !== state.activeLayerId) return
    state.deleteItem(id)
  },

  deleteSelectedItems: () => {
    const state = get()
    const idsToDelete = Array.from(state.selectedItemIds)
    if (idsToDelete.length === 0) return

    const itemsToDelete = state.level.items.filter((it) => idsToDelete.includes(it.id))
    const lockedLayers = new Set(
      itemsToDelete
        .map((it) => {
          const layer = state.level.layers.find((l) => l.id === it.layerId)
          return layer?.locked ? it.layerId : null
        })
        .filter((id): id is LayerId => id !== null),
    )

    const itemsToActuallyDelete = itemsToDelete.filter((it) => {
      if (lockedLayers.has(it.layerId)) return false
      if (state.safety.requireActiveLayerForEdits && it.layerId !== state.activeLayerId) return false
      return true
    })

    if (itemsToActuallyDelete.length === 0) return

    const idsToActuallyDelete = new Set(itemsToActuallyDelete.map((it) => it.id))
    const remainingItems = state.level.items.filter((it) => !idsToActuallyDelete.has(it.id))
    const remainingSelection = new Set(Array.from(state.selectedItemIds).filter((id) => !idsToActuallyDelete.has(id)))
    const firstRemainingId = remainingSelection.size > 0 ? Array.from(remainingSelection)[0] : null

    set({
      level: touchLevel({ ...state.level, items: remainingItems }),
      selectedItemIds: remainingSelection,
      selectedItemId: firstRemainingId,
    })
  },

  moveItem: (id, pos) => {
    const state = get()
    const item = state.level.items.find((it) => it.id === id)
    if (!item) return
    const layer = state.level.layers.find((l) => l.id === item.layerId)
    if (layer?.locked) return
    if (state.safety.requireActiveLayerForEdits && item.layerId !== state.activeLayerId) return

    set({
      level: touchLevel({
        ...state.level,
        items: state.level.items.map((it) =>
          it.id === id ? { ...it, pos: { x: pos.x, y: pos.y } } : it,
        ),
      }),
    })
  },

  moveSelectedItems: (delta) => {
    const state = get()
    const idsToMove = Array.from(state.selectedItemIds)
    if (idsToMove.length === 0) return

    const itemsToMove = state.level.items.filter((it) => idsToMove.includes(it.id))
    const lockedLayers = new Set(
      itemsToMove
        .map((it) => {
          const layer = state.level.layers.find((l) => l.id === it.layerId)
          return layer?.locked ? it.layerId : null
        })
        .filter((id): id is LayerId => id !== null),
    )

    const maxX = state.level.grid.width
    const maxY = state.level.grid.height

    set({
      level: touchLevel({
        ...state.level,
        items: state.level.items.map((it) => {
          if (!idsToMove.includes(it.id)) return it
          if (lockedLayers.has(it.layerId)) return it
          if (state.safety.requireActiveLayerForEdits && it.layerId !== state.activeLayerId) return it

          const newX = Math.max(0, Math.min(maxX - it.size.w, it.pos.x + delta.x))
          const newY = Math.max(0, Math.min(maxY - it.size.h, it.pos.y + delta.y))
          return { ...it, pos: { x: newX, y: newY } }
        }),
      }),
    })
  },

  copySelected: () => {
    const state = get()
    const idsToCopy = Array.from(state.selectedItemIds)
    if (idsToCopy.length === 0) return

    const itemsToCopy = state.level.items.filter((it) => idsToCopy.includes(it.id))
    // Deep clone items for clipboard
    const cloned = itemsToCopy.map((it) => JSON.parse(JSON.stringify(it)) as LevelItem)
    set({ clipboard: cloned })
  },

  cutSelected: () => {
    const state = get()
    state.copySelected()
    state.deleteSelectedItems()
  },

  paste: (targetPos) => {
    const state = get()
    if (state.clipboard.length === 0) return

    const maxX = state.level.grid.width
    const maxY = state.level.grid.height

    // Calculate offset if targetPos is provided
    let offsetX = 0
    let offsetY = 0
    if (targetPos) {
      const firstItem = state.clipboard[0]
      if (firstItem) {
        offsetX = targetPos.x - firstItem.pos.x
        offsetY = targetPos.y - firstItem.pos.y
      }
    }

    const newItems: LevelItem[] = []
    const newSelectedIds = new Set<string>()

    for (const item of state.clipboard) {
      // Generate new ID
      const newId = item.kind === 'tile' ? `tile_${nanoid(10)}` : item.kind === 'collider' ? `col_${nanoid(10)}` : `trg_${nanoid(10)}`
      
      // Calculate new position
      const newX = Math.max(0, Math.min(maxX - item.size.w, item.pos.x + offsetX))
      const newY = Math.max(0, Math.min(maxY - item.size.h, item.pos.y + offsetY))

      const newItem: LevelItem = {
        ...item,
        id: newId,
        pos: { x: newX, y: newY },
      } as LevelItem

      newItems.push(newItem)
      newSelectedIds.add(newId)
    }

    set({
      level: touchLevel({ ...state.level, items: [...state.level.items, ...newItems] }),
      selectedItemIds: newSelectedIds,
      selectedItemId: newSelectedIds.size > 0 ? Array.from(newSelectedIds)[0] : null,
    })
  },

  upsertTileAt: (layerId, tileId, pos) =>
    set((s) => {
      const next = createTileItem({ layerId, tileId, pos })
      const items = s.level.items.filter(
        (it) =>
          !(
            it.kind === 'tile' &&
            it.layerId === layerId &&
            it.pos.x === pos.x &&
            it.pos.y === pos.y &&
            it.size.w === 1 &&
            it.size.h === 1
          ),
      )
      return { level: touchLevel({ ...s.level, items: [...items, next] }), selectedItemId: next.id }
    }),

  placeColliderAt: (pos) => {
    const item = createColliderItem({ colliderKind: 'solid', pos, size: { w: 1, h: 1 } })
    get().addItem(item)
  },

  placeTriggerAt: (type, pos) => {
    const item = createTriggerItem({ type, pos })
    get().addItem(item)
  },
}))

export const layerIndex: Record<LayerId, number> = Object.fromEntries(
  LAYER_ORDER.map((id, idx) => [id, idx]),
) as Record<LayerId, number>


