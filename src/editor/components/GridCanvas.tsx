import { Box } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { getTileAssetSpec, getTriggerAssetSpec } from '../../assets/assetMapping'
import { getTileAssetUrl, getTriggerAssetUrl } from '../../assets/assetLoader'
import { getLoadedImage } from '../../assets/assetImages'
import { TILE_DEF_BY_ID, TILE_DEFS } from '../../data/tile.defs'
import { TRIGGER_DEF_BY_TYPE } from '../../data/trigger.defs'
import { LAYER_ORDER } from '../../data/level.types'
import type { LayerId, LevelItem } from '../../data/level.types'
import { TRIGGER_TYPES } from '../../data/trigger.types'
import { useEditorStore } from '../state/editorStore'
import { ContextMenu, type ContextMenuAction } from './ContextMenu'

type DragState =
  | { mode: 'none' }
  | { mode: 'pan'; pointerId: number; startX: number; startY: number; startPanX: number; startPanY: number }
  | {
      mode: 'move'
      pointerId: number
      itemIds: Set<string>
      anchorId: string
      grabOffsetX: number
      grabOffsetY: number
      startPositions: Map<string, { x: number; y: number }>
      lastDeltaX: number
      lastDeltaY: number
    }
  | {
      mode: 'boxSelect'
      pointerId: number
      startCellX: number
      startCellY: number
      currentCellX: number
      currentCellY: number
    }
  | { mode: 'paint'; pointerId: number; lastCellX: number; lastCellY: number }

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

function isTextInputElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || el.isContentEditable
}

export function GridCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dragRef = useRef<DragState>({ mode: 'none' })
  const keyRef = useRef({ space: false })
  const sizeRef = useRef({ cssW: 1, cssH: 1, dpr: 1 })
  const rafRef = useRef<number | null>(null)
  const hoverRef = useRef<{ inside: boolean; cellX: number; cellY: number; itemId: string | null }>({
    inside: false,
    cellX: -999,
    cellY: -999,
    itemId: null,
  })
  const hudMsgRef = useRef<{ text: string; untilMs: number }>({ text: '', untilMs: 0 })
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const mousePosRef = useRef<{ x: number; y: number } | null>(null)

  const scheduleDraw = () => {
    if (rafRef.current != null) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      draw()
    })
  }

  const tool = useEditorStore((s) => s.tool)

  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { cssW, cssH, dpr } = sizeRef.current
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, cssW, cssH)
    ctx.fillStyle = '#0b0d10'
    ctx.fillRect(0, 0, cssW, cssH)

    const state = useEditorStore.getState()
    const level = state.level
    const cellSizePx = level.grid.cellSizePx
    const layerStateById = new Map(level.layers.map((l) => [l.id, l]))
    const collidersVisible = state.view.showColliders || state.activeLayerId === 'Colliders'
    const showTriggerBounds = state.view.showTriggerBounds
    const showTriggerLabels = state.view.showTriggerLabels && showTriggerBounds

    const hover = hoverRef.current
    const snapIndicatorOn = state.grid.snap
    const snapGX = hover.inside && snapIndicatorOn ? hover.cellX : null
    const snapGY = hover.inside && snapIndicatorOn ? hover.cellY : null
    const snapInBounds =
      snapGX != null &&
      snapGY != null &&
      snapGX >= 0 &&
      snapGY >= 0 &&
      snapGX < level.grid.width &&
      snapGY < level.grid.height

    // World transform
    ctx.save()
    const panX = Math.round(state.camera.panX * dpr) / dpr
    const panY = Math.round(state.camera.panY * dpr) / dpr
    ctx.translate(panX, panY)
    ctx.scale(state.camera.zoom, state.camera.zoom)

    // Visible world bounds (in world pixels)
    const invZoom = 1 / state.camera.zoom
    const worldLeftPx = (-panX) * invZoom
    const worldTopPx = (-panY) * invZoom
    const worldRightPx = (cssW - panX) * invZoom
    const worldBottomPx = (cssH - panY) * invZoom

    const startCellX = clamp(Math.floor(worldLeftPx / cellSizePx) - 1, 0, level.grid.width)
    const endCellX = clamp(Math.ceil(worldRightPx / cellSizePx) + 1, 0, level.grid.width)
    const startCellY = clamp(Math.floor(worldTopPx / cellSizePx) - 1, 0, level.grid.height)
    const endCellY = clamp(Math.ceil(worldBottomPx / cellSizePx) + 1, 0, level.grid.height)

    // Snap indicator (cell highlight)
    if (snapInBounds) {
      const x = (snapGX as number) * cellSizePx
      const y = (snapGY as number) * cellSizePx
      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      ctx.fillRect(x, y, cellSizePx, cellSizePx)
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'
      ctx.lineWidth = 1 / state.camera.zoom
      ctx.strokeRect(x, y, cellSizePx, cellSizePx)
    }

    // Grid
    if (state.grid.show) {
      ctx.lineWidth = 1 / state.camera.zoom
      const offset = 0.5 / state.camera.zoom
      for (let x = startCellX; x <= endCellX; x++) {
        const px = x * cellSizePx + offset
        const major = x % 8 === 0
        ctx.strokeStyle = major ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)'
        ctx.beginPath()
        ctx.moveTo(px, startCellY * cellSizePx)
        ctx.lineTo(px, endCellY * cellSizePx)
        ctx.stroke()
      }
      for (let y = startCellY; y <= endCellY; y++) {
        const py = y * cellSizePx + offset
        const major = y % 8 === 0
        ctx.strokeStyle = major ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)'
        ctx.beginPath()
        ctx.moveTo(startCellX * cellSizePx, py)
        ctx.lineTo(endCellX * cellSizePx, py)
        ctx.stroke()
      }
    }

    // Level bounds
    ctx.lineWidth = 2 / state.camera.zoom
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.strokeRect(0, 0, level.grid.width * cellSizePx, level.grid.height * cellSizePx)

    const itemsByLayer: Record<LayerId, LevelItem[]> = {
      Ground: [],
      Platforms: [],
      Decorations: [],
      Colliders: [],
      Triggers: [],
    }
    for (const it of level.items) itemsByLayer[it.layerId].push(it)

    const selectedRects: { x: number; y: number; w: number; h: number }[] = []
    let hoverRect: { x: number; y: number; w: number; h: number } | null = null

    for (const layerId of LAYER_ORDER) {
      const layerState = layerStateById.get(layerId)
      if (!layerState?.visible) continue

      for (const it of itemsByLayer[layerId]) {
        if (it.kind === 'collider' && !collidersVisible) continue

        const x = it.pos.x * cellSizePx
        const y = it.pos.y * cellSizePx
        const w = it.size.w * cellSizePx
        const h = it.size.h * cellSizePx

        if (it.kind === 'tile') {
          const base = TILE_DEF_BY_ID[it.tileId]?.color ?? '#334155'
          const alpha = it.layerId === 'Decorations' ? 0.35 : 0.9
          const spec = getTileAssetSpec(it.tileId)
          const url = getTileAssetUrl(spec.assetId, spec.defaultState)
          const img = url ? getLoadedImage(url) : null
          if (img) {
            ctx.drawImage(img, x, y, w, h)
          } else {
            ctx.fillStyle = withAlpha(base, alpha)
            ctx.fillRect(x, y, w, h)
          }
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'
          ctx.lineWidth = 1 / state.camera.zoom
          ctx.strokeRect(x, y, w, h)
        } else if (it.kind === 'collider') {
          ctx.strokeStyle = 'rgba(239,68,68,0.95)'
          ctx.lineWidth = 2 / state.camera.zoom
          ctx.strokeRect(x, y, w, h)
          ctx.fillStyle = 'rgba(239,68,68,0.08)'
          ctx.fillRect(x, y, w, h)
        } else if (it.kind === 'trigger') {
          const base = TRIGGER_DEF_BY_TYPE[it.type]?.color ?? '#a855f7'
          const spec = getTriggerAssetSpec(it.type)
          const url = getTriggerAssetUrl(spec.assetId, spec.defaultState)
          const img = url ? getLoadedImage(url) : null
          if (img) {
            ctx.drawImage(img, x, y, w, h)
          } else {
            ctx.fillStyle = withAlpha(base, 0.25)
            ctx.fillRect(x, y, w, h)
          }
          if (showTriggerBounds) {
            ctx.strokeStyle = withAlpha(base, 0.9)
            ctx.lineWidth = 2 / state.camera.zoom
            ctx.strokeRect(x, y, w, h)
          }

          // Label
          if (showTriggerLabels) {
            const label = it.type
            ctx.fillStyle = 'rgba(255,255,255,0.85)'
            ctx.font = `${12 / state.camera.zoom}px system-ui`
            ctx.fillText(label, x + 4 / state.camera.zoom, y + 14 / state.camera.zoom)
          }
        }

        if (state.selectedItemIds.has(it.id)) {
          selectedRects.push({ x, y, w, h })
        }
        if (hover.itemId && it.id === hover.itemId) hoverRect = { x, y, w, h }
      }
    }

    // Box selection rectangle
    const drag = dragRef.current
    if (drag.mode === 'boxSelect') {
      const startX = Math.min(drag.startCellX, drag.currentCellX) * cellSizePx
      const startY = Math.min(drag.startCellY, drag.currentCellY) * cellSizePx
      const endX = Math.max(drag.startCellX, drag.currentCellX) * cellSizePx
      const endY = Math.max(drag.startCellY, drag.currentCellY) * cellSizePx
      const boxW = endX - startX
      const boxH = endY - startY

      ctx.fillStyle = 'rgba(59,130,246,0.08)'
      ctx.fillRect(startX, startY, boxW, boxH)
      ctx.strokeStyle = 'rgba(59,130,246,0.85)'
      ctx.lineWidth = 2 / state.camera.zoom
      ctx.setLineDash([4 / state.camera.zoom, 4 / state.camera.zoom])
      ctx.strokeRect(startX, startY, boxW, boxH)
      ctx.setLineDash([])
    }

    // Ghost placement preview (snap indicator)
    if (snapInBounds && state.tool !== 'select') {
      const gx = snapGX as number
      const gy = snapGY as number
      const layerId = state.activeLayerId

      let previewW = 1
      let previewH = 1
      let fill = 'rgba(255,255,255,0.08)'
      let stroke = 'rgba(255,255,255,0.35)'

      if (layerId === 'Ground' || layerId === 'Platforms' || layerId === 'Decorations') {
        const base = TILE_DEF_BY_ID[state.selectedTileId]?.color ?? '#334155'
        fill = withAlpha(base, 0.28)
        stroke = withAlpha(base, 0.85)
      } else if (layerId === 'Colliders') {
        fill = 'rgba(239,68,68,0.10)'
        stroke = 'rgba(239,68,68,0.85)'
      } else if (layerId === 'Triggers') {
        const base = TRIGGER_DEF_BY_TYPE[state.selectedTriggerType]?.color ?? '#a855f7'
        const defSize = TRIGGER_DEF_BY_TYPE[state.selectedTriggerType]?.defaultSize
        previewW = defSize?.w ?? 1
        previewH = defSize?.h ?? 1
        fill = withAlpha(base, 0.18)
        stroke = withAlpha(base, 0.85)
      }

      const x = gx * cellSizePx
      const y = gy * cellSizePx
      const w = previewW * cellSizePx
      const h = previewH * cellSizePx

      const inBounds =
        gx + previewW <= level.grid.width &&
        gy + previewH <= level.grid.height

      ctx.fillStyle = inBounds ? fill : 'rgba(255,77,77,0.12)'
      ctx.fillRect(x, y, w, h)

      ctx.strokeStyle = inBounds ? stroke : 'rgba(255,77,77,0.85)'
      ctx.lineWidth = 2 / state.camera.zoom
      ctx.setLineDash([6 / state.camera.zoom, 4 / state.camera.zoom])
      ctx.strokeRect(x, y, w, h)
      ctx.setLineDash([])
    }

    // Hover outline (only if not selected)
    if (hoverRect && !state.selectedItemIds.has(hover.itemId ?? '')) {
      ctx.strokeStyle = 'rgba(0,255,255,0.85)'
      ctx.lineWidth = 2 / state.camera.zoom
      ctx.setLineDash([5 / state.camera.zoom, 4 / state.camera.zoom])
      ctx.strokeRect(
        hoverRect.x - 1 / state.camera.zoom,
        hoverRect.y - 1 / state.camera.zoom,
        hoverRect.w + 2 / state.camera.zoom,
        hoverRect.h + 2 / state.camera.zoom,
      )
      ctx.setLineDash([])
    }

    // Selected outlines (strong) - render all selected items
    if (selectedRects.length > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.98)'
      ctx.lineWidth = 3 / state.camera.zoom
      for (const rect of selectedRects) {
        ctx.strokeRect(
          rect.x - 1.5 / state.camera.zoom,
          rect.y - 1.5 / state.camera.zoom,
          rect.w + 3 / state.camera.zoom,
          rect.h + 3 / state.camera.zoom,
        )
      }
    }

    ctx.restore()

    // HUD
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.font = '12px system-ui'
    const hoverTxt = snapInBounds ? ` @(${snapGX},${snapGY})` : ''
    ctx.fillText(
      `tool=${state.tool}  layer=${state.activeLayerId}  grid=${state.grid.show ? 'on' : 'off'}  snapInd=${snapIndicatorOn ? 'on' : 'off'}  zoom=${state.camera.zoom.toFixed(2)}  cell=${cellSizePx}px${hoverTxt}`,
      10,
      cssH - 10,
    )

    const now = Date.now()
    if (hudMsgRef.current.untilMs > now) {
      ctx.fillStyle = 'rgba(255,226,155,0.95)'
      ctx.fillText(hudMsgRef.current.text, 10, cssH - 28)
    }
  }

  useEffect(() => {
    const el = containerRef.current
    const canvas = canvasRef.current
    if (!el || !canvas) return

    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      sizeRef.current = { cssW: rect.width, cssH: rect.height, dpr }
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      scheduleDraw()
    })
    ro.observe(el)

    const unsub = useEditorStore.subscribe(() => scheduleDraw())
    scheduleDraw()

    return () => {
      ro.disconnect()
      unsub()
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [])

  const screenToCell = (clientX: number, clientY: number): { cellX: number; cellY: number } => {
    const canvas = canvasRef.current
    if (!canvas) return { cellX: 0, cellY: 0 }
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const state = useEditorStore.getState()
    const wx = (x - state.camera.panX) / state.camera.zoom
    const wy = (y - state.camera.panY) / state.camera.zoom
    return { cellX: wx / state.level.grid.cellSizePx, cellY: wy / state.level.grid.cellSizePx }
  }

  const hitTest = (cellX: number, cellY: number, onlyLayer?: LayerId): LevelItem | null => {
    const state = useEditorStore.getState()
    const level = state.level
    const items = level.items
    const collidersVisible = state.view.showColliders || state.activeLayerId === 'Colliders'

    const layerStateById = new Map(level.layers.map((l) => [l.id, l]))

    if (onlyLayer) {
      const layer = layerStateById.get(onlyLayer)
      if (!layer?.visible) return null
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]
        if (it.layerId !== onlyLayer) continue
        if (it.kind === 'collider' && !collidersVisible) continue
        if (cellX >= it.pos.x && cellX < it.pos.x + it.size.w && cellY >= it.pos.y && cellY < it.pos.y + it.size.h) {
          return it
        }
      }
      return null
    }

    for (let li = LAYER_ORDER.length - 1; li >= 0; li--) {
      const layerId = LAYER_ORDER[li]
      const layer = layerStateById.get(layerId)
      if (!layer?.visible) continue
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]
        if (it.layerId !== layerId) continue
        if (it.kind === 'collider' && !collidersVisible) continue
        if (cellX >= it.pos.x && cellX < it.pos.x + it.size.w && cellY >= it.pos.y && cellY < it.pos.y + it.size.h) {
          return it
        }
      }
    }
    return null
  }

  const onPointerDown = (e: React.PointerEvent) => {
    const el = containerRef.current
    el?.focus()

    if (e.button === 2) {
      // right-click: show context menu or pan
      const state = useEditorStore.getState()
      const { cellX, cellY } = screenToCell(e.clientX, e.clientY)
      mousePosRef.current = { x: cellX, y: cellY }
      const hit = hitTest(cellX, cellY)

      if (hit && state.selectedItemIds.has(hit.id)) {
        // Right-click on selected item: show context menu
        setContextMenu({ x: e.clientX, y: e.clientY })
        e.preventDefault()
        return
      } else if (state.tool === 'select' && state.selectedItemIds.size > 0) {
        // Right-click on empty space with selection: show context menu
        setContextMenu({ x: e.clientX, y: e.clientY })
        e.preventDefault()
        return
      } else {
        // Right-click pan
        dragRef.current = {
          mode: 'pan',
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          startPanX: state.camera.panX,
          startPanY: state.camera.panY,
        }
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // ignore
        }
        return
      }
    }

    if (e.button === 1 || (e.button === 0 && keyRef.current.space)) {
      const state = useEditorStore.getState()
      dragRef.current = {
        mode: 'pan',
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startPanX: state.camera.panX,
        startPanY: state.camera.panY,
      }
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // ignore
      }
      e.preventDefault()
      return
    }

    if (e.button !== 0) return

    const state = useEditorStore.getState()
    const { cellX, cellY } = screenToCell(e.clientX, e.clientY)
    const gx = Math.floor(cellX)
    const gy = Math.floor(cellY)
    
    // Store mouse position for paste
    mousePosRef.current = { x: cellX, y: cellY }

    const activeLayer = state.activeLayerId
    const layerState = state.level.layers.find((l) => l.id === activeLayer)
    const locked = layerState?.locked ?? false

    if (state.tool === 'select') {
      const hit = hitTest(cellX, cellY)
      const isMultiSelectModifier = e.shiftKey || e.ctrlKey || e.metaKey

      if (hit) {
        const hitLayerLocked = state.level.layers.find((l) => l.id === hit.layerId)?.locked ?? false

        if (isMultiSelectModifier) {
          // Shift/Ctrl/Meta + click: toggle selection only (no move)
          if (state.selectedItemIds.has(hit.id)) state.removeFromSelection(hit.id)
          else state.addToSelection(hit.id)
          return
        }

        // No modifier: click selects, and drag moves (single or multi if clicking within current selection)
        const nextSelectedIds = state.selectedItemIds.has(hit.id)
          ? new Set(state.selectedItemIds)
          : new Set<string>([hit.id])

        // Ensure selection is synced (single-click on unselected item replaces selection)
        if (!state.selectedItemIds.has(hit.id)) state.setSelectedItemIds(nextSelectedIds)

        // Locked items can be selected but not moved
        if (hitLayerLocked) return

        // Safety gating for movement
        if (state.safety.requireActiveLayerForEdits && hit.layerId !== state.activeLayerId) {
          hudMsgRef.current = {
            text: `SAFE edits: switch active layer to ${hit.layerId} to move/delete`,
            untilMs: Date.now() + 1600,
          }
          scheduleDraw()
          return
        }

        const itemsToMove = state.level.items.filter((it) => nextSelectedIds.has(it.id))
        const startPositions = new Map(itemsToMove.map((it) => [it.id, { x: it.pos.x, y: it.pos.y }]))
        if (startPositions.size === 0) return

        dragRef.current = {
          mode: 'move',
          pointerId: e.pointerId,
          itemIds: new Set(nextSelectedIds),
          anchorId: hit.id,
          grabOffsetX: cellX - hit.pos.x,
          grabOffsetY: cellY - hit.pos.y,
          startPositions,
          lastDeltaX: 0,
          lastDeltaY: 0,
        }
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // ignore
        }
        return
      } else {
        // Click on empty space: start box selection or clear selection
        if (!isMultiSelectModifier) {
          state.clearSelection()
        }
        // Start box selection
        dragRef.current = {
          mode: 'boxSelect',
          pointerId: e.pointerId,
          startCellX: cellX,
          startCellY: cellY,
          currentCellX: cellX,
          currentCellY: cellY,
        }
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // ignore
        }
        return
      }
    }

    if (locked) return

    if (state.tool === 'erase') {
      const hit = hitTest(cellX, cellY, activeLayer)
      if (hit) state.deleteItem(hit.id)
      return
    }

    // paint
    if (activeLayer === 'Ground' || activeLayer === 'Platforms' || activeLayer === 'Decorations') {
      state.upsertTileAt(activeLayer, state.selectedTileId, { x: gx, y: gy })
      dragRef.current = { mode: 'paint', pointerId: e.pointerId, lastCellX: gx, lastCellY: gy }
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // ignore
      }
      return
    }
    if (activeLayer === 'Colliders') {
      state.placeColliderAt({ x: gx, y: gy })
      return
    }
    if (activeLayer === 'Triggers') {
      state.placeTriggerAt(state.selectedTriggerType, { x: gx, y: gy })
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const state = useEditorStore.getState()
    const { cellX, cellY } = screenToCell(e.clientX, e.clientY)
    const gx = Math.floor(cellX)
    const gy = Math.floor(cellY)

    // Store mouse position for paste
    mousePosRef.current = { x: cellX, y: cellY }

    // Hover/snap tracking (even when not dragging)
    const hit = hitTest(cellX, cellY)
    const nextItemId = hit?.id ?? null
    const prev = hoverRef.current
    if (!prev.inside || prev.cellX !== gx || prev.cellY !== gy || prev.itemId !== nextItemId) {
      hoverRef.current = { inside: true, cellX: gx, cellY: gy, itemId: nextItemId }
      scheduleDraw()
    }

    const drag = dragRef.current
    if (drag.mode === 'none' || drag.pointerId !== e.pointerId) return

    if (drag.mode === 'pan') {
      const dx = e.clientX - drag.startX
      const dy = e.clientY - drag.startY
      state.setCamera({ panX: drag.startPanX + dx, panY: drag.startPanY + dy })
      return
    }

    if (drag.mode === 'move') {
      const startPos = drag.startPositions.get(drag.anchorId)
      if (!startPos) return

      // Calculate desired anchor position (grid-aligned)
      const newX = Math.round(cellX - drag.grabOffsetX)
      const newY = Math.round(cellY - drag.grabOffsetY)

      // Desired delta from drag start
      const desiredDeltaX = newX - startPos.x
      const desiredDeltaY = newY - startPos.y

      // Apply only the incremental delta (prevents accumulating deltas every frame)
      const stepX = desiredDeltaX - drag.lastDeltaX
      const stepY = desiredDeltaY - drag.lastDeltaY
      if (stepX !== 0 || stepY !== 0) {
        state.moveSelectedItems({ x: stepX, y: stepY })
        dragRef.current = { ...drag, lastDeltaX: desiredDeltaX, lastDeltaY: desiredDeltaY }
      }
      return
    }

    if (drag.mode === 'boxSelect') {
      dragRef.current = { ...drag, currentCellX: cellX, currentCellY: cellY }
      scheduleDraw()

      // Update selection based on box
      const minX = Math.min(drag.startCellX, cellX)
      const maxX = Math.max(drag.startCellX, cellX)
      const minY = Math.min(drag.startCellY, cellY)
      const maxY = Math.max(drag.startCellY, cellY)

      const itemsInBox = state.level.items.filter((it) => {
        const itemRight = it.pos.x + it.size.w
        const itemBottom = it.pos.y + it.size.h
        return (
          it.pos.x < maxX &&
          itemRight > minX &&
          it.pos.y < maxY &&
          itemBottom > minY &&
          (state.view.showColliders || it.kind !== 'collider' || state.activeLayerId === 'Colliders')
        )
      })

      const newSelection = new Set(itemsInBox.map((it) => it.id))
      state.setSelectedItemIds(newSelection)
      return
    }

    if (drag.mode === 'paint') {
      if (state.tool !== 'paint') return
      if (gx === drag.lastCellX && gy === drag.lastCellY) return
      dragRef.current = { ...drag, lastCellX: gx, lastCellY: gy }
      const activeLayer = state.activeLayerId
      const layerState = state.level.layers.find((l) => l.id === activeLayer)
      if (layerState?.locked) return
      if (activeLayer === 'Ground' || activeLayer === 'Platforms' || activeLayer === 'Decorations') {
        state.upsertTileAt(activeLayer, state.selectedTileId, { x: gx, y: gy })
      }
    }
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (drag.mode !== 'none' && drag.pointerId === e.pointerId) {
      dragRef.current = { mode: 'none' }
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // ignore
      }
    }
  }

  const onWheel = (e: React.WheelEvent) => {
    if (isTextInputElement(e.target)) return
    const canvas = canvasRef.current
    if (!canvas) return
    e.preventDefault()

    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top

    const state = useEditorStore.getState()
    const oldZoom = state.camera.zoom
    const zoomDelta = Math.exp(-e.deltaY * 0.001)
    const newZoom = clamp(oldZoom * zoomDelta, 0.2, 6)
    if (newZoom === oldZoom) return

    const worldX = (mx - state.camera.panX) / oldZoom
    const worldY = (my - state.camera.panY) / oldZoom

    const panX = mx - worldX * newZoom
    const panY = my - worldY * newZoom
    state.setCamera({ zoom: newZoom, panX, panY })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (isTextInputElement(e.target)) return
    const k = e.key.toLowerCase()
    const state = useEditorStore.getState()
    const isCtrl = e.ctrlKey || e.metaKey

    if (k === ' ') {
      keyRef.current.space = true
      e.preventDefault()
      return
    }

    // Nudge selected items with arrow keys
    if (
      state.tool === 'select' &&
      state.selectedItemIds.size > 0 &&
      (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright')
    ) {
      const step = e.shiftKey ? 10 : 1
      let dx = 0
      let dy = 0
      if (k === 'arrowleft') dx = -step
      if (k === 'arrowright') dx = step
      if (k === 'arrowup') dy = -step
      if (k === 'arrowdown') dy = step
      state.moveSelectedItems({ x: dx, y: dy })
      e.preventDefault()
      return
    }

    // Clipboard operations
    if (isCtrl && k === 'c') {
      state.copySelected()
      e.preventDefault()
      return
    }

    if (isCtrl && k === 'v') {
      // Use mouse position if available, otherwise use view center
      let pasteX = 0
      let pasteY = 0
      if (mousePosRef.current) {
        pasteX = Math.floor(mousePosRef.current.x)
        pasteY = Math.floor(mousePosRef.current.y)
      } else {
        const canvas = canvasRef.current
        if (canvas) {
          const rect = canvas.getBoundingClientRect()
          const centerClientX = rect.left + rect.width / 2
          const centerClientY = rect.top + rect.height / 2
          const { cellX, cellY } = screenToCell(centerClientX, centerClientY)
          pasteX = Math.floor(cellX)
          pasteY = Math.floor(cellY)
        }
      }
      state.paste({ x: pasteX, y: pasteY })
      e.preventDefault()
      return
    }

    if (isCtrl && k === 'x') {
      state.cutSelected()
      e.preventDefault()
      return
    }

    if (k === 'delete' || k === 'backspace' || (isCtrl && k === 'd')) {
      if (state.selectedItemIds.size > 0) {
        state.deleteSelectedItems()
      } else {
        state.deleteSelected()
      }
      e.preventDefault()
      return
    }

    if (k === 'q') {
      useEditorStore.getState().setTool('select')
      e.preventDefault()
      return
    }
    if (k === 'w') {
      useEditorStore.getState().setTool('paint')
      e.preventDefault()
      return
    }
    if (k === 'e') {
      useEditorStore.getState().setTool('erase')
      e.preventDefault()
      return
    }

    if (k === 'g') {
      useEditorStore.getState().toggleGrid()
      e.preventDefault()
      return
    }
    if (k === 's') {
      useEditorStore.getState().toggleSnap()
      e.preventDefault()
      return
    }

    if (k === 'r') {
      const state = useEditorStore.getState()
      state.setGridCellSizePx(state.level.grid.cellSizePx === 16 ? 32 : 16)
      e.preventDefault()
      return
    }

    if (k === 'z') {
      useEditorStore.getState().setCamera({ panX: 40, panY: 40, zoom: 1 })
      e.preventDefault()
      return
    }

    if (k === 'c') {
      const state = useEditorStore.getState()
      const idx = TILE_DEFS.findIndex((t) => t.id === state.selectedTileId)
      const next = TILE_DEFS[(idx + 1 + TILE_DEFS.length) % TILE_DEFS.length]
      if (next) state.setSelectedTileId(next.id as any)
      e.preventDefault()
      return
    }

    if (k === 't') {
      const state = useEditorStore.getState()
      const idx = TRIGGER_TYPES.findIndex((t) => t === state.selectedTriggerType)
      const next = TRIGGER_TYPES[(idx + 1 + TRIGGER_TYPES.length) % TRIGGER_TYPES.length]
      if (next) state.setSelectedTriggerType(next as any)
      e.preventDefault()
      return
    }

    if (k >= '1' && k <= '5') {
      const idx = Number(k) - 1
      const layerId = LAYER_ORDER[idx]
      if (layerId) useEditorStore.getState().setActiveLayerId(layerId)
      e.preventDefault()
    }
  }

  const onKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === ' ') keyRef.current.space = false
  }

  const getContextMenuActions = (): ContextMenuAction[] => {
    const state = useEditorStore.getState()
    const hasSelection = state.selectedItemIds.size > 0
    const actions: ContextMenuAction[] = []

    if (hasSelection) {
      actions.push(
        { label: 'Copy', shortcut: 'Ctrl+C', onClick: () => state.copySelected() },
        { label: 'Cut', shortcut: 'Ctrl+X', onClick: () => state.cutSelected() },
        { label: 'Paste', shortcut: 'Ctrl+V', onClick: () => state.paste() },
        { label: 'Delete', shortcut: 'Del', onClick: () => state.deleteSelectedItems(), divider: true },
      )
    } else {
      actions.push({
        label: 'Paste',
        shortcut: 'Ctrl+V',
        onClick: () => state.paste(),
        disabled: state.clipboard.length === 0,
      })
    }

    return actions
  }

  return (
    <>
      <Box
        ref={containerRef}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          if (hoverRef.current.inside) {
            hoverRef.current = { inside: false, cellX: -999, cellY: -999, itemId: null }
            scheduleDraw()
          }
        }}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onContextMenu={(e) => {
          // Context menu is handled in onPointerDown for right-click
          e.preventDefault()
        }}
        onClick={() => {
          // Close context menu on click
          if (contextMenu) setContextMenu(null)
        }}
        style={{ width: '100%', height: '100%', outline: 'none', cursor: cursorForState(dragRef.current, tool) }}
      >
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      </Box>
      {contextMenu && (
        <ContextMenu
          opened={true}
          onClose={() => setContextMenu(null)}
          position={contextMenu}
          actions={getContextMenuActions()}
        />
      )}
    </>
  )
}

function cursorForState(drag: DragState, tool: string): string {
  if (drag.mode === 'pan') return 'grabbing'
  if (tool === 'select') return 'default'
  if (tool === 'paint') return 'crosshair'
  if (tool === 'erase') return 'not-allowed'
  return 'default'
}

function withAlpha(hex: string, alpha: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!m) return `rgba(255,255,255,${alpha})`
  const r = parseInt(m[1], 16)
  const g = parseInt(m[2], 16)
  const b = parseInt(m[3], 16)
  return `rgba(${r},${g},${b},${alpha})`
}


