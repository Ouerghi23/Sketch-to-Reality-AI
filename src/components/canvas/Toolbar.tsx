import { useEffect, useRef, useState } from 'react'
import {
  Brush, Circle, Eraser, Minus, MousePointer2, Pencil, Redo2, Square, Trash2, Undo2,
} from 'lucide-react'
import { IconButton } from '../common/IconButton'
import { PALETTE, useCanvasStore } from '../../stores/canvasStore'
import type { Tool } from '../../types'

export const TOOLS: { id: Tool; label: string; key: string; Icon: typeof Pencil }[] = [
  { id: 'select', label: 'Select / move', key: 'V', Icon: MousePointer2 },
  { id: 'pencil', label: 'Pencil', key: 'P', Icon: Pencil },
  { id: 'brush', label: 'Brush', key: 'B', Icon: Brush },
  { id: 'eraser', label: 'Eraser', key: 'E', Icon: Eraser },
  { id: 'line', label: 'Line', key: 'L', Icon: Minus },
  { id: 'rect', label: 'Rectangle', key: 'R', Icon: Square },
  { id: 'circle', label: 'Circle', key: 'C', Icon: Circle },
]

export function Toolbar({ orientation = 'vertical' }: { orientation?: 'vertical' | 'horizontal' }) {
  const { tool, setTool, color, setColor, strokeWidth, setStrokeWidth } = useCanvasStore()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const popRef = useRef<HTMLDivElement>(null)
  const vertical = orientation === 'vertical'

  useEffect(() => {
    if (!paletteOpen) return
    const close = (e: PointerEvent) => {
      if (!popRef.current?.contains(e.target as Node)) setPaletteOpen(false)
    }
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [paletteOpen])

  const divider = <div className={vertical ? 'my-1 h-px w-8 bg-white/10' : 'mx-1 h-8 w-px bg-white/10'} />

  return (
    <div
      role="toolbar"
      aria-label="Drawing tools"
      aria-orientation={orientation}
      className={`flex items-center gap-1 rounded-2xl border border-white/10 bg-zinc-900/90 p-1.5 shadow-xl backdrop-blur
        ${vertical ? 'flex-col' : 'flex-row overflow-x-auto'}`}
    >
      {TOOLS.map(({ id, label, key, Icon }) => (
        <IconButton key={id} label={label} shortcut={key} active={tool === id} onClick={() => setTool(id)}>
          <Icon className="size-[18px]" />
        </IconButton>
      ))}

      {divider}

      {/* Color */}
      <div className="relative" ref={popRef}>
        <IconButton label="Color" active={paletteOpen} onClick={() => setPaletteOpen((o) => !o)}>
          <span className="size-5 rounded-full ring-2 ring-white/30" style={{ background: color }} />
        </IconButton>
        {paletteOpen && (
          <div
            className={`absolute z-30 w-56 rounded-2xl border border-white/10 bg-zinc-900 p-3 shadow-2xl
              ${vertical ? 'left-12 top-0' : 'bottom-12 left-0'}`}
          >
            <p className="mb-2 text-xs font-medium text-zinc-400">Color</p>
            <div className="grid grid-cols-5 gap-2">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setColor(c)}
                  className={`size-8 rounded-full ring-offset-2 ring-offset-zinc-900 transition hover:scale-110
                    ${color.toLowerCase() === c ? 'ring-2 ring-violet-400' : 'ring-1 ring-white/20'}`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <label className="mt-3 flex items-center justify-between gap-2 text-xs text-zinc-400">
              Custom
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-8 w-14 cursor-pointer rounded-md border border-white/10 bg-transparent"
              />
            </label>
            <label className="mt-3 block text-xs text-zinc-400">
              <span className="flex justify-between">
                Stroke width <span className="tabular-nums text-zinc-200">{strokeWidth}px</span>
              </span>
              <input
                type="range"
                min={1}
                max={40}
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="mt-2 w-full accent-violet-400"
              />
            </label>
          </div>
        )}
      </div>

      {vertical && <HistoryButtons divider={divider} />}
    </div>
  )
}

/** Undo / redo / clear — shown in the vertical toolbar, or in the top bar on phones. */
export function HistoryButtons({ divider }: { divider?: React.ReactNode }) {
  const { undo, redo, clear, past, future, elements } = useCanvasStore()
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    if (!confirmClear) return
    const t = setTimeout(() => setConfirmClear(false), 2500)
    return () => clearTimeout(t)
  }, [confirmClear])

  return (
    <>
      {divider}
      <IconButton label="Undo" shortcut="Ctrl+Z" onClick={undo} disabled={!past.length}>
        <Undo2 className="size-[18px]" />
      </IconButton>
      <IconButton label="Redo" shortcut="Ctrl+Shift+Z" onClick={redo} disabled={!future.length}>
        <Redo2 className="size-[18px]" />
      </IconButton>
      <IconButton
        label={confirmClear ? 'Click again to clear' : 'Clear canvas'}
        disabled={!elements.length}
        className={confirmClear ? '!bg-red-500/20 !text-red-300 ring-1 ring-red-400/50' : ''}
        onClick={() => {
          if (confirmClear) {
            clear()
            setConfirmClear(false)
          } else setConfirmClear(true)
        }}
      >
        <Trash2 className="size-[18px]" />
      </IconButton>
    </>
  )
}
