const options = [
  { label: '7D', value: '7d' },
  { label: '30D', value: '30d' },
  { label: '90D', value: '90d' },
  { label: '1Y', value: '1y' },
  { label: 'All', value: 'all' },
]

export default function DateRangeFilter({ value = '30d', onChange }) {
  return (
    <div className="flex gap-1 p-1 rounded-xl bg-dark-800/60 border border-glass-border">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange?.(opt.value)}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${
            value === opt.value
              ? 'bg-primary text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-glass-hover'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
