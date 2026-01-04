import { create } from 'zustand'
import { useAiSettingsStore } from './aiSettingsStore'

type AiLabUsage = {
  generationCount: number
  lastGenerationAtMs: number
}

type AiLabStore = {
  usage: AiLabUsage

  canGenerateNow: (nowMs: number) => { ok: true } | { ok: false; reason: string }
  recordGeneration: (nowMs: number) => void
  resetSession: () => void
}

export const useAiLabStore = create<AiLabStore>((set, get) => ({
  usage: {
    generationCount: 0,
    lastGenerationAtMs: 0,
  },

  canGenerateNow: (nowMs) => {
    const limits = useAiSettingsStore.getState().limits
    const { usage } = get()
    if (usage.generationCount >= limits.maxGenerationsPerSession) {
      return { ok: false, reason: `Session limit reached (${limits.maxGenerationsPerSession}).` }
    }
    const dt = nowMs - usage.lastGenerationAtMs
    if (usage.lastGenerationAtMs > 0 && dt < limits.minIntervalMs) {
      return { ok: false, reason: `Rate limited. Wait ${Math.ceil((limits.minIntervalMs - dt) / 100) * 100}ms.` }
    }
    return { ok: true }
  },

  recordGeneration: (nowMs) =>
    set((s) => ({
      usage: {
        generationCount: s.usage.generationCount + 1,
        lastGenerationAtMs: nowMs,
      },
    })),

  resetSession: () => set({ usage: { generationCount: 0, lastGenerationAtMs: 0 } }),
}))


