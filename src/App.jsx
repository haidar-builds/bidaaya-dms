import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './modules/Dashboard'
import PackageRegistry from './modules/PackageRegistry'
import DonorManagement from './modules/DonorManagement'
import OneTimeFulfillments from './modules/OneTimeFulfillments'
import RecurringSubscriptions from './modules/RecurringSubscriptions'
import Reports from './modules/Reports'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"     element={<Dashboard />} />
          <Route path="packages/*"    element={<PackageRegistry />} />
          <Route path="donors/*"      element={<DonorManagement />} />
          <Route path="fulfillments"  element={<OneTimeFulfillments />} />
          <Route path="subscriptions" element={<RecurringSubscriptions />} />
          <Route path="reports"       element={<Reports />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
