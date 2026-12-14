export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#60a5fa" />
            <stop offset="1" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#lg)" />
        <path d="M9 21c3-7 6-10 8-10s1 5 3 5 3-3 3-3" fill="none" stroke="#0b0d14" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M16 24l4-2.3 4 2.3-4 2.3z" fill="#0b0d14" opacity=".85" />
      </svg>
      <span>
        Sketch<span className="text-violet-300">-to-</span>Reality
      </span>
    </span>
  )
}
