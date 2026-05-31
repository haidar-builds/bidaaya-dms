import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'
import { naira, shortDate, statusColor } from '../../utils/format'

const FREQS = ['monthly', 'quarterly', 'annual']
const EMPTY_SUB = { package_id: '', donor_id: '', amount_per_cycle: '', frequency: 'monthly', start_date: new Date().toISOString().slice(0,10), notes: '' }
const EMPTY_PAY = { amount_paid: '', date_paid: new Date().toISOString().slice(0,10), notes: '' }

export default function RecurringSubscriptions() {
  const [packages, setPackages]   = useState([])
  const [donors, setDonors]       = useState([])
  const [subs, setSubs]           = useState([])
  const [filterPkg, setFilterPkg] = useState('')
  const [filterStatus, setStatus] = useState('active')
  const [showSub, setShowSub]     = useState(false)
  const [showPay, setShowPay]     = useState(null)
  const [subForm, setSubForm]     = useState(EMPTY_SUB)
  const [payForm, setPayForm]     = useState(EMPTY_PAY)
  const [saving, setSaving]       = useState(false)
  const [payments, setPayments]   = useState([])
  const [viewPayments, setViewPayments] = useState(null)

  const load = async () => {
    const [pkgs, dons, subscriptions] = await Promise.all([
      window.api.packages.list({ status: 'active' }),
      window.api.donors.list({}),
      window.api.subscriptions.list({ status: filterStatus || undefined, package_id: filterPkg || undefined }),
    ])
    setPackages(pkgs); setDonors(dons); setSubs(subscriptions)
  }
  useEffect(() => { load() }, [filterPkg, filterStatus])

  const handleAddSub = async () => {
    setSaving(true)
    await window.api.subscriptions.create({
      ...subForm,
      package_id: Number(subForm.package_id),
      donor_id: Number(subForm.donor_id),
      amount_per_cycle: parseFloat(subForm.amount_per_cycle) || 0,
    })
    setSaving(false); setShowSub(false); setSubForm(EMPTY_SUB); load()
  }

  const handleConfirmPayment = async () => {
    setSaving(true)
    await window.api.subscriptions.confirmPayment(showPay, {
      ...payForm, amount_paid: parseFloat(payForm.amount_paid) || 0,
    })
    setSaving(false); setShowPay(null); setPayForm(EMPTY_PAY); load()
  }

  const openPaymentHistory = async (sub) => {
    const p = await window.api.subscriptions.payments(sub.id)
    setPayments(p); setViewPayments(sub)
  }

  const updateStatus = async (id, status) => {
    await window.api.subscriptions.update(id, { status })
    load()
  }

  const sf = (k) => (e) => setSubForm(p => ({ ...p, [k]: e.target.value }))
  const pf = (k) => (e) => setPayForm(p => ({ ...p, [k]: e.target.value }))

  // Group by package for summary view
  const byPackage = packages.reduce((acc, pkg) => {
    const pkgSubs = subs.filter(s => s.package_id === pkg.id)
    if (pkgSubs.length === 0 && !filterPkg) return acc
    const totalSub = pkgSubs.filter(s => s.status === 'active').reduce((s, sub) => s + sub.amount_per_cycle, 0)
    const pct = pkg.cost > 0 ? Math.min(100, Math.round((totalSub / pkg.cost) * 100)) : 0
    acc.push({ pkg, subs: pkgSubs, totalSub, pct })
    return acc
  }, [])

  return (
    <div className="p-8">
      <PageHeader
        title="Recurring Subscriptions"
        subtitle="Manage ongoing donor commitments"
        action={<button className="btn-primary" onClick={() => { setSubForm(EMPTY_SUB); setShowSub(true) }}>+ Add Subscriber</button>}
      />

      <div className="flex gap-3 mb-5">
        <select className="select w-64" value={filterPkg} onChange={e => setFilterPkg(e.target.value)}>
          <option value="">All Packages</option>
          {packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="select w-36" value={filterStatus} onChange={e => setStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="lapsed">Lapsed</option>
          <option value="paused">Paused</option>
          <option value="">All</option>
        </select>
      </div>

      {byPackage.length === 0
        ? <EmptyState message="No subscriptions yet." action={<button className="btn-primary" onClick={() => setShowSub(true)}>Add First Subscriber</button>} />
        : (
          <div className="space-y-4">
            {byPackage.map(({ pkg, subs: pkgSubs, totalSub, pct }) => (
              <div key={pkg.id} className="card overflow-hidden">
                {/* Package header */}
                <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="font-semibold text-gray-900">{pkg.name}</span>
                      <span className="text-xs text-gray-400 ml-2">{pkg.category}</span>
                    </div>
                    <div className="text-sm text-right">
                      <span className="text-blue-700 font-semibold">{naira(totalSub)}</span>
                      <span className="text-gray-400"> / {naira(pkg.cost)} per cycle</span>
                      <span className="ml-2 font-bold text-sm">{pct}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${pct >= 100 ? 'bg-green-500' : pct > 50 ? 'bg-blue-500' : 'bg-amber-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Subscriber rows */}
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-50">
                      {['Donor','Amount/cycle','Frequency','Last Payment','Next Due','Status',''].map(h => (
                        <th key={h} className="text-left px-4 py-2 text-xs text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {pkgSubs.map(s => (
                      <tr key={s.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium">{s.donor_name}</td>
                        <td className="px-4 py-2 text-blue-700 font-semibold">{naira(s.amount_per_cycle)}</td>
                        <td className="px-4 py-2 text-gray-500 capitalize">{s.frequency}</td>
                        <td className="px-4 py-2 text-gray-500">{shortDate(s.last_payment_date) || '—'}</td>
                        <td className={`px-4 py-2 font-medium ${s.status === 'lapsed' ? 'text-red-600' : 'text-gray-700'}`}>
                          {shortDate(s.next_due_date)}
                        </td>
                        <td className="px-4 py-2">
                          <span className={`badge ${statusColor(s.status)}`}>{s.status}</span>
                        </td>
                        <td className="px-4 py-2 text-right space-x-2 text-xs">
                          <button onClick={() => { setShowPay(s.id); setPayForm({ ...EMPTY_PAY, amount_paid: String(s.amount_per_cycle) }) }}
                            className="text-green-600 hover:underline">Confirm Payment</button>
                          <button onClick={() => openPaymentHistory(s)} className="text-gray-400 hover:underline">History</button>
                          {s.status === 'active'  && <button onClick={() => updateStatus(s.id, 'paused')} className="text-amber-500 hover:underline">Pause</button>}
                          {s.status === 'paused'  && <button onClick={() => updateStatus(s.id, 'active')} className="text-blue-500 hover:underline">Resume</button>}
                          {s.status !== 'ended'   && <button onClick={() => updateStatus(s.id, 'ended')}  className="text-red-400 hover:underline">End</button>}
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

      {/* Add subscription modal */}
      {showSub && (
        <Modal title="Add Subscriber" onClose={() => setShowSub(false)}>
          <div className="space-y-4">
            <div>
              <label className="label">Package</label>
              <select className="select" value={subForm.package_id} onChange={sf('package_id')}>
                <option value="">Select package…</option>
                {packages.filter(p => p.frequency !== 'one_time').map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({naira(p.cost)}/cycle)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Donor</label>
              <select className="select" value={subForm.donor_id} onChange={sf('donor_id')}>
                <option value="">Select donor…</option>
                {donors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Amount per Cycle (₦)</label>
                <input className="input" type="number" value={subForm.amount_per_cycle} onChange={sf('amount_per_cycle')} />
              </div>
              <div>
                <label className="label">Frequency</label>
                <select className="select" value={subForm.frequency} onChange={sf('frequency')}>
                  {FREQS.map(f => <option key={f} value={f}>{f.charAt(0).toUpperCase()+f.slice(1)}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Start Date</label>
              <input className="input" type="date" value={subForm.start_date} onChange={sf('start_date')} />
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={subForm.notes} onChange={sf('notes')} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button className="btn-secondary" onClick={() => setShowSub(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleAddSub}
              disabled={saving || !subForm.package_id || !subForm.donor_id || !subForm.amount_per_cycle}>
              {saving ? 'Saving…' : 'Add Subscriber'}
            </button>
          </div>
        </Modal>
      )}

      {/* Confirm payment modal */}
      {showPay && (
        <Modal title="Confirm Payment" onClose={() => setShowPay(null)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Amount Paid (₦)</label>
                <input className="input" type="number" value={payForm.amount_paid} onChange={pf('amount_paid')} />
              </div>
              <div>
                <label className="label">Date Paid</label>
                <input className="input" type="date" value={payForm.date_paid} onChange={pf('date_paid')} />
              </div>
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={payForm.notes} onChange={pf('notes')} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button className="btn-secondary" onClick={() => setShowPay(null)}>Cancel</button>
            <button className="btn-primary" onClick={handleConfirmPayment}
              disabled={saving || !payForm.amount_paid || !payForm.date_paid}>
              {saving ? 'Saving…' : 'Confirm Payment'}
            </button>
          </div>
        </Modal>
      )}

      {/* Payment history modal */}
      {viewPayments && (
        <Modal title={`Payment History — ${viewPayments.donor_name}`} onClose={() => setViewPayments(null)}>
          {payments.length === 0
            ? <p className="text-sm text-gray-400">No payments recorded yet.</p>
            : (
              <div className="space-y-1">
                {payments.map(p => (
                  <div key={p.id} className="flex justify-between text-sm py-1 border-b border-gray-50">
                    <span>{shortDate(p.date_paid)}</span>
                    <span className="font-semibold text-green-700">{naira(p.amount_paid)}</span>
                    <span className="text-gray-400">{p.notes || ''}</span>
                  </div>
                ))}
              </div>
            )
          }
        </Modal>
      )}
    </div>
  )
}
