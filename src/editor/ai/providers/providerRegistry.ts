import type { AiImageProvider, AiSoundProvider } from './provider.types'
import { DryRunKieSoundProvider } from './dryRunKieSoundProvider'
import { DryRunOpenAiImageProvider } from './dryRunOpenAiImageProvider'
import { MockAiImageProvider } from './mockImageProvider'
import { MockAiSoundProvider } from './mockSoundProvider'
import { useAiSettingsStore } from '../aiSettingsStore'

// ============================================================
// PHASE 9: Provider registry (mock default)
// ============================================================
// Real providers will plug in here later (no keys/live calls yet).

const mockImageProvider: AiImageProvider = new MockAiImageProvider()
const mockSoundProvider: AiSoundProvider = new MockAiSoundProvider()
const dryRunOpenAiImageProvider: AiImageProvider = new DryRunOpenAiImageProvider()
const dryRunKieSoundProvider: AiSoundProvider = new DryRunKieSoundProvider()

export function getImageProvider(): AiImageProvider {
  const id = useAiSettingsStore.getState().providers.imageProvider
  if (id === 'mock') return mockImageProvider
  // Phase 9.5: no live calls yet → dry-run only (UI should handle)
  return dryRunOpenAiImageProvider
}

export function getSoundProvider(): AiSoundProvider {
  const id = useAiSettingsStore.getState().providers.soundProvider
  if (id === 'mock') return mockSoundProvider
  // Phase 9.5: no live calls yet → dry-run only (UI should handle)
  return dryRunKieSoundProvider
}


