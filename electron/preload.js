const { contextBridge, ipcRenderer } = require('electron')

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args)

contextBridge.exposeInMainWorld('api', {
  // Packages
  packages: {
    list:    (filters) => invoke('packages:list', filters),
    get:     (id)      => invoke('packages:get', id),
    create:  (data)    => invoke('packages:create', data),
    update:  (id, data)=> invoke('packages:update', id, data),
    archive: (id)      => invoke('packages:archive', id),
  },
  // Donors
  donors: {
    list:        (filters) => invoke('donors:list', filters),
    get:         (id)      => invoke('donors:get', id),
    create:      (data)    => invoke('donors:create', data),
    update:      (id, data)=> invoke('donors:update', id, data),
    generateAck: (id)      => invoke('donors:generateAck', id),
  },
  // Fulfillments
  fulfillments: {
    list:   (filters) => invoke('fulfillments:list', filters),
    create: (data)    => invoke('fulfillments:create', data),
    update: (id, data)=> invoke('fulfillments:update', id, data),
    remove: (id)      => invoke('fulfillments:remove', id),
  },
  // Subscriptions
  subscriptions: {
    list:          (filters) => invoke('subscriptions:list', filters),
    get:           (id)      => invoke('subscriptions:get', id),
    create:        (data)    => invoke('subscriptions:create', data),
    update:        (id, data)=> invoke('subscriptions:update', id, data),
    confirmPayment:(id, data)=> invoke('subscriptions:confirmPayment', id, data),
    payments:      (id)      => invoke('subscriptions:payments', id),
  },
  // Dashboard
  dashboard: {
    summary:        () => invoke('dashboard:summary'),
    upcomingRenewals:() => invoke('dashboard:upcomingRenewals'),
    recentActivity: () => invoke('dashboard:recentActivity'),
    tierBreakdown:  () => invoke('dashboard:tierBreakdown'),
    categoryBreakdown:() => invoke('dashboard:categoryBreakdown'),
  },
  // Reports
  reports: {
    fundingGap:           ()       => invoke('reports:fundingGap'),
    donorSummary:         (filters)=> invoke('reports:donorSummary', filters),
    packageStatus:        ()       => invoke('reports:packageStatus'),
    subscriptionForecast: (months) => invoke('reports:subscriptionForecast', months),
    exportExcel:          ()       => invoke('reports:exportExcel'),
  },
  // Backup
  backup: {
    export: () => invoke('backup:export'),
  },
})
