type GlobModule = { default: string }

const IMAGE_MODULES = import.meta.glob<GlobModule>('./**/*.{png,webp,svg}', {
  eager: true,
})

const URL_BY_PATH: Record<string, string> = Object.fromEntries(
  Object.entries(IMAGE_MODULES).map(([path, mod]) => [path, mod.default]),
)

type AssetKind = 'tiles' | 'triggers' | 'props' | 'decorations'

const overrideUrlByKey = new Map<string, string>()

function key(kind: AssetKind, assetId: string, state: string): string {
  return `${kind}:${assetId}:${state}`
}

function setOverride(kind: AssetKind, assetId: string, state: string, url: string) {
  const k = key(kind, assetId, state)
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

function getOverride(kind: AssetKind, assetId: string, state: string): string | null {
  return overrideUrlByKey.get(key(kind, assetId, state)) ?? null
}

export function setTileAssetOverride(assetId: string, state: string, url: string) {
  setOverride('tiles', assetId, state, url)
}

export function setTriggerAssetOverride(assetId: string, state: string, url: string) {
  setOverride('triggers', assetId, state, url)
}

function getFirstUrl(paths: string[]): string | null {
  for (const p of paths) {
    const url = URL_BY_PATH[p]
    if (url) return url
  }
  return null
}

function candidates(kind: AssetKind, assetId: string, state: string): string[] {
  return [
    `./${kind}/${assetId}/${state}.png`,
    `./${kind}/${assetId}/${state}.webp`,
    `./${kind}/${assetId}/${state}.svg`,
  ]
}

export function getTileAssetUrl(assetId: string, state: string): string | null {
  return getOverride('tiles', assetId, state) ?? getFirstUrl(candidates('tiles', assetId, state))
}

export function getTriggerAssetUrl(assetId: string, state: string): string | null {
  return getOverride('triggers', assetId, state) ?? getFirstUrl(candidates('triggers', assetId, state))
}


