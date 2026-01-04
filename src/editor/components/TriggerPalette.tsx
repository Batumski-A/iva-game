import { Box, Group, Paper, Stack, Text, TextInput, Title, UnstyledButton } from '@mantine/core'
import { useMemo, useState } from 'react'
import { getTriggerAssetSpec } from '../../assets/assetMapping'
import { getTriggerAssetUrl } from '../../assets/assetLoader'
import { TRIGGER_DEFS } from '../../data/trigger.defs'
import { useEditorStore } from '../state/editorStore'

export function TriggerPalette() {
  const [q, setQ] = useState('')
  const selectedTriggerType = useEditorStore((s) => s.selectedTriggerType)
  const setSelectedTriggerType = useEditorStore((s) => s.setSelectedTriggerType)
  const setActiveLayerId = useEditorStore((s) => s.setActiveLayerId)
  const setTool = useEditorStore((s) => s.setTool)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return TRIGGER_DEFS
    return TRIGGER_DEFS.filter((d) => d.label.toLowerCase().includes(query) || d.type.toLowerCase().includes(query))
  }, [q])

  const base = filtered.filter((d) => d.category === 'base')
  const extreme = filtered.filter((d) => d.category === 'extreme')

  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Title order={5}>Triggers</Title>
        <Text size="xs" c="dimmed">
          T cycles
        </Text>
      </Group>

      <TextInput
        value={q}
        onChange={(e) => setQ(e.currentTarget.value)}
        placeholder="Search triggers…"
        size="xs"
      />

      <Stack gap="xs">
        <Text size="xs" c="dimmed">
          BASE
        </Text>
        <Stack gap={6}>
          {base.map((d) => (
            <TriggerRow
              key={d.type}
              triggerType={d.type}
              label={d.label}
              color={d.color}
              active={d.type === selectedTriggerType}
              onPick={() => {
                setSelectedTriggerType(d.type)
                setActiveLayerId('Triggers')
                setTool('paint')
              }}
            />
          ))}
        </Stack>

        <Text size="xs" c="dimmed" mt="xs">
          EXTREME
        </Text>
        <Stack gap={6}>
          {extreme.map((d) => (
            <TriggerRow
              key={d.type}
              triggerType={d.type}
              label={d.label}
              color={d.color}
              active={d.type === selectedTriggerType}
              onPick={() => {
                setSelectedTriggerType(d.type)
                setActiveLayerId('Triggers')
                setTool('paint')
              }}
            />
          ))}
        </Stack>
      </Stack>
    </Stack>
  )
}

function TriggerRow(props: { triggerType: string; label: string; color: string; active: boolean; onPick: () => void }) {
  return (
    <UnstyledButton onClick={props.onPick} style={{ width: '100%' }}>
      <Paper
        withBorder
        radius="sm"
        px="sm"
        py={8}
        style={{
          borderColor: props.active ? 'rgba(255,255,255,0.25)' : undefined,
          background: props.active ? 'rgba(255,255,255,0.06)' : undefined,
        }}
      >
        <Group gap="xs" wrap="nowrap">
          <Box
            style={{
              width: 20,
              height: 20,
              borderRadius: 3,
              background: props.color,
              border: '1px solid rgba(0,0,0,0.35)',
              flex: '0 0 auto',
              overflow: 'hidden',
            }}
          >
            {(() => {
              const spec = getTriggerAssetSpec(props.triggerType as any)
              const url = getTriggerAssetUrl(spec.assetId, spec.defaultState)
              return url ? (
                <img
                  src={url}
                  alt=""
                  style={{ width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated' }}
                />
              ) : null
            })()}
          </Box>
          <Text size="sm" fw={props.active ? 700 : 500} truncate>
            {props.label}
          </Text>
        </Group>
      </Paper>
    </UnstyledButton>
  )
}


