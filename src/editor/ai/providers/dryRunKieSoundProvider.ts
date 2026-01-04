import type { AiCostEstimate, AiSoundGenerationResult, AiSoundPromptPayload, AiSoundProvider } from './provider.types'

// Phase 9.5: design-only placeholder. No network calls are made.
export class DryRunKieSoundProvider implements AiSoundProvider {
  readonly id = 'kie_sound_dry_run'
  readonly displayName = 'kie.ai (sound) — dry-run only'
  readonly mode = 'dry_run' as const

  async estimateCost(_payload: AiSoundPromptPayload, _promptText: string): Promise<AiCostEstimate | null> {
    return { text: 'unknown' }
  }

  async generate(_payload: AiSoundPromptPayload, _promptText: string): Promise<AiSoundGenerationResult> {
    throw new Error('kie.ai sound provider is not enabled in Phase 9.5 (dry-run only; no network calls).')
  }
}


