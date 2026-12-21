import { jsPDF } from 'jspdf'
import type { Processed } from './image'
import { placeImage, slotAreas, type LayoutOptions } from './layout'

export function buildPdf(sides: [Processed | null, Processed | null], options: LayoutOptions): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })
  doc.setProperties({ title: 'Scanned document', creator: 'Universal Scan' })
  const areas = slotAreas(options)
  sides.forEach((side, i) => {
    if (!side) return
    const box = placeImage(areas[i], side.width, side.height, options.mode)
    doc.addImage(side.url, 'JPEG', box.x, box.y, box.w, box.h, undefined, 'MEDIUM')
  })
  return doc
}
