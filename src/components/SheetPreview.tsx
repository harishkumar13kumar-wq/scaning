import { A4, placeImage, slotAreas, type LayoutOptions } from '../lib/layout'
import type { SideState } from './SideSlot'

const pct = (v: number, of: number) => `${(v / of) * 100}%`

export function SheetPreview({ sides, options, scanning }: {
  sides: [SideState | null, SideState | null]
  options: LayoutOptions
  scanning: boolean
}) {
  const areas = slotAreas(options)
  return (
    <figure className="group relative mx-auto w-full max-w-[460px]">
      <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rotate-[2.2deg] rounded-[2px] bg-paper-deep shadow-lg" />
      <div
        className="relative aspect-[210/297] overflow-hidden rounded-[2px] bg-sheet shadow-[0_30px_60px_-30px_rgb(35_32_28/0.55),0_2px_6px_rgb(35_32_28/0.12)] transition-transform duration-500 ease-out [transform:rotate(-1.4deg)] group-hover:[transform:rotate(0deg)]"
        style={{ ['--scan-travel' as string]: '100cqh', containerType: 'size' }}
      >
        {areas.map((area, i) => {
          const side = sides[i]
          const box = side ? placeImage(area, side.width, side.height, options.mode) : area
          return side ? (
            <img key={`${i}-${side.url.length}`} src={side.url} alt="" className="absolute animate-rise object-fill"
              style={{ left: pct(box.x, A4.width), top: pct(box.y, A4.height), width: pct(box.w, A4.width), height: pct(box.h, A4.height) }} />
          ) : (
            <div key={i} className="absolute grid place-items-center border border-dashed border-rule"
              style={{ left: pct(box.x, A4.width), top: pct(box.y, A4.height), width: pct(box.w, A4.width), height: pct(box.h, A4.height) }}>
              <span className="font-display text-xl italic text-rule">{i === 0 ? 'Front' : 'Back'}</span>
            </div>
          )
        })}
        {scanning && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px animate-scanline bg-stamp shadow-[0_0_14px_4px_rgb(181_83_46/0.35)]" />
        )}
        <span className="absolute bottom-[1.2%] right-[3%] font-mono text-[9px] tracking-widest text-ink-soft/50">A4 · 210 × 297 MM</span>
      </div>
      <figcaption className="sr-only">Preview of the A4 page that will be saved as a PDF</figcaption>
    </figure>
  )
}
