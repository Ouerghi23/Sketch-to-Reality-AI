import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Box, Download, History, Image as ImageIcon, PenLine } from 'lucide-react'
import { Logo } from '../components/common/Logo'
import { useProjectStore } from '../stores/projectStore'
import { canvasBridge } from '../services/canvasBridge'
import { downloadDataUrl } from '../utils/upload'

type Tab = 'sketch' | 'image' | '3d' | 'versions'
const TABS: { id: Tab; label: string; Icon: typeof PenLine }[] = [
  { id: 'sketch', label: 'Original sketch', Icon: PenLine },
  { id: 'image', label: 'Generated image', Icon: ImageIcon },
  { id: '3d', label: '3D model', Icon: Box },
  { id: 'versions', label: 'Versions', Icon: History },
]

export default function Results() {
  const [tab, setTab] = useState<Tab>('image')
  const { title, generations, versions } = useProjectStore()
  const latest = generations.find((g) => g.status === 'succeeded')
  const sketch = latest?.sketch ?? versions[0]?.dataUrl ?? canvasBridge.snapshot()

  return (
    <div className="min-h-dvh bg-[#0b0d14] text-zinc-100">
      <header className="flex h-14 items-center gap-3 border-b border-white/10 px-4">
        <Link to="/studio" className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm text-zinc-300 hover:bg-white/5">
          <ArrowLeft className="size-4" /> Studio
        </Link>
        <span className="text-zinc-600">/</span>
        <h1 className="truncate text-sm font-medium">{title}</h1>
        <Link to="/" className="ml-auto"><Logo className="text-sm" /></Link>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6">
        <div role="tablist" aria-label="Result views" className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-zinc-900/60 p-1">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm transition
                ${tab === id ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="rounded-3xl border border-white/10 bg-zinc-900/40 p-4 md:p-6">
          {tab === 'sketch' && (
            sketch ? <Preview src={sketch} name="sketch.png" /> :
              <Empty title="No sketch yet" text="Draw something in the studio first." />
          )}

          {tab === 'image' && (
            latest?.outputUrl ? (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <figure>
                    <figcaption className="mb-2 text-xs text-zinc-500">Sketch</figcaption>
                    <img src={latest.sketch} alt="Original sketch" className="aspect-square w-full rounded-2xl bg-white object-contain" />
                  </figure>
                  <figure>
                    <figcaption className="mb-2 flex items-center gap-2 text-xs text-zinc-500">
                      Result <span className="rounded-full bg-amber-400/10 px-2 text-[10px] text-amber-200">Demo placeholder</span>
                    </figcaption>
                    <img src={latest.outputUrl} alt="Generated result" className="aspect-square w-full rounded-2xl bg-white object-contain" />
                  </figure>
                </div>
                <p className="rounded-xl bg-white/[0.03] p-3 text-xs leading-relaxed text-zinc-400">
                  <span className="font-medium text-zinc-300">Prompt sent: </span>{latest.prompt}
                </p>
                <DownloadBtn src={latest.outputUrl} name="generated.png" />
              </div>
            ) : (
              <Empty title="No generated image yet" text="Describe your idea to the assistant and press Generate." />
            )
          )}

          {tab === '3d' && (
            <Empty
              title="3D models arrive in Phase 4"
              text="Once a generated image is approved, it will be converted to a GLB model you can orbit, zoom, inspect in wireframe and download."
              icon={<Box className="size-8 text-violet-300" />}
            />
          )}

          {tab === 'versions' && (
            versions.length || generations.length ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {versions.map((v) => (
                  <li key={v.id} className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
                    <img src={v.dataUrl} alt={v.label} className="aspect-square w-full bg-white object-contain" />
                    <div className="flex items-center justify-between p-2.5">
                      <div>
                        <p className="text-xs font-medium">{v.label}</p>
                        <p className="text-[11px] text-zinc-500">{new Date(v.createdAt).toLocaleTimeString()}</p>
                      </div>
                      <button type="button" aria-label={`Download ${v.label}`} onClick={() => downloadDataUrl(v.dataUrl, `${v.label}.png`)}
                        className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white">
                        <Download className="size-4" />
                      </button>
                    </div>
                  </li>
                ))}
                {generations.filter((g) => g.outputUrl).map((g) => (
                  <li key={g.id} className="overflow-hidden rounded-2xl border border-violet-400/20 bg-zinc-900">
                    <img src={g.outputUrl} alt="Generation" className="aspect-square w-full bg-white object-contain" />
                    <div className="p-2.5">
                      <p className="text-xs font-medium">Generation</p>
                      <p className="text-[11px] text-zinc-500">{new Date(g.createdAt).toLocaleTimeString()} · {g.status}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No versions saved" text="Use “Save version” in the studio to keep snapshots of your sketch." />
            )
          )}
        </div>
      </div>
    </div>
  )
}

function Preview({ src, name }: { src: string; name: string }) {
  return (
    <div className="space-y-4">
      <img src={src} alt="Sketch" className="mx-auto max-h-[60vh] rounded-2xl bg-white object-contain" />
      <DownloadBtn src={src} name={name} />
    </div>
  )
}

function DownloadBtn({ src, name }: { src: string; name: string }) {
  return (
    <button type="button" onClick={() => downloadDataUrl(src, name)}
      className="flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-zinc-200 hover:bg-white/5">
      <Download className="size-4" /> Download PNG
    </button>
  )
}

function Empty({ title, text, icon }: { title: string; text: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      {icon ?? <ImageIcon className="size-8 text-zinc-600" />}
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-zinc-400">{text}</p>
      <Link to="/studio" className="mt-2 rounded-xl bg-white/10 px-4 py-2 text-sm hover:bg-white/15">Open studio</Link>
    </div>
  )
}
