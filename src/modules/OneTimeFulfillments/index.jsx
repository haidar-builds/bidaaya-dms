import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'
import { naira, shortDate, statusColor } from '../../utils/format'

const EMPTY_FORM = { package_id: '', donor_id: '', amount_paid: '', date_fulfilled: new Date().toISOString().slice(0,10), notes: '' }

export default function OneTimeFulfillments() {
  const [packages, setPackages]     = useState([])
  const [fulfillments, setFulfills] = useState([])
  const [donors, setDonors]         = useState([])
  const [showForm, setShowForm]     = useState(false)
  const [form, setForm]             = useState(EMPTY_FORM)
  const [saving, setSaving]         = useState(false)
  const [filterPkg, setFilterPkg]   = useState('')

  const loadAll = async () => {
    const [pkgs, fulfills, dons] = await Promise.all([
      window.api.packages.list({ status: 'active' }),
      window.api.fulfillments.list(filterPkg ? { package_id: filterPkg } : {}),
      window.api.donors.list({}),
    ])
    setPackages(pkgs); setFulfills(fulfills); setDonors(dons)
  }
  useEffect(() => { loadAll() }, [filterPkg])

  const handleSave = async () => {
    setSaving(true)
    await window.api.fulfillments.create({
      ...form,
      package_id: Number(form.package_id),
      donor_id:   Number(form.donor_id),
      amount_paid: parseFloat(form.amount_paid) || 0,
    })
    setSaving(false); setShowForm(false); setForm(EMPTY_FORM); loadAll()
  }

  const handleRemove = async (id) => {
    if (!confirm('Remove this fulfillment record?')) return
    await window.api.fulfillments.remove(id); loadAll()
  }

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  // Group fulfillments by package
  const byPackage = packages.reduce((acc, pkg) => {
    const pkgFulfills = fulfillments.filter(f => f.package_id === pkg.id)
    const totalFulfilled = pkgFulfills.reduce((s, f) => s + f.amount_paid, 0)
    const gap = pkg.cost - totalFulfilled
    if (!filterPkg && pkgFulfills.length === 0) return acc
    acc.push({ pkg, fulfills: pkgFulfills, totalFulfilled, gap })
    return acc
  }, [])

  return (
    <div className="p-8">
      <PageHeader
        title="One-Time Fulfillments"
        subtitle="Record and track one-off donations to packages"
        action={<button className="btn-primary" onClick={() => { setForm(EMPTY_FORM); setShowForm(true) }}>+ Record Fulfillment</button>}
      />

      <div className="flex gap-3 mb-5">
        <select className="select w-64" value={filterPkg} onChange={e => setFilterPkg(e.target.value)}>
          <option value="">All Packages</option>
          {packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {byPackage.length === 0
        ? <EmptyState message="No fulfillment records. Use the button above to record a contribution." />
        : (
          <div className="space-y-4">
            {byPackage.map(({ pkg, fulfills, totalFulfilled, gap }) => (
              <div key={pkg.id} className="card overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
                  <div>
                    <span className="font-semibold text-gray-900">{pkg.name}</span>
                    <span className="text-xs text-gray-400 ml-2">{pkg.category}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span>Target: <strong>{naira(pkg.cost)}</strong></span>
                    <span className="text-green-700">Fulfilled: <strong>{naira(totalFulfilled)}</strong></span>
                    {gap > 0 && <span className="text-red-600">Gap: <strong>{naira(gap)}</strong></span>}
                    <span className={`badge ${statusColor(pkg.fundingStatus)}`}>{pkg.fundingStatus}</span>
                  </div>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-50">
                      {['Donor','Amount','Date','Notes',''].map(h => (
                        <th key={h} className="text-left px-4 py-2 text-xs text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {fulfills.map(f => (
                      <tr key={f.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium">{f.donor_name}</td>
                        <td className="px-4 py-2 text-green-700 font-semibold">{naira(f.amount_paid)}</td>
                        <td className="px-4 py-2 text-gray-500">{shortDate(f.date_fulfilled)}</td>
                        <td className="px-4 py-2 text-gray-400">{f.notes || '—'}</td>
                        <td className="px-4 py-2 text-right">
                          <button onClick={() => handleRemove(f.id)} className="text-xs text-gray-400 hover:text-red-500">Remove</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )
      }

      {showForm && (
        <Modal title="Record Fulfillment" onClose={() => setShowForm(false)}>
          <div className="space-y-4">
            <div>
              <label className="label">Package</label>
              <select className="select" value={form.package_id} onChange={f('package_id')}>
                <option value="">Select package…</option>
                {packages.map(p => <option key={p.id} value={p.id}>{p.name} ({naira(p.cost)})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Donor</label>
              <select className="select" value={form.donor_id} onChange={f('donor_id')}>
                <option value="">Select donor…</option>
                {donors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Amount Paid (₦)</label>
                <input className="input" type="number" value={form.amount_paid} onChange={f('amount_paid')} />
              </div>
              <div>
                <label className="label">Date</label>
                <input className="input" type="date" value={form.date_fulfilled} onChange={f('date_fulfilled')} />
              </div>
            </div>
            <div>
              <label className="label">Notes (e.g. legacy recognition)</label>
              <textarea className="input" rows={2} value={form.notes} onChange={f('notes')}
                placeholder={`e.g. "Borehole drilled by Alh. Sani Abubakar — 2025"`} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave}
              disabled={saving || !form.package_id || !form.donor_id || !form.amount_paid}>
              {saving ? 'Saving…' : 'Record Fulfillment'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
