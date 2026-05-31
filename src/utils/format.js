export function naira(n) {
  if (n == null) return '₦0'
  return '₦' + Number(n).toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

export function shortDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function tierLabel(tier) {
  return { long_term: 'Long-term', medium_term: 'Medium-term', short_term: 'Short-term' }[tier] ?? tier
}

export function freqLabel(f) {
  return {
    one_time: 'One-time', monthly: 'Monthly', quarterly: 'Quarterly',
    annual: 'Annual', per_season: 'Per Season', per_cycle: 'Per Cycle',
  }[f] ?? f
}

export function statusColor(status) {
  return {
    'Unfunded':        'bg-red-100 text-red-700',
    'Partially Funded':'bg-yellow-100 text-yellow-700',
    'Fully Funded':    'bg-blue-100 text-blue-700',
    'Fulfilled':       'bg-green-100 text-green-700',
    active:            'bg-green-100 text-green-700',
    lapsed:            'bg-red-100 text-red-700',
    paused:            'bg-yellow-100 text-yellow-700',
    ended:             'bg-gray-100 text-gray-600',
  }[status] ?? 'bg-gray-100 text-gray-600'
}
