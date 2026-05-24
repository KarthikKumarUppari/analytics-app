import { useState, useEffect, useCallback } from 'react'
import {
  DollarSign,
  Users,
  ShoppingCart,
  TrendingUp,
  Globe,
  ArrowUpRight,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useSocket } from '../contexts/SocketContext'
import { fetchDashboard } from '../services/api'
import KPICard from '../components/ui/KPICard'
import InsightCard from '../components/ui/InsightCard'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'
import Badge from '../components/ui/Badge'
import FilterBar from '../components/filters/FilterBar'
import RevenueChart from '../components/charts/RevenueChart'
import SalesPieChart from '../components/charts/SalesPieChart'
import TopProductsChart from '../components/charts/TopProductsChart'

// ── Mock / Fallback Data ─────────────────────────────────────
const MOCK_DASHBOARD = {
  stats: {
    totalRevenue: 2847563,
    totalOrders: 18429,
    totalUsers: 4238,
    conversionRate: 3.24,
    revenueGrowth: 12.5,
    orderGrowth: 8.3,
    userGrowth: 15.2,
  },
  revenueOverTime: Array.from({ length: 30 }, (_, i) => ({
    date: `2024-${String(Math.floor((i / 30) * 12 + 1)).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
    revenue: Math.floor(50000 + Math.random() * 80000),
  })),
  categories: [
    { name: 'Electronics', value: 425000 },
    { name: 'Clothing', value: 318000 },
    { name: 'Software', value: 275000 },
    { name: 'Food', value: 198000 },
    { name: 'Services', value: 165000 },
    { name: 'Other', value: 92000 },
  ],
  topProducts: [
    { name: 'MacBook Pro', revenue: 185000 },
    { name: 'iPhone 15', revenue: 142000 },
    { name: 'Cloud Suite', revenue: 98000 },
    { name: 'AirPods Pro', revenue: 87000 },
    { name: 'Galaxy S24', revenue: 76000 },
    { name: 'iPad Air', revenue: 65000 },
    { name: 'Office 365', revenue: 58000 },
    { name: 'Nike Air Max', revenue: 45000 },
  ],
  regions: [
    { name: 'North America', revenue: 1139025, orders: 7372, growth: 14.2 },
    { name: 'Europe', revenue: 854269, orders: 5529, growth: 9.8 },
    { name: 'Asia Pacific', revenue: 569513, orders: 3686, growth: 22.1 },
    { name: 'Latin America', revenue: 142378, orders: 921, growth: 5.4 },
    { name: 'Middle East', revenue: 85254, orders: 552, growth: 11.7 },
    { name: 'Africa', revenue: 57124, orders: 369, growth: 18.3 },
  ],
  insights: [
    {
      type: 'trend',
      message: 'Revenue increased 12.5% compared to last month, driven primarily by Electronics sales.',
      severity: 'success',
      metric: 'Revenue Growth',
      value: 12.5,
    },
    {
      type: 'recommendation',
      message: 'Asia Pacific shows 22.1% growth — consider increasing marketing spend in this region.',
      severity: 'info',
      metric: 'Regional Growth',
      value: 22.1,
    },
    {
      type: 'anomaly',
      message: 'Conversion rate dropped below 3.5% threshold. Review checkout flow for potential issues.',
      severity: 'warning',
      metric: 'Conversion Rate',
      value: 3.24,
    },
    {
      type: 'prediction',
      message: 'Based on current trends, projected Q4 revenue is $3.2M, a 15% increase over Q3.',
      severity: 'info',
      metric: 'Projected Revenue',
      value: 3200000,
    },
  ],
  recentTransactions: Array.from({ length: 10 }, (_, i) => ({
    _id: `txn_${i}`,
    type: 'sale',
    amount: Math.floor(100 + Math.random() * 2000),
    customer: {
      name: ['John Smith', 'Emma Wilson', 'Alex Chen', 'Sarah Johnson', 'Mike Brown', 'Lisa Anderson', 'David Lee', 'Rachel Kim', 'Tom Harris', 'Amy Zhang'][i],
      email: 'customer@email.com',
      region: ['North America', 'Europe', 'Asia Pacific', 'North America', 'Europe', 'Asia Pacific', 'Latin America', 'North America', 'Europe', 'Middle East'][i],
    },
    product: ['MacBook Pro', 'iPhone 15', 'Cloud Suite', 'AirPods Pro', 'Galaxy S24', 'iPad Air', 'Office 365', 'Nike Air Max', 'Surface Pro', 'AWS Credits'][i],
    category: ['Electronics', 'Electronics', 'Software', 'Electronics', 'Electronics', 'Electronics', 'Software', 'Clothing', 'Electronics', 'Services'][i],
    status: ['completed', 'completed', 'completed', 'pending', 'completed', 'completed', 'completed', 'completed', 'failed', 'completed'][i],
    paymentMethod: 'credit_card',
    timestamp: new Date(Date.now() - i * 3600000).toISOString(),
  })),
}

// Generate sparkline data
const generateSparkline = (base, variance, points = 12) =>
  Array.from({ length: points }, () => ({ value: base + Math.floor(Math.random() * variance - variance / 2) }))

const formatCurrency = (val) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)

const statusMap = {
  completed: 'success',
  pending: 'warning',
  failed: 'danger',
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ dateRange: '30d', region: '', category: '' })
  const [revenuePeriod, setRevenuePeriod] = useState('Daily')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchDashboard(filters)
      setData(result)
    } catch {
      // Fallback to mock data
      setData(MOCK_DASHBOARD)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Socket real-time updates
  useEffect(() => {
    if (!socket) return
    const handler = (update) => {
      setData((prev) => (prev ? { ...prev, ...update } : prev))
    }
    socket.on('dashboard:update', handler)
    return () => socket.off('dashboard:update', handler)
  }, [socket])

  const d = data || MOCK_DASHBOARD
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="animate-slideUp">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-100">
          Welcome back, <span className="gradient-text">{user?.name || 'Admin'}</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">{today}</p>
      </div>

      {/* Filter Bar */}
      <div className="animate-slideUp stagger-1">
        <FilterBar filters={filters} onFilterChange={setFilters} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="animate-slideUp stagger-2">
          <KPICard
            title="Total Revenue"
            value={formatCurrency(d.stats.totalRevenue)}
            change={d.stats.revenueGrowth}
            changeType="increase"
            icon={DollarSign}
            color="#10b981"
            sparklineData={generateSparkline(90000, 40000)}
            loading={loading}
          />
        </div>
        <div className="animate-slideUp stagger-3">
          <KPICard
            title="Active Users"
            value={d.stats.totalUsers.toLocaleString()}
            change={d.stats.userGrowth}
            changeType="increase"
            icon={Users}
            color="#3b82f6"
            sparklineData={generateSparkline(300, 100)}
            loading={loading}
          />
        </div>
        <div className="animate-slideUp stagger-4">
          <KPICard
            title="Total Orders"
            value={d.stats.totalOrders.toLocaleString()}
            change={d.stats.orderGrowth}
            changeType="increase"
            icon={ShoppingCart}
            color="#f59e0b"
            sparklineData={generateSparkline(1400, 400)}
            loading={loading}
          />
        </div>
        <div className="animate-slideUp stagger-5">
          <KPICard
            title="Conversion Rate"
            value={`${d.stats.conversionRate}%`}
            change={1.2}
            changeType="decrease"
            icon={TrendingUp}
            color="#f43f5e"
            sparklineData={generateSparkline(3, 1)}
            loading={loading}
          />
        </div>
      </div>

      {/* Revenue Chart */}
      {loading ? (
        <LoadingSkeleton variant="chart" />
      ) : (
        <div className="animate-slideUp stagger-5">
          <RevenueChart
            data={d.revenueOverTime}
            period={revenuePeriod}
            onPeriodChange={setRevenuePeriod}
          />
        </div>
      )}

      {/* Two-column: Pie Chart + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {loading ? (
          <>
            <LoadingSkeleton variant="chart" />
            <LoadingSkeleton variant="chart" />
          </>
        ) : (
          <>
            <div className="animate-slideUp stagger-6">
              <SalesPieChart data={d.categories} />
            </div>
            <div className="animate-slideUp stagger-7">
              <TopProductsChart data={d.topProducts} />
            </div>
          </>
        )}
      </div>

      {/* Two-column: Regional Performance + AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Regional Performance */}
        <div className="glass-card p-6 animate-slideUp stagger-6">
          <div className="flex items-center gap-2 mb-5">
            <Globe className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-slate-100">Regional Performance</h3>
          </div>
          <div className="space-y-3">
            {(d.regions || []).map((region) => {
              const maxRevenue = Math.max(...d.regions.map((r) => r.revenue))
              const pct = ((region.revenue / maxRevenue) * 100).toFixed(0)
              return (
                <div key={region.name} className="group">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-slate-300 font-medium">{region.name}</span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-slate-400">{formatCurrency(region.revenue)}</span>
                      <span className="flex items-center gap-0.5 text-accent-emerald font-semibold">
                        <ArrowUpRight className="w-3 h-3" />
                        {region.growth}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-dark-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-accent-cyan transition-all duration-700 group-hover:brightness-110"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* AI Insights */}
        <div className="glass-card p-6 animate-slideUp stagger-7">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp className="w-5 h-5 text-secondary" />
            <h3 className="text-lg font-semibold text-slate-100">AI Insights</h3>
          </div>
          <div className="space-y-3">
            {(d.insights || []).map((insight, i) => (
              <InsightCard key={i} {...insight} />
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass-card p-6 animate-slideUp stagger-8">
        <h3 className="text-lg font-semibold text-slate-100 mb-5">Recent Transactions</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-glass-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Customer</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Product</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Amount</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Time</th>
              </tr>
            </thead>
            <tbody>
              {(d.recentTransactions || []).slice(0, 5).map((txn) => (
                <tr key={txn._id} className="border-b border-glass-border/50 hover:bg-glass-hover transition-colors">
                  <td className="px-4 py-3">
                    <div>
                      <p className="text-slate-200 font-medium">{txn.customer.name}</p>
                      <p className="text-xs text-slate-500">{txn.customer.region}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{txn.product}</td>
                  <td className="px-4 py-3 text-slate-200 font-semibold">
                    {formatCurrency(txn.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusMap[txn.status] || 'neutral'}>
                      {txn.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-xs">
                    {new Date(txn.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
