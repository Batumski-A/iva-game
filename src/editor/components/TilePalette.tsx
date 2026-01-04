import { Box, Group, Paper, Stack, Text, Title, UnstyledButton } from '@mantine/core'
import { getTileAssetSpec } from '../../assets/assetMapping'
import { getTileAssetUrl } from '../../assets/assetLoader'
import { TILE_DEFS } from '../../data/tile.defs'
import { useEditorStore } from '../state/editorStore'

export function TilePalette() {
  const selectedTileId = useEditorStore((s) => s.selectedTileId)
  const setSelectedTileId = useEditorStore((s) => s.setSelectedTileId)
  const setTool = useEditorStore((s) => s.setTool)

  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Title order={5}>Tiles</Title>
        <Text size="xs" c="dimmed">
          C cycles
        </Text>
      </Group>

      <Stack gap={6}>
        {TILE_DEFS.map((t) => {
          const active = t.id === selectedTileId
          return (
            <UnstyledButton
              key={t.id}
              onClick={() => {
                setSelectedTileId(t.id as any)
                setTool('paint')
              }}
              style={{ width: '100%' }}
            >
              <Paper
                withBorder
                radius="sm"
                px="sm"
                py={8}
                style={{
                  borderColor: active ? 'rgba(255,255,255,0.25)' : undefined,
                  background: active ? 'rgba(255,255,255,0.06)' : undefined,
                }}
              >
                <Group gap="xs" wrap="nowrap">
                  <Box
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 3,
                      background: t.color,
                      border: '1px solid rgba(0,0,0,0.35)',
                      flex: '0 0 auto',
                      overflow: 'hidden',
                    }}
                  >
                    {(() => {
                      const spec = getTileAssetSpec(t.id as any)
                      const url = getTileAssetUrl(spec.assetId, spec.defaultState)
                      return url ? (
                        <img
                          src={url}
                          alt=""
                          style={{ width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated' }}
                        />
                      ) : null
                    })()}
                  </Box>
                  <Text size="sm" fw={active ? 700 : 500} truncate>
                    {t.name}
                  </Text>
                </Group>
              </Paper>
            </UnstyledButton>
          )
        })}
      </Stack>
    </Stack>
  )
}


