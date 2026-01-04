import {
  Button,
  Code,
  Divider,
  Group,
  MultiSelect,
  NumberInput,
  ScrollArea,
  Select,
  SegmentedControl,
  Slider,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useMemo, useState } from 'react'
import { getTileAssetSpec, getTriggerAssetSpec } from '../../assets/assetMapping'
import { stableStringify } from '../../data/stableStringify'
import { TILE_DEFS } from '../../data/tile.defs'
import { TRIGGER_DEF_BY_TYPE } from '../../data/trigger.defs'
import type { FieldSpec, TriggerPresetName } from '../../data/trigger.defs'
import type { LevelItem } from '../../data/level.types'
import type { TriggerAction, TriggerHookName, TriggerLink, TriggerLinkAction } from '../../data/trigger.types'
import { useEditorStore } from '../state/editorStore'

export function PropertiesPanel() {
  const level = useEditorStore((s) => s.level)
  const activeLayerId = useEditorStore((s) => s.activeLayerId)
  const setActiveLayerId = useEditorStore((s) => s.setActiveLayerId)
  const safeEdits = useEditorStore((s) => s.safety.requireActiveLayerForEdits)
  const selectedItemId = useEditorStore((s) => s.selectedItemId)
  const selectedItemIds = useEditorStore((s) => s.selectedItemIds)
  const updateItem = useEditorStore((s) => s.updateItem)
  const deleteSelected = useEditorStore((s) => s.deleteSelected)

  const item = level.items.find((it) => it.id === selectedItemId) ?? null
  const locked = item ? (level.layers.find((l) => l.id === item.layerId)?.locked ?? false) : false
  const blockedBySafety = item ? safeEdits && item.layerId !== activeLayerId : false
  const editingDisabled = locked || blockedBySafety
  const hasMultiSelect = selectedItemIds.size > 1

  const triggerTargets = useMemo(() => {
    const triggers = level.items.filter((it) => it.kind === 'trigger') as Array<
      Extract<LevelItem, { kind: 'trigger' }>
    >
    return triggers
      .filter((t) => t.id !== item?.id)
      .map((t) => ({
        value: t.id,
        label: t.name ? `${t.name} (${t.type})` : `${t.type} (${t.id.slice(0, 8)})`,
      }))
  }, [level.items, item?.id])

  const [presetName, setPresetName] = useState<TriggerPresetName>('Hard')

  if (!item) {
    return (
      <Stack gap="xs">
        <Title order={5}>Properties</Title>
        <Text size="sm" c="dimmed">
          Select an object to edit. Hotkeys: Q=Select, W=Paint, E=Erase, Del=Delete.
        </Text>
        {hasMultiSelect && (
          <Text size="sm" c="blue">
            {selectedItemIds.size} items selected. Use Shift+Click to select multiple, or drag to box-select.
          </Text>
        )}
      </Stack>
    )
  }

  if (hasMultiSelect) {
    return (
      <Stack gap="xs">
        <Title order={5}>Properties</Title>
        <Text size="sm" c="blue">
          {selectedItemIds.size} items selected
        </Text>
        <Text size="xs" c="dimmed">
          Properties panel shows the first selected item. Use keyboard shortcuts: Ctrl+C (copy), Ctrl+V (paste), Ctrl+X (cut), Del (delete).
        </Text>
        <Divider />
        <Text size="xs" c="dimmed">
          Editing: {item.kind} • {item.layerId}
        </Text>
      </Stack>
    )
  }

  const json = stableStringify(item, 2)

  return (
    <Stack gap="xs">
      <Title order={5}>Properties</Title>

      <Group justify="space-between">
        <Text size="xs" c="dimmed">
          {item.kind} • {item.layerId}
        </Text>
        <Button size="xs" color="red" variant="light" onClick={deleteSelected} disabled={editingDisabled}>
          Delete
        </Button>
      </Group>

      {locked ? (
        <Text size="xs" c="yellow">
          Layer is locked — editing disabled.
        </Text>
      ) : null}

      {blockedBySafety ? (
        <Group justify="space-between" align="flex-start">
          <Text size="xs" c="yellow">
            Safe edits ON — switch active layer to <b>{item.layerId}</b> to edit this item.
          </Text>
          <Button size="xs" variant="light" onClick={() => setActiveLayerId(item.layerId)}>
            Switch layer
          </Button>
        </Group>
      ) : null}

      <Divider label="Transform" labelPosition="center" />

      <Group grow align="flex-start">
        <NumberInput
          label="X (cell)"
          value={item.pos.x}
          step={1}
          min={0}
          max={Math.max(0, level.grid.width - item.size.w)}
          allowDecimal={false}
          disabled={editingDisabled}
          onChange={(v) => {
            const x = clampInt(v, item.pos.x)
            updateItem(item.id, (it) => ({
              ...it,
              pos: { ...it.pos, x: clamp(x, 0, Math.max(0, level.grid.width - it.size.w)) },
            }))
          }}
        />
        <NumberInput
          label="Y (cell)"
          value={item.pos.y}
          step={1}
          min={0}
          max={Math.max(0, level.grid.height - item.size.h)}
          allowDecimal={false}
          disabled={editingDisabled}
          onChange={(v) => {
            const y = clampInt(v, item.pos.y)
            updateItem(item.id, (it) => ({
              ...it,
              pos: { ...it.pos, y: clamp(y, 0, Math.max(0, level.grid.height - it.size.h)) },
            }))
          }}
        />
      </Group>

      <Group grow align="flex-start">
        <NumberInput
          label="W (cells)"
          value={item.size.w}
          step={1}
          min={1}
          max={level.grid.width}
          allowDecimal={false}
          disabled={editingDisabled}
          onChange={(v) => {
            const w = clampInt(v, item.size.w)
            updateItem(item.id, (it) => {
              const nextW = clamp(w, 1, level.grid.width)
              const nextX = clamp(it.pos.x, 0, Math.max(0, level.grid.width - nextW))
              return { ...it, size: { ...it.size, w: nextW }, pos: { ...it.pos, x: nextX } }
            })
          }}
        />
        <NumberInput
          label="H (cells)"
          value={item.size.h}
          step={1}
          min={1}
          max={level.grid.height}
          allowDecimal={false}
          disabled={editingDisabled}
          onChange={(v) => {
            const h = clampInt(v, item.size.h)
            updateItem(item.id, (it) => {
              const nextH = clamp(h, 1, level.grid.height)
              const nextY = clamp(it.pos.y, 0, Math.max(0, level.grid.height - nextH))
              return { ...it, size: { ...it.size, h: nextH }, pos: { ...it.pos, y: nextY } }
            })
          }}
        />
      </Group>

      <NumberInput
        label="Rotation (deg)"
        value={item.rotationDeg}
        step={1}
        disabled={editingDisabled}
        onChange={(v) => {
          const rot = clampNum(v, item.rotationDeg)
          updateItem(item.id, (it) => ({ ...it, rotationDeg: rot }))
        }}
      />

      {item.kind === 'tile' ? (
        <>
          <Divider label="Tile" labelPosition="center" />
          <Text size="xs" c="dimmed">
            assetId: {getTileAssetSpec(item.tileId).assetId} • states: {getTileAssetSpec(item.tileId).states.join(', ')}
          </Text>
          <Select
            label="Tile type"
            searchable
            data={TILE_DEFS.map((t) => ({ value: t.id, label: t.name }))}
            value={item.tileId}
            disabled={editingDisabled}
            onChange={(v) => {
              if (!v) return
              updateItem(item.id, (it) => (it.kind === 'tile' ? { ...it, tileId: v as any } : it))
            }}
          />
        </>
      ) : null}

      {item.kind === 'collider' ? (
        <>
          <Divider label="Collider" labelPosition="center" />
          <Select
            label="Collider kind"
            data={[
              { value: 'solid', label: 'Solid' },
              { value: 'oneWay', label: 'One-way' },
              { value: 'sensor', label: 'Sensor' },
            ]}
            value={item.colliderKind}
            disabled={editingDisabled}
            onChange={(v) => {
              if (!v) return
              updateItem(item.id, (it) => (it.kind === 'collider' ? { ...it, colliderKind: v as any } : it))
            }}
          />
        </>
      ) : null}

      {item.kind === 'trigger' ? (
        <>
          <Divider label="Trigger" labelPosition="center" />
          <Text size="xs" c="dimmed">
            type: {item.type}
          </Text>
          <Text size="xs" c="dimmed">
            assetId: {getTriggerAssetSpec(item.type).assetId}
          </Text>
          <Text size="xs" c="dimmed">
            states: {getTriggerAssetSpec(item.type).states.join(', ')}
          </Text>

          <TextInput
            label="Name"
            value={item.name ?? ''}
            placeholder="optional label"
            disabled={editingDisabled}
            onChange={(e) => {
              const v = e.currentTarget.value
              updateItem(item.id, (it) => (it.kind === 'trigger' ? { ...it, name: v || undefined } : it))
            }}
          />

          <Switch
            label="Enabled"
            checked={item.enabled}
            disabled={editingDisabled}
            onChange={(e) => {
              const enabled = e.currentTarget.checked
              updateItem(item.id, (it) => (it.kind === 'trigger' ? { ...it, enabled } : it))
            }}
          />

          <Divider label="Presets (params only)" labelPosition="center" />
          <Group justify="space-between" align="flex-end">
            <SegmentedControl
              size="xs"
              value={presetName}
              onChange={(v) => setPresetName(v as TriggerPresetName)}
              data={[
                { label: 'Normal', value: 'Normal' },
                { label: 'Hard', value: 'Hard' },
                { label: 'Insane', value: 'Insane' },
              ]}
            />
            <Button
              size="xs"
              variant="light"
              disabled={editingDisabled}
              onClick={() => {
                const def = TRIGGER_DEF_BY_TYPE[item.type]
                const preset = def?.presets?.[presetName]
                if (!preset) return
                updateItem(item.id, (it) =>
                  it.kind === 'trigger' ? { ...it, params: deepClone(preset) as any } : it,
                )
              }}
            >
              Apply
            </Button>
          </Group>

          <Divider label="Params" labelPosition="center" />
          <TriggerParamsEditor item={item} disabled={editingDisabled} onPatch={(path, value) => {
            updateItem(item.id, (it) => (it.kind === 'trigger' ? (setPathImmutable(it, path, value) as any) : it))
          }} />

          <TriggerAdvancedParamsEditor
            item={item}
            disabled={editingDisabled}
            triggerTargets={triggerTargets}
            onChangeParams={(params) =>
              updateItem(item.id, (it) =>
                it.kind === 'trigger' ? ({ ...it, params } as any) : it,
              )
            }
          />

          <Divider label="Links (chaining)" labelPosition="center" />
          <TriggerLinksEditor
            item={item}
            disabled={editingDisabled}
            triggerTargets={triggerTargets}
            onChange={(links) => updateItem(item.id, (it) => (it.kind === 'trigger' ? { ...it, links } : it))}
          />

          <Divider label="Hooks (onEnter / onExit / onTimer)" labelPosition="center" />
          <TriggerHooksEditor
            item={item}
            disabled={editingDisabled}
            triggerTargets={triggerTargets}
            onChange={(hooks) => updateItem(item.id, (it) => (it.kind === 'trigger' ? { ...it, hooks } : it))}
          />
        </>
      ) : null}

      <Divider label="Live JSON (canonicalized)" labelPosition="center" />

      <Group justify="space-between">
        <Text size="xs" c="dimmed">
          id: {item.id}
        </Text>
        <Button
          size="xs"
          variant="light"
          onClick={async () => {
            await navigator.clipboard.writeText(json)
          }}
        >
          Copy JSON
        </Button>
      </Group>

      <ScrollArea h={220} type="auto">
        <Code block>{json}</Code>
      </ScrollArea>
    </Stack>
  )
}

function TriggerParamsEditor(props: {
  item: Extract<LevelItem, { kind: 'trigger' }>
  disabled: boolean
  onPatch: (path: string, value: unknown) => void
}) {
  const def = TRIGGER_DEF_BY_TYPE[props.item.type]
  const fields = def?.fields ?? []

  return (
    <Stack gap="xs">
      {fields.length === 0 ? (
        <Text size="xs" c="dimmed">
          No param fields defined for this trigger yet.
        </Text>
      ) : null}

      {fields.map((f) => (
        <FieldEditor
          key={`${props.item.type}:${f.path}`}
          field={f}
          item={props.item}
          disabled={props.disabled}
          onPatch={props.onPatch}
        />
      ))}
    </Stack>
  )
}

function TriggerAdvancedParamsEditor(props: {
  item: Extract<LevelItem, { kind: 'trigger' }>
  disabled: boolean
  triggerTargets: Array<{ value: string; label: string }>
  onChangeParams: (params: unknown) => void
}) {
  if (props.item.type === 'ChainTrigger') {
    const steps = props.item.params.steps
    const canTarget = props.triggerTargets.length > 0

    return (
      <>
        <Divider label="Chain steps" labelPosition="center" />
        <Stack gap="xs">
          {steps.length === 0 ? (
            <Text size="xs" c="dimmed">
              No steps. Add steps to chain other triggers with ms-precision delays.
            </Text>
          ) : null}

          {steps.map((s, idx) => {
            const targetExists = props.triggerTargets.some((t) => t.value === s.targetId)
            return (
              <Stack
                key={idx}
                gap={6}
                style={{ padding: 8, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6 }}
              >
                <Group grow align="flex-start">
                  <Select
                    label="Target"
                    data={props.triggerTargets}
                    value={targetExists ? s.targetId : null}
                    error={targetExists ? undefined : 'Missing target'}
                    disabled={props.disabled}
                    onChange={(v) => {
                      if (!v) return
                      const next = replaceAt(steps, idx, { ...s, targetId: v })
                      props.onChangeParams({ ...props.item.params, steps: next })
                    }}
                  />
                  <Select
                    label="Action"
                    data={[
                      { value: 'pulse', label: 'pulse' },
                      { value: 'enable', label: 'enable' },
                      { value: 'disable', label: 'disable' },
                      { value: 'toggle', label: 'toggle' },
                    ]}
                    value={s.action}
                    disabled={props.disabled}
                    onChange={(v) => {
                      if (!v) return
                      const action = v as TriggerLinkAction
                      const nextStep =
                        action === 'pulse'
                          ? { ...s, action, durationMs: s.durationMs ?? 120 }
                          : { ...s, action, durationMs: undefined }
                      const next = replaceAt(steps, idx, nextStep)
                      props.onChangeParams({ ...props.item.params, steps: next })
                    }}
                  />
                </Group>

                <Group grow align="flex-start">
                  <NumberInput
                    label="Delay (ms)"
                    value={s.delayMs}
                    step={1}
                    min={0}
                    allowDecimal={false}
                    disabled={props.disabled}
                    onChange={(v) => {
                      const delayMs = clampInt(v, s.delayMs)
                      const next = replaceAt(steps, idx, { ...s, delayMs })
                      props.onChangeParams({ ...props.item.params, steps: next })
                    }}
                  />
                  {s.action === 'pulse' ? (
                    <NumberInput
                      label="Duration (ms)"
                      value={s.durationMs ?? 120}
                      step={1}
                      min={1}
                      allowDecimal={false}
                      disabled={props.disabled}
                      onChange={(v) => {
                        const durationMs = Math.max(1, clampInt(v, s.durationMs ?? 120))
                        const next = replaceAt(steps, idx, { ...s, durationMs })
                        props.onChangeParams({ ...props.item.params, steps: next })
                      }}
                    />
                  ) : null}
                </Group>

                <Button
                  size="xs"
                  variant="light"
                  color="red"
                  disabled={props.disabled}
                  onClick={() => {
                    const next = steps.filter((_, i) => i !== idx)
                    props.onChangeParams({ ...props.item.params, steps: next })
                  }}
                >
                  Remove step
                </Button>
              </Stack>
            )
          })}

          <Button
            size="xs"
            variant="light"
            disabled={props.disabled || !canTarget}
            onClick={() => {
              const targetId = props.triggerTargets[0]?.value
              if (!targetId) return
              props.onChangeParams({
                ...props.item.params,
                steps: [...steps, { targetId, action: 'pulse', delayMs: 0, durationMs: 120 }],
              })
            }}
          >
            Add step
          </Button>

          {!canTarget ? (
            <Text size="xs" c="dimmed">
              Add at least 2 triggers to add chain steps.
            </Text>
          ) : null}
        </Stack>
      </>
    )
  }

  if (props.item.type === 'AlternatingTrap') {
    const canTarget = props.triggerTargets.length > 0
    return (
      <>
        <Divider label="Groups" labelPosition="center" />
        <Stack gap="xs">
          <MultiSelect
            label="Group A (active during duty %)"
            data={props.triggerTargets}
            value={props.item.params.groupA}
            disabled={props.disabled}
            searchable
            onChange={(groupA) => props.onChangeParams({ ...props.item.params, groupA })}
          />
          <MultiSelect
            label="Group B (active during inverse duty %)"
            data={props.triggerTargets}
            value={props.item.params.groupB}
            disabled={props.disabled}
            searchable
            onChange={(groupB) => props.onChangeParams({ ...props.item.params, groupB })}
          />
          {!canTarget ? (
            <Text size="xs" c="dimmed">
              Add at least 2 triggers to populate groups.
            </Text>
          ) : null}
        </Stack>
      </>
    )
  }

  if (props.item.type === 'PhaseShiftTrap') {
    const phases = props.item.params.phases
    return (
      <>
        <Divider label="Phases" labelPosition="center" />
        <Stack gap="xs">
          {phases.map((p, idx) => (
            <Stack
              key={idx}
              gap={6}
              style={{ padding: 8, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6 }}
            >
              <Group grow align="flex-start">
                <TextInput
                  label="Name"
                  value={p.name}
                  disabled={props.disabled}
                  onChange={(e) => {
                    const name = e.currentTarget.value
                    const next = replaceAt(phases, idx, { ...p, name })
                    props.onChangeParams({ ...props.item.params, phases: next })
                  }}
                />
                <NumberInput
                  label="Duration (ms)"
                  value={p.durationMs}
                  step={1}
                  min={1}
                  allowDecimal={false}
                  disabled={props.disabled}
                  onChange={(v) => {
                    const durationMs = Math.max(1, clampInt(v, p.durationMs))
                    const next = replaceAt(phases, idx, { ...p, durationMs })
                    props.onChangeParams({ ...props.item.params, phases: next })
                  }}
                />
              </Group>

              <MultiSelect
                label="Enable triggers"
                data={props.triggerTargets}
                value={p.enable}
                disabled={props.disabled}
                searchable
                onChange={(enable) => {
                  const next = replaceAt(phases, idx, { ...p, enable })
                  props.onChangeParams({ ...props.item.params, phases: next })
                }}
              />
              <MultiSelect
                label="Disable triggers"
                data={props.triggerTargets}
                value={p.disable}
                disabled={props.disabled}
                searchable
                onChange={(disable) => {
                  const next = replaceAt(phases, idx, { ...p, disable })
                  props.onChangeParams({ ...props.item.params, phases: next })
                }}
              />

              <Button
                size="xs"
                variant="light"
                color="red"
                disabled={props.disabled}
                onClick={() => {
                  const next = phases.filter((_, i) => i !== idx)
                  props.onChangeParams({ ...props.item.params, phases: next })
                }}
              >
                Remove phase
              </Button>
            </Stack>
          ))}

          <Button
            size="xs"
            variant="light"
            disabled={props.disabled}
            onClick={() => {
              const next = [
                ...phases,
                { name: `Phase${phases.length + 1}`, durationMs: 500, enable: [], disable: [] },
              ]
              props.onChangeParams({ ...props.item.params, phases: next })
            }}
          >
            Add phase
          </Button>
        </Stack>
      </>
    )
  }

  return null
}

function FieldEditor(props: {
  field: FieldSpec
  item: Extract<LevelItem, { kind: 'trigger' }>
  disabled: boolean
  onPatch: (path: string, value: unknown) => void
}) {
  const value = getPath(props.item, props.field.path)

  if (props.field.kind === 'boolean') {
    return (
      <Switch
        label={props.field.label}
        checked={Boolean(value)}
        disabled={props.disabled}
        onChange={(e) => props.onPatch(props.field.path, e.currentTarget.checked)}
      />
    )
  }

  if (props.field.kind === 'select') {
    return (
      <Select
        label={props.field.label}
        data={props.field.options}
        value={typeof value === 'string' ? value : null}
        disabled={props.disabled}
        onChange={(v) => {
          if (!v) return
          props.onPatch(props.field.path, v)
        }}
      />
    )
  }

  if (props.field.kind === 'vec2') {
    const v = (value ?? { x: 0, y: 0 }) as any
    return (
      <Group grow align="flex-start">
        <NumberInput
          label={`${props.field.label} X`}
          value={v.x ?? 0}
          step={props.field.step ?? 1}
          disabled={props.disabled}
          onChange={(nx) => props.onPatch(props.field.path, { x: clampNum(nx, v.x ?? 0), y: v.y ?? 0 })}
        />
        <NumberInput
          label={`${props.field.label} Y`}
          value={v.y ?? 0}
          step={props.field.step ?? 1}
          disabled={props.disabled}
          onChange={(ny) => props.onPatch(props.field.path, { x: v.x ?? 0, y: clampNum(ny, v.y ?? 0) })}
        />
      </Group>
    )
  }

  if (props.field.kind === 'text') {
    return (
      <TextInput
        label={props.field.label}
        value={typeof value === 'string' ? value : ''}
        placeholder={props.field.placeholder}
        disabled={props.disabled}
        onChange={(e) => props.onPatch(props.field.path, e.currentTarget.value)}
      />
    )
  }

  const step = props.field.step ?? 1
  const min = props.field.min
  const max = props.field.max
  const n = typeof value === 'number' ? value : Number(value ?? 0)
  const numericValue = Number.isFinite(n) ? n : 0

  const onChangeNumber = (next: number) => {
    if (props.field.kind === 'ms') props.onPatch(props.field.path, Math.max(0, Math.trunc(next)))
    else props.onPatch(props.field.path, next)
  }

  if (props.field.slider && typeof min === 'number' && typeof max === 'number') {
    return (
      <Stack gap={6}>
        <Group justify="space-between">
          <Text size="xs">{props.field.label}</Text>
          <NumberInput
            value={numericValue}
            step={step}
            min={min}
            max={max}
            allowDecimal={props.field.kind !== 'ms'}
            disabled={props.disabled}
            onChange={(v) => onChangeNumber(clampNum(v, numericValue))}
          />
        </Group>
        <Slider
          value={numericValue}
          min={min}
          max={max}
          step={step}
          disabled={props.disabled}
          onChange={onChangeNumber}
        />
      </Stack>
    )
  }

  return (
    <NumberInput
      label={props.field.label}
      value={numericValue}
      step={step}
      min={min}
      max={max}
      allowDecimal={props.field.kind !== 'ms'}
      disabled={props.disabled}
      onChange={(v) => onChangeNumber(clampNum(v, numericValue))}
    />
  )
}

function TriggerLinksEditor(props: {
  item: Extract<LevelItem, { kind: 'trigger' }>
  disabled: boolean
  triggerTargets: Array<{ value: string; label: string }>
  onChange: (links: TriggerLink[]) => void
}) {
  const links = props.item.links
  const canAdd = props.triggerTargets.length > 0 && !props.disabled

  return (
    <Stack gap="xs">
      {links.length === 0 ? (
        <Text size="xs" c="dimmed">
          No links. Add links to chain triggers for brutal timing setups.
        </Text>
      ) : null}

      {links.map((l, idx) => (
        <Stack key={idx} gap={6} style={{ padding: 8, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6 }}>
          <Group grow align="flex-start">
            <Select
              label="Hook"
              data={[
                { value: 'onEnter', label: 'onEnter' },
                { value: 'onExit', label: 'onExit' },
                { value: 'onTimer', label: 'onTimer' },
              ]}
              value={l.hook}
              disabled={props.disabled}
              onChange={(v) => {
                if (!v) return
                props.onChange(replaceAt(links, idx, { ...l, hook: v as TriggerHookName }))
              }}
            />
            <Select
              label="Action"
              data={[
                { value: 'pulse', label: 'pulse' },
                { value: 'enable', label: 'enable' },
                { value: 'disable', label: 'disable' },
                { value: 'toggle', label: 'toggle' },
              ]}
              value={l.action}
              disabled={props.disabled}
              onChange={(v) => {
                if (!v) return
                const action = v as TriggerLinkAction
                const next: TriggerLink = action === 'pulse' ? { ...l, action, durationMs: l.durationMs ?? 120 } : { ...l, action, durationMs: undefined }
                props.onChange(replaceAt(links, idx, next))
              }}
            />
          </Group>

          <Group grow align="flex-start">
            <Select
              label="Target trigger"
              data={props.triggerTargets}
              value={props.triggerTargets.some((t) => t.value === l.targetId) ? l.targetId : null}
              error={props.triggerTargets.some((t) => t.value === l.targetId) ? undefined : `Missing: ${l.targetId}`}
              disabled={props.disabled}
              onChange={(v) => {
                if (!v) return
                props.onChange(replaceAt(links, idx, { ...l, targetId: v }))
              }}
            />
            <NumberInput
              label="Delay (ms)"
              value={l.delayMs}
              step={1}
              min={0}
              allowDecimal={false}
              disabled={props.disabled}
              onChange={(v) => props.onChange(replaceAt(links, idx, { ...l, delayMs: clampInt(v, l.delayMs) }))}
            />
            {l.action === 'pulse' ? (
              <NumberInput
                label="Duration (ms)"
                value={l.durationMs ?? 120}
                step={1}
                min={1}
                allowDecimal={false}
                disabled={props.disabled}
                onChange={(v) =>
                  props.onChange(
                    replaceAt(links, idx, { ...l, durationMs: Math.max(1, clampInt(v, l.durationMs ?? 120)) }),
                  )
                }
              />
            ) : null}
          </Group>

          <Button
            size="xs"
            variant="light"
            color="red"
            disabled={props.disabled}
            onClick={() => props.onChange(links.filter((_, i) => i !== idx))}
          >
            Remove link
          </Button>
        </Stack>
      ))}

      <Button
        size="xs"
        variant="light"
        disabled={!canAdd}
        onClick={() => {
          const targetId = props.triggerTargets[0]?.value
          if (!targetId) return
          props.onChange([
            ...links,
            { hook: 'onEnter', action: 'pulse', targetId, delayMs: 0, durationMs: 120 },
          ])
        }}
      >
        Add link
      </Button>

      {!canAdd ? (
        <Text size="xs" c="dimmed">
          Add at least 2 triggers to create links.
        </Text>
      ) : null}
    </Stack>
  )
}

function TriggerHooksEditor(props: {
  item: Extract<LevelItem, { kind: 'trigger' }>
  disabled: boolean
  triggerTargets: Array<{ value: string; label: string }>
  onChange: (hooks: { onEnter: TriggerAction[]; onExit: TriggerAction[]; onTimer: TriggerAction[] }) => void
}) {
  const hooks = props.item.hooks
  const hookNames: TriggerHookName[] = ['onEnter', 'onExit', 'onTimer']

  const canTarget = props.triggerTargets.length > 0

  return (
    <Stack gap="xs">
      {hookNames.map((hookName) => {
        const actions = hooks[hookName]
        return (
          <Stack key={hookName} gap={6} style={{ padding: 8, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6 }}>
            <Group justify="space-between">
              <Text size="sm" fw={700}>
                {hookName}
              </Text>
              <Button
                size="xs"
                variant="light"
                disabled={props.disabled}
                onClick={() => {
                  if (props.disabled) return
                  const targetId = props.triggerTargets[0]?.value
                  const nextAction: TriggerAction = targetId
                    ? { kind: 'PulseTrigger', targetId, delayMs: 0, durationMs: 120 }
                    : { kind: 'EmitSignal', signal: 'signal', delayMs: 0 }
                  props.onChange({ ...hooks, [hookName]: [...actions, nextAction] })
                }}
              >
                Add action
              </Button>
            </Group>

            {actions.length === 0 ? (
              <Text size="xs" c="dimmed">
                No actions.
              </Text>
            ) : null}

            {actions.map((a, idx) => (
              <HookActionRow
                key={idx}
                action={a}
                disabled={props.disabled}
                triggerTargets={props.triggerTargets}
                onChange={(next) => {
                  props.onChange({ ...hooks, [hookName]: replaceAt(actions, idx, next) })
                }}
                onRemove={() => {
                  props.onChange({ ...hooks, [hookName]: actions.filter((_, i) => i !== idx) })
                }}
              />
            ))}
          </Stack>
        )
      })}

      {!canTarget ? (
        <Text size="xs" c="dimmed">
          Add at least 2 triggers to target other triggers with hook actions.
        </Text>
      ) : null}
    </Stack>
  )
}

function HookActionRow(props: {
  action: TriggerAction
  disabled: boolean
  triggerTargets: Array<{ value: string; label: string }>
  onChange: (action: TriggerAction) => void
  onRemove: () => void
}) {
  const kind = props.action.kind
  const targetId = 'targetId' in props.action ? props.action.targetId : null

  return (
    <Stack gap={6} style={{ padding: 8, border: '1px solid rgba(255,255,255,0.06)', borderRadius: 6 }}>
      <Group grow align="flex-start">
        <Select
          label="Kind"
          data={[
            { value: 'EnableTrigger', label: 'EnableTrigger' },
            { value: 'DisableTrigger', label: 'DisableTrigger' },
            { value: 'ToggleTrigger', label: 'ToggleTrigger' },
            { value: 'PulseTrigger', label: 'PulseTrigger' },
            { value: 'EmitSignal', label: 'EmitSignal' },
          ]}
          value={kind}
          disabled={props.disabled}
          onChange={(v) => {
            if (!v) return
            const delayMs = 'delayMs' in props.action ? props.action.delayMs : 0
            const firstTarget = props.triggerTargets[0]?.value
            const next = coerceActionKind(props.action, v as TriggerAction['kind'], firstTarget ?? 'missing', delayMs)
            props.onChange(next)
          }}
        />
        <NumberInput
          label="Delay (ms)"
          value={'delayMs' in props.action ? props.action.delayMs : 0}
          step={1}
          min={0}
          allowDecimal={false}
          disabled={props.disabled}
          onChange={(v) => {
            const delayMs = clampInt(v, 'delayMs' in props.action ? props.action.delayMs : 0)
            props.onChange({ ...props.action, delayMs } as TriggerAction)
          }}
        />
      </Group>

      {kind === 'EmitSignal' ? (
        <TextInput
          label="Signal"
          value={'signal' in props.action ? props.action.signal : ''}
          disabled={props.disabled}
          onChange={(e) => props.onChange({ ...props.action, signal: e.currentTarget.value } as TriggerAction)}
        />
      ) : (
        <Select
          label="Target trigger"
          data={props.triggerTargets}
          value={
            targetId && props.triggerTargets.some((t) => t.value === targetId) ? targetId : null
          }
          error={
            targetId && !props.triggerTargets.some((t) => t.value === targetId)
              ? `Missing: ${targetId}`
              : undefined
          }
          disabled={props.disabled}
          onChange={(v) => {
            if (!v) return
            props.onChange({ ...props.action, targetId: v } as TriggerAction)
          }}
        />
      )}

      {kind === 'PulseTrigger' ? (
        <NumberInput
          label="Duration (ms)"
          value={'durationMs' in props.action ? props.action.durationMs : 120}
          step={1}
          min={1}
          allowDecimal={false}
          disabled={props.disabled}
          onChange={(v) => {
            const durationMs = Math.max(1, clampInt(v, 'durationMs' in props.action ? props.action.durationMs : 120))
            props.onChange({ ...props.action, durationMs } as TriggerAction)
          }}
        />
      ) : null}

      <Button size="xs" variant="light" color="red" disabled={props.disabled} onClick={props.onRemove}>
        Remove action
      </Button>
    </Stack>
  )
}

function coerceActionKind(
  prev: TriggerAction,
  kind: TriggerAction['kind'],
  defaultTargetId: string,
  delayMs: number,
): TriggerAction {
  if (kind === 'EmitSignal') {
    return { kind: 'EmitSignal', signal: 'signal', delayMs }
  }
  if (kind === 'PulseTrigger') {
    const targetId = 'targetId' in prev ? prev.targetId : defaultTargetId
    return { kind: 'PulseTrigger', targetId, delayMs, durationMs: 120 }
  }
  const targetId = 'targetId' in prev ? prev.targetId : defaultTargetId
  if (kind === 'EnableTrigger') return { kind: 'EnableTrigger', targetId, delayMs }
  if (kind === 'DisableTrigger') return { kind: 'DisableTrigger', targetId, delayMs }
  return { kind: 'ToggleTrigger', targetId, delayMs }
}

function replaceAt<T>(arr: T[], idx: number, v: T): T[] {
  return arr.map((x, i) => (i === idx ? v : x))
}

function getPath(obj: unknown, path: string): unknown {
  const parts = path.split('.')
  let cur: any = obj
  for (const p of parts) cur = cur?.[p]
  return cur
}

function setPathImmutable<T extends object>(obj: T, path: string, value: unknown): T {
  const parts = path.split('.')
  const root: any = Array.isArray(obj) ? [...(obj as any)] : { ...(obj as any) }
  let cur: any = root
  let src: any = obj as any

  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i]
    const srcNext = src?.[k]
    const next = Array.isArray(srcNext) ? [...srcNext] : { ...srcNext }
    cur[k] = next
    cur = next
    src = srcNext
  }

  cur[parts[parts.length - 1]] = value
  return root as T
}

function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

function clampInt(value: string | number | null | undefined, fallback: number): number {
  if (value === '' || value == null) return fallback
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.trunc(n)
}

function clampNum(value: string | number | null | undefined, fallback: number): number {
  if (value === '' || value == null) return fallback
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return n
}


