import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import EmptyState from '../../components/EmptyState'
import { naira, shortDate } from '../../utils/format'

const EMPTY_FORM = { name: '', phone: '', email: '', type: 'individual', notes: '', is_anonymous: 0 }

export default function DonorManagement() {
  const [donors, setDonors]     = useState([])
  const [search, setSearch]     = useState('')
  const [typeFilter, setType]   = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing]   = useState(null)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [profile, setProfile]   = useState(null)
  const [saving, setSaving]       = useState(false)
  const [genAck, setGenAck]       = useState(false)

  const load = () => window.api.donors.list({ search, type: typeFilter }).then(setDonors)
  useEffect(() => { load() }, [search, typeFilter])

  const openNew  = () => { setForm(EMPTY_FORM); setEditing(null); setShowForm(true) }
  const openEdit = (d) => { setForm({ ...d }); setEditing(d.id); setShowForm(true) }
  const openProfile = (d) => window.api.donors.get(d.id).then(setProfile)

  const handleSave = async () => {
    setSaving(true)
    const data = { ...form, is_anonymous: form.is_anonymous ? 1 : 0 }
    if (editing) await window.api.donors.update(editing, data)
    else         await window.api.donors.create(data)
    setSaving(false); setShowForm(false); load()
  }

  const handleGenerateAck = async (donor) => {
    setGenAck(true)
    const result = await window.api.donors.generateAck(donor.id)
    setGenAck(false)
    if (result.success) alert(`Acknowledgement saved to:\n${result.filePath}`)
    else if (result.error) alert(`Failed to generate PDF: ${result.error}`)
  }

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="p-8">
      <PageHeader
        title="Donor Management"
        subtitle={`${donors.length} donor${donors.length !== 1 ? 's' : ''}`}
        action={<button className="btn-primary" onClick={openNew}>+ Add Donor</button>}
      />

      <div className="flex gap-3 mb-5">
        <input
          className="input max-w-xs" placeholder="Search by name, phone, email…"
          value={search} onChange={e => setSearch(e.target.value)}
        />
        <select className="select w-44" value={typeFilter} onChange={e => setType(e.target.value)}>
          <option value="">All Types</option>
          <option value="individual">Individual</option>
          <option value="organisation">Organisation</option>
          <option value="anonymous">Anonymous</option>
        </select>
      </div>

      {donors.length === 0
        ? <EmptyState message="No donors found." action={<button className="btn-primary" onClick={openNew}>Add First Donor</button>} />
        : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Name','Type','Phone','Email','Total Contributed',''].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {donors.map(d => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">
                      <button onClick={() => openProfile(d)} className="hover:text-brand-700 text-left">
                        {d.is_anonymous ? `${d.name} (Anon.)` : d.name}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-gray-500 capitalize">{d.type}</td>
                    <td className="px-4 py-3 text-gray-500">{d.phone || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{d.email || '—'}</td>
                    <td className="px-4 py-3 font-medium text-green-700">{naira(d.totalContributed)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(d)} className="text-xs text-blue-600 hover:underline">Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }

      {showForm && (
        <Modal title={editing ? 'Edit Donor' : 'Add New Donor'} onClose={() => setShowForm(false)}>
          <div className="space-y-4">
            <div>
              <label className="label">Full Name / Organisation</label>
              <input className="input" value={form.name} onChange={f('name')} />
            </div>
            <div>
              <label className="label">Type</label>
              <select className="select" value={form.type} onChange={f('type')}>
                <option value="individual">Individual</option>
                <option value="organisation">Organisation</option>
                <option value="anonymous">Anonymous</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Phone</label>
                <input className="input" value={form.phone} onChange={f('phone')} />
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input" value={form.email} onChange={f('email')} />
              </div>
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={form.notes} onChange={f('notes')} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!form.is_anonymous}
                onChange={e => setForm(p => ({ ...p, is_anonymous: e.target.checked ? 1 : 0 }))} />
              Flag as anonymous (name hidden in public reports)
            </label>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving || !form.name}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Donor'}
            </button>
          </div>
        </Modal>
      )}

      {profile && (
        <Modal title={profile.name} onClose={() => setProfile(null)} wide>
          <div className="space-y-5 text-sm">

            <div className="flex gap-8">
              <div><p className="text-xs text-gray-400">Total Fulfilled</p><p className="font-bold text-green-700 text-lg">{naira(profile.totalFulfilled)}</p></div>
              <div><p className="text-xs text-gray-400">Active Subscriptions / cycle</p><p className="font-bold text-blue-700 text-lg">{naira(profile.totalSubscribed)}</p></div>
            </div>
            {profile.fulfillments?.length > 0 && (
              <div>
                <p className="font-semibold mb-2">One-time Contributions</p>
                <div className="space-y-1">
                  {profile.fulfillments.map(f => (
                    <div key={f.id} className="flex justify-between py-1 border-b border-gray-50">
                      <span>{f.package_name}</span>
                      <span>{shortDate(f.date_fulfilled)} &nbsp; <strong>{naira(f.amount_paid)}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {profile.subscriptions?.length > 0 && (
              <div>
                <p className="font-semibold mb-2">Recurring Subscriptions</p>
                <div className="space-y-1">
                  {profile.subscriptions.map(s => (
                    <div key={s.id} className="flex justify-between py-1 border-b border-gray-50">
                      <span>{s.package_name}</span>
                      <span className="capitalize">{naira(s.amount_per_cycle)}/{s.frequency} &nbsp;
                        <span className={`badge text-xs ${s.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{s.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end mt-6 pt-4 border-t border-gray-100">
            <button className="btn-primary" onClick={() => handleGenerateAck(profile)} disabled={genAck}>
              {genAck ? 'Generating…' : '↓ Generate Acknowledgement PDF'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
