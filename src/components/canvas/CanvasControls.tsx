import { useRef } from 'react'
import { Download, ImageUp, Maximize, ZoomIn, ZoomOut } from 'lucide-react'
import { IconButton } from '../common/IconButton'
import { HistoryButtons } from './Toolbar'
import { CANVAS_SIZES, useCanvasStore } from '../../stores/canvasStore'
import { canvasBridge } from '../../services/canvasBridge'
import { downloadDataUrl, readImageFile, ACCEPTED_MIME } from '../../utils/upload'
import { uid } from '../../utils/id'
import { useToast } from '../common/Toast'
import type { CanvasBackground } from '../../types'

const BACKGROUNDS: { id: CanvasBackground; label: string }[] = [
  { id: 'white', label: 'White' },
  { id: 'paper', label: 'Paper' },
  { id: 'grid', label: 'Grid' },
  { id: 'dark', label: 'Dark' },
]

export function useImageUpload() {
  const toast = useToast()
  return async (file: File) => {
    try {
      const img = await readImageFile(file)
      const { size, addElement, setTool } = useCanvasStore.getState()
      const k = Math.min(1, (size.width * 0.9) / img.width, (size.height * 0.9) / img.height)
      const w = img.width * k
      const h = img.height * k
      addElement({
        id: uid('img'),
        type: 'image',
        src: img.src,
        x: (size.width - w) / 2,
        y: (size.height - h) / 2,
        width: w,
        height: h,
        rotation: 0,
      })
      setTool('pencil')
      toast('Image added — draw over it or switch to Select to move it.')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Upload failed.', 'error')
    }
  }
}

export function CanvasControls({ compact = false }: { compact?: boolean }) {
  const { zoom, setZoom, fit, background, setBackground, size, setSize } = useCanvasStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const upload = useImageUpload()

  const select =
    'h-9 rounded-xl border border-white/10 bg-zinc-900 px-2.5 text-sm text-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-violet-400'

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPTED_MIME.join(',')}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) upload(f)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-zinc-200 hover:bg-zinc-800"
      >
        <ImageUp className="size-4" /> {compact ? 'Upload' : 'Upload sketch'}
      </button>

      {compact && (
        <div className="flex items-center rounded-xl border border-white/10 bg-zinc-900 [&_button]:!size-9">
          <HistoryButtons />
        </div>
      )}

      <div className="flex items-center rounded-xl border border-white/10 bg-zinc-900">
        {!compact && (<>
        <IconButton label="Zoom out" className="!size-9" onClick={() => setZoom(zoom / 1.25)}>
          <ZoomOut className="size-4" />
        </IconButton>
        <span className="w-12 text-center text-xs tabular-nums text-zinc-300">{Math.round(zoom * 100)}%</span>
        <IconButton label="Zoom in" className="!size-9" onClick={() => setZoom(zoom * 1.25)}>
          <ZoomIn className="size-4" />
        </IconButton>
        </>)}
        <IconButton label="Fit to screen" shortcut="0" className="!size-9" onClick={fit}>
          <Maximize className="size-4" />
        </IconButton>
      </div>

      {!compact && (
        <>
          <select aria-label="Background" className={select} value={background}
            onChange={(e) => setBackground(e.target.value as CanvasBackground)}>
            {BACKGROUNDS.map((b) => <option key={b.id} value={b.id}>{b.label} background</option>)}
          </select>
          <select aria-label="Canvas size" className={select} value={size.label}
            onChange={(e) => setSize(CANVAS_SIZES.find((s) => s.label === e.target.value)!)}>
            {CANVAS_SIZES.map((s) => <option key={s.label}>{s.label}</option>)}
          </select>
        </>
      )}

      <IconButton
        label="Download sketch as PNG"
        className="!size-9 border border-white/10 bg-zinc-900"
        onClick={() => {
          const url = canvasBridge.snapshot()
          if (url) downloadDataUrl(url, 'sketch.png')
        }}
      >
        <Download className="size-4" />
      </IconButton>
    </div>
  )
}

export { BACKGROUNDS }
