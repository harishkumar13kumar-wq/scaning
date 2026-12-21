import { describe, expect, it } from 'vitest'
import { applyFilter } from './image'

function page(paper: number, ink: number, inkShare: number, size = 1000) {
  const px = new Uint8ClampedArray(size * 4)
  for (let i = 0; i < size; i++) {
    const v = i < size * inkShare ? ink : paper
    px.set([v, v, v, 255], i * 4)
  }
  return px
}

describe('scan filter', () => {
  it('turns paper white and ink dark', () => {
    const px = page(190, 60, 0.03)
    applyFilter(px, 'scan')
    expect(px[0]).toBeLessThan(40)
    expect(px[px.length - 4]).toBe(255)
  })

  it('keeps a blank page white instead of black', () => {
    const px = page(200, 200, 0)
    applyFilter(px, 'scan')
    expect(px[0]).toBe(255)
  })
})
