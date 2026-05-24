import { TrendingUp, TrendingDown } from 'lucide-react'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'

export default function KPICard({
  title,
  value,
  change,
  changeType = 'increase',
  icon: Icon,
  color = '#3b82f6',
  sparklineData = [],
  loading = false,
}) {
  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="skeleton w-10 h-10 rounded-xl" />
          <div className="skeleton w-20 h-4" />
        </div>
        <div className="skeleton w-32 h-8 mb-2" />
        <div className="skeleton w-24 h-4" />
      </div>
    )
  }

  const isPositive = changeType === 'increase'

  return (
    <div
      className="glass-card p-5 hover:scale-[1.02] transition-all duration-300 cursor-default group"
      style={{ borderTop: `2px solid ${color}` }}
    >
      <div className="flex items-center justify-between mb-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
          style={{ backgroundColor: `${color}20` }}
        >
          {Icon && <Icon className="w-5 h-5" style={{ color }} />}
        </div>

        {change !== undefined && (
          <div
            className={`flex items-center gap-1 text-sm font-semibold px-2 py-0.5 rounded-full ${
              isPositive
                ? 'text-accent-emerald bg-accent-emerald/10'
                : 'text-accent-rose bg-accent-rose/10'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="w-3.5 h-3.5" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5" />
            )}
            <span>{Math.abs(change)}%</span>
          </div>
        )}
      </div>

      <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
        {title}
      </h3>
      <p className="text-2xl font-bold text-slate-100">{value}</p>

      {/* Mini Sparkline */}
      {sparklineData.length > 0 && (
        <div className="mt-3 -mx-1">
          <ResponsiveContainer width="100%" height={50}>
            <AreaChart data={sparklineData}>
              <defs>
                <linearGradient id={`spark-${title}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={1.5}
                fill={`url(#spark-${title})`}
                dot={false}
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
