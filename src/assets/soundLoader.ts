type GlobModule = { default: string }

// Built-in (repo) sounds. AI-generated sounds will be served via runtime overrides.
const AUDIO_MODULES = import.meta.glob<GlobModule>('./sounds/**/*.{wav,ogg,mp3}', {
  eager: true,
})

const URL_BY_PATH: Record<string, string> = Object.fromEntries(
  Object.entries(AUDIO_MODULES).map(([path, mod]) => [path, mod.default]),
)

const overrideUrlByKey = new Map<string, string>()

function key(soundEvent: string, filename: string): string {
  return `${soundEvent}:${filename}`
}

export function setSoundOverride(soundEvent: string, filename: string, url: string) {
  const k = key(soundEvent, filename)
  const prev = overrideUrlByKey.get(k)
  if (prev && prev.startsWith('blob:') && prev !== url) {
    try {
      URL.revokeObjectURL(prev)
    } catch {
      // ignore
    }
  }
  overrideUrlByKey.set(k, url)
}

export function getSoundUrl(soundEvent: string, filename: string): string | null {
  const ov = overrideUrlByKey.get(key(soundEvent, filename))
  if (ov) return ov
  const p1 = `./sounds/${soundEvent}/${filename}`
  return URL_BY_PATH[p1] ?? null
}

export function hasAnySoundForEvent(soundEvent: string): boolean {
  const prefix = `./sounds/${soundEvent}/`
  for (const p of Object.keys(URL_BY_PATH)) {
    if (p.startsWith(prefix)) return true
  }
  for (const k of overrideUrlByKey.keys()) {
    if (k.startsWith(`${soundEvent}:`)) return true
  }
  return false
}

export function listSoundFilesForEvent(soundEvent: string): string[] {
  const prefix = `./sounds/${soundEvent}/`
  return Object.keys(URL_BY_PATH)
    .filter((p) => p.startsWith(prefix))
    .map((p) => p.slice(prefix.length))
}


