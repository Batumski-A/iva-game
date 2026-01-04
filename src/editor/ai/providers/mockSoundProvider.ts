import type { AiCostEstimate, AiSoundGenerationResult, AiSoundPromptPayload, AiSoundProvider } from './provider.types'
import { mockGenerateSounds } from '../../components/ai/mockSoundProvider'

export class MockAiSoundProvider implements AiSoundProvider {
  readonly id = 'mock_sounds'
  readonly displayName = 'Local Mock Sounds (no network)'
  readonly mode = 'mock' as const

  async estimateCost(_payload: AiSoundPromptPayload, _promptText: string): Promise<AiCostEstimate | null> {
    return { text: '0' }
  }

  async generate(payload: AiSoundPromptPayload, _promptText: string): Promise<AiSoundGenerationResult> {
    const res = await mockGenerateSounds({
      soundEvent: String(payload.soundEvent),
      durationMs: payload.durationMs,
      intensity: payload.intensity,
      style: String(payload.style),
      variations: payload.variations,
      format: payload.format,
    })

    return {
      sounds: res.map((s) => ({
        filename: s.filename,
        blob: s.blob,
        url: s.url,
        mime: s.mime,
      })),
    }
  }
}


