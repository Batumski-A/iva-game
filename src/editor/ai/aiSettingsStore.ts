import { create } from 'zustand'

export type StorageMode = 'local' | 'session'

export type ImageProviderId = 'mock' | 'openai_image'
export type SoundProviderId = 'mock' | 'kie_sound'

export type AiProviderSettings = {
  imageProvider: ImageProviderId
  soundProvider: SoundProviderId
}

export type AiApiKeys = {
  openai: string
  kie: string
}

export type AiLimits = {
  maxGenerationsPerSession: number
  minIntervalMs: number
}

export type AiSettingsState = {
  storageMode: StorageMode
  providers: AiProviderSettings
  apiKeys: AiApiKeys
  limits: AiLimits
}

type AiSettingsStore = AiSettingsState & {
  setStorageMode: (mode: StorageMode) => void
  setProviders: (patch: Partial<AiProviderSettings>) => void
  setApiKey: (key: keyof AiApiKeys, value: string) => void
  setLimits: (patch: Partial<AiLimits>) => void
  clearKeys: () => void
  hydrateFromStorage: () => void
}

const STORAGE_KEY = 'iva_ai_settings'

function safeParse(json: string | null): AiSettingsState | null {
  if (!json) return null
  try {
    const v = JSON.parse(json) as Partial<AiSettingsState>
    if (!v || typeof v !== 'object') return null
    return {
      storageMode: v.storageMode === 'session' ? 'session' : 'local',
      providers: {
        imageProvider: v.providers?.imageProvider === 'openai_image' ? 'openai_image' : 'mock',
        soundProvider: v.providers?.soundProvider === 'kie_sound' ? 'kie_sound' : 'mock',
      },
      apiKeys: {
        openai: typeof v.apiKeys?.openai === 'string' ? v.apiKeys.openai : '',
        kie: typeof v.apiKeys?.kie === 'string' ? v.apiKeys.kie : '',
      },
      limits: {
        maxGenerationsPerSession:
          typeof v.limits?.maxGenerationsPerSession === 'number' && Number.isFinite(v.limits.maxGenerationsPerSession)
            ? Math.max(1, Math.trunc(v.limits.maxGenerationsPerSession))
            : 25,
        minIntervalMs:
          typeof v.limits?.minIntervalMs === 'number' && Number.isFinite(v.limits.minIntervalMs)
            ? Math.max(0, Math.trunc(v.limits.minIntervalMs))
            : 1500,
      },
    }
  } catch {
    return null
  }
}

function getStorage(mode: StorageMode): Storage {
  return mode === 'session' ? window.sessionStorage : window.localStorage
}

function write(state: AiSettingsState) {
  try {
    const storage = getStorage(state.storageMode)
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
}

function removeFrom(storage: Storage) {
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

function loadInitial(): AiSettingsState {
  // Prefer local, then session (so dev keys persist unless explicitly session-only).
  const local = safeParse(window.localStorage.getItem(STORAGE_KEY))
  if (local) return local
  const session = safeParse(window.sessionStorage.getItem(STORAGE_KEY))
  if (session) return session
  return {
    storageMode: 'local',
    providers: { imageProvider: 'mock', soundProvider: 'mock' },
    apiKeys: { openai: '', kie: '' },
    limits: { maxGenerationsPerSession: 25, minIntervalMs: 1500 },
  }
}

export const useAiSettingsStore = create<AiSettingsStore>((set) => ({
  ...loadInitial(),

  hydrateFromStorage: () => set(loadInitial()),

  setStorageMode: (mode) =>
    set((s) => {
      if (s.storageMode === mode) return s
      // Move settings between storages.
      const next: AiSettingsState = { ...s, storageMode: mode }
      write(next)
      removeFrom(mode === 'session' ? window.localStorage : window.sessionStorage)
      return next
    }),

  setProviders: (patch) =>
    set((s) => {
      const next: AiSettingsState = { ...s, providers: { ...s.providers, ...patch } }
      write(next)
      return next as any
    }),

  setApiKey: (key, value) =>
    set((s) => {
      const next: AiSettingsState = { ...s, apiKeys: { ...s.apiKeys, [key]: value } }
      write(next)
      return next as any
    }),

  setLimits: (patch) =>
    set((s) => {
      const next: AiSettingsState = { ...s, limits: { ...s.limits, ...patch } }
      write(next)
      return next as any
    }),

  clearKeys: () =>
    set((s) => {
      const next: AiSettingsState = { ...s, apiKeys: { openai: '', kie: '' } }
      write(next)
      return next as any
    }),
}))


