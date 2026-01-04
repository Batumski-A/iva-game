import {
  Alert,
  Autocomplete,
  Button,
  Code,
  Divider,
  Group,
  MultiSelect,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  Title,
  Slider,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useMemo, useState } from 'react'
import { TRIGGER_VISUAL_STATES } from '../../../assets/assetMapping'
import { getTileAssetUrl, getTriggerAssetUrl, setTileAssetOverride, setTriggerAssetOverride } from '../../../assets/assetLoader'
import { TRIGGER_ASSETS, TILE_ASSETS } from '../../../assets/assetMapping'
import { TRIGGER_DEF_BY_TYPE } from '../../../data/trigger.defs'
import { useAiLabStore } from '../../ai/aiLabStore'
import { useAiSettingsStore } from '../../ai/aiSettingsStore'
import { writeAssetFileWithBackup, getWritableAssetsDirectoryHandleOrNull, isFsAccessSupported, pickAssetsDirectoryHandle, storeAssetsDirectoryHandle } from '../../ai/fsAccess'
import { getImageProvider } from '../../ai/providers/providerRegistry'
import type { AiImagePromptPayload } from '../../ai/providers/provider.types'
import { parseAiImagePromptText } from '../../ai/providers/provider.types'
import { AiConfirmModal } from './AiConfirmModal'

type AssetType = 'tile' | 'trigger' | 'decoration' | 'prop'

type SpriteSheetTemplate = 'static_1x1' | 'horizontal_1x4' | 'horizontal_1x8' | 'compact_grid'

type ArtStyle = 'industrial_pixel' | 'minimal_pixel'

type PaletteTheme = 'hazard_industrial' | 'mono_dark' | 'neon_warning' | 'rust_steel'
type PromptTemplatePreset = 'minimal_pixel_industrial' | 'clean_vector_flat' | 'retro_pixel_high_contrast'

type GeneratedImage = {
  state: string
  blob: Blob
  url: string
  width: number
  height: number
  frames: number
}

const PALETTE_OPTIONS: Array<{ value: PaletteTheme; label: string }> = [
  { value: 'hazard_industrial', label: 'Hazard Industrial' },
  { value: 'rust_steel', label: 'Rust & Steel' },
  { value: 'mono_dark', label: 'Mono Dark' },
  { value: 'neon_warning', label: 'Neon Warning' },
]

const STYLE_OPTIONS: Array<{ value: ArtStyle; label: string }> = [
  { value: 'industrial_pixel', label: 'Industrial Pixel' },
  { value: 'minimal_pixel', label: 'Minimal Pixel' },
]

const TEMPLATE_OPTIONS: Array<{ value: SpriteSheetTemplate; label: string }> = [
  { value: 'static_1x1', label: 'Static (1×1)' },
  { value: 'horizontal_1x4', label: '1×n horizontal (4 frames)' },
  { value: 'horizontal_1x8', label: '1×n horizontal (8 frames)' },
  { value: 'compact_grid', label: 'Compact grid (documented only)' },
]

const PROMPT_TEMPLATES: Array<{ value: PromptTemplatePreset; label: string }> = [
  { value: 'minimal_pixel_industrial', label: 'Minimal Pixel Industrial (default)' },
  { value: 'clean_vector_flat', label: 'Clean Vector Flat' },
  { value: 'retro_pixel_high_contrast', label: 'Retro Pixel High Contrast' },
]

function allKnownAssetIds(): string[] {
  const ids: string[] = []
  for (const s of Object.values(TILE_ASSETS)) ids.push(s.assetId)
  for (const s of Object.values(TRIGGER_ASSETS)) ids.push(s.assetId)
  return Array.from(new Set(ids)).sort()
}

function findSpecByAssetId(assetId: string): { kind: 'tile'; key: string; states: string[] } | { kind: 'trigger'; key: string; states: string[] } | null {
  for (const [k, v] of Object.entries(TILE_ASSETS)) {
    if (v.assetId === assetId) return { kind: 'tile', key: k, states: [...v.states] as string[] }
  }
  for (const [k, v] of Object.entries(TRIGGER_ASSETS)) {
    if (v.assetId === assetId) return { kind: 'trigger', key: k, states: [...v.states] as string[] }
  }
  return null
}

export function AiImageGenerator() {
  const canGenerateNow = useAiLabStore((s) => s.canGenerateNow)
  const recordGeneration = useAiLabStore((s) => s.recordGeneration)

  // Provider can change via AI Settings; do not memoize forever.
  useAiSettingsStore((s) => s.providers.imageProvider)
  const provider = getImageProvider()
  const knownAssetIds = useMemo(() => allKnownAssetIds(), [])

  const [assetType, setAssetType] = useState<AssetType>('trigger')
  const [assetId, setAssetId] = useState('')
  const [gridSize, setGridSize] = useState<'16' | '32'>('32')
  const [palette, setPalette] = useState<PaletteTheme>('hazard_industrial')
  const [requiredStates, setRequiredStates] = useState<string[]>(['idle', 'warning', 'active'])
  const [template, setTemplate] = useState<SpriteSheetTemplate>('static_1x1')
  const [style, setStyle] = useState<ArtStyle>('industrial_pixel')
  const [seed, setSeed] = useState<string>('')

  // Auto Prompt Builder
  const [idea, setIdea] = useState('')
  const [referenceNotes, setReferenceNotes] = useState('')
  const [strictness, setStrictness] = useState(70)
  const [preset, setPreset] = useState<PromptTemplatePreset>('minimal_pixel_industrial')

  const [promptText, setPromptText] = useState<string>('')
  const [estimatedCostText, setEstimatedCostText] = useState<string>('N/A')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState<GeneratedImage[] | null>(null)
  const [lastPayload, setLastPayload] = useState<AiImagePromptPayload | null>(null)
  const [outputErrors, setOutputErrors] = useState<string[]>([])

  const specMatch = useMemo(() => (assetId.trim() ? findSpecByAssetId(assetId.trim()) : null), [assetId])

  const validation = useMemo(() => {
    const errors: string[] = []
    if (!assetId.trim()) errors.push('Asset ID is required.')
    if (!requiredStates.length) errors.push('Select at least 1 state.')
    if (!template) errors.push('Sprite sheet template is required.')
    if (!style) errors.push('Art style is required.')
    if (!palette) errors.push('Palette is required.')
    return { ok: errors.length === 0, errors }
  }, [assetId, requiredStates.length, template, style, palette])

  const buildPrompt = () => {
    const payload = {
      tool: 'iva_ai_image_generator',
      assetType,
      assetId: assetId.trim(),
      gridSizePx: Number(gridSize),
      palette,
      requiredStates,
      spriteSheetTemplate: template,
      style,
      seed: seed.trim() || undefined,
      rules: {
        transparentBackground: true,
        output: 'png',
        perStateFile: true,
        spriteSheetAllowed: true,
        frameOrder: 'left_to_right',
        noText: true,
        noWatermark: true,
        noBackground: true,
        outlineThicknessRule: 'Keep a consistent 1–2px outline at 32px-per-cell; prioritize silhouette clarity.',
        readabilityRules: [
          'Strong silhouette readable at small size',
          'Clean edges, no noisy dithering that harms readability',
          'High contrast between hazard vs safe surfaces',
        ],
      },
    }
    return JSON.stringify(payload, null, 2)
  }

  const buildPromptFromIdea = () => {
    const base = JSON.parse(buildPrompt()) as any
    const presetRules: any =
      preset === 'clean_vector_flat'
        ? {
            style: 'clean_vector_flat',
            rules: {
              outlineThicknessRule: 'Clean flat shapes with consistent outline; crisp edges; strong silhouette.',
              readabilityRules: ['No gradients', 'No texture noise', 'High contrast silhouettes'],
            },
          }
        : preset === 'retro_pixel_high_contrast'
          ? {
              style: 'retro_pixel_high_contrast',
              rules: {
                outlineThicknessRule: 'Retro pixel look with bold outlines; high contrast; limited palette.',
                readabilityRules: ['High contrast', 'Chunky readable shapes', 'Avoid tiny details'],
              },
            }
          : {
              style: 'industrial_pixel',
              rules: {
                outlineThicknessRule: 'Industrial pixel look; consistent outline; readable silhouette.',
                readabilityRules: ['Strong silhouette', 'Clean edges', 'No text/watermark'],
              },
            }

    base.style = presetRules.style ?? base.style
    base.idea = idea.trim()
    base.strictness = strictness
    base.referenceNotes = referenceNotes.trim()
    base.rules = { ...base.rules, ...presetRules.rules }
    return JSON.stringify(base, null, 2)
  }

  const constraintWarnings = useMemo(() => {
    if (!promptText.trim()) return []
    const parsed = parseAiImagePromptText(promptText)
    if (!parsed.ok) return [`Prompt JSON invalid: ${parsed.error}`]
    const p = parsed.payload
    const warnings: string[] = []
    if (p.gridSizePx !== Number(gridSize)) warnings.push(`gridSizePx must be ${gridSize}`)
    if (p.assetId !== assetId.trim()) warnings.push('assetId in prompt does not match Asset ID field')
    if (p.assetType !== assetType) warnings.push('assetType in prompt does not match Asset Type field')
    if (!p.rules.transparentBackground) warnings.push('transparentBackground must be true')
    if (p.rules.output !== 'png') warnings.push('output must be png')
    if (!p.rules.perStateFile) warnings.push('perStateFile must be true')
    if (!p.rules.spriteSheetAllowed) warnings.push('spriteSheetAllowed must be true')
    if (p.rules.frameOrder !== 'left_to_right') warnings.push('frameOrder must be left_to_right')
    if (p.rules.noText !== true) warnings.push('noText must be true')
    if (p.rules.noWatermark !== true) warnings.push('noWatermark must be true')
    if (p.rules.noBackground !== true) warnings.push('noBackground must be true')
    return warnings
  }, [promptText, gridSize, assetId, assetType])

  const onGeneratePreview = async () => {
    const txt = buildPrompt()
    setPromptText(txt)
    setGenerated(null)

    const parsed = parseAiImagePromptText(txt)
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
      const parsed = parseAiImagePromptText(promptText)
      if (!parsed.ok) {
        notifications.show({ color: 'red', message: `Prompt parse error: ${parsed.error}` })
        return
      }

      if (provider.mode !== 'mock') {
        // Dry-run only: validate and show what would be sent.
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
      const imgs: GeneratedImage[] = res.images.map((i) => ({
        state: i.state,
        blob: i.blob,
        url: i.url,
        width: i.widthPx,
        height: i.heightPx,
        frames: i.frames,
      }))
      setGenerated(imgs)
      setOutputErrors(validateGeneratedImages(imgs, parsed.payload))
      notifications.show({ color: 'green', message: `Generated ${imgs.length} image(s).` })
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Generation failed.' })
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
    const payload = lastPayload
    if (!payload) {
      notifications.show({ color: 'red', message: 'No generation payload found. Generate again.' })
      return
    }
    const id = payload.assetId.trim()
    if (!id) return

    // Prefer FS Access API to write directly into repo assets folder.
    let assetsDir = await getWritableAssetsDirectoryHandleOrNull()
    if (!assetsDir && isFsAccessSupported()) {
      // Must be user initiated; accept click qualifies.
      assetsDir = await pickAssetsDirectoryHandle()
      if (assetsDir) await storeAssetsDirectoryHandle(assetsDir)
    }

    const kindDir =
      payload.assetType === 'tile' ? 'tiles' : payload.assetType === 'trigger' ? 'triggers' : 'props'
    const fileResults: Array<{ state: string; wroteBackup: boolean; backupName?: string }> = []

    for (const img of generated) {
      const filename = `${img.state}.png`

      // Always update runtime overrides so the editor immediately reflects new visuals.
      if (payload.assetType === 'tile') setTileAssetOverride(id, img.state, img.url)
      if (payload.assetType === 'trigger') setTriggerAssetOverride(id, img.state, img.url)

      if (!assetsDir) continue
      const res = await writeAssetFileWithBackup({
        assetsDir,
        subdirs: [kindDir, id],
        filename,
        blob: img.blob,
      })
      fileResults.push({ state: img.state, wroteBackup: res.wroteBackup, backupName: res.backupName })
    }

    if (!assetsDir) {
      notifications.show({
        color: 'yellow',
        message:
          'Could not write to project folder (no FS access). Using in-app overrides only; download/save to src/assets manually if needed.',
      })
    } else {
      const backedUp = fileResults.filter((r) => r.wroteBackup).length
      notifications.show({
        color: 'green',
        message: `Saved ${generated.length} file(s) to src/assets/${kindDir}/${id}/ (backups: ${backedUp}).`,
      })
    }

    // Soft QA warning: enforce required states from assetMapping (non-blocking).
    const spec = findSpecByAssetId(id)
    if (spec) {
      const missing = spec.states.filter((s) => {
        const url = spec.kind === 'tile' ? getTileAssetUrl(id, s) : getTriggerAssetUrl(id, s)
        return !url
      })
      if (missing.length > 0) {
        notifications.show({ color: 'yellow', message: `Missing required states for ${id}: ${missing.join(', ')}` })
        console.warn(`[IVA][AI] Missing required states after accept for ${id}:`, missing)
      }
    }
  }

  const stateOptions = assetType === 'tile' ? [{ value: 'default', label: 'default' }] : TRIGGER_VISUAL_STATES.map((s) => ({ value: s, label: s }))

  return (
    <Stack gap="sm">
      <Title order={6}>AI Image Generator</Title>

      <Divider label="Auto Prompt Builder" labelPosition="center" />
      <Select
        label="Prompt template"
        data={PROMPT_TEMPLATES}
        value={preset}
        onChange={(v) => setPreset((v as PromptTemplatePreset) ?? 'minimal_pixel_industrial')}
      />
      <Textarea
        label="Idea / vibe (1–2 sentences)"
        value={idea}
        onChange={(e) => setIdea(e.currentTarget.value)}
        minRows={2}
        autosize
        placeholder="e.g. Industrial hazard spikes with clear warning glow, readable silhouette, no clutter."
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
        placeholder="e.g. use our standard outline; keep silhouette readable; avoid tiny details"
      />
      <Group justify="space-between">
        <Button
          variant="light"
          onClick={() => {
            setPromptText(buildPromptFromIdea())
            setGenerated(null)
          }}
          disabled={!assetId.trim() || requiredStates.length === 0}
        >
          Generate Prompt
        </Button>
        <Button
          variant="default"
          onClick={() => {
            setPromptText(buildPrompt())
            setGenerated(null)
          }}
          disabled={!assetId.trim() || requiredStates.length === 0}
        >
          Reset Prompt
        </Button>
      </Group>

      {specMatch ? (
        <Alert color="cyan" title="assetMapping match">
          <Text size="xs">
            assetId <b>{assetId.trim()}</b> maps to {specMatch.kind}:{specMatch.key}. Required states: {specMatch.states.join(', ')}.
          </Text>
        </Alert>
      ) : (
        <Alert color="yellow" title="assetMapping not matched">
          <Text size="xs">
            This assetId does not match any entry in <Code>assetMapping.ts</Code>. You can still generate previews, but this won’t be validated against required states.
          </Text>
        </Alert>
      )}

      <Select
        label="Asset Type"
        data={[
          { value: 'tile', label: 'tile' },
          { value: 'trigger', label: 'trigger' },
          { value: 'decoration', label: 'decoration' },
          { value: 'prop', label: 'prop' },
        ]}
        value={assetType}
        onChange={(v) => setAssetType((v as AssetType) ?? 'trigger')}
      />

      <Autocomplete
        label="Asset ID"
        data={knownAssetIds}
        value={assetId}
        onChange={setAssetId}
        placeholder="e.g. spike_basic"
      />

      <Select
        label="Grid Size"
        data={[
          { value: '16', label: '16 px' },
          { value: '32', label: '32 px' },
        ]}
        value={gridSize}
        onChange={(v) => setGridSize((v as any) ?? '32')}
      />

      <Select label="Palette" data={PALETTE_OPTIONS} value={palette} onChange={(v) => setPalette((v as any) ?? palette)} />

      <MultiSelect
        label="Required Visual States"
        data={stateOptions}
        value={requiredStates}
        onChange={setRequiredStates}
        searchable
      />

      <Select label="Sprite Sheet Template" data={TEMPLATE_OPTIONS} value={template} onChange={(v) => setTemplate((v as any) ?? template)} />

      <Select label="Art Style" data={STYLE_OPTIONS} value={style} onChange={(v) => setStyle((v as any) ?? style)} />

      <TextInputish
        label="Random Seed (optional)"
        value={seed}
        onChange={setSeed}
        placeholder="any string"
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
            <Button
              variant="light"
              onClick={() => setConfirmOpen(true)}
              disabled={generating || constraintWarnings.length > 0}
            >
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
          <Divider label="Preview" labelPosition="center" />
          {outputErrors.length > 0 ? (
            <Alert color="red" title="Output validation failed">
              <Text size="xs">{outputErrors.join(' • ')}</Text>
            </Alert>
          ) : null}
          <SimpleGrid cols={2} spacing="sm">
            {generated.map((img) => (
              <Paper key={img.state} withBorder p="xs">
                <Text size="xs" fw={700}>
                  {img.state}
                </Text>
                <Text size="xs" c="dimmed">
                  {img.width}×{img.height}px • frames {img.frames}
                </Text>
                <img
                  src={img.url}
                  alt={`${img.state} preview`}
                  style={{ width: '100%', imageRendering: 'pixelated', borderRadius: 4 }}
                />
              </Paper>
            ))}
          </SimpleGrid>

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
        title="Confirm image generation"
        promptText={promptText}
        estimatedCostText={estimatedCostText}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={beginGenerate}
      />
    </Stack>
  )
}

function validateGeneratedImages(imgs: GeneratedImage[], payload: AiImagePromptPayload): string[] {
  const errors: string[] = []
  const required = payload.requiredStates ?? []
  const states = imgs.map((i) => i.state)
  const uniq = new Set(states)
  const missing = required.filter((s) => !uniq.has(s))
  if (missing.length > 0) errors.push(`Missing required states: ${missing.join(', ')}`)
  if (uniq.size !== states.length) errors.push('Duplicate state outputs detected')

  // Determine expected cells (tile 1x1; trigger uses default size if known).
  let cellsW = 1
  let cellsH = 1
  if (payload.assetType === 'trigger') {
    const match = Object.entries(TRIGGER_ASSETS).find(([, v]) => v.assetId === payload.assetId)
    if (match) {
      const triggerType = match[0] as any
      const def = (TRIGGER_DEF_BY_TYPE as any)[triggerType]
      const sz = def?.defaultSize ?? { w: 1, h: 1 }
      cellsW = Math.max(1, Math.trunc(sz.w))
      cellsH = Math.max(1, Math.trunc(sz.h))
    }
  }

  const expectedH = Math.max(1, Math.trunc(cellsH * payload.gridSizePx))
  const expectedW = Math.max(1, Math.trunc(cellsW * payload.gridSizePx))

  if (payload.rules?.noText !== true) errors.push('Prompt constraint violated: noText must be true')
  if (payload.rules?.noWatermark !== true) errors.push('Prompt constraint violated: noWatermark must be true')
  if (payload.rules?.noBackground !== true) errors.push('Prompt constraint violated: noBackground must be true')

  for (const img of imgs) {
    if (img.blob.type && img.blob.type !== 'image/png') errors.push(`Non-PNG output for state "${img.state}" (${img.blob.type})`)
    if (img.height !== expectedH) errors.push(`Bad height for "${img.state}": got ${img.height}px, expected ${expectedH}px`)
    if (img.width % expectedW !== 0) errors.push(`Bad width for "${img.state}": got ${img.width}px, expected multiple of ${expectedW}px`)
    const pxPerCell = Math.trunc(img.height / cellsH)
    if (pxPerCell !== 16 && pxPerCell !== 32) errors.push(`Invalid px-per-cell for "${img.state}": ${pxPerCell}px (expected 16 or 32)`)
    if (pxPerCell !== payload.gridSizePx) errors.push(`Grid mismatch for "${img.state}": px-per-cell=${pxPerCell}, expected ${payload.gridSizePx}`)
  }

  return Array.from(new Set(errors))
}

function TextInputish(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  // Mantine TextInput already imported in PropertiesPanel; avoid deep import cycles here.
  return (
    <Textarea
      label={props.label}
      value={props.value}
      onChange={(e) => props.onChange(e.currentTarget.value)}
      minRows={1}
      autosize
      placeholder={props.placeholder}
    />
  )
}


