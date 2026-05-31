import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import PageHeader from '../../components/PageHeader'
import { naira, tierLabel, freqLabel } from '../../utils/format'

export default function Reports() {
  const [tab, setTab]             = useState('gap')
  const [gapData, setGapData]     = useState([])
  const [donors, setDonors]       = useState([])
  const [pkgStatus, setPkgStatus] = useState([])
  const [forecast, setForecast]   = useState([])
  const [months, setMonths]       = useState(6)
  const [exporting, setExporting] = useState(false)

  const handleExportExcel = async () => {
    setExporting(true)
    const result = await window.api.reports.exportExcel()
    setExporting(false)
    if (result.success) alert(`Exported successfully to:\n${result.filePath}`)
    else if (result.error) alert(`Export failed: ${result.error}`)
  }

  useEffect(() => {
    window.api.reports.fundingGap().then(setGapData)
    window.api.reports.donorSummary().then(setDonors)
    window.api.reports.packageStatus().then(setPkgStatus)
  }, [])

  useEffect(() => {
    window.api.reports.subscriptionForecast(months).then(setForecast)
  }, [months])

  const TABS = [
    { id: 'gap',      label: 'Funding Gap' },
    { id: 'donors',   label: 'Donor Summary' },
    { id: 'packages', label: 'Package Status' },
    { id: 'forecast', label: 'Subscription Forecast' },
  ]

  return (
    <div className="p-8">
      <PageHeader
        title="Reports & Exports"
        subtitle="View funding gaps, donor summaries, and forecasts"
        action={
          <button className="btn-secondary" onClick={handleExportExcel} disabled={exporting}>
            {exporting ? 'Exporting…' : '↓ Export All to Excel'}
          </button>
        }
      />

      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'gap' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-500">{gapData.length} package{gapData.length !== 1 ? 's' : ''} with funding gaps</p>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Package','Tier','Category','Target','Funded','Gap','%'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {gapData.map(p => {
                  const funded = p.frequency === 'one_time' ? p.total_fulfilled : p.total_subscribed
                  const pct = p.cost > 0 ? Math.round((funded / p.cost) * 100) : 0
                  return (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-gray-500">{tierLabel(p.tier)}</td>
                      <td className="px-4 py-3 text-gray-500">{p.category}</td>
                      <td className="px-4 py-3">{naira(p.cost)}</td>
                      <td className="px-4 py-3 text-green-700">{naira(funded)}</td>
                      <td className="px-4 py-3 text-red-600 font-semibold">{naira(p.gap)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-gray-200 rounded-full h-1.5">
                            <div className="h-1.5 rounded-full bg-green-500" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-gray-500">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'donors' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Donor','Type','One-Time','Subscriptions','Grand Total'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {donors.map(d => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{d.is_anonymous ? `${d.name} (Anon.)` : d.name}</td>
                  <td className="px-4 py-3 text-gray-500 capitalize">{d.type}</td>
                  <td className="px-4 py-3 text-green-700">{naira(d.total_fulfillments)}</td>
                  <td className="px-4 py-3 text-blue-700">{naira(d.total_subscriptions)}</td>
                  <td className="px-4 py-3 font-bold">{naira(d.grand_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'packages' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Package','Tier','Category','Frequency','Cost','Funding Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pkgStatus.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-gray-500">{tierLabel(p.tier)}</td>
                  <td className="px-4 py-3 text-gray-500">{p.category}</td>
                  <td className="px-4 py-3 text-gray-500">{freqLabel(p.frequency)}</td>
                  <td className="px-4 py-3">{naira(p.cost)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${
                      p.fundingStatus === 'Fulfilled' || p.fundingStatus === 'Fully Funded'
                        ? 'bg-green-100 text-green-700'
                        : p.fundingStatus === 'Partially Funded'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}>{p.fundingStatus}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'forecast' && (
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Forecast period:</label>
            {[3, 6, 12].map(m => (
              <button key={m} onClick={() => setMonths(m)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                  months === m ? 'bg-brand-700 text-white border-brand-700' : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                }`}>
                {m} months
              </button>
            ))}
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Projected Subscription Income</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={forecast}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₦${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => [naira(v), 'Expected Income']} />
                <Bar dataKey="expected" fill="#16a34a" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">Month</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500">Expected Income</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {forecast.map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-700">{row.month}</td>
                    <td className="px-4 py-3 text-right font-semibold text-green-700">{naira(row.expected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
