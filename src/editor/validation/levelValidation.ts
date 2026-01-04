import type { Level, LayerId, LevelItem } from '../../data/level.types'
import type { TriggerAction, TriggerId, TriggerInstance, TriggerType } from '../../data/trigger.types'

export type ValidationSeverity = 'warning' | 'error'

export type ValidationIssue = {
  id: string
  severity: ValidationSeverity
  message: string
  layerId?: LayerId
  itemIds?: string[]
}

const CONTROLLER_TRIGGERS = new Set<TriggerType>([
  'ChainTrigger',
  'AlternatingTrap',
  'PhaseShiftTrap',
  'MemoryTrap',
  'PunishmentTrap',
])

function isPhysicalTrigger(t: TriggerType): boolean {
  return !CONTROLLER_TRIGGERS.has(t)
}

function issue(
  message: string,
  opts?: Partial<Pick<ValidationIssue, 'severity' | 'layerId' | 'itemIds'>>,
): ValidationIssue {
  const severity = opts?.severity ?? 'warning'
  const layerId = opts?.layerId
  const itemIds = opts?.itemIds
  const id = `${severity}:${layerId ?? 'any'}:${message}:${(itemIds ?? []).join(',')}`
  return { id, severity, message, layerId, itemIds }
}

function actionTargetIds(action: TriggerAction): TriggerId[] {
  if ('targetId' in action) return [action.targetId]
  return []
}

function withinLevelBounds(level: Level, it: LevelItem): boolean {
  if (it.size.w <= 0 || it.size.h <= 0) return false
  if (it.pos.x < 0 || it.pos.y < 0) return false
  if (it.pos.x + it.size.w > level.grid.width) return false
  if (it.pos.y + it.size.h > level.grid.height) return false
  return true
}

export function validateLevel(level: Level): ValidationIssue[] {
  const out: ValidationIssue[] = []

  const triggers = level.items.filter((it) => it.kind === 'trigger') as TriggerInstance[]
  const triggerIdSet = new Set(triggers.map((t) => t.id))

  // Basic bounds & size sanity
  for (const it of level.items) {
    if (it.size.w <= 0 || it.size.h <= 0) {
      out.push(issue(`Zero/negative size item: ${it.kind}(${it.id})`, { layerId: it.layerId, itemIds: [it.id] }))
      continue
    }
    if (!withinLevelBounds(level, it)) {
      out.push(issue(`Out of bounds: ${it.kind}(${it.id}) at (${it.pos.x},${it.pos.y}) size (${it.size.w}x${it.size.h})`, { layerId: it.layerId, itemIds: [it.id] }))
    }
  }

  // Trigger timing + reference checks
  for (const t of triggers) {
    const missingTargets: string[] = []

    for (const link of t.links) {
      if (link.targetId === t.id) missingTargets.push(`self link (${link.hook})`)
      if (!triggerIdSet.has(link.targetId)) missingTargets.push(link.targetId)
    }
    for (const hookName of ['onEnter', 'onExit', 'onTimer'] as const) {
      for (const a of t.hooks[hookName]) {
        for (const targetId of actionTargetIds(a)) {
          if (targetId === t.id) missingTargets.push(`self action (${hookName})`)
          if (!triggerIdSet.has(targetId)) missingTargets.push(targetId)
        }
      }
    }

    if (t.type === 'ChainTrigger') {
      for (const s of t.params.steps) {
        if (s.targetId === t.id) missingTargets.push('self step')
        if (!triggerIdSet.has(s.targetId)) missingTargets.push(s.targetId)
      }
    }
    if (t.type === 'AlternatingTrap') {
      for (const id of [...t.params.groupA, ...t.params.groupB]) {
        if (!triggerIdSet.has(id)) missingTargets.push(id)
      }
    }
    if (t.type === 'PhaseShiftTrap') {
      for (const p of t.params.phases) {
        for (const id of [...p.enable, ...p.disable]) {
          if (!triggerIdSet.has(id)) missingTargets.push(id)
        }
      }
    }

    if (missingTargets.length > 0) {
      const uniq = Array.from(new Set(missingTargets))
      out.push(
        issue(`Broken trigger refs in ${t.type}(${t.id}): ${uniq.join(', ')}`, {
          layerId: 'Triggers',
          itemIds: [t.id],
        }),
      )
    }

    // Timing sanity (only impossible/degenerate; extreme values are allowed)
    if (t.type === 'SpikeTrap' && t.params.mode === 'timed') {
      if (t.params.onMs <= 0 || t.params.offMs <= 0) out.push(issue(`SpikeTrap(${t.id}) on/off must be > 0ms`, { layerId: 'Triggers', itemIds: [t.id] }))
    }
    if (t.type === 'LaserBeam') {
      if (t.params.lengthCells <= 0) out.push(issue(`LaserBeam(${t.id}) lengthCells must be >= 1`, { layerId: 'Triggers', itemIds: [t.id] }))
      if (t.params.onMs <= 0 || t.params.offMs <= 0) out.push(issue(`LaserBeam(${t.id}) on/off must be > 0ms`, { layerId: 'Triggers', itemIds: [t.id] }))
    }
    if (t.type === 'Crusher') {
      if (t.params.travelCells <= 0) out.push(issue(`Crusher(${t.id}) travelCells must be >= 1`, { layerId: 'Triggers', itemIds: [t.id] }))
      if (t.params.slamMs <= 0 || t.params.returnMs <= 0) out.push(issue(`Crusher(${t.id}) slam/return must be > 0ms`, { layerId: 'Triggers', itemIds: [t.id] }))
    }
    if (t.type === 'TimedGate') {
      if (t.params.openMs <= 0 || t.params.closedMs <= 0) out.push(issue(`TimedGate(${t.id}) open/closed must be > 0ms`, { layerId: 'Triggers', itemIds: [t.id] }))
    }
    if (t.type === 'DelayedSpike') {
      if (t.params.activeMs <= 0) out.push(issue(`DelayedSpike(${t.id}) activeMs must be > 0ms`, { layerId: 'Triggers', itemIds: [t.id] }))
    }
    if (t.type === 'PrecisionTimingGate') {
      if (t.params.openWindowMs <= 0) out.push(issue(`PrecisionTimingGate(${t.id}) openWindowMs must be > 0ms`, { layerId: 'Triggers', itemIds: [t.id] }))
      if (t.params.openWindowMs > t.params.cycleMs) out.push(issue(`PrecisionTimingGate(${t.id}) openWindowMs > cycleMs (impossible)`, { layerId: 'Triggers', itemIds: [t.id] }))
    }
    if (t.type === 'AlternatingTrap') {
      if (t.params.periodMs <= 0) out.push(issue(`AlternatingTrap(${t.id}) periodMs must be > 0ms`, { layerId: 'Triggers', itemIds: [t.id] }))
      if (t.params.dutyPct <= 0 || t.params.dutyPct >= 100) out.push(issue(`AlternatingTrap(${t.id}) dutyPct is ${t.params.dutyPct}% (degenerate)`, { layerId: 'Triggers', itemIds: [t.id] }))
    }
  }

  // Overlap detection for physical triggers (non-blocking warning)
  const physical = triggers.filter((t) => t.enabled && isPhysicalTrigger(t.type))
  const cellMap = new Map<string, TriggerInstance[]>()
  for (const t of physical) {
    for (let x = t.pos.x; x < t.pos.x + t.size.w; x++) {
      for (let y = t.pos.y; y < t.pos.y + t.size.h; y++) {
        const key = `${x},${y}`
        const arr = cellMap.get(key)
        if (arr) arr.push(t)
        else cellMap.set(key, [t])
      }
    }
  }

  const seenPairs = new Set<string>()
  for (const arr of cellMap.values()) {
    if (arr.length < 2) continue
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i]
        const b = arr[j]
        const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`
        if (seenPairs.has(key)) continue
        seenPairs.add(key)
        out.push(
          issue(`Overlapping triggers: ${a.type}(${a.id.slice(0, 8)}) ↔ ${b.type}(${b.id.slice(0, 8)})`, {
            layerId: 'Triggers',
            itemIds: [a.id, b.id],
          }),
        )
      }
    }
  }

  // Basic level sanity (future runtime ready; non-blocking)
  if (!triggers.some((t) => t.type === 'Checkpoint')) {
    out.push(issue('No Checkpoints placed (future runtime will likely need at least one).', { layerId: 'Triggers' }))
  }
  const hasAnyGround = level.items.some((it) => it.kind === 'tile' && it.layerId === 'Ground')
  if (!hasAnyGround) {
    out.push(issue('No Ground tiles placed.', { layerId: 'Ground' }))
  }

  return out
}


