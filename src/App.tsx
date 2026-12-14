import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import { Toaster } from './components/common/Toast'

// Studio pulls in Konva — load it only when needed so the landing page stays fast.
const Studio = lazy(() => import('./pages/Studio'))
const Results = lazy(() => import('./pages/Results'))

export default function App() {
  return (
    // HashRouter works on any static host without rewrite rules; switch to
    // BrowserRouter once Vercel rewrites are configured.
    <HashRouter>
      <Suspense fallback={<div className="grid h-dvh place-items-center bg-[#0b0d14] text-sm text-zinc-500">Loading studio…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/results" element={<Results />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toaster />
    </HashRouter>
  )
}
