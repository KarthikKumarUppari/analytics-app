import { useState, useEffect, useCallback } from 'react'
import { Activity, DollarSign, Users, Repeat, TrendingUp } from 'lucide-react'
import { fetchKPIs, fetchHeatmap, fetchUserGrowth, fetchRevenue } from '../services/api'
import KPICard from '../components/ui/KPICard'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'
import FilterBar from '../components/filters/FilterBar'
import PerformanceChart from '../components/charts/PerformanceChart'
import HeatmapChart from '../components/charts/HeatmapChart'
import UserGrowthChart from '../components/charts/UserGrowthChart'

// ── Mock Data ─────────────────────────────────────────────────
const MOCK_KPIS = {
  mrr: 237297,
  arpu: 56.03,
  aov: 154.52,
  retentionRate: 87.3,
  mrrGrowth: 9.4,
  arpuGrowth: 4.2,
  aovGrowth: -1.8,
  retentionGrowth: 2.1,
}

const MOCK_PERFORMANCE = Array.from({ length: 30 }, (_, i) => ({
  date: `Day ${i + 1}`,
  revenue: Math.floor(40000 + Math.random() * 60000),
  orders: Math.floor(400 + Math.random() * 300),
  sessions: Math.floor(2000 + Math.random() * 3000),
}))

const MOCK_USER_GROWTH = Array.from({ length: 12 }, (_, i) => ({
  date: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i],
  users: Math.floor(200 + i * 50 + Math.random() * 100),
}))

const MOCK_HEATMAP = (() => {
  const data = []
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const isWeekday = day < 5
      const isBusinessHour = hour >= 9 && hour <= 17
      const base = isWeekday && isBusinessHour ? 60 : isWeekday ? 25 : 15
      data.push({ day, hour, count: Math.floor(base + Math.random() * 40) })
    }
  }
  return data
})()

const formatCurrency = (val) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)

const generateSparkline = (base, variance, points = 12) =>
  Array.from({ length: points }, () => ({ value: base + Math.floor(Math.random() * variance - variance / 2) }))

export default function AnalyticsPage() {
  const [filters, setFilters] = useState({ dateRange: '30d', region: '', category: '' })
  const [loading, setLoading] = useState(true)
  const [kpis, setKpis] = useState(MOCK_KPIS)
  const [performance, setPerformance] = useState(MOCK_PERFORMANCE)
  const [userGrowth, setUserGrowth] = useState(MOCK_USER_GROWTH)
  const [heatmap, setHeatmap] = useState(MOCK_HEATMAP)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [kpiRes, heatmapRes, ugRes, revRes] = await Promise.allSettled([
        fetchKPIs(filters),
        fetchHeatmap(filters),
        fetchUserGrowth(filters),
        fetchRevenue(filters),
      ])
      if (kpiRes.status === 'fulfilled') setKpis(kpiRes.value)
      if (heatmapRes.status === 'fulfilled') setHeatmap(heatmapRes.value)
      if (ugRes.status === 'fulfilled') setUserGrowth(ugRes.value)
      if (revRes.status === 'fulfilled') setPerformance(revRes.value)
    } catch {
      // Keep mock data
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-slideUp">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-100">Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">Deep dive into your performance metrics</p>
      </div>

      {/* Filter Bar */}
      <div className="animate-slideUp stagger-1">
        <FilterBar filters={filters} onFilterChange={setFilters} />
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="animate-slideUp stagger-2">
          <KPICard
            title="MRR"
            value={formatCurrency(kpis.mrr)}
            change={kpis.mrrGrowth}
            changeType="increase"
            icon={DollarSign}
            color="#3b82f6"
            sparklineData={generateSparkline(230000, 30000)}
            loading={loading}
          />
        </div>
        <div className="animate-slideUp stagger-3">
          <KPICard
            title="ARPU"
            value={`$${kpis.arpu}`}
            change={kpis.arpuGrowth}
            changeType="increase"
            icon={Users}
            color="#8b5cf6"
            sparklineData={generateSparkline(55, 10)}
            loading={loading}
          />
        </div>
        <div className="animate-slideUp stagger-4">
          <KPICard
            title="Avg Order Value"
            value={`$${kpis.aov}`}
            change={Math.abs(kpis.aovGrowth)}
            changeType={kpis.aovGrowth >= 0 ? 'increase' : 'decrease'}
            icon={Activity}
            color="#f59e0b"
            sparklineData={generateSparkline(150, 30)}
            loading={loading}
          />
        </div>
        <div className="animate-slideUp stagger-5">
          <KPICard
            title="Retention Rate"
            value={`${kpis.retentionRate}%`}
            change={kpis.retentionGrowth}
            changeType="increase"
            icon={Repeat}
            color="#10b981"
            sparklineData={generateSparkline(85, 8)}
            loading={loading}
          />
        </div>
      </div>

      {/* Performance Chart */}
      {loading ? (
        <LoadingSkeleton variant="chart" />
      ) : (
        <div className="animate-slideUp stagger-5">
          <PerformanceChart data={performance} />
        </div>
      )}

      {/* Two-column: Heatmap + User Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {loading ? (
          <>
            <LoadingSkeleton variant="chart" />
            <LoadingSkeleton variant="chart" />
          </>
        ) : (
          <>
            <div className="animate-slideUp stagger-6">
              <HeatmapChart data={heatmap} />
            </div>
            <div className="animate-slideUp stagger-7">
              <UserGrowthChart data={userGrowth} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
