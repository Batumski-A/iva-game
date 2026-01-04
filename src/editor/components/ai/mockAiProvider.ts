export type MockImageRequest = {
  assetId: string
  assetType: string
  states: string[]
  cellsW: number
  cellsH: number
  frames: number
  pxPerCell: number
  seed?: string
  palette: string
  style: string
}

export type MockImageResult = {
  state: string
  blob: Blob
  url: string
  width: number
  height: number
  frames: number
}

export async function mockGenerateImages(req: MockImageRequest): Promise<MockImageResult[]> {
  const pxPerCell = Number.isFinite(req.pxPerCell) ? Math.max(1, Math.trunc(req.pxPerCell)) : 32
  const frameW = Math.max(1, req.cellsW * pxPerCell)
  const frameH = Math.max(1, req.cellsH * pxPerCell)
  const sheetW = frameW * Math.max(1, req.frames)
  const sheetH = frameH

  const out: MockImageResult[] = []

  for (const state of req.states) {
    const canvas = document.createElement('canvas')
    canvas.width = sheetW
    canvas.height = sheetH
    const ctx = canvas.getContext('2d')
    if (!ctx) continue
    ctx.imageSmoothingEnabled = false

    // Background transparent: clear only.
    ctx.clearRect(0, 0, sheetW, sheetH)

    for (let f = 0; f < Math.max(1, req.frames); f++) {
      const x0 = f * frameW
      // Simple placeholder pattern to make frames/state visible in preview.
      drawFrame(ctx, x0, 0, frameW, frameH, req, state, f)
    }

    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
    )
    const url = URL.createObjectURL(blob)
    out.push({ state, blob, url, width: sheetW, height: sheetH, frames: Math.max(1, req.frames) })
  }

  return out
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  req: MockImageRequest,
  state: string,
  frame: number,
) {
  // Border
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.lineWidth = 2
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2)

  // Fill with a deterministic-ish color based on state and frame.
  const hue = (hash(`${req.assetId}:${state}:${frame}:${req.seed ?? ''}`) % 360 + 360) % 360
  ctx.fillStyle = `hsla(${hue}, 70%, 50%, 0.22)`
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4)

  // Pixel grid overlay (subtle)
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'
  for (let gx = 0; gx < w; gx += 8) {
    ctx.beginPath()
    ctx.moveTo(x + gx + 0.5, y)
    ctx.lineTo(x + gx + 0.5, y + h)
    ctx.stroke()
  }
  for (let gy = 0; gy < h; gy += 8) {
    ctx.beginPath()
    ctx.moveTo(x, y + gy + 0.5)
    ctx.lineTo(x + w, y + gy + 0.5)
    ctx.stroke()
  }
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h | 0
}


