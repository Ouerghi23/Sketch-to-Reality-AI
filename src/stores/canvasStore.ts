import { create } from 'zustand'
import type { CanvasBackground, CanvasElement, CanvasSize, Tool } from '../types'

export const CANVAS_SIZES: CanvasSize[] = [
  { label: 'Square 1024 × 1024', width: 1024, height: 1024 },
  { label: 'Landscape 1536 × 1024', width: 1536, height: 1024 },
  { label: 'Portrait 1024 × 1536', width: 1024, height: 1536 },
]

export const PALETTE = [
  '#111827', '#ffffff', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
]

const HISTORY_LIMIT = 100

interface CanvasState {
  tool: Tool
  color: string
  strokeWidth: number
  background: CanvasBackground
  size: CanvasSize
  zoom: number
  pan: { x: number; y: number }
  elements: CanvasElement[]
  past: CanvasElement[][]
  future: CanvasElement[][]
  selectedId: string | null

  setTool: (t: Tool) => void
  setColor: (c: string) => void
  setStrokeWidth: (w: number) => void
  setBackground: (b: CanvasBackground) => void
  setSize: (s: CanvasSize) => void
  setZoom: (z: number) => void
  setPan: (p: { x: number; y: number }) => void
  /** reset zoom and pan so the whole page is visible */
  fit: () => void
  select: (id: string | null) => void

  /** push an element and record history */
  addElement: (el: CanvasElement) => void
  /** live-update an element without recording history (during a drag/draw) */
  patchElementLive: (id: string, patch: Partial<CanvasElement>) => void
  /** update an element and record history */
  updateElement: (id: string, patch: Partial<CanvasElement>) => void
  /** snapshot current elements into history before a live edit begins */
  beginEdit: () => void
  deleteSelected: () => void
  undo: () => void
  redo: () => void
  clear: () => void
}

const clampZoom = (z: number) => Math.min(8, Math.max(0.1, z))

export const useCanvasStore = create<CanvasState>((set, get) => {
  const record = (next: CanvasElement[]) =>
    set((s) => ({
      past: [...s.past, s.elements].slice(-HISTORY_LIMIT),
      future: [],
      elements: next,
    }))

  return {
    tool: 'pencil',
    color: '#111827',
    strokeWidth: 4,
    background: 'white',
    size: CANVAS_SIZES[0],
    zoom: 1,
    pan: { x: 0, y: 0 },
    elements: [],
    past: [],
    future: [],
    selectedId: null,

    setTool: (tool) => set({ tool, selectedId: tool === 'select' ? get().selectedId : null }),
    setColor: (color) => {
      set({ color })
      const { selectedId, elements } = get()
      const el = elements.find((e) => e.id === selectedId)
      if (el && el.type !== 'image') get().updateElement(el.id, { color })
    },
    setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
    setBackground: (background) => set({ background }),
    setSize: (size) => set({ size, zoom: 1, pan: { x: 0, y: 0 } }),
    setZoom: (z) => set({ zoom: clampZoom(z) }),
    setPan: (pan) => set({ pan }),
    fit: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),
    select: (selectedId) => set({ selectedId }),

    addElement: (el) => record([...get().elements, el]),

    patchElementLive: (id, patch) =>
      set((s) => ({
        elements: s.elements.map((e) => (e.id === id ? ({ ...e, ...patch } as CanvasElement) : e)),
      })),

    updateElement: (id, patch) =>
      record(get().elements.map((e) => (e.id === id ? ({ ...e, ...patch } as CanvasElement) : e))),

    beginEdit: () =>
      set((s) => ({ past: [...s.past, s.elements].slice(-HISTORY_LIMIT), future: [] })),

    deleteSelected: () => {
      const { selectedId, elements } = get()
      if (!selectedId) return
      record(elements.filter((e) => e.id !== selectedId))
      set({ selectedId: null })
    },

    undo: () =>
      set((s) => {
        if (!s.past.length) return s
        const prev = s.past[s.past.length - 1]
        return {
          past: s.past.slice(0, -1),
          future: [s.elements, ...s.future],
          elements: prev,
          selectedId: null,
        }
      }),

    redo: () =>
      set((s) => {
        if (!s.future.length) return s
        const [next, ...rest] = s.future
        return { past: [...s.past, s.elements], future: rest, elements: next, selectedId: null }
      }),

    clear: () => {
      if (!get().elements.length) return
      record([])
      set({ selectedId: null })
    },
  }
})
