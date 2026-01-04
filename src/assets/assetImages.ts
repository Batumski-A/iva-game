const cache = new Map<string, HTMLImageElement>()

export function getLoadedImage(url: string): HTMLImageElement | null {
  let img = cache.get(url)
  if (!img) {
    img = new Image()
    img.src = url
    cache.set(url, img)
    return null
  }

  if (!img.complete) return null
  if (img.naturalWidth <= 0) return null
  return img
}


