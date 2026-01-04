import { ActionIcon, Group, Paper, Stack, Text, Title, Tooltip } from '@mantine/core'
import { LAYER_ORDER } from '../../data/level.types'
import { useEditorStore } from '../state/editorStore'

export function LayerPanel() {
  const layers = useEditorStore((s) => s.level.layers)
  const activeLayerId = useEditorStore((s) => s.activeLayerId)
  const setActiveLayerId = useEditorStore((s) => s.setActiveLayerId)
  const toggleLayerVisible = useEditorStore((s) => s.toggleLayerVisible)
  const toggleLayerLocked = useEditorStore((s) => s.toggleLayerLocked)

  const layerById = new Map(layers.map((l) => [l.id, l] as const))

  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Title order={5}>Layers</Title>
        <Text size="xs" c="dimmed">
          1–5
        </Text>
      </Group>

      <Stack gap={6}>
        {LAYER_ORDER.map((id) => {
          const l = layerById.get(id)
          if (!l) return null
          const active = id === activeLayerId

          return (
            <Paper
              key={id}
              role="button"
              tabIndex={0}
              onClick={() => setActiveLayerId(id)}
              aria-label={`Select layer ${l.name}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActiveLayerId(id)
                }
              }}
              withBorder
              radius="sm"
              px="sm"
              py={8}
              style={{
                width: '100%',
                cursor: 'pointer',
                borderColor: active ? 'rgba(255,255,255,0.25)' : undefined,
                background: active ? 'rgba(255,255,255,0.06)' : undefined,
              }}
            >
                <Group justify="space-between" gap="xs" wrap="nowrap">
                  <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                    <Text size="sm" fw={active ? 700 : 500} truncate>
                      {l.name}
                    </Text>
                    {!l.visible ? (
                      <Text size="xs" c="dimmed">
                        hidden
                      </Text>
                    ) : null}
                    {l.locked ? (
                      <Text size="xs" c="dimmed">
                        locked
                      </Text>
                    ) : null}
                  </Group>

                  <Group gap={6} wrap="nowrap">
                    <Tooltip label={l.visible ? 'Hide layer' : 'Show layer'}>
                      <ActionIcon
                        size="sm"
                        variant={l.visible ? 'light' : 'filled'}
                        color={l.visible ? 'gray' : 'dark'}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleLayerVisible(id)
                        }}
                        aria-label={l.visible ? 'Hide layer' : 'Show layer'}
                      >
                        <Text size="xs" fw={700}>
                          {l.visible ? 'V' : 'H'}
                        </Text>
                      </ActionIcon>
                    </Tooltip>

                    <Tooltip label={l.locked ? 'Unlock layer' : 'Lock layer'}>
                      <ActionIcon
                        size="sm"
                        variant={l.locked ? 'filled' : 'light'}
                        color={l.locked ? 'yellow' : 'gray'}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleLayerLocked(id)
                        }}
                        aria-label={l.locked ? 'Unlock layer' : 'Lock layer'}
                      >
                        <Text size="xs" fw={700}>
                          {l.locked ? 'L' : 'U'}
                        </Text>
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                </Group>
            </Paper>
          )
        })}
      </Stack>
    </Stack>
  )
}


