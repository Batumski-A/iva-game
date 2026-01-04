import {
  ActionIcon,
  Box,
  Button,
  Code,
  Group,
  Modal,
  ScrollArea,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  Tooltip,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useRef, useState } from 'react'
import { exportLevelJson, safeImportLevelJson } from '../../data/level.io'
import { GridCanvas } from '../components/GridCanvas'
import { LayerPanel } from '../components/LayerPanel'
import { PropertiesPanel } from '../components/PropertiesPanel'
import { TilePalette } from '../components/TilePalette'
import { TriggerPalette } from '../components/TriggerPalette'
import { AiLabPanel } from '../components/AiLabPanel'
import { ValidationPanel } from '../components/ValidationPanel'
import { useEditorStore } from '../state/editorStore'

export function EditorPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportJson, setExportJson] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)

  const level = useEditorStore((s) => s.level)
  const tool = useEditorStore((s) => s.tool)
  const setTool = useEditorStore((s) => s.setTool)
  const activeLayerId = useEditorStore((s) => s.activeLayerId)
  const setLevel = useEditorStore((s) => s.setLevel)

  const cellSizePx = useEditorStore((s) => s.level.grid.cellSizePx)
  const setGridCellSizePx = useEditorStore((s) => s.setGridCellSizePx)

  const gridOn = useEditorStore((s) => s.grid.show)
  const toggleGrid = useEditorStore((s) => s.toggleGrid)

  const showColliders = useEditorStore((s) => s.view.showColliders)
  const toggleShowColliders = useEditorStore((s) => s.toggleShowColliders)

  const showTriggerBounds = useEditorStore((s) => s.view.showTriggerBounds)
  const toggleShowTriggerBounds = useEditorStore((s) => s.toggleShowTriggerBounds)

  const safeEdits = useEditorStore((s) => s.safety.requireActiveLayerForEdits)
  const toggleSafeEdits = useEditorStore((s) => s.toggleRequireActiveLayerForEdits)

  const downloadText = (filename: string, text: string) => {
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const openExport = () => {
    const json = exportLevelJson(level)
    setExportJson(json)
    setExportOpen(true)
  }

  const importFromText = (text: string) => {
    const res = safeImportLevelJson(text)
    if (!res.ok) {
      setImportError(res.error)
      notifications.show({ color: 'red', message: res.error })
      return
    }
    setLevel(res.level)
    setImportError(null)
    setImportOpen(false)
    notifications.show({ color: 'green', message: 'Imported level JSON.' })
  }

  return (
    <Box style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      <Modal opened={exportOpen} onClose={() => setExportOpen(false)} title="Export level JSON" size="lg">
        <Group justify="space-between" mb="xs">
          <Text size="xs" c="dimmed">
            Deterministic, backend-ready schema.
          </Text>
          <Group gap="xs">
            <Button
              size="xs"
              variant="light"
              onClick={async () => {
                await navigator.clipboard.writeText(exportJson)
                notifications.show({ color: 'green', message: 'Copied JSON to clipboard.' })
              }}
            >
              Copy
            </Button>
            <Button size="xs" variant="light" onClick={() => downloadText('level.json', exportJson)}>
              Download
            </Button>
          </Group>
        </Group>
        <ScrollArea h={420} type="auto">
          <Code block>{exportJson}</Code>
        </ScrollArea>
      </Modal>

      <Modal opened={importOpen} onClose={() => setImportOpen(false)} title="Import level JSON" size="lg">
        <Stack gap="xs">
          <Group justify="space-between">
            <Text size="xs" c="dimmed">
              Paste JSON or import from a file. Zod-validated; errors shown below.
            </Text>
            <Button
              size="xs"
              variant="light"
              onClick={() => fileInputRef.current?.click()}
            >
              Choose file…
            </Button>
          </Group>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const file = e.currentTarget.files?.[0]
              if (!file) return
              const text = await file.text()
              setImportText(text)
              importFromText(text)
              e.currentTarget.value = ''
            }}
          />

          <Textarea
            value={importText}
            onChange={(e) => setImportText(e.currentTarget.value)}
            minRows={10}
            autosize
            placeholder="{ ...level json... }"
            styles={{ input: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' } }}
          />

          {importError ? (
            <Code block style={{ whiteSpace: 'pre-wrap' }}>
              {importError}
            </Code>
          ) : null}

          <Group justify="flex-end">
            <Button variant="default" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => importFromText(importText)}
              disabled={!importText.trim()}
            >
              Import
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Group
        px="sm"
        h={44}
        justify="space-between"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
      >
        <Group gap="sm">
          <Text fw={800}>IVA — Level Editor</Text>
          <Text size="xs" c="dimmed">
            frontend-only • no gameplay
          </Text>
        </Group>

        <Group gap="sm">
          <SegmentedControl
            size="xs"
            value={tool}
            onChange={(v) => setTool(v as any)}
            data={[
              { label: 'Select (Q)', value: 'select' },
              { label: 'Paint (W)', value: 'paint' },
              { label: 'Erase (E)', value: 'erase' },
            ]}
          />

          <SegmentedControl
            size="xs"
            value={String(cellSizePx)}
            onChange={(v) => setGridCellSizePx(Number(v) as any)}
            data={[
              { label: '16px', value: '16' },
              { label: '32px', value: '32' },
            ]}
          />

          <Tooltip label={gridOn ? 'Hide grid (G)' : 'Show grid (G)'}>
            <ActionIcon size="lg" variant={gridOn ? 'light' : 'filled'} color="gray" onClick={toggleGrid}>
              <Text size="xs" fw={800}>
                GRID
              </Text>
            </ActionIcon>
          </Tooltip>

          <Tooltip label={showColliders ? 'Hide colliders' : 'Show colliders'}>
            <ActionIcon
              size="lg"
              variant={showColliders ? 'light' : 'filled'}
              color="gray"
              onClick={toggleShowColliders}
            >
              <Text size="xs" fw={800}>
                COL
              </Text>
            </ActionIcon>
          </Tooltip>

          <Tooltip label={showTriggerBounds ? 'Hide trigger bounds' : 'Show trigger bounds'}>
            <ActionIcon
              size="lg"
              variant={showTriggerBounds ? 'light' : 'filled'}
              color="gray"
              onClick={toggleShowTriggerBounds}
            >
              <Text size="xs" fw={800}>
                BND
              </Text>
            </ActionIcon>
          </Tooltip>

          <Tooltip
            label={
              safeEdits
                ? 'Safe edits ON: only edit active layer'
                : 'Safe edits OFF: can edit across layers'
            }
          >
            <ActionIcon
              size="lg"
              variant={safeEdits ? 'light' : 'filled'}
              color={safeEdits ? 'gray' : 'yellow'}
              onClick={toggleSafeEdits}
            >
              <Text size="xs" fw={800}>
                SAFE
              </Text>
            </ActionIcon>
          </Tooltip>

          <Button size="xs" variant="light" onClick={openExport}>
            Export
          </Button>
          <Button size="xs" variant="light" onClick={() => { setImportError(null); setImportOpen(true) }}>
            Import
          </Button>

          <Text size="xs" c="dimmed">
            active: {activeLayerId}
          </Text>
        </Group>
      </Group>

      <Box style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <Box
          p="sm"
          style={{
            width: 320,
            borderRight: '1px solid rgba(255,255,255,0.08)',
            overflow: 'auto',
          }}
        >
          <EditorLeftSidebar />
        </Box>

        <Box style={{ flex: 1, minWidth: 0 }}>
          <GridCanvas />
        </Box>

        <Box
          p="sm"
          style={{
            width: 360,
            borderLeft: '1px solid rgba(255,255,255,0.08)',
            overflow: 'auto',
          }}
        >
          <Stack gap="md">
            <ValidationPanel />
            <PropertiesPanel />
          </Stack>
        </Box>
      </Box>
    </Box>
  )
}

function EditorLeftSidebar() {
  const [mode, setMode] = useState<'editor' | 'ai'>('editor')

  return (
    <Stack gap="sm">
      <SegmentedControl
        value={mode}
        onChange={(v) => setMode((v as any) ?? 'editor')}
        data={[
          { label: 'EDITOR', value: 'editor' },
          { label: 'AI LAB', value: 'ai' },
        ]}
      />

      {mode === 'editor' ? (
        <>
          <LayerPanel />
          <Box h={12} />
          <TilePalette />
          <Box h={12} />
          <TriggerPalette />
        </>
      ) : (
        <AiLabPanel />
      )}
    </Stack>
  )
}


