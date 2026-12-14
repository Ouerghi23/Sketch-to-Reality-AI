import { create } from 'zustand'
import { uid } from '../../utils/id'

type Kind = 'info' | 'error'
interface ToastItem { id: string; text: string; kind: Kind }

const useToasts = create<{ items: ToastItem[]; push: (t: string, k: Kind) => void }>((set) => ({
  items: [],
  push: (text, kind) => {
    const id = uid('t')
    set((s) => ({ items: [...s.items, { id, text, kind }] }))
    setTimeout(() => set((s) => ({ items: s.items.filter((i) => i.id !== id) })), 3500)
  },
}))

export const useToast = () => {
  const push = useToasts((s) => s.push)
  return (text: string, kind: Kind = 'info') => push(text, kind)
}

export function Toaster() {
  const items = useToasts((s) => s.items)
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={`pointer-events-auto max-w-md rounded-xl border px-4 py-2.5 text-sm shadow-2xl backdrop-blur
            ${t.kind === 'error'
              ? 'border-red-400/30 bg-red-950/90 text-red-100'
              : 'border-white/10 bg-zinc-900/95 text-zinc-100'}`}
        >
          {t.text}
        </div>
      ))}
    </div>
  )
}
