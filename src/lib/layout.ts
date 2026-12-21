export const A4 = { width: 210, height: 297 } as const

/** ISO/IEC 7810 ID-1 size (bank cards, most national ID and driving licences). */
export const ID_CARD = { width: 85.6, height: 53.98 } as const

export type SizeMode = 'fit' | 'id-card'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface LayoutOptions {
  mode: SizeMode
  /** Page margin in millimetres. */
  margin: number
  /** Space between the two halves, in millimetres. */
  gap: number
}

/** Area of the page each side may occupy: front on top, back below. */
export function slotAreas({ margin, gap }: Pick<LayoutOptions, 'margin' | 'gap'>): [Box, Box] {
  const w = A4.width - margin * 2
  const h = (A4.height - margin * 2 - gap) / 2
  return [
    { x: margin, y: margin, w, h },
    { x: margin, y: margin + h + gap, w, h },
  ]
}

/** Largest box with the given aspect ratio that fits inside `area`, centred. */
export function containBox(area: Box, aspect: number): Box {
  let w = area.w
  let h = w / aspect
  if (h > area.h) {
    h = area.h
    w = h * aspect
  }
  return { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h }
}

/**
 * Where an image of the given pixel size is placed inside its slot.
 * `fit` fills the half page; `id-card` prints at real card size so a photocopy
 * matches the original.
 */
export function placeImage(area: Box, pixelWidth: number, pixelHeight: number, mode: SizeMode): Box {
  const aspect = pixelWidth / pixelHeight
  if (mode === 'id-card') {
    const portrait = aspect < 1
    const w = portrait ? ID_CARD.height : ID_CARD.width
    const h = portrait ? ID_CARD.width : ID_CARD.height
    return containBox(area, w / h).w >= w
      ? { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h }
      : containBox(area, w / h)
  }
  return containBox(area, aspect)
}
