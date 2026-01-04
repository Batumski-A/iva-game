import type { SoundFormat } from '../../../assets/soundMapping'

export type MockSoundRequest = {
  soundEvent: string
  durationMs: number
  intensity: number // 0..100
  style: string
  variations: number
  format: SoundFormat
  seed?: string
}

export type MockSoundResult = {
  filename: string
  blob: Blob
  url: string
  mime: string
}

export async function mockGenerateSounds(req: MockSoundRequest): Promise<MockSoundResult[]> {
  const out: MockSoundResult[] = []
  const variations = Math.max(1, Math.min(7, Math.trunc(req.variations)))

  for (let i = 0; i < variations; i++) {
    const wav = synthWav(req, i)
    const blob = new Blob([wav], { type: 'audio/wav' })
    const url = URL.createObjectURL(blob)
    const filename = `var_${String(i + 1).padStart(2, '0')}.wav`
    out.push({ filename, blob, url, mime: 'audio/wav' })
  }

  // NOTE: This mock provider outputs WAV only (even if format is ogg).
  // The UI will warn the user when ogg is requested.
  return out
}

function synthWav(req: MockSoundRequest, idx: number): ArrayBuffer {
  const sampleRate = 44100
  const durSec = Math.max(0.05, Math.min(2.0, req.durationMs / 1000))
  const n = Math.floor(sampleRate * durSec)

  const amp = Math.max(0, Math.min(1, req.intensity / 100))
  const baseFreq = 180 + (hash(`${req.soundEvent}:${req.style}:${req.seed ?? ''}`) % 220)
  const freq = baseFreq + idx * 15

  const samples = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    const env = Math.exp(-t * 8) // fast decay
    const click = Math.sin(2 * Math.PI * freq * t) * env
    const noise = (rand(i + idx * 999) * 2 - 1) * env * 0.25
    samples[i] = (click + noise) * amp
  }

  return encodeWavMonoFloat32(samples, sampleRate)
}

function encodeWavMonoFloat32(samples: Float32Array, sampleRate: number): ArrayBuffer {
  // 16-bit PCM mono WAV
  const bytesPerSample = 2
  const blockAlign = bytesPerSample * 1
  const byteRate = sampleRate * blockAlign
  const dataSize = samples.length * bytesPerSample
  const buf = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buf)

  writeStr(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(view, 8, 'WAVE')
  writeStr(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // PCM
  view.setUint16(20, 1, true) // format
  view.setUint16(22, 1, true) // channels
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true) // bits
  writeStr(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  let off = 44
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    off += 2
  }

  return buf
}

function writeStr(view: DataView, offset: number, s: string) {
  for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h | 0
}

function rand(n: number): number {
  // xorshift-ish
  let x = n | 0
  x ^= x << 13
  x ^= x >> 17
  x ^= x << 5
  return ((x >>> 0) % 10000) / 10000
}


