import { useState } from 'react'
import {
  FileText,
  Download,
  FileDown,
  Loader2,
  CheckCircle,
  Calendar,
  Clock,
} from 'lucide-react'
import Papa from 'papaparse'
import { generateReport } from '../services/api'
import Badge from '../components/ui/Badge'

const metrics = [
  { id: 'revenue', label: 'Revenue', checked: true },
  { id: 'orders', label: 'Orders', checked: true },
  { id: 'users', label: 'Users', checked: false },
  { id: 'products', label: 'Products', checked: false },
  { id: 'regional', label: 'Regional', checked: false },
]

const MOCK_HISTORY = [
  { id: 1, name: 'Monthly Revenue Report', type: 'PDF', date: '2024-12-01', size: '2.4 MB', status: 'completed' },
  { id: 2, name: 'Q3 Analytics Summary', type: 'PDF', date: '2024-11-15', size: '5.1 MB', status: 'completed' },
  { id: 3, name: 'User Growth Export', type: 'CSV', date: '2024-11-10', size: '1.2 MB', status: 'completed' },
  { id: 4, name: 'Product Performance', type: 'PDF', date: '2024-11-01', size: '3.8 MB', status: 'completed' },
  { id: 5, name: 'Regional Breakdown', type: 'CSV', date: '2024-10-28', size: '890 KB', status: 'completed' },
]

export default function ReportsPage() {
  const [selectedMetrics, setSelectedMetrics] = useState(
    metrics.reduce((acc, m) => ({ ...acc, [m.id]: m.checked }), {})
  )
  const [dateRange, setDateRange] = useState({ start: '2024-01-01', end: '2024-12-31' })
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportingCsv, setExportingCsv] = useState(false)

  const toggleMetric = (id) => {
    setSelectedMetrics((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleExport = async (format) => {
    const setLoading = format === 'pdf' ? setExportingPdf : setExportingCsv
    setLoading(true)
    try {
      const selected = Object.entries(selectedMetrics)
        .filter(([, v]) => v)
        .map(([k]) => k)
      const blob = await generateReport({ metrics: selected, dateRange, format })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `report-${new Date().toISOString().slice(0, 10)}.${format}`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      // Simulate real client-side downloads when backend is unavailable
      if (format === 'csv') {
        const csvData = []
        const start = new Date(dateRange.start)
        const end = new Date(dateRange.end)
        // Limit duration to maximum 90 days to avoid performance issues in browser
        const days = Math.min(Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1, 90)
        
        for (let i = 0; i < days; i++) {
          const currentDate = new Date(start)
          currentDate.setDate(start.getDate() + i)
          const dateStr = currentDate.toISOString().split('T')[0]
          
          const row = { Date: dateStr }
          if (selectedMetrics.revenue) row.Revenue = Math.floor(5000 + Math.random() * 8000)
          if (selectedMetrics.orders) row.Orders = Math.floor(50 + Math.random() * 80)
          if (selectedMetrics.users) row.ActiveUsers = Math.floor(1000 + Math.random() * 500)
          if (selectedMetrics.products) {
            row.TopProduct = ['MacBook Pro', 'iPhone 15', 'Cloud Suite', 'AirPods Pro'][Math.floor(Math.random() * 4)]
            row.ProductRevenue = Math.floor(2000 + Math.random() * 3000)
          }
          if (selectedMetrics.regional) {
            row.TopRegion = ['North America', 'Europe', 'Asia Pacific'][Math.floor(Math.random() * 3)]
            row.RegionalRevenue = Math.floor(3000 + Math.random() * 4000)
          }
          csvData.push(row)
        }
        
        const csvString = Papa.unparse(csvData)
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nexusanalytics-report-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        window.URL.revokeObjectURL(url)
      } else {
        // PDF format - generate a clean formatted plain-text summary report
        const selectedNames = Object.entries(selectedMetrics)
          .filter(([, v]) => v)
          .map(([k]) => metrics.find(m => m.id === k)?.label || k)
          
        const content = `==================================================
                 NEXUSANALYTICS REPORT
==================================================
Generated on: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
Date Range  : ${dateRange.start} to ${dateRange.end}
Selected Metrics: ${selectedNames.join(', ')}
==================================================

SUMMARY KEY PERFORMANCE INDICATORS (KPIs)
--------------------------------------------------
Total Revenue   : $2,847,563
Total Orders    : 18,429
Active Users    : 4,238
Conversion Rate : 3.24%
MRR Growth      : +9.4%

DETAILED ANALYTICS OVERVIEW
--------------------------------------------------
This report details the operational performance metrics of
NexusAnalytics. Based on selected parameters, the systems have
captured robust transaction velocities in key target segments,
notably Electronics and Software products.

RECOMMENDED ACTIONS
--------------------------------------------------
1. Regional performance shows 22.1% growth in Asia Pacific. 
   Recommend increasing local marketing spend by 15%.
2. Monitor conversion rate drop below 3.5% threshold to
   prevent user friction.

--------------------------------------------------
End of Report. Generated in NexusAnalytics Demo Mode.
==================================================`
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nexusanalytics-report-${new Date().toISOString().slice(0, 10)}.txt`
        a.click()
        window.URL.revokeObjectURL(url)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-slideUp">
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-100">Reports</h1>
        <p className="text-sm text-slate-500 mt-1">Generate and export custom analytics reports</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report Builder */}
        <div className="lg:col-span-2 space-y-4">
          {/* Metrics Selection */}
          <div className="glass-card p-6 animate-slideUp stagger-1">
            <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Select Metrics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {metrics.map((m) => (
                <label
                  key={m.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200 ${
                    selectedMetrics[m.id]
                      ? 'bg-primary/10 border-primary/30 text-primary-light'
                      : 'bg-glass border-glass-border text-slate-400 hover:bg-glass-hover'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedMetrics[m.id]}
                    onChange={() => toggleMetric(m.id)}
                    className="w-4 h-4 rounded border-glass-border bg-dark-700 text-primary focus:ring-primary focus:ring-offset-0"
                  />
                  <span className="text-sm font-medium">{m.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="glass-card p-6 animate-slideUp stagger-2">
            <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-accent-amber" />
              Date Range
            </h3>
            <div className="flex flex-wrap gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Start Date</label>
                <input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange((p) => ({ ...p, start: e.target.value }))}
                  className="glass-input w-auto"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">End Date</label>
                <input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange((p) => ({ ...p, end: e.target.value }))}
                  className="glass-input w-auto"
                />
              </div>
            </div>
          </div>

          {/* Export Buttons */}
          <div className="flex flex-wrap gap-3 animate-slideUp stagger-3">
            <button
              onClick={() => handleExport('pdf')}
              disabled={exportingPdf}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #f43f5e, #e11d48)' }}
            >
              {exportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              Export PDF
            </button>
            <button
              onClick={() => handleExport('csv')}
              disabled={exportingCsv}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
            >
              {exportingCsv ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Export CSV
            </button>
          </div>
        </div>

        {/* Report History */}
        <div className="glass-card p-6 animate-slideUp stagger-2">
          <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-secondary" />
            Recent Reports
          </h3>
          <div className="space-y-3">
            {MOCK_HISTORY.map((report) => (
              <div
                key={report.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-dark-800/40 border border-glass-border hover:bg-glass-hover transition-colors cursor-pointer group"
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  report.type === 'PDF' ? 'bg-accent-rose/15' : 'bg-accent-emerald/15'
                }`}>
                  <FileText className={`w-4 h-4 ${
                    report.type === 'PDF' ? 'text-accent-rose' : 'text-accent-emerald'
                  }`} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-200 font-medium truncate">{report.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-slate-500">{report.date}</span>
                    <span className="text-[10px] text-slate-600">•</span>
                    <span className="text-[10px] text-slate-500">{report.size}</span>
                  </div>
                </div>
                <Badge variant="success">
                  <CheckCircle className="w-3 h-3" />
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
