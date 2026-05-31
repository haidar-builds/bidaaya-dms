import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import PageHeader from '../../components/PageHeader'
import { naira, shortDate, statusColor, tierLabel } from '../../utils/format'

const TIER_COLORS = { long_term: '#166534', medium_term: '#1d4ed8', short_term: '#92400e' }
const CAT_COLORS  = ['#16a34a', '#2563eb', '#d97706', '#7c3aed']

function SummaryCard({ label, value, sub, color }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color ?? 'text-gray-900'}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function Dashboard() {
  const [summary, setSummary]       = useState(null)
  const [renewals, setRenewals]     = useState([])
  const [activity, setActivity]     = useState([])
  const [tiers, setTiers]           = useState([])
  const [categories, setCategories] = useState([])

  useEffect(() => {
    Promise.all([
      window.api.dashboard.summary(),
      window.api.dashboard.upcomingRenewals(),
      window.api.dashboard.recentActivity(),
      window.api.dashboard.tierBreakdown(),
      window.api.dashboard.categoryBreakdown(),
    ]).then(([s, r, a, t, c]) => {
      setSummary(s); setRenewals(r); setActivity(a); setTiers(t); setCategories(c)
    })
  }, [])

  const urgencyStyle = { overdue: 'text-red-600', due_30: 'text-amber-600', due_60: 'text-gray-600', due_90: 'text-gray-500' }

  return (
    <div className="p-8">
      <PageHeader title="Dashboard" subtitle="Overview of all donation activity" />

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <SummaryCard label="Active Packages"     value={summary?.totalPackages ?? '—'} />
        <SummaryCard label="Fulfilled Packages"  value={summary?.totalFulfilled ?? '—'} color="text-green-700" />
        <SummaryCard label="Active Subscriptions" value={summary?.activeSubscriptions ?? '—'} color="text-blue-700" />
        <SummaryCard label="Total Funding Gap"   value={naira(summary?.totalGap)} color="text-red-600"
          sub="Across all unfunded packages" />
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Tier breakdown chart */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Packages by Tier</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={tiers.map(t => ({ name: tierLabel(t.tier), count: t.count, cost: t.total_cost }))}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v, n) => [n === 'cost' ? naira(v) : v, n === 'cost' ? 'Total Cost' : 'Packages']} />
              <Bar dataKey="count" fill="#16a34a" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Category breakdown */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Packages by Category</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={categories} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={70} label={({ category }) => category}>
                {categories.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Upcoming renewals */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Upcoming Renewals (90 days)</h3>
          {renewals.length === 0
            ? <p className="text-sm text-gray-400">No renewals due</p>
            : <div className="space-y-2">
                {renewals.map(r => (
                  <div key={r.id} className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-medium">{r.donor_name}</span>
                      <span className="text-gray-500"> — {r.package_name}</span>
                    </div>
                    <span className={`text-xs font-semibold ${urgencyStyle[r.urgency]}`}>
                      {r.urgency === 'overdue' ? 'Overdue' : shortDate(r.next_due_date)}
                    </span>
                  </div>
                ))}
              </div>
          }
        </div>

        {/* Recent activity */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Recent Activity</h3>
          {activity.length === 0
            ? <p className="text-sm text-gray-400">No activity yet</p>
            : <div className="space-y-2">
                {activity.map(a => (
                  <div key={a.id} className="text-sm">
                    <p className="text-gray-700">{a.description}</p>
                    <p className="text-xs text-gray-400">{shortDate(a.created_at)}</p>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>
    </div>
  )
}
