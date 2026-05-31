import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'
import { naira, tierLabel, freqLabel, statusColor } from '../../utils/format'

const TIERS      = ['long_term', 'medium_term', 'short_term']
const CATEGORIES = ['Agriculture', 'Infrastructure', 'Education', 'Technology']
const FREQS      = ['one_time', 'monthly', 'quarterly', 'annual', 'per_season', 'per_cycle']
const SADAQAH    = ['jariyah', 'ongoing', 'immediate']

const EMPTY_FORM = {
  name: '', tier: 'long_term', category: 'Agriculture', description: '', impact: '',
  cost: '', frequency: 'one_time', sadaqah_type: 'jariyah',
}

export default function PackageRegistry() {
  const [packages, setPackages]   = useState([])
  const [filters, setFilters]     = useState({ status: 'active', tier: '', category: '' })
  const [showForm, setShowForm]   = useState(false)
  const [editing, setEditing]     = useState(null)
  const [form, setForm]           = useState(EMPTY_FORM)
  const [detail, setDetail]       = useState(null)
  const [saving, setSaving]       = useState(false)

  const load = () =>
    window.api.packages.list(filters).then(setPackages)

  useEffect(() => { load() }, [filters])

  const openNew = () => { setForm(EMPTY_FORM); setEditing(null); setShowForm(true) }
  const openEdit = (pkg) => {
    setForm({ ...pkg, cost: String(pkg.cost) })
    setEditing(pkg.id); setShowForm(true)
  }
  const openDetail = (pkg) =>
    window.api.packages.get(pkg.id).then(setDetail)

  const handleSave = async () => {
    setSaving(true)
    const data = { ...form, cost: parseFloat(form.cost) || 0 }
    if (editing) await window.api.packages.update(editing, data)
    else         await window.api.packages.create(data)
    setSaving(false); setShowForm(false); load()
  }

  const handleArchive = async (id) => {
    if (!confirm('Archive this package? It will be hidden but not deleted.')) return
    await window.api.packages.archive(id)
    load()
  }

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="p-8">
      <PageHeader
        title="Package Registry"
        subtitle={`${packages.length} package${packages.length !== 1 ? 's' : ''}`}
        action={<button className="btn-primary" onClick={openNew}>+ Add Package</button>}
      />

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <select className="select w-40" value={filters.status} onChange={e => setFilters(p => ({ ...p, status: e.target.value }))}>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="">All</option>
        </select>
        <select className="select w-44" value={filters.tier} onChange={e => setFilters(p => ({ ...p, tier: e.target.value }))}>
          <option value="">All Tiers</option>
          {TIERS.map(t => <option key={t} value={t}>{tierLabel(t)}</option>)}
        </select>
        <select className="select w-44" value={filters.category} onChange={e => setFilters(p => ({ ...p, category: e.target.value }))}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {packages.length === 0
        ? <EmptyState message="No packages found." action={<button className="btn-primary" onClick={openNew}>Add First Package</button>} />
        : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Name','Tier','Category','Cost','Frequency','Status',''].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {packages.map(pkg => (
                  <tr key={pkg.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <button onClick={() => openDetail(pkg)} className="hover:text-brand-700 text-left">{pkg.name}</button>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{tierLabel(pkg.tier)}</td>
                    <td className="px-4 py-3 text-gray-500">{pkg.category}</td>
                    <td className="px-4 py-3 font-medium">{naira(pkg.cost)}</td>
                    <td className="px-4 py-3 text-gray-500">{freqLabel(pkg.frequency)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${statusColor(pkg.fundingStatus)}`}>{pkg.fundingStatus}</span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => openEdit(pkg)} className="text-xs text-blue-600 hover:underline">Edit</button>
                      {pkg.status === 'active' && (
                        <button onClick={() => handleArchive(pkg.id)} className="text-xs text-gray-400 hover:text-red-500">Archive</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }

      {/* Add/Edit modal */}
      {showForm && (
        <Modal title={editing ? 'Edit Package' : 'Add New Package'} onClose={() => setShowForm(false)} wide>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Package Name</label>
              <input className="input" value={form.name} onChange={f('name')} placeholder="e.g. Borehole — Kaurar Mata" />
            </div>
            <div>
              <label className="label">Tier</label>
              <select className="select" value={form.tier} onChange={f('tier')}>
                {TIERS.map(t => <option key={t} value={t}>{tierLabel(t)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Category</label>
              <select className="select" value={form.category} onChange={f('category')}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Cost (₦)</label>
              <input className="input" type="number" value={form.cost} onChange={f('cost')} placeholder="0" />
            </div>
            <div>
              <label className="label">Frequency</label>
              <select className="select" value={form.frequency} onChange={f('frequency')}>
                {FREQS.map(f => <option key={f} value={f}>{freqLabel(f)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Sadaqah Type</label>
              <select className="select" value={form.sadaqah_type} onChange={f('sadaqah_type')}>
                {SADAQAH.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Description</label>
              <textarea className="input" rows={2} value={form.description} onChange={f('description')} />
            </div>
            <div className="col-span-2">
              <label className="label">Impact Statement</label>
              <textarea className="input" rows={2} value={form.impact} onChange={f('impact')} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving || !form.name}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Package'}
            </button>
          </div>
        </Modal>
      )}

      {/* Detail modal */}
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)} wide>
          <div className="space-y-4 text-sm">
            <div className="flex gap-4 flex-wrap">
              <span className={`badge ${statusColor(detail.fundingStatus)}`}>{detail.fundingStatus}</span>
              <span className="badge bg-gray-100 text-gray-600">{tierLabel(detail.tier)}</span>
              <span className="badge bg-gray-100 text-gray-600">{detail.category}</span>
              <span className="badge bg-gray-100 text-gray-600">{freqLabel(detail.frequency)}</span>
            </div>
            {detail.description && <p className="text-gray-600">{detail.description}</p>}
            {detail.impact      && <p className="text-gray-500 italic">{detail.impact}</p>}
            <div className="flex gap-8 pt-2 border-t border-gray-100">
              <div><p className="text-xs text-gray-400">Target Cost</p><p className="font-semibold">{naira(detail.cost)}</p></div>
              <div><p className="text-xs text-gray-400">Total Fulfilled</p><p className="font-semibold text-green-700">{naira(detail.totalFulfilled)}</p></div>
              <div><p className="text-xs text-gray-400">Total Subscribed/cycle</p><p className="font-semibold text-blue-700">{naira(detail.totalSubscribed)}</p></div>
            </div>
            {detail.fulfillments?.length > 0 && (
              <div>
                <p className="font-semibold mb-2">Fulfillment Records</p>
                {detail.fulfillments.map(f => (
                  <div key={f.id} className="flex justify-between py-1 border-b border-gray-50">
                    <span>{f.donor_name}</span>
                    <span className="font-medium">{naira(f.amount_paid)}</span>
                  </div>
                ))}
              </div>
            )}
            {detail.subscriptions?.length > 0 && (
              <div>
                <p className="font-semibold mb-2">Subscribers</p>
                {detail.subscriptions.map(s => (
                  <div key={s.id} className="flex justify-between py-1 border-b border-gray-50">
                    <span>{s.donor_name}</span>
                    <span className="font-medium">{naira(s.amount_per_cycle)}/{s.frequency}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
