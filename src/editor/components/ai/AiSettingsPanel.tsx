import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  NumberInput,
  PasswordInput,
  SegmentedControl,
  Select,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useMemo, useState } from 'react'
import { useAiSettingsStore, type ImageProviderId, type SoundProviderId, type StorageMode } from '../../ai/aiSettingsStore'
import { AiConfirmModal } from './AiConfirmModal'

export function AiSettingsPanel() {
  const storageMode = useAiSettingsStore((s) => s.storageMode)
  const providers = useAiSettingsStore((s) => s.providers)
  const apiKeys = useAiSettingsStore((s) => s.apiKeys)
  const limits = useAiSettingsStore((s) => s.limits)

  const setStorageMode = useAiSettingsStore((s) => s.setStorageMode)
  const setProviders = useAiSettingsStore((s) => s.setProviders)
  const setApiKey = useAiSettingsStore((s) => s.setApiKey)
  const setLimits = useAiSettingsStore((s) => s.setLimits)
  const clearKeys = useAiSettingsStore((s) => s.clearKeys)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingProviderPatch, setPendingProviderPatch] = useState<Partial<{ imageProvider: ImageProviderId; soundProvider: SoundProviderId }> | null>(null)

  const liveEnabled = providers.imageProvider !== 'mock' || providers.soundProvider !== 'mock'

  const imageKeyOk = providers.imageProvider === 'mock' ? true : apiKeys.openai.trim().length > 0
  const soundKeyOk = providers.soundProvider === 'mock' ? true : apiKeys.kie.trim().length > 0

  const status = useMemo(() => {
    if (!liveEnabled) return { color: 'gray', text: 'Mock mode' }
    if (providers.imageProvider !== 'mock' && !imageKeyOk) return { color: 'yellow', text: 'Key missing (image)' }
    if (providers.soundProvider !== 'mock' && !soundKeyOk) return { color: 'yellow', text: 'Key missing (sound)' }
    return { color: 'red', text: 'Live provider selected (dry-run only)' }
  }, [liveEnabled, providers.imageProvider, providers.soundProvider, imageKeyOk, soundKeyOk])

  const requestProviderChange = (patch: Partial<{ imageProvider: ImageProviderId; soundProvider: SoundProviderId }>) => {
    const nextImage = patch.imageProvider ?? providers.imageProvider
    const nextSound = patch.soundProvider ?? providers.soundProvider
    const nextLive = nextImage !== 'mock' || nextSound !== 'mock'
    const prevLive = providers.imageProvider !== 'mock' || providers.soundProvider !== 'mock'

    if (!prevLive && nextLive) {
      setPendingProviderPatch(patch)
      setConfirmOpen(true)
      return
    }

    setProviders(patch as any)
  }

  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Title order={6}>AI Settings</Title>
        <Badge color={status.color} variant="light">
          {status.text}
        </Badge>
      </Group>

      {liveEnabled ? (
        <Alert color="red" title="Cost warning">
          <Text size="xs">
            A live provider is selected. Phase 9.5 does <b>not</b> perform network calls yet — generation is dry-run only.
            When live calls are implemented later, this mode can incur real cost.
          </Text>
        </Alert>
      ) : null}

      <Divider label="Storage" labelPosition="center" />
      <Group justify="space-between" align="flex-start">
        <Stack gap={4} style={{ flex: 1 }}>
          <Text size="sm" fw={600}>
            Key storage (local-only)
          </Text>
          <Text size="xs" c="dimmed">
            Keys are stored in {storageMode}Storage only. They are never exported with levels.
          </Text>
        </Stack>
        <SegmentedControl
          value={storageMode}
          onChange={(v) => setStorageMode((v as StorageMode) ?? 'local')}
          data={[
            { label: 'localStorage', value: 'local' },
            { label: 'sessionStorage', value: 'session' },
          ]}
          size="xs"
        />
      </Group>

      <Divider label="Providers" labelPosition="center" />
      <Select
        label="Image provider"
        value={providers.imageProvider}
        data={[
          { value: 'mock', label: 'Mock (default)' },
          { value: 'openai_image', label: 'OpenAI (image) — future' },
        ]}
        onChange={(v) => requestProviderChange({ imageProvider: (v as ImageProviderId) ?? 'mock' })}
      />
      <Select
        label="Sound provider"
        value={providers.soundProvider}
        data={[
          { value: 'mock', label: 'Mock (default)' },
          { value: 'kie_sound', label: 'kie.ai (sound) — future' },
        ]}
        onChange={(v) => requestProviderChange({ soundProvider: (v as SoundProviderId) ?? 'mock' })}
      />

      <Divider label="API keys" labelPosition="center" />
      <PasswordInput
        label="OpenAI API key (image)"
        value={apiKeys.openai}
        onChange={(e) => setApiKey('openai', e.currentTarget.value)}
        placeholder="sk-..."
      />
      <PasswordInput
        label="kie.ai API key (sound)"
        value={apiKeys.kie}
        onChange={(e) => setApiKey('kie', e.currentTarget.value)}
        placeholder="..."
      />
      <Group justify="space-between">
        <Text size="xs" c="dimmed">
          Keys are masked by default. Use reveal to verify entry.
        </Text>
        <Button size="xs" variant="light" color="red" onClick={clearKeys}>
          Clear keys
        </Button>
      </Group>

      <Divider label="Rate limits" labelPosition="center" />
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

      <AiConfirmModal
        opened={confirmOpen}
        title="Confirm switching to live provider"
        promptText={
          'You are switching from Mock → Live provider selection.\\n\\n' +
          'Phase 9.5 will NOT perform network calls yet (dry-run only).\\n' +
          'Later phases may incur real cost when live calls are implemented.\\n\\n' +
          'Proceed?'
        }
        estimatedCostText="N/A"
        confirmLabel="Proceed"
        onCancel={() => {
          setConfirmOpen(false)
          setPendingProviderPatch(null)
        }}
        onConfirm={() => {
          if (pendingProviderPatch) setProviders(pendingProviderPatch as any)
          setConfirmOpen(false)
          setPendingProviderPatch(null)
        }}
      />
    </Stack>
  )
}

function clampInt(value: string | number | null | undefined, fallback: number): number {
  if (value === '' || value == null) return fallback
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.trunc(n)
}


