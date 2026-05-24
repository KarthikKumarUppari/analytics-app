import { useState } from 'react'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hours = Array.from({ length: 24 }, (_, i) => i)

function getIntensityColor(count, maxCount) {
  if (!count || maxCount === 0) return 'rgba(59,130,246,0.04)'
  const ratio = count / maxCount
  if (ratio < 0.15) return 'rgba(59,130,246,0.08)'
  if (ratio < 0.3) return 'rgba(59,130,246,0.18)'
  if (ratio < 0.5) return 'rgba(59,130,246,0.32)'
  if (ratio < 0.7) return 'rgba(6,182,212,0.45)'
  if (ratio < 0.85) return 'rgba(6,182,212,0.65)'
  return 'rgba(6,182,212,0.85)'
}

export default function HeatmapChart({ data = [] }) {
  const [tooltip, setTooltip] = useState(null)

  // Build lookup
  const lookup = {}
  let maxCount = 0
  data.forEach((d) => {
    const key = `${d.day}-${d.hour}`
    lookup[key] = d.count
    if (d.count > maxCount) maxCount = d.count
  })

  return (
    <div className="glass-card p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-100">Activity Heatmap</h3>
        <p className="text-sm text-slate-500 mt-0.5">Hourly activity distribution by day</p>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          {/* Hour labels */}
          <div className="flex ml-12 mb-1">
            {hours.map((h) => (
              <div
                key={h}
                className="flex-1 text-center text-[10px] text-slate-600 font-mono"
              >
                {h % 3 === 0 ? `${h}` : ''}
              </div>
            ))}
          </div>

          {/* Grid rows */}
          {days.map((day, dayIdx) => (
            <div key={day} className="flex items-center gap-1 mb-1">
              <span className="w-10 text-xs text-slate-500 text-right font-medium shrink-0">
                {day}
              </span>
              <div className="flex flex-1 gap-[2px]">
                {hours.map((hour) => {
                  const count = lookup[`${dayIdx}-${hour}`] || 0
                  return (
                    <div
                      key={hour}
                      className="flex-1 aspect-square rounded-[3px] cursor-pointer transition-all duration-150 hover:scale-125 hover:z-10 relative"
                      style={{ backgroundColor: getIntensityColor(count, maxCount), minHeight: '14px' }}
                      onMouseEnter={() => setTooltip({ day, hour, count })}
                      onMouseLeave={() => setTooltip(null)}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div className="mt-3 text-center">
          <span className="text-xs text-slate-400">
            {tooltip.day} at {tooltip.hour}:00 —{' '}
            <span className="text-accent-cyan font-semibold">{tooltip.count}</span> events
          </span>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-center gap-1 mt-4">
        <span className="text-[10px] text-slate-600 mr-1">Less</span>
        {[0.04, 0.18, 0.32, 0.45, 0.65, 0.85].map((opacity, i) => (
          <div
            key={i}
            className="w-3.5 h-3.5 rounded-[2px]"
            style={{
              backgroundColor:
                i < 3
                  ? `rgba(59,130,246,${opacity})`
                  : `rgba(6,182,212,${opacity})`,
            }}
          />
        ))}
        <span className="text-[10px] text-slate-600 ml-1">More</span>
      </div>
    </div>
  )
}
