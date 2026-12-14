import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookmarkPlus, LayoutGrid, MessageSquare, PanelRightClose, PanelRightOpen, PenLine } from 'lucide-react'
import { DrawingCanvas } from '../components/canvas/DrawingCanvas'
import { Toolbar } from '../components/canvas/Toolbar'
import { CanvasControls, useImageUpload } from '../components/canvas/CanvasControls'
import { ChatPanel } from '../components/chatbot/ChatPanel'
import { Logo } from '../components/common/Logo'
import { useToast } from '../components/common/Toast'
import { useShortcuts } from '../hooks/useShortcuts'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useCanvasStore } from '../stores/canvasStore'
import { useProjectStore } from '../stores/projectStore'
import { canvasBridge } from '../services/canvasBridge'

export default function Studio() {
  useShortcuts()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isMobile = !useMediaQuery('(min-width: 768px)')
  const [chatOpen, setChatOpen] = useState(true) // tablet drawer
  const [mobileTab, setMobileTab] = useState<'draw' | 'chat'>('draw')
  const [dragOver, setDragOver] = useState(false)
  const { title, setTitle, saveVersion, versions } = useProjectStore()
  const empty = useCanvasStore((s) => s.elements.length === 0)
  const upload = useImageUpload()
  const toast = useToast()

  const onSaveVersion = () => {
    const url = canvasBridge.snapshot()
    if (!url) return
    saveVersion(url)
    toast(`Saved as Sketch v${versions.length + 1}`)
  }

  const showChat = isDesktop || (!isMobile && chatOpen) || (isMobile && mobileTab === 'chat')

  return (
    <div className="flex h-dvh flex-col bg-[#0b0d14] text-zinc-100">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-3 md:px-4">
        <Link to="/" aria-label="Home" className="shrink-0"><Logo className="text-sm [&>span:last-child]:hidden sm:[&>span:last-child]:inline" /></Link>
        <span className="hidden text-zinc-600 sm:inline">/</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Project title"
          className="min-w-0 flex-1 truncate rounded-lg bg-transparent px-2 py-1 text-sm font-medium text-zinc-200 outline-none hover:bg-white/5 focus:bg-white/5 sm:max-w-xs"
        />
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" onClick={onSaveVersion} disabled={empty}
            className="flex h-9 items-center gap-2 rounded-xl px-3 text-sm text-zinc-300 hover:bg-white/5 disabled:opacity-40">
            <BookmarkPlus className="size-4" /><span className="hidden sm:inline">Save version</span>
          </button>
          <Link to="/results"
            className="flex h-9 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-zinc-200 hover:bg-white/5">
            <LayoutGrid className="size-4" /><span className="hidden sm:inline">Results</span>
          </Link>
          {!isDesktop && !isMobile && (
            <button type="button" onClick={() => setChatOpen((o) => !o)} aria-label={chatOpen ? 'Hide assistant' : 'Show assistant'}
              className="grid size-9 place-items-center rounded-xl text-zinc-300 hover:bg-white/5">
              {chatOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
            </button>
          )}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Canvas workspace — always mounted so snapshots keep working */}
        <main
          className="relative flex min-w-0 flex-1 flex-col"
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            const f = e.dataTransfer.files?.[0]
            if (f) upload(f)
          }}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 px-3 pt-3 md:pl-20">
            <CanvasControls compact={isMobile} />
          </div>

          <div className="relative min-h-0 flex-1 bg-[radial-gradient(circle_at_50%_40%,#1a1d2b_0%,#0b0d14_70%)]">
            <DrawingCanvas />

            {empty && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <div className="flex flex-col items-center gap-2 text-center text-zinc-400">
                  <PenLine className="size-7 text-zinc-400" />
                  <p className="text-sm font-medium text-zinc-500">Draw your idea here</p>
                  <p className="text-xs text-zinc-400">or drop a PNG, JPG or WebP</p>
                </div>
              </div>
            )}
            {dragOver && (
              <div className="pointer-events-none absolute inset-3 grid place-items-center rounded-3xl border-2 border-dashed border-violet-400 bg-violet-500/10 text-sm font-medium text-violet-200">
                Drop to add your sketch
              </div>
            )}

            {/* Toolbar */}
            {isMobile ? (
              <div className="absolute inset-x-2 bottom-2 flex justify-center">
                <Toolbar orientation="horizontal" />
              </div>
            ) : (
              <div className="absolute left-3 top-1/2 -translate-y-1/2 md:-mt-6">
                <Toolbar orientation="vertical" />
              </div>
            )}
          </div>
        </main>

        {/* Assistant */}
        {showChat && (
          <aside
            className={
              isDesktop
                ? 'w-[380px] shrink-0 border-l border-white/10 bg-[#0e1018]'
                : isMobile
                  ? 'absolute inset-0 z-20 bg-[#0e1018]'
                  : 'w-[340px] shrink-0 border-l border-white/10 bg-[#0e1018]'
            }
          >
            <ChatPanel />
          </aside>
        )}
      </div>

      {/* Mobile tabs */}
      {isMobile && (
        <nav className="grid shrink-0 grid-cols-2 border-t border-white/10 bg-[#0e1018] pb-[env(safe-area-inset-bottom)]" aria-label="Studio sections">
          {([['draw', 'Draw', PenLine], ['chat', 'Assistant', MessageSquare]] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" onClick={() => setMobileTab(id)} aria-current={mobileTab === id}
              className={`flex h-14 flex-col items-center justify-center gap-0.5 text-xs
                ${mobileTab === id ? 'text-violet-300' : 'text-zinc-500'}`}>
              <Icon className="size-5" />{label}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
