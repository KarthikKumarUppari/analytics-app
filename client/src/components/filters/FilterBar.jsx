import { X } from 'lucide-react'
import DateRangeFilter from './DateRangeFilter'

const regionOptions = ['All Regions', 'North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East', 'Africa']
const categoryOptions = ['All Categories', 'Electronics', 'Clothing', 'Software', 'Food', 'Services', 'Other']

export default function FilterBar({ filters = {}, onFilterChange }) {
  const { dateRange = '30d', region = '', category = '' } = filters

  const handleChange = (key, value) => {
    onFilterChange?.({ ...filters, [key]: value })
  }

  const clearAll = () => {
    onFilterChange?.({ dateRange: '30d', region: '', category: '' })
  }

  const hasActiveFilters = region || category || dateRange !== '30d'

  return (
    <div className="glass-card-static p-4">
      <div className="flex flex-wrap items-center gap-3">
        <DateRangeFilter
          value={dateRange}
          onChange={(v) => handleChange('dateRange', v)}
        />

        {/* Region select */}
        <select
          value={region}
          onChange={(e) => handleChange('region', e.target.value)}
          className="glass-input w-auto min-w-[140px] text-sm cursor-pointer"
        >
          {regionOptions.map((r) => (
            <option key={r} value={r === 'All Regions' ? '' : r} className="bg-dark-800 text-slate-200">
              {r}
            </option>
          ))}
        </select>

        {/* Category select */}
        <select
          value={category}
          onChange={(e) => handleChange('category', e.target.value)}
          className="glass-input w-auto min-w-[140px] text-sm cursor-pointer"
        >
          {categoryOptions.map((c) => (
            <option key={c} value={c === 'All Categories' ? '' : c} className="bg-dark-800 text-slate-200">
              {c}
            </option>
          ))}
        </select>

        {/* Clear All */}
        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-accent-rose hover:bg-accent-rose/10 rounded-lg transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Clear All
          </button>
        )}
      </div>

      {/* Active filter chips */}
      {(region || category) && (
        <div className="flex flex-wrap gap-2 mt-3">
          {region && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary-light bg-primary/10 border border-primary/20 rounded-full">
              {region}
              <button onClick={() => handleChange('region', '')} className="hover:text-white transition-colors">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {category && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-full">
              {category}
              <button onClick={() => handleChange('category', '')} className="hover:text-white transition-colors">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
