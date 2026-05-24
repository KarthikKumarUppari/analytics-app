import { Info, AlertTriangle, CheckCircle, AlertOctagon } from 'lucide-react'

const severityConfig = {
  info: {
    icon: Info,
    color: '#3b82f6',
    bg: 'bg-primary/10',
    border: 'border-primary/20',
    text: 'text-primary-light',
  },
  warning: {
    icon: AlertTriangle,
    color: '#f59e0b',
    bg: 'bg-accent-amber/10',
    border: 'border-accent-amber/20',
    text: 'text-accent-amber',
  },
  success: {
    icon: CheckCircle,
    color: '#10b981',
    bg: 'bg-accent-emerald/10',
    border: 'border-accent-emerald/20',
    text: 'text-accent-emerald',
  },
  danger: {
    icon: AlertOctagon,
    color: '#f43f5e',
    bg: 'bg-accent-rose/10',
    border: 'border-accent-rose/20',
    text: 'text-accent-rose',
  },
}

export default function InsightCard({ type, message, severity = 'info', metric, value }) {
  const config = severityConfig[severity] || severityConfig.info
  const IconComp = config.icon

  return (
    <div
      className={`animate-slideUp flex items-start gap-3 p-4 rounded-xl border ${config.bg} ${config.border} transition-all duration-200 hover:scale-[1.01]`}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
        style={{ backgroundColor: `${config.color}20` }}
      >
        <IconComp className="w-4 h-4" style={{ color: config.color }} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-300 leading-relaxed">{message}</p>
        {metric && (
          <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-2">
            <span className="font-medium">{metric}</span>
            {value !== undefined && (
              <span className={`font-semibold ${config.text}`}>
                {typeof value === 'number' && value > 1000
                  ? `$${(value / 1000000).toFixed(1)}M`
                  : `${value}%`}
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  )
}
