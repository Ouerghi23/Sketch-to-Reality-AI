import { create } from 'zustand'
import type { ChatMessage, Generation, SketchVersion } from '../types'
import { uid } from '../utils/id'

const welcome: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'What would you like to create? Sketch your idea on the canvas, then describe it here — the object, the material and the style.',
  createdAt: Date.now(),
}

interface ProjectState {
  title: string
  messages: ChatMessage[]
  generations: Generation[]
  versions: SketchVersion[]
  pendingPrompt: string | null
  setTitle: (t: string) => void
  addMessage: (m: Omit<ChatMessage, 'id' | 'createdAt'>) => ChatMessage
  setPendingPrompt: (p: string | null) => void
  upsertGeneration: (g: Generation) => void
  saveVersion: (dataUrl: string, label?: string) => void
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  title: 'Untitled creation',
  messages: [welcome],
  generations: [],
  versions: [],
  pendingPrompt: null,
  setTitle: (title) => set({ title }),
  addMessage: (m) => {
    const msg = { ...m, id: uid('msg'), createdAt: Date.now() }
    set((s) => ({ messages: [...s.messages, msg] }))
    return msg
  },
  setPendingPrompt: (pendingPrompt) => set({ pendingPrompt }),
  upsertGeneration: (g) =>
    set((s) => {
      const exists = s.generations.some((x) => x.id === g.id)
      return {
        generations: exists ? s.generations.map((x) => (x.id === g.id ? g : x)) : [g, ...s.generations],
      }
    }),
  saveVersion: (dataUrl, label) =>
    set((s) => ({
      versions: [
        { id: uid('ver'), dataUrl, createdAt: Date.now(), label: label ?? `Sketch v${get().versions.length + 1}` },
        ...s.versions,
      ],
    })),
}))
