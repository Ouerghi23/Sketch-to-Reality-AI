import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, Bot, Check, Loader2, Paperclip, Sparkles, Wand2, X } from 'lucide-react'
import { useProjectStore } from '../../stores/projectStore'
import { useCanvasStore } from '../../stores/canvasStore'
import { aiService, buildEnhancedPrompt, STYLES } from '../../services/aiService'
import { canvasBridge } from '../../services/canvasBridge'
import type { ChatMessage, Generation, GenerationStatus } from '../../types'

const SUGGESTIONS = [
  'Make my drawing realistic',
  'Turn it into a modern product photo',
  'Make it look futuristic with blue metal',
  'Render it as a cozy wooden object',
]

function RichText({ text }: { text: string }) {
  // minimal **bold** support
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? <strong key={i} className="font-semibold text-white">{p.slice(2, -2)}</strong> : p,
      )}
    </>
  )
}

export function ChatPanel() {
  const { messages, addMessage, generations, upsertGeneration, pendingPrompt, setPendingPrompt } = useProjectStore()
  const hasSketch = useCanvasStore((s) => s.elements.length > 0)
  const [input, setInput] = useState('')
  const [attach, setAttach] = useState(true)
  const [style, setStyle] = useState('photorealistic')
  const [thinking, setThinking] = useState(false)
  const [current, setCurrent] = useState<Generation | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, thinking])

  const busy = current !== null && !['succeeded', 'failed', 'canceled'].includes(current.status)

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || thinking) return
    // The assistant always sees the current sketch; "attach" controls whether
    // a thumbnail is pinned to this message in the conversation history.
    const sketch = hasSketch ? canvasBridge.snapshot() : null
    addMessage({ role: 'user', content, attachment: attach && sketch ? sketch : undefined })
    setInput('')
    setThinking(true)
    try {
      const all = useProjectStore.getState().messages
      const reply = await aiService.chat(all, sketch)
      addMessage({ role: 'assistant', content: reply.content })
      if (reply.enhancedPrompt) setPendingPrompt(buildEnhancedPrompt(content, style))
    } catch {
      addMessage({ role: 'assistant', content: 'Sorry — I could not reach the assistant. Please try again.' })
    } finally {
      setThinking(false)
    }
  }

  const generate = async () => {
    const sketch = canvasBridge.snapshot()
    if (!hasSketch || !sketch) return
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? ''
    const prompt = pendingPrompt ?? buildEnhancedPrompt(lastUser, style)
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const g = await aiService.generateImage(
      { prompt, sketch, style, preserveStructure: true },
      (u) => {
        setCurrent(u)
        upsertGeneration(u)
      },
      ctrl.signal,
    )
    if (g.status === 'succeeded') {
      addMessage({ role: 'assistant', content: 'Your result is ready. Open **Results** to compare it with your sketch.' })
    }
  }

  return (
    <section aria-label="AI assistant" className="flex h-full min-h-0 flex-col">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-500">
            <Bot className="size-4 text-white" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">AI Assistant</h2>
            <p className="text-[11px] text-zinc-500">Understands your sketch</p>
          </div>
        </div>
        {aiService.mode === 'mock' && (
          <span
            title="AI providers are connected in Phase 3. Replies and results are simulated."
            className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-200"
          >
            Demo mode
          </span>
        )}
      </header>

      {/* Conversation */}
      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.map((m) => <Bubble key={m.id} m={m} />)}
        {thinking && (
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <Loader2 className="size-4 animate-spin" /> Looking at your sketch…
          </div>
        )}
        {pendingPrompt && !busy && (
          <div className="rounded-2xl border border-violet-400/25 bg-violet-500/10 p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-medium text-violet-200">
                <Sparkles className="size-3.5" /> Enhanced prompt
              </span>
              <button type="button" onClick={() => setPendingPrompt(null)} aria-label="Dismiss prompt"
                className="rounded p-0.5 text-zinc-400 hover:text-zinc-100"><X className="size-3.5" /></button>
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">{pendingPrompt}</p>
          </div>
        )}
        {current && <StatusCard g={current} onCancel={() => abortRef.current?.abort()} />}
      </div>

      {/* Composer */}
      <div className="space-y-2.5 border-t border-white/10 p-3">
        {messages.length <= 2 && (
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} disabled={thinking}
                className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-zinc-300 hover:border-violet-400/40 hover:text-white">
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => { e.preventDefault(); send(input) }}
          className="rounded-2xl border border-white/10 bg-zinc-900 focus-within:border-violet-400/50"
        >
          <textarea
            ref={taRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) }
            }}
            rows={2}
            placeholder="Describe your idea…"
            aria-label="Message the AI assistant"
            className="block w-full resize-none bg-transparent px-3 pt-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <button
              type="button"
              onClick={() => setAttach((a) => !a)}
              aria-pressed={attach}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition
                ${attach ? 'text-violet-200' : 'text-zinc-500 hover:text-zinc-300'}`}
              title="Attach the current sketch to your message"
            >
              <Paperclip className="size-3.5" />
              {attach ? 'Sketch attached' : 'Attach sketch'}
              {attach && <Check className="size-3" />}
            </button>
            <button type="submit" disabled={!input.trim() || thinking} aria-label="Send message"
              className="grid size-8 place-items-center rounded-lg bg-zinc-100 text-zinc-900 transition hover:bg-white disabled:opacity-30">
              <ArrowUp className="size-4" />
            </button>
          </div>
        </form>

        <div className="flex items-center gap-2">
          <select aria-label="Style" value={style} onChange={(e) => setStyle(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-zinc-900 px-2.5 text-sm capitalize text-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
            {STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button
            type="button"
            onClick={generate}
            disabled={!hasSketch || busy}
            title={hasSketch ? 'Generate a realistic image from your sketch' : 'Draw something first'}
            className="flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-4 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:opacity-40 disabled:shadow-none"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
            Generate
          </button>
        </div>
        {generations.length > 0 && (
          <Link to="/results" className="block text-center text-xs text-violet-300 hover:text-violet-200">
            View results ({generations.filter((g) => g.status === 'succeeded').length})
          </Link>
        )}
      </div>
    </section>
  )
}

function Bubble({ m }: { m: ChatMessage }) {
  const mine = m.role === 'user'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed
          ${mine ? 'rounded-br-md bg-violet-500/90 text-white' : 'rounded-bl-md bg-white/[0.05] text-zinc-200'}`}
      >
        {m.attachment && (
          <img src={m.attachment} alt="Attached sketch" className="mb-2 max-h-28 rounded-lg border border-white/20 bg-white" />
        )}
        <RichText text={m.content} />
      </div>
    </div>
  )
}

const STEPS: GenerationStatus[] = ['queued', 'analyzing', 'generating', 'processing', 'succeeded']
const STEP_LABEL: Record<string, string> = {
  queued: 'Queued', analyzing: 'Analyzing', generating: 'Generating', processing: 'Saving', succeeded: 'Done',
}

function StatusCard({ g, onCancel }: { g: Generation; onCancel: () => void }) {
  const idx = STEPS.indexOf(g.status)
  const done = g.status === 'succeeded'
  const ended = ['succeeded', 'failed', 'canceled'].includes(g.status)
  return (
    <div role="status" className="rounded-2xl border border-white/10 bg-zinc-900/80 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-200">
          {done ? 'Image ready' : g.status === 'canceled' ? 'Canceled' : g.status === 'failed' ? 'Failed' : 'Creating image'}
        </span>
        {!ended && (
          <button type="button" onClick={onCancel} className="text-xs text-zinc-400 hover:text-zinc-100">Cancel</button>
        )}
      </div>
      <div className="mb-2 flex gap-1">
        {STEPS.map((s, i) => (
          <div key={s} className="flex-1">
            <div className={`h-1 rounded-full ${i <= idx ? 'bg-gradient-to-r from-blue-400 to-violet-400' : 'bg-white/10'}
              ${i === idx && !ended ? 'animate-pulse' : ''}`} />
            <span className="mt-1 block text-[10px] text-zinc-500">{STEP_LABEL[s]}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-zinc-400">{g.message}</p>
      {done && g.outputUrl && (
        <Link to="/results" className="mt-2 block">
          <img src={g.outputUrl} alt="Generated result" className="max-h-40 w-full rounded-lg bg-white object-contain" />
        </Link>
      )}
    </div>
  )
}
