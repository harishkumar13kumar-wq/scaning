import { useState, type Dispatch, type SetStateAction } from 'react'
import { CreditCard, FileDown, FileText, LoaderCircle, ShieldCheck } from 'lucide-react'
import { SideSlot, type SideState } from './components/SideSlot'
import { SheetPreview } from './components/SheetPreview'
import { loadImage, processImage, type Filter } from './lib/image'
import type { LayoutOptions, SizeMode } from './lib/layout'
import { buildPdf } from './lib/pdf'

type Pair<T> = [T, T]
const SIDES = [
  { label: 'Front', hint: 'Side one' },
  { label: 'Back', hint: 'Optional' },
] as const

const MODES: { value: SizeMode; label: string; detail: string; icon: typeof FileText }[] = [
  { value: 'fit', label: 'Fill each half', detail: 'Letters, receipts, certificates', icon: FileText },
  { value: 'id-card', label: 'ID card, true size', detail: '85.6 × 54 mm, prints 1:1', icon: CreditCard },
]

const nextFrame = () => new Promise((r) => setTimeout(r, 16))

export default function App() {
  const [sides, setSides] = useState<Pair<SideState | null>>([null, null])
  const [busy, setBusy] = useState<Pair<boolean>>([false, false])
  const [errors, setErrors] = useState<Pair<string | null>>([null, null])
  const [options, setOptions] = useState<LayoutOptions>({ mode: 'fit', margin: 12, gap: 10 })
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const setAt = <T,>(setter: Dispatch<SetStateAction<Pair<T>>>, i: number, value: NoInfer<T>) =>
    setter((prev) => {
      const next = [...prev] as Pair<T>
      next[i] = value
      return next
    })

  const render = async (i: number, img: HTMLImageElement, name: string, turns: number, filter: Filter) => {
    setAt(setBusy, i, true)
    setAt(setErrors, i, null)
    try {
      await nextFrame()
      const out = processImage(img, turns, filter)
      setAt(setSides, i, { img, name, turns, filter, ...out })
    } catch (e) {
      setAt(setErrors, i, e instanceof Error ? e.message : 'Something went wrong while reading that photo.')
    } finally {
      setAt(setBusy, i, false)
    }
  }

  const onFile = async (i: number, file: File) => {
    setAt(setBusy, i, true)
    setAt(setErrors, i, null)
    try {
      const img = await loadImage(file)
      await render(i, img, file.name, 0, sides[i]?.filter ?? 'scan')
    } catch (e) {
      setAt(setErrors, i, e instanceof Error ? e.message : 'Could not open that file.')
      setAt(setBusy, i, false)
    }
  }

  const ready = sides.some(Boolean)
  const anyBusy = busy.some(Boolean)

  const download = async () => {
    setExporting(true)
    setExportError(null)
    try {
      await nextFrame()
      const doc = buildPdf([sides[0], sides[1]], options)
      doc.save(`scan-${new Date().toISOString().slice(0, 10)}.pdf`)
    } catch {
      setExportError('The PDF could not be created. Try a smaller photo or a different browser.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <div className="grain" aria-hidden />
      <div className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-ink/80 pb-6 lg:mb-14">
          <div className="animate-rise">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-stamp">Universal Scan · single-sheet maker</p>
            <h1 className="mt-3 max-w-2xl font-display text-[clamp(2.4rem,6vw,4.6rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
              Both sides,<br />
              <em className="font-normal text-ink-soft">one clean page.</em>
            </h1>
          </div>
          <p className="animate-rise flex max-w-xs items-start gap-3 text-sm leading-relaxed text-ink-soft [animation-delay:90ms]">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-moss" aria-hidden />
            Photos are processed in this browser tab. Nothing is uploaded to a server.
          </p>
        </header>

        <main className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          <div className="space-y-5">
            {SIDES.map((s, i) => (
              <SideSlot
                key={s.label}
                index={i}
                label={s.label}
                hint={s.hint}
                side={sides[i]}
                busy={busy[i]}
                error={errors[i]}
                onFile={(f) => onFile(i, f)}
                onRotate={(d) => { const c = sides[i]; if (c) void render(i, c.img, c.name, c.turns + d, c.filter) }}
                onFilter={(f) => { const c = sides[i]; if (c) void render(i, c.img, c.name, c.turns, f) }}
                onClear={() => { setAt(setSides, i, null); setAt(setErrors, i, null) }}
              />
            ))}

            <fieldset className="animate-rise [animation-delay:360ms]">
              <legend className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-soft">Print size</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {MODES.map((m) => {
                  const active = options.mode === m.value
                  const Icon = m.icon
                  return (
                    <label key={m.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-[3px] border p-4 transition ${
                        active ? 'border-ink bg-sheet shadow-[4px_4px_0_var(--color-ink)]' : 'border-rule bg-sheet/50 hover:border-ink-soft'
                      }`}>
                      <input type="radio" name="mode" value={m.value} checked={active} className="sr-only"
                        onChange={() => setOptions((o) => ({ ...o, mode: m.value }))} />
                      <Icon size={20} className={active ? 'text-stamp' : 'text-ink-soft'} aria-hidden />
                      <span>
                        <span className="block font-medium">{m.label}</span>
                        <span className="block text-sm text-ink-soft">{m.detail}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
              <label className="mt-4 flex items-center gap-4 text-sm">
                <span className="w-24 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-soft">Margin</span>
                <input type="range" min={0} max={25} value={options.margin}
                  onChange={(e) => setOptions((o) => ({ ...o, margin: Number(e.target.value) }))}
                  className="flex-1 accent-[var(--color-stamp)]" />
                <span className="w-12 text-right font-mono text-xs tabular-nums">{options.margin} mm</span>
              </label>
            </fieldset>
          </div>

          <aside className="lg:sticky lg:top-8 lg:self-start">
            <div className="animate-rise [animation-delay:220ms]">
              <SheetPreview sides={sides} options={options} scanning={exporting || anyBusy} />
              <div className="mx-auto mt-10 max-w-[460px]">
                <button type="button" onClick={download} disabled={!ready || anyBusy || exporting}
                  className="group flex w-full items-center justify-between gap-4 rounded-[3px] bg-stamp px-6 py-4 text-left text-sheet shadow-[0_14px_30px_-16px_rgb(143_62_32/0.9)] transition hover:-translate-y-0.5 hover:bg-stamp-deep active:translate-y-0 disabled:cursor-not-allowed disabled:bg-ink-soft/40 disabled:shadow-none">
                  <span>
                    <span className="block font-display text-xl font-semibold">{exporting ? 'Building PDF…' : 'Download A4 PDF'}</span>
                    <span className="block text-sm opacity-80">
                      {ready ? `${sides.filter(Boolean).length} of 2 sides on one page` : 'Add the front to begin'}
                    </span>
                  </span>
                  {exporting
                    ? <LoaderCircle className="animate-spin" aria-hidden />
                    : <FileDown className="transition group-hover:translate-y-0.5" aria-hidden />}
                </button>
                {exportError && <p role="alert" className="mt-3 text-sm text-stamp-deep">{exportError}</p>}
              </div>
            </div>
          </aside>
        </main>
      </div>
    </>
  )
}
