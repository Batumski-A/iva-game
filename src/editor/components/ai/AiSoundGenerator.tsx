import {
  Alert,
  Button,
  Checkbox,
  Divider,
  Group,
  NumberInput,
  Paper,
  Select,
  Slider,
  Stack,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useMemo, useState } from 'react'
import { SOUND_EVENTS, SOUND_EVENT_DESCRIPTIONS, type SoundEventId, type SoundFormat, type SoundStyle } from '../../../assets/soundMapping'
import { setSoundOverride } from '../../../assets/soundLoader'
import { useAiLabStore } from '../../ai/aiLabStore'
import { useAiSettingsStore } from '../../ai/aiSettingsStore'
import { getSoundProvider } from '../../ai/providers/providerRegistry'
import type { AiSoundPromptPayload } from '../../ai/providers/provider.types'
import { parseAiSoundPromptText } from '../../ai/providers/provider.types'
import { AiConfirmModal } from './AiConfirmModal'
import { getWritableAssetsDirectoryHandleOrNull, isFsAccessSupported, pickAssetsDirectoryHandle, storeAssetsDirectoryHandle, writeAssetFileWithBackup } from '../../ai/fsAccess'

type GeneratedSound = {
  filename: string
  blob: Blob
  url: string
}

const STYLE_OPTIONS: Array<{ value: SoundStyle; label: string }> = [
  { value: 'industrial', label: 'industrial' },
  { value: 'digital_punch', label: 'digital punch' },
  { value: 'minimal', label: 'minimal' },
  { value: 'mechanical', label: 'mechanical' },
]

export function AiSoundGenerator() {
  const canGenerateNow = useAiLabStore((s) => s.canGenerateNow)
  const recordGeneration = useAiLabStore((s) => s.recordGeneration)

  // Provider can change via AI Settings; do not memoize forever.
  useAiSettingsStore((s) => s.providers.soundProvider)
  const provider = getSoundProvider()
  const [soundEvent, setSoundEvent] = useState<SoundEventId>('spike_warning')
  const [durationMs, setDurationMs] = useState(180)
  const [intensity, setIntensity] = useState(60)
  const [style, setStyle] = useState<SoundStyle>('industrial')
  const [variations, setVariations] = useState(3)
  const [format, setFormat] = useState<SoundFormat>('wav')

  // Auto Prompt Builder
  const [idea, setIdea] = useState('')
  const [referenceNotes, setReferenceNotes] = useState('')
  const [strictness, setStrictness] = useState(70)
  const [templatePreset, setTemplatePreset] = useState<'minimal_pixel_industrial' | 'clean_vector_flat' | 'retro_pixel_high_contrast'>('minimal_pixel_industrial')

  const [promptText, setPromptText] = useState('')
  const [estimatedCostText, setEstimatedCostText] = useState('N/A')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState<GeneratedSound[] | null>(null)
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [lastPayload, setLastPayload] = useState<AiSoundPromptPayload | null>(null)
  const [outputErrors, setOutputErrors] = useState<string[]>([])

  const validation = useMemo(() => {
    const errors: string[] = []
    if (!soundEvent) errors.push('Sound event is required.')
    if (!Number.isFinite(durationMs) || durationMs < 50 || durationMs > 400) errors.push('Duration must be 50–400ms (recommended).')
    if (!Number.isFinite(variations) || variations < 1 || variations > 7) errors.push('Variations must be 1–7.')
    return { ok: errors.length === 0, errors }
  }, [soundEvent, durationMs, variations])

  const buildPrompt = () => {
    const payload = {
      tool: 'iva_ai_sound_generator',
      soundEvent,
      description: SOUND_EVENT_DESCRIPTIONS[soundEvent],
      durationMs,
      intensity,
      style,
      variations,
      format,
      rules: {
        noMusic: true,
        noVocals: true,
        shortSfxOnly: true,
        noMelody: true,
      },
    }
    return JSON.stringify(payload, null, 2)
  }

  const buildPromptFromIdea = () => {
    const base = JSON.parse(buildPrompt()) as any
    base.idea = idea.trim()
    base.strictness = strictness
    base.referenceNotes = referenceNotes.trim()
    base.templatePreset = templatePreset
    base.rules = {
      ...base.rules,
      shortSfxOnly: true,
      noMusic: true,
      noVocals: true,
      noMelody: true,
    }
    return JSON.stringify(base, null, 2)
  }

  const constraintWarnings = useMemo(() => {
    if (!promptText.trim()) return []
    const parsed = parseAiSoundPromptText(promptText)
    if (!parsed.ok) return [`Prompt JSON invalid: ${parsed.error}`]
    const p = parsed.payload
    const warnings: string[] = []
    if (p.soundEvent !== soundEvent) warnings.push('soundEvent in prompt does not match Sound Event field')
    if (p.format !== format) warnings.push('format in prompt does not match Format field')
    if (p.rules.noMusic !== true) warnings.push('noMusic must be true')
    if (p.rules.noVocals !== true) warnings.push('noVocals must be true')
    if ((p.rules as any).shortSfxOnly !== true) warnings.push('shortSfxOnly must be true')
    if (p.durationMs > 2000) warnings.push(`durationMs too long for SFX (${p.durationMs}ms)`)
    return warnings
  }, [promptText, soundEvent, format])

  const onGeneratePreview = async () => {
    const txt = buildPrompt()
    setPromptText(txt)
    setGenerated(null)

    const parsed = parseAiSoundPromptText(txt)
    if (!parsed.ok) {
      setEstimatedCostText('N/A')
      return
    }
    const est = await provider.estimateCost(parsed.payload, txt)
    setEstimatedCostText(est?.text ?? 'N/A')
  }

  const beginGenerate = async () => {
    const now = Date.now()
    const gate = canGenerateNow(now)
    if (!gate.ok) {
      notifications.show({ color: 'yellow', message: gate.reason })
      return
    }
    setConfirmOpen(false)
    setGenerating(true)
    try {
      const parsed = parseAiSoundPromptText(promptText)
      if (!parsed.ok) {
        notifications.show({ color: 'red', message: `Prompt parse error: ${parsed.error}` })
        return
      }

      if (provider.mode !== 'mock') {
        setLastPayload(parsed.payload)
        setOutputErrors([])
        notifications.show({
          color: 'yellow',
          message: `Dry-run OK. Provider "${provider.displayName}" does not send network calls in Phase 9.5.`,
        })
        return
      }

      const res = await provider.generate(parsed.payload, promptText)
      recordGeneration(now)

      setLastPayload(parsed.payload)
      const gen: GeneratedSound[] = res.sounds.map((s) => ({ filename: s.filename, blob: s.blob, url: s.url }))
      setGenerated(gen)
      setSelected(Object.fromEntries(gen.map((g) => [g.filename, true])))
      setOutputErrors(validateGeneratedSounds(gen, parsed.payload))
      notifications.show({ color: 'green', message: `Generated ${gen.length} sound variation(s).` })
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Sound generation failed.' })
    } finally {
      setGenerating(false)
    }
  }

  const acceptToAssets = async () => {
    if (!generated) return
    if (outputErrors.length > 0) {
      notifications.show({ color: 'red', message: 'Cannot accept: generated output failed validation.' })
      return
    }
    const picked = generated.filter((g) => selected[g.filename])
    if (picked.length === 0) {
      notifications.show({ color: 'yellow', message: 'Select at least 1 variation to accept.' })
      return
    }

    const payload = lastPayload
    if (!payload) {
      notifications.show({ color: 'red', message: 'No generation payload found. Generate again.' })
      return
    }

    let assetsDir = await getWritableAssetsDirectoryHandleOrNull()
    if (!assetsDir && isFsAccessSupported()) {
      assetsDir = await pickAssetsDirectoryHandle()
      if (assetsDir) await storeAssetsDirectoryHandle(assetsDir)
    }

    for (const s of picked) {
      setSoundOverride(String(payload.soundEvent), s.filename, s.url)
      if (!assetsDir) continue
      await writeAssetFileWithBackup({
        assetsDir,
        subdirs: ['sounds', String(payload.soundEvent)],
        filename: s.filename,
        blob: s.blob,
      })
    }

    if (!assetsDir) {
      notifications.show({
        color: 'yellow',
        message:
          'Could not write to project folder (no FS access). Using in-app overrides only; download/save to src/assets manually if needed.',
      })
    } else {
      notifications.show({
        color: 'green',
        message: `Saved ${picked.length} file(s) to src/assets/sounds/${String(payload.soundEvent)}/`,
      })
    }
  }

  return (
    <Stack gap="sm">
      <Title order={6}>AI Sound Generator</Title>

      <Divider label="Auto Prompt Builder" labelPosition="center" />
      <Select
        label="Prompt template"
        data={[
          { value: 'minimal_pixel_industrial', label: 'Minimal Pixel Industrial (default)' },
          { value: 'clean_vector_flat', label: 'Clean Vector Flat' },
          { value: 'retro_pixel_high_contrast', label: 'Retro Pixel High Contrast' },
        ]}
        value={templatePreset}
        onChange={(v) => setTemplatePreset((v as any) ?? 'minimal_pixel_industrial')}
      />
      <Textarea
        label="Idea / vibe (1–2 sentences)"
        value={idea}
        onChange={(e) => setIdea(e.currentTarget.value)}
        minRows={2}
        autosize
        placeholder="e.g. Short mechanical warning tick, sharp and readable, no music."
      />
      <Stack gap={6}>
        <Group justify="space-between">
          <Text size="sm">Strictness</Text>
          <Text size="xs" c="dimmed">
            {strictness}
          </Text>
        </Group>
        <Slider value={strictness} min={0} max={100} step={1} onChange={setStrictness} />
      </Stack>
      <Textarea
        label="Reference notes (optional)"
        value={referenceNotes}
        onChange={(e) => setReferenceNotes(e.currentTarget.value)}
        minRows={2}
        autosize
        placeholder="e.g. keep it dry; no reverb tail; emphasize attack"
      />
      <Group justify="space-between">
        <Button
          variant="light"
          onClick={() => {
            setPromptText(buildPromptFromIdea())
            setGenerated(null)
          }}
        >
          Generate Prompt
        </Button>
        <Button
          variant="default"
          onClick={() => {
            setPromptText(buildPrompt())
            setGenerated(null)
          }}
        >
          Reset Prompt
        </Button>
      </Group>

      <Select
        label="Sound Event"
        data={SOUND_EVENTS.map((e) => ({ value: e, label: e }))}
        value={soundEvent}
        onChange={(v) => setSoundEvent((v as SoundEventId) ?? 'spike_warning')}
      />

      <Text size="xs" c="dimmed">
        {SOUND_EVENT_DESCRIPTIONS[soundEvent]}
      </Text>

      <NumberInput
        label="Duration (ms)"
        value={durationMs}
        min={50}
        max={400}
        step={10}
        allowDecimal={false}
        onChange={(v) => setDurationMs(clampInt(v, durationMs))}
      />

      <Stack gap={6}>
        <Group justify="space-between">
          <Text size="sm">Intensity</Text>
          <Text size="xs" c="dimmed">
            {intensity}
          </Text>
        </Group>
        <Slider value={intensity} min={0} max={100} step={1} onChange={setIntensity} />
      </Stack>

      <Select label="Style" data={STYLE_OPTIONS} value={style} onChange={(v) => setStyle((v as any) ?? style)} />

      <NumberInput
        label="Variations"
        value={variations}
        min={1}
        max={7}
        step={1}
        allowDecimal={false}
        onChange={(v) => setVariations(clampInt(v, variations))}
      />

      <Select
        label="Format"
        data={[
          { value: 'wav', label: 'wav' },
          { value: 'ogg', label: 'ogg' },
        ]}
        value={format}
        onChange={(v) => setFormat((v as SoundFormat) ?? 'wav')}
      />

      {!validation.ok ? (
        <Alert color="red" title="Missing required fields">
          <Text size="xs">{validation.errors.join(' ')}</Text>
        </Alert>
      ) : null}

      <Button onClick={onGeneratePreview} disabled={!validation.ok}>
        Generate Preview Prompt
      </Button>

      {promptText ? (
        <>
          <Divider label="Prompt Preview (editable)" labelPosition="center" />
          <Textarea
            value={promptText}
            onChange={(e) => setPromptText(e.currentTarget.value)}
            minRows={8}
            autosize
            styles={{ input: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' } }}
          />
          {constraintWarnings.length > 0 ? (
            <Alert color="yellow" title="Constraint warnings">
              <Text size="xs">{constraintWarnings.join(' • ')}</Text>
            </Alert>
          ) : null}
          <Group justify="space-between">
            <Button variant="light" onClick={() => setConfirmOpen(true)} disabled={generating || constraintWarnings.length > 0}>
              Generate
            </Button>
            <Text size="xs" c="dimmed">
              Provider: {provider.displayName} • cost: {estimatedCostText}
            </Text>
          </Group>
        </>
      ) : null}

      {generated ? (
        <>
          <Divider label="Preview variations" labelPosition="center" />
          {outputErrors.length > 0 ? (
            <Alert color="red" title="Output validation failed">
              <Text size="xs">{outputErrors.join(' • ')}</Text>
            </Alert>
          ) : null}
          <Stack gap="xs">
            {generated.map((g) => (
              <Paper key={g.filename} withBorder p="xs">
                <Group justify="space-between" align="flex-start">
                  <Checkbox
                    label={g.filename}
                    checked={!!selected[g.filename]}
                    onChange={(e) => setSelected((s) => ({ ...s, [g.filename]: e.currentTarget.checked }))}
                  />
                </Group>
                <audio controls src={g.url} preload="none" style={{ width: '100%' }} />
              </Paper>
            ))}
          </Stack>

          <Group justify="space-between">
            <Button variant="default" onClick={() => setGenerated(null)} disabled={generating}>
              Discard
            </Button>
            <Group>
              <Button variant="light" onClick={() => setConfirmOpen(true)} disabled={generating}>
                Regenerate
              </Button>
              <Button onClick={acceptToAssets} disabled={generating || outputErrors.length > 0}>
                Accept & Apply
              </Button>
            </Group>
          </Group>
        </>
      ) : null}

      <AiConfirmModal
        opened={confirmOpen}
        title="Confirm sound generation"
        promptText={promptText}
        estimatedCostText={estimatedCostText}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={beginGenerate}
      />
    </Stack>
  )
}

function validateGeneratedSounds(sounds: GeneratedSound[], payload: AiSoundPromptPayload): string[] {
  const errors: string[] = []
  if (sounds.length === 0) return ['No sounds returned by provider']
  if (typeof payload.variations === 'number' && sounds.length !== payload.variations) {
    errors.push(`Expected ${payload.variations} variation(s), got ${sounds.length}`)
  }

  const expectedFormat = payload.format
  for (const s of sounds) {
    const t = s.blob.type
    if (expectedFormat === 'wav') {
      if (t && !t.includes('wav')) errors.push(`Non-WAV output for ${s.filename} (${t})`)
      if (!s.filename.toLowerCase().endsWith('.wav')) errors.push(`Filename must end with .wav: ${s.filename}`)
    }
    if (expectedFormat === 'ogg') {
      if (t && !t.includes('ogg')) errors.push(`Non-OGG output for ${s.filename} (${t})`)
      if (!s.filename.toLowerCase().endsWith('.ogg')) errors.push(`Filename must end with .ogg: ${s.filename}`)
    }
  }

  // Hard guard against music-length outputs (even if prompt was edited).
  if (payload.durationMs > 2000) errors.push(`durationMs too long for SFX (${payload.durationMs}ms)`)
  if (payload.rules?.noMusic !== true) errors.push('noMusic must be true')
  if (payload.rules?.noVocals !== true) errors.push('noVocals must be true')

  return Array.from(new Set(errors))
}

function clampInt(value: string | number | null | undefined, fallback: number): number {
  if (value === '' || value == null) return fallback
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.trunc(n)
}


