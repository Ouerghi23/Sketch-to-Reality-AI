import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  shortcut?: string
  active?: boolean
  children: ReactNode
}

export function IconButton({ label, shortcut, active, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={shortcut ? `${label} (${shortcut})` : label}
      className={`grid size-10 shrink-0 place-items-center rounded-xl transition
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400
        disabled:cursor-not-allowed disabled:opacity-35
        ${active
          ? 'bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/50'
          : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'}
        ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
