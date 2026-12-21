import { useId, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Camera, ImagePlus, LoaderCircle, RotateCcw, RotateCw, Trash2 } from 'lucide-react'
import type { Filter } from '../lib/image'

export interface SideState {
  img: HTMLImageElement
  name: string
  turns: number
  filter: Filter
  url: string
  width: number
  height: number
}

interface Props {
  index: number
  label: string
  hint: string
  side: SideState | null
  busy: boolean
  error: string | null
  onFile: (file: File) => void
  onRotate: (delta: number) => void
  onFilter: (filter: Filter) => void
  onClear: () => void
}

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'scan', label: 'Scan' },
  { value: 'gray', label: 'Gray' },
  { value: 'original', label: 'Colour' },
]

export function SideSlot({ index, label, hint, side, busy, error, onFile, onRotate, onFilter, onClear }: Props) {
  const camRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const id = useId()

  const pick = (files: FileList | null) => {
    const file = files?.[0]
    if (file) onFile(file)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    pick(e.dataTransfer.files)
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="animate-rise rounded-[3px] border border-rule bg-sheet/80 p-4 shadow-[0_1px_0_#fff_inset,0_10px_30px_-18px_rgb(35_32_28/0.45)] backdrop-blur-sm sm:p-5"
      style={{ animationDelay: `${120 + index * 110}ms` }}
    >
      <header className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id={`${id}-title`} className="font-display text-2xl font-semibold tracking-tight">
          <span className="mr-2 font-mono text-xs font-normal text-stamp">0{index + 1}</span>
          {label}
        </h2>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          {side ? `${side.width}×${side.height}px` : hint}
        </span>
      </header>

      <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1}
        onChange={(e) => { pick(e.target.files); e.target.value = '' }} aria-label={`Take a photo of the ${label.toLowerCase()}`} />
      <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1}
        onChange={(e) => { pick(e.target.files); e.target.value = '' }} aria-label={`Upload the ${label.toLowerCase()}`} />

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative grid aspect-[16/10] place-items-center overflow-hidden rounded-[2px] border border-dashed transition-colors duration-200 ${
          dragging ? 'border-stamp bg-stamp/5' : side ? 'border-transparent bg-paper-deep/60' : 'border-ink-soft/40 bg-paper/60'
        }`}
      >
        {side ? (
          <img src={side.url} alt={`${label} of the document, ${side.name}`} className="absolute inset-0 h-full w-full object-contain p-2 drop-shadow-md" />
        ) : (
          <div className="flex flex-col items-center gap-3 px-4 text-center">
            <p className="font-display text-lg italic text-ink-soft">Drop a photo here</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => camRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-sheet transition hover:-translate-y-0.5 hover:bg-stamp-deep active:translate-y-0">
                <Camera size={16} aria-hidden /> Take photo
              </button>
              <button type="button" onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full border border-ink/25 bg-sheet px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 hover:border-ink active:translate-y-0">
                <ImagePlus size={16} aria-hidden /> Upload
              </button>
            </div>
          </div>
        )}

        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-sheet/70" role="status">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-ink-soft">
              <LoaderCircle size={16} className="animate-spin" aria-hidden /> Processing
            </span>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 border-l-2 border-stamp pl-3 text-sm text-stamp-deep">{error}</p>
      )}

      {side && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label={`${label} filter`} className="flex rounded-full border border-rule bg-paper p-0.5">
            {FILTERS.map((f) => (
              <button key={f.value} type="button" role="radio" aria-checked={side.filter === f.value}
                onClick={() => onFilter(f.value)} disabled={busy}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  side.filter === f.value ? 'bg-ink text-sheet' : 'text-ink-soft hover:text-ink'
                }`}>
                {f.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-1">
            <IconButton label="Rotate left" onClick={() => onRotate(-1)} disabled={busy}><RotateCcw size={16} /></IconButton>
            <IconButton label="Rotate right" onClick={() => onRotate(1)} disabled={busy}><RotateCw size={16} /></IconButton>
            <IconButton label="Replace photo" onClick={() => fileRef.current?.click()} disabled={busy}><ImagePlus size={16} /></IconButton>
            <IconButton label={`Remove ${label.toLowerCase()}`} onClick={onClear} disabled={busy} danger><Trash2 size={16} /></IconButton>
          </div>
        </div>
      )}
    </section>
  )
}

function IconButton({ label, onClick, disabled, danger, children }: {
  label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode
}) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled}
      className={`grid size-8 place-items-center rounded-full border border-rule bg-sheet transition hover:-translate-y-0.5 disabled:opacity-40 ${
        danger ? 'hover:border-stamp hover:text-stamp' : 'hover:border-ink'
      }`}>
      {children}
    </button>
  )
}
