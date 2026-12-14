import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Box, Download, Layers, MessageSquare, PenLine, ShieldCheck, Sparkles, Smartphone, Wand2,
} from 'lucide-react'
import { Logo } from '../components/common/Logo'

/* Illustrations are hand-made SVGs that show the idea — not AI output. */
function ChairSketch() {
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden>
      <rect width="300" height="300" fill="#fbfaf7" />
      <g fill="none" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M95 70c5-14 105-14 110 0l-8 95H103z" />
        <path d="M80 165h140l-6 24H86z" />
        <path d="M92 189l-8 75M208 189l8 75M120 189l-3 55M180 189l3 55" />
        <path d="M112 90c20-6 56-6 76 0" opacity=".5" />
      </g>
    </svg>
  )
}
function ChairRender() {
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="bg" cx=".5" cy=".35" r=".8"><stop offset="0" stopColor="#3b4260" /><stop offset="1" stopColor="#12141d" /></radialGradient>
        <linearGradient id="metal" x1="0" x2="1"><stop offset="0" stopColor="#1e3a8a" /><stop offset=".45" stopColor="#60a5fa" /><stop offset=".55" stopColor="#bfdbfe" /><stop offset="1" stopColor="#1e40af" /></linearGradient>
        <linearGradient id="seat" y1="0" y2="1"><stop offset="0" stopColor="#93c5fd" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#bg)" />
      <ellipse cx="150" cy="268" rx="95" ry="10" fill="#000" opacity=".45" />
      <path d="M95 70c5-14 105-14 110 0l-8 95H103z" fill="url(#metal)" />
      <path d="M112 84c22-7 54-7 76 0" stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" />
      <path d="M80 165h140l-6 24H86z" fill="url(#seat)" />
      <g stroke="url(#metal)" strokeWidth="7" strokeLinecap="round">
        <path d="M92 189l-8 75M208 189l8 75M120 189l-3 55M180 189l3 55" />
      </g>
    </svg>
  )
}

function BeforeAfter() {
  const [v, setV] = useState(50)
  return (
    <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-violet-900/30">
      <div className="absolute inset-0"><ChairRender /></div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}><ChairSketch /></div>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/90 shadow" style={{ left: `${v}%` }}>
        <span className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs font-bold text-zinc-900 shadow-lg">⇆</span>
      </div>
      <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">Your sketch</span>
      <span className="absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">“futuristic, blue metal”</span>
      <input type="range" min={0} max={100} value={v} onChange={(e) => setV(Number(e.target.value))}
        aria-label="Compare sketch and result" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  )
}

const STEPS = [
  { Icon: PenLine, title: 'Create a sketch', text: 'Draw in the studio or upload a photo of a drawing.' },
  { Icon: MessageSquare, title: 'Describe your idea', text: 'Tell the assistant about materials, colours and style.' },
  { Icon: Sparkles, title: 'AI reads your sketch', text: 'It recognizes the object and writes a precise brief that keeps its structure.' },
  { Icon: Wand2, title: 'Get a realistic image', text: 'Your drawing becomes a photoreal render — refine it by chatting.' },
  { Icon: Box, title: 'Explore it in 3D', text: 'Turn the image into a 3D model you can rotate and download as GLB.' },
]

const FEATURES = [
  { Icon: Layers, title: 'Your drawing matters', text: 'Every result is linked to your original sketch, so the silhouette and proportions carry through.' },
  { Icon: MessageSquare, title: 'A useful assistant', text: 'It asks when something is unclear and edits previous results instead of starting over.' },
  { Icon: Box, title: 'Real 3D assets', text: 'Inspect models with orbit, zoom and wireframe — then download a GLB for your own tools.' },
  { Icon: Smartphone, title: 'Draw anywhere', text: 'Touch and stylus drawing with pinch-zoom on tablets and phones.' },
  { Icon: Download, title: 'Export everything', text: 'Download sketches and images as PNG, and models as GLB.' },
  { Icon: ShieldCheck, title: 'Private by default', text: 'Your projects are visible only to you unless you choose to share them.' },
]

export default function Landing() {
  return (
    <div className="min-h-dvh bg-[#0b0d14] text-zinc-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,.18),transparent_60%)]" />

      <nav className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-6 text-sm text-zinc-400">
          <a href="#how" className="hidden hover:text-white sm:inline">How it works</a>
          <a href="#features" className="hidden hover:text-white sm:inline">Features</a>
          <Link to="/studio" className="rounded-xl bg-white px-4 py-2 font-medium text-zinc-900 hover:bg-zinc-200">Start creating</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-20 md:grid-cols-2 md:pt-20">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs text-violet-200">
            <Sparkles className="size-3.5" /> Draw it. Describe it. Create it. Explore it in 3D.
          </p>
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            Turn your imagination into{' '}
            <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">reality.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-zinc-400">
            Sketch an idea, tell the AI what you see in your head, and get a realistic image — then an interactive 3D model.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/studio" className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-3 font-semibold shadow-lg shadow-violet-500/25 hover:brightness-110">
              Start creating <ArrowRight className="size-4" />
            </Link>
            <a href="#how" className="rounded-xl border border-white/15 px-5 py-3 font-medium text-zinc-200 hover:bg-white/5">How it works</a>
          </div>
        </div>
        <div>
          <BeforeAfter />
          <p className="mt-3 text-center text-xs text-zinc-500">Drag to compare · illustration</p>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map(({ Icon, title, text }, i) => (
            <li key={title} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-violet-500/15 text-violet-300"><Icon className="size-5" /></span>
                <span className="text-xs tabular-nums text-zinc-600">0{i + 1}</span>
              </div>
              <h3 className="font-medium">{title}</h3>
              <p className="mt-1.5 text-sm text-zinc-400">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Examples */}
      <section className="relative mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">From line to object</h2>
        <p className="mt-2 text-zinc-400">One sketch, three stages.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { label: 'Sketch', node: <ChairSketch /> },
            { label: '2D image', node: <ChairRender /> },
            {
              label: '3D model',
              node: (
                <div className="relative h-full w-full [perspective:800px]">
                  <div className="h-full w-full animate-[spin3d_8s_linear_infinite] [transform-style:preserve-3d]"><ChairRender /></div>
                  <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-2 py-0.5 text-[11px]">GLB</span>
                </div>
              ),
            },
          ].map((c) => (
            <figure key={c.label} className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-900">
              <div className="aspect-square">{c.node}</div>
              <figcaption className="px-4 py-3 text-sm text-zinc-300">{c.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">Built for creating, not prompting</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
              <Icon className="size-5 text-violet-300" />
              <h3 className="mt-4 font-medium">{title}</h3>
              <p className="mt-1.5 text-sm text-zinc-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative mx-auto max-w-6xl px-4 pb-24">
        <div className="rounded-3xl border border-violet-400/20 bg-gradient-to-br from-blue-500/15 to-violet-500/15 p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Your next idea starts as a doodle.</h2>
          <Link to="/studio" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-zinc-900 hover:bg-zinc-200">
            Start creating <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="relative border-t border-white/10 py-8 text-center text-xs text-zinc-500">
        Sketch-to-Reality AI · MVP preview
      </footer>
    </div>
  )
}
