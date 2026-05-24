const variants = {
  success: {
    dot: 'bg-accent-emerald',
    bg: 'bg-accent-emerald/10',
    text: 'text-accent-emerald',
    border: 'border-accent-emerald/20',
  },
  warning: {
    dot: 'bg-accent-amber',
    bg: 'bg-accent-amber/10',
    text: 'text-accent-amber',
    border: 'border-accent-amber/20',
  },
  danger: {
    dot: 'bg-accent-rose',
    bg: 'bg-accent-rose/10',
    text: 'text-accent-rose',
    border: 'border-accent-rose/20',
  },
  info: {
    dot: 'bg-primary',
    bg: 'bg-primary/10',
    text: 'text-primary-light',
    border: 'border-primary/20',
  },
  neutral: {
    dot: 'bg-slate-400',
    bg: 'bg-slate-400/10',
    text: 'text-slate-400',
    border: 'border-slate-400/20',
  },
}

export default function Badge({ children, variant = 'neutral', className = '' }) {
  const v = variants[variant] || variants.neutral

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${v.bg} ${v.text} ${v.border} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${v.dot}`} />
      {children}
    </span>
  )
}
