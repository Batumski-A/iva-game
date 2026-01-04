import {
  Box,
  Button,
  Divider,
  Group,
  NumberInput,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core'
import { useState } from 'react'
import { useAiLabStore } from '../ai/aiLabStore'
import { useAiSettingsStore } from '../ai/aiSettingsStore'
import { AiImageGenerator } from './ai/AiImageGenerator'
import { AiSettingsPanel } from './ai/AiSettingsPanel'
import { AiSoundGenerator } from './ai/AiSoundGenerator'

export function AiLabPanel() {
  const usage = useAiLabStore((s) => s.usage)
  const resetSession = useAiLabStore((s) => s.resetSession)
  const limits = useAiSettingsStore((s) => s.limits)
  const setLimits = useAiSettingsStore((s) => s.setLimits)
  const [tab, setTab] = useState<'image' | 'sound' | 'settings'>('image')

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Title order={5}>AI LAB</Title>
        <Text size="xs" c="dimmed">
          confirm-required
        </Text>
      </Group>

      <Box>
        <Text size="xs" c="dimmed">
          No automatic generation. Preview → Confirm → Generate → Preview → Accept/Discard.
        </Text>
      </Box>

      <Divider label="Session limits" labelPosition="center" />
      <Group grow align="flex-start">
        <NumberInput
          label="Max generations / session"
          value={limits.maxGenerationsPerSession}
          min={1}
          step={1}
          allowDecimal={false}
          onChange={(v) => setLimits({ maxGenerationsPerSession: clampInt(v, limits.maxGenerationsPerSession) })}
        />
        <NumberInput
          label="Min interval (ms)"
          value={limits.minIntervalMs}
          min={0}
          step={100}
          allowDecimal={false}
          onChange={(v) => setLimits({ minIntervalMs: clampInt(v, limits.minIntervalMs) })}
        />
      </Group>
      <Group justify="space-between">
        <Text size="xs" c="dimmed">
          used: {usage.generationCount} • last: {usage.lastGenerationAtMs ? new Date(usage.lastGenerationAtMs).toLocaleTimeString() : '—'}
        </Text>
        <Button size="xs" variant="light" onClick={resetSession}>
          Reset session
        </Button>
      </Group>

      <Divider />

      <Tabs value={tab} onChange={(v) => setTab((v as any) ?? 'image')}>
        <Tabs.List>
          <Tabs.Tab value="image">Image Generator</Tabs.Tab>
          <Tabs.Tab value="sound">Sound Generator</Tabs.Tab>
          <Tabs.Tab value="settings">AI Settings</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="image" pt="sm">
          <AiImageGenerator />
        </Tabs.Panel>
        <Tabs.Panel value="sound" pt="sm">
          <AiSoundGenerator />
        </Tabs.Panel>
        <Tabs.Panel value="settings" pt="sm">
          <AiSettingsPanel />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  )
}

function clampInt(value: string | number | null | undefined, fallback: number): number {
  if (value === '' || value == null) return fallback
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.trunc(n)
}


