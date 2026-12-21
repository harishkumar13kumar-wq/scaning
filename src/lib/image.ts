export type Filter = 'original' | 'gray' | 'scan'

export interface Processed {
  url: string
  width: number
  height: number
}

const MAX_EDGE = 2400

export async function loadImage(file: File): Promise<HTMLImageElement> {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not an image. Use a JPG, PNG, WebP or HEIC photo.')
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } catch {
    throw new Error('This browser could not read that image. Try exporting it as JPG first.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Rotate (in quarter turns), downscale and apply a scan filter. Returns a JPEG data URL. */
export function processImage(img: HTMLImageElement, quarterTurns: number, filter: Filter): Processed {
  const turns = ((quarterTurns % 4) + 4) % 4
  const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight))
  const sw = Math.round(img.naturalWidth * scale)
  const sh = Math.round(img.naturalHeight * scale)
  const sideways = turns % 2 === 1
  const width = sideways ? sh : sw
  const height = sideways ? sw : sh

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: filter !== 'original' })
  if (!ctx) throw new Error('Canvas is not available in this browser.')

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.translate(width / 2, height / 2)
  ctx.rotate((turns * Math.PI) / 2)
  ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh)
  ctx.setTransform(1, 0, 0, 1, 0, 0)

  if (filter !== 'original') {
    const data = ctx.getImageData(0, 0, width, height)
    applyFilter(data.data, filter)
    ctx.putImageData(data, 0, 0)
  }

  return { url: canvas.toDataURL('image/jpeg', 0.9), width, height }
}

/**
 * Grayscale, or a "scan" look: auto-levels between the near-darkest ink and
 * the paper colour, then a gentle S-curve so paper turns white and ink turns dark.
 */
export function applyFilter(px: Uint8ClampedArray, filter: Exclude<Filter, 'original'>): void {
  const n = px.length / 4
  const lum = new Uint8ClampedArray(n)
  const hist = new Uint32Array(256)
  for (let i = 0; i < n; i++) {
    const o = i * 4
    const y = Math.round(0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2])
    lum[i] = y
    hist[y]++
  }

  let lut = new Uint8ClampedArray(256).map((_, i) => i)
  if (filter === 'scan') {
    // Paper usually dominates the photo and ink covers only a few percent,
    // so take the white point high, the black point very low, and always
    // keep a wide range so a near-blank page never collapses to black.
    const hi = Math.max(96, percentile(hist, n, 0.97))
    const lo = Math.min(percentile(hist, n, 0.005), hi - 96)
    lut = lut.map((_, i) => {
      const t = Math.min(1, Math.max(0, (i - lo) / (hi - lo)))
      const curved = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)
      return Math.round(Math.min(1, curved * 1.08) * 255)
    })
  }

  for (let i = 0; i < n; i++) {
    const o = i * 4
    const v = lut[lum[i]]
    px[o] = v
    px[o + 1] = v
    px[o + 2] = v
  }
}

function percentile(hist: Uint32Array, total: number, p: number): number {
  const target = total * p
  let acc = 0
  for (let i = 0; i < 256; i++) {
    acc += hist[i]
    if (acc >= target) return i
  }
  return 255
}
