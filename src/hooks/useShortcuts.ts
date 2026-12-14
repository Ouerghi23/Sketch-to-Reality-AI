import { useEffect } from 'react'
import { useCanvasStore } from '../stores/canvasStore'
import { TOOLS } from '../components/canvas/Toolbar'

export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return
      const s = useCanvasStore.getState()
      const mod = e.ctrlKey || e.metaKey

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) s.redo()
        else s.undo()
        return
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        s.redo()
        return
      }
      if (mod) return

      if ((e.key === 'Delete' || e.key === 'Backspace') && s.selectedId) {
        e.preventDefault()
        s.deleteSelected()
        return
      }
      if (e.key === 'Escape') { s.select(null); return }
      if (e.key === '0') { s.fit(); return }
      if (e.key === '+' || e.key === '=') { s.setZoom(s.zoom * 1.25); return }
      if (e.key === '-') { s.setZoom(s.zoom / 1.25); return }
      if (e.key === '[') { s.setStrokeWidth(Math.max(1, s.strokeWidth - 1)); return }
      if (e.key === ']') { s.setStrokeWidth(Math.min(40, s.strokeWidth + 1)); return }

      const tool = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase())
      if (tool) s.setTool(tool.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
