import type { AiCostEstimate, AiImageGenerationResult, AiImagePromptPayload, AiImageProvider } from './provider.types'

// Phase 9.5: design-only placeholder. No network calls are made.
export class DryRunOpenAiImageProvider implements AiImageProvider {
  readonly id = 'openai_image_dry_run'
  readonly displayName = 'OpenAI (image) — dry-run only'
  readonly mode = 'dry_run' as const

  async estimateCost(_payload: AiImagePromptPayload, _promptText: string): Promise<AiCostEstimate | null> {
    return { text: 'unknown' }
  }

  async generate(_payload: AiImagePromptPayload, _promptText: string): Promise<AiImageGenerationResult> {
    throw new Error('OpenAI image provider is not enabled in Phase 9.5 (dry-run only; no network calls).')
  }
}


