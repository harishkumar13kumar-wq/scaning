import { describe, expect, it } from 'vitest'
import { A4, ID_CARD, placeImage, slotAreas } from './layout'

describe('slotAreas', () => {
  it('splits the page into two equal halves inside the margins', () => {
    const [top, bottom] = slotAreas({ margin: 10, gap: 8 })
    expect(top).toEqual({ x: 10, y: 10, w: 190, h: (A4.height - 28) / 2 })
    expect(bottom.y).toBeCloseTo(top.y + top.h + 8)
    expect(bottom.y + bottom.h).toBeCloseTo(A4.height - 10)
  })
})

describe('placeImage', () => {
  const [area] = slotAreas({ margin: 10, gap: 8 })

  it('keeps the aspect ratio and stays inside the slot when fitting', () => {
    const box = placeImage(area, 4000, 3000, 'fit')
    expect(box.w / box.h).toBeCloseTo(4 / 3)
    expect(box.h).toBeLessThanOrEqual(area.h + 1e-9)
    expect(box.x + box.w / 2).toBeCloseTo(area.x + area.w / 2)
  })

  it('prints ID cards at real size, rotated for portrait photos', () => {
    expect(placeImage(area, 1600, 1000, 'id-card')).toMatchObject({ w: ID_CARD.width, h: ID_CARD.height })
    expect(placeImage(area, 1000, 1600, 'id-card')).toMatchObject({ w: ID_CARD.height, h: ID_CARD.width })
  })
})
