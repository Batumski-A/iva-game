import { z } from 'zod'
import type { SoundEventId, SoundFormat, SoundStyle } from '../../../assets/soundMapping'

// ============================================================
// PHASE 9: PROVIDER ADAPTER DESIGN (NO LIVE CALLS HERE)
// ============================================================
//
// These types define the contract between the AI LAB UI and any provider:
// - Image providers (future: GPT image models)
// - Sound providers (future: kie.ai)
//
// Current implementation uses mock providers only.

export type AiCostEstimate = {
  // Human-friendly cost string to show in confirm modal.
  text: string
  // Optional machine fields for future spend tracking.
  amount?: number
  unit?: string // e.g. "USD", "credits", "tokens"
}

// -----------------------------
// Image prompt payload (JSON)
// -----------------------------
export const zAiImagePromptPayload = z.object({
  tool: z.literal('iva_ai_image_generator'),
  assetType: z.enum(['tile', 'trigger', 'decoration', 'prop']),
  assetId: z.string().min(1),
  gridSizePx: z.union([z.literal(16), z.literal(32)]),
  palette: z.string().min(1),
  requiredStates: z.array(z.string().min(1)).min(1),
  spriteSheetTemplate: z.string().min(1),
  style: z.string().min(1),
  seed: z.string().optional(),
  rules: z.object({
    transparentBackground: z.boolean(),
    output: z.literal('png'),
    perStateFile: z.boolean(),
    spriteSheetAllowed: z.boolean(),
    frameOrder: z.enum(['left_to_right']),
    noText: z.boolean().optional(),
    noWatermark: z.boolean().optional(),
    noBackground: z.boolean().optional(),
    outlineThicknessRule: z.string().optional(),
    readabilityRules: z.array(z.string()).optional(),
  }),
}).passthrough()

export type AiImagePromptPayload = z.infer<typeof zAiImagePromptPayload>

export type AiGeneratedImage = {
  state: string
  blob: Blob
  url: string
  widthPx: number
  heightPx: number
  frames: number
}

export type AiImageGenerationResult = {
  images: AiGeneratedImage[]
}

export interface AiImageProvider {
  readonly id: string
  readonly displayName: string
  readonly mode: 'mock' | 'dry_run' | 'live'

  estimateCost(payload: AiImagePromptPayload, promptText: string): Promise<AiCostEstimate | null>

  // IMPORTANT: must honor the *editable* promptText as the source of truth.
  // Payload is provided only after validation for convenience.
  generate(payload: AiImagePromptPayload, promptText: string): Promise<AiImageGenerationResult>
}

export function parseAiImagePromptText(promptText: string): { ok: true; payload: AiImagePromptPayload } | { ok: false; error: string } {
  try {
    const raw = JSON.parse(promptText) as unknown
    const payload = zAiImagePromptPayload.parse(raw)
    return { ok: true, payload }
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Invalid image prompt JSON.'
    return { ok: false, error: msg }
  }
}

// -----------------------------
// Sound prompt payload (JSON)
// -----------------------------
export const zAiSoundPromptPayload = z.object({
  tool: z.literal('iva_ai_sound_generator'),
  soundEvent: z.string().min(1),
  description: z.string().min(1),
  durationMs: z.number().int().min(1),
  intensity: z.number().min(0).max(100),
  style: z.string().min(1),
  variations: z.number().int().min(1).max(7),
  format: z.enum(['wav', 'ogg']),
  rules: z.object({
    noMusic: z.boolean(),
    noVocals: z.boolean(),
    shortSfxOnly: z.boolean().optional(),
    noMelody: z.boolean().optional(),
  }),
}).passthrough()

export type AiSoundPromptPayload = z.infer<typeof zAiSoundPromptPayload> & {
  // Narrowed for convenience where possible (not all prompts will be from our UI).
  soundEvent: SoundEventId | string
  format: SoundFormat
  style: SoundStyle | string
}

export type AiGeneratedSound = {
  filename: string
  blob: Blob
  url: string
  mime: string
}

export type AiSoundGenerationResult = {
  sounds: AiGeneratedSound[]
}

export interface AiSoundProvider {
  readonly id: string
  readonly displayName: string
  readonly mode: 'mock' | 'dry_run' | 'live'

  estimateCost(payload: AiSoundPromptPayload, promptText: string): Promise<AiCostEstimate | null>

  generate(payload: AiSoundPromptPayload, promptText: string): Promise<AiSoundGenerationResult>
}

export function parseAiSoundPromptText(promptText: string): { ok: true; payload: AiSoundPromptPayload } | { ok: false; error: string } {
  try {
    const raw = JSON.parse(promptText) as unknown
    const payload = zAiSoundPromptPayload.parse(raw) as AiSoundPromptPayload
    return { ok: true, payload }
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'Invalid sound prompt JSON.'
    return { ok: false, error: msg }
  }
}


