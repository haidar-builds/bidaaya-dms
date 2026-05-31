import { NavLink } from 'react-router-dom'

const NAV = [
  { to: '/dashboard',     label: 'Dashboard',               icon: '◈' },
  { to: '/packages',      label: 'Package Registry',        icon: '⊞' },
  { to: '/donors',        label: 'Donor Management',        icon: '◎' },
  { to: '/fulfillments',  label: 'One-Time Fulfillments',   icon: '✓' },
  { to: '/subscriptions', label: 'Recurring Subscriptions', icon: '↺' },
  { to: '/reports',       label: 'Reports & Exports',       icon: '⊟' },
]

export default function Sidebar() {
  return (
    <aside className="w-60 bg-brand-900 flex flex-col shrink-0">
      <div className="px-5 py-6 border-b border-brand-700">
        <p className="text-brand-300 text-xs font-semibold uppercase tracking-widest mb-1">Bidaaya Institute</p>
        <h1 className="text-white text-lg font-bold leading-tight">Donation Management</h1>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-700 text-white'
                  : 'text-brand-200 hover:bg-brand-800 hover:text-white'
              }`
            }
          >
            <span className="text-base w-5 text-center">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-brand-700">
        <button
          onClick={() => window.api.backup.export()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                     text-brand-200 hover:bg-brand-800 hover:text-white transition-colors"
        >
          <span className="text-base w-5 text-center">⊕</span>
          Backup Database
        </button>
      </div>
    </aside>
  )
}
