const Database = require('better-sqlite3')
const path = require('path')
const { app } = require('electron')

let db

function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'bidaaya.db')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  createTables()
  seedPackages()
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS packages (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      tier          TEXT    NOT NULL CHECK(tier IN ('long_term','medium_term','short_term')),
      category      TEXT    NOT NULL CHECK(category IN ('Agriculture','Infrastructure','Education','Technology')),
      description   TEXT,
      impact        TEXT,
      cost          REAL    NOT NULL DEFAULT 0,
      frequency     TEXT    NOT NULL CHECK(frequency IN ('one_time','monthly','quarterly','annual','per_season','per_cycle')),
      sadaqah_type  TEXT    NOT NULL CHECK(sadaqah_type IN ('jariyah','ongoing','immediate')),
      status        TEXT    NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived')),
      created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS donors (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      phone         TEXT,
      email         TEXT,
      type          TEXT    NOT NULL DEFAULT 'individual' CHECK(type IN ('individual','organisation','anonymous')),
      notes         TEXT,
      is_anonymous  INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fulfillments (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      package_id        INTEGER NOT NULL REFERENCES packages(id),
      donor_id          INTEGER NOT NULL REFERENCES donors(id),
      amount_paid       REAL    NOT NULL DEFAULT 0,
      date_fulfilled    TEXT    NOT NULL,
      notes             TEXT,
      is_fully_fulfilled INTEGER NOT NULL DEFAULT 0,
      created_at        TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      package_id       INTEGER NOT NULL REFERENCES packages(id),
      donor_id         INTEGER NOT NULL REFERENCES donors(id),
      amount_per_cycle REAL    NOT NULL DEFAULT 0,
      frequency        TEXT    NOT NULL CHECK(frequency IN ('monthly','quarterly','annual')),
      start_date       TEXT    NOT NULL,
      last_payment_date TEXT,
      next_due_date    TEXT,
      status           TEXT    NOT NULL DEFAULT 'active' CHECK(status IN ('active','lapsed','paused','ended')),
      notes            TEXT,
      created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at       TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS subscription_payments (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      subscription_id INTEGER NOT NULL REFERENCES subscriptions(id),
      amount_paid     REAL    NOT NULL,
      date_paid       TEXT    NOT NULL,
      notes           TEXT,
      created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      type        TEXT NOT NULL,
      description TEXT NOT NULL,
      ref_id      INTEGER,
      ref_table   TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
}

// ─── seed data ───────────────────────────────────────────────────────────────

const SEED_PACKAGES = [
  // ── LONG-TERM  (Sadaqah Jariyah, one-time capital items) ──────────────────
  { name: 'Land acquisition unit',           tier: 'long_term', category: 'Infrastructure', description: 'Purchase of agricultural land for the institute site',             cost: 0,       frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Borehole & water system',         tier: 'long_term', category: 'Infrastructure', description: 'Full borehole drilling and on-site water distribution system',     cost: 3500000, frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Solar power system',              tier: 'long_term', category: 'Infrastructure', description: 'Off-grid solar installation powering the entire facility',         cost: 2000000, frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Greenhouse structure',            tier: 'long_term', category: 'Agriculture',    description: 'Permanent steel-frame greenhouse for year-round crop production',  cost: 1200000, frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Hostel block',                    tier: 'long_term', category: 'Education',      description: 'Dormitory building for vulnerable youth residents',                cost: 0,       frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Vocational workshop building',    tier: 'long_term', category: 'Education',      description: 'Dedicated technical training and workshop space',                  cost: 0,       frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Perimeter fencing',              tier: 'long_term', category: 'Infrastructure', description: 'Full-site security fencing around the institute perimeter',        cost: 800000,  frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Irrigation system',              tier: 'long_term', category: 'Agriculture',    description: 'Drip and overhead irrigation network for all growing areas',       cost: 600000,  frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Prayer facility',                tier: 'long_term', category: 'Infrastructure', description: 'Mosque or musalla for residents and staff',                        cost: 0,       frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Storage facility',               tier: 'long_term', category: 'Infrastructure', description: 'Warehouse for agricultural equipment and produce',                 cost: 0,       frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Processing facility',            tier: 'long_term', category: 'Agriculture',    description: 'Food processing and packaging building for produce',               cost: 0,       frequency: 'one_time',   sadaqah_type: 'jariyah' },
  { name: 'Hydroponic system installation', tier: 'long_term', category: 'Agriculture',    description: 'Permanent NFT/DWC hydroponic infrastructure for intensive growing', cost: 900000,  frequency: 'one_time',   sadaqah_type: 'jariyah' },

  // ── MEDIUM-TERM  (Ongoing Sadaqah, periodic or per-unit assets) ───────────
  { name: 'Poultry unit — 100 birds',         tier: 'medium_term', category: 'Agriculture',    description: 'Full broiler or layer flock setup — cost per cycle',                          cost: 350000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Goat rearing unit — 10 goats',     tier: 'medium_term', category: 'Agriculture',    description: 'Starter herd with shelter and feeding equipment',                              cost: 500000, frequency: 'one_time',  sadaqah_type: 'ongoing' },
  { name: 'Fish farming pond/tank unit',       tier: 'medium_term', category: 'Agriculture',    description: 'Catfish or tilapia production system — cost per pond or tank setup',          cost: 400000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Feed production equipment set',     tier: 'medium_term', category: 'Agriculture',    description: 'Hammer mill, mixer, and pelletizer for on-site feed production',              cost: 600000, frequency: 'one_time',  sadaqah_type: 'ongoing' },
  { name: 'Solar battery bank',               tier: 'medium_term', category: 'Infrastructure', description: 'Battery storage bank for solar system — replacement every 5–7 years',        cost: 400000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Water storage tanks — 10,000L',    tier: 'medium_term', category: 'Infrastructure', description: 'Poly water storage tanks — cost per 10,000L unit',                           cost: 150000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Computer lab unit — 5 computers',  tier: 'medium_term', category: 'Education',      description: 'Desktop computers and networking equipment — refresh every 3–5 years',        cost: 600000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Embedded systems kit — per trainee', tier: 'medium_term', category: 'Technology',   description: 'Microcontroller boards and sensors for one trainee',                          cost: 45000,  frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Workshop tool set',                 tier: 'medium_term', category: 'Technology',    description: 'Hand tools, power tools, and bench equipment — replacement every few years',  cost: 250000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Hostel furniture set — 10 beds',   tier: 'medium_term', category: 'Education',      description: 'Bunk beds, mattresses, and lockers — cost per 10-bed set',                   cost: 300000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },
  { name: 'Generator backup power',            tier: 'medium_term', category: 'Infrastructure', description: 'Diesel or gas backup generator for the facility',                             cost: 500000, frequency: 'one_time',  sadaqah_type: 'ongoing' },
  { name: 'Cattle unit — 2 animals',          tier: 'medium_term', category: 'Agriculture',    description: 'Starter cattle pair with shelter — cost per unit',                            cost: 600000, frequency: 'per_cycle', sadaqah_type: 'ongoing' },

  // ── SHORT-TERM  (Immediate Sadaqah, recurring operational costs) ──────────
  { name: 'Student sponsorship',          tier: 'short_term', category: 'Education',      description: 'Full monthly support for one youth resident',              cost: 25000, frequency: 'monthly',    sadaqah_type: 'immediate' },
  { name: 'Poultry feed — monthly',       tier: 'short_term', category: 'Agriculture',    description: 'Monthly feed supply for a 100-bird poultry flock',         cost: 80000, frequency: 'monthly',    sadaqah_type: 'immediate' },
  { name: 'Fish feed — monthly',          tier: 'short_term', category: 'Agriculture',    description: 'Monthly feed supply for one fish pond unit',               cost: 60000, frequency: 'monthly',    sadaqah_type: 'immediate' },
  { name: 'Crop seeds and seedlings',     tier: 'short_term', category: 'Agriculture',    description: 'Seeds and seedlings package for one planting season',      cost: 30000, frequency: 'per_season', sadaqah_type: 'immediate' },
  { name: 'Fertilizers and soil inputs',  tier: 'short_term', category: 'Agriculture',    description: 'Fertilizers and soil amendment inputs for one growing season', cost: 40000, frequency: 'per_season', sadaqah_type: 'immediate' },
  { name: 'Goat medication pack',         tier: 'short_term', category: 'Agriculture',    description: 'Deworming and vaccination pack for a 10-goat herd',        cost: 20000, frequency: 'quarterly',  sadaqah_type: 'immediate' },
  { name: 'Fuel supply — monthly',        tier: 'short_term', category: 'Infrastructure', description: 'Monthly diesel and petrol supply for generators and vehicles', cost: 35000, frequency: 'monthly',    sadaqah_type: 'immediate' },
  { name: 'Student uniforms and clothing', tier: 'short_term', category: 'Education',     description: 'Full uniform set per student — supplied per intake',        cost: 15000, frequency: 'per_cycle',  sadaqah_type: 'immediate' },
  { name: 'Learning materials pack',      tier: 'short_term', category: 'Education',      description: 'Books and stationery per student per term',                 cost: 10000, frequency: 'per_cycle',  sadaqah_type: 'immediate' },
  { name: 'Internet access — monthly',    tier: 'short_term', category: 'Technology',     description: 'Monthly broadband internet connectivity for the facility',  cost: 25000, frequency: 'monthly',    sadaqah_type: 'immediate' },
  { name: 'Food supplies — weekly',       tier: 'short_term', category: 'Education',      description: 'Weekly food provision for all hostel residents',            cost: 50000, frequency: 'per_cycle',  sadaqah_type: 'immediate' },
  { name: 'Hygiene materials — monthly',  tier: 'short_term', category: 'Education',      description: 'Monthly sanitation and hygiene supplies for the facility',  cost: 12000, frequency: 'monthly',    sadaqah_type: 'immediate' },
]

function seedPackages() {
  const insert = db.prepare(`
    INSERT INTO packages (name, tier, category, description, impact, cost, frequency, sadaqah_type)
    SELECT @name, @tier, @category, @description, '', @cost, @frequency, @sadaqah_type
    WHERE NOT EXISTS (SELECT 1 FROM packages WHERE name = @name)
  `)
  const seedAll = db.transaction(() => {
    for (const pkg of SEED_PACKAGES) insert.run(pkg)
  })
  seedAll()
}

// ─── helpers ────────────────────────────────────────────────────────────────

function now() {
  return new Date().toISOString()
}

function logActivity(type, description, refId, refTable) {
  db.prepare(`INSERT INTO activity_log (type, description, ref_id, ref_table) VALUES (?,?,?,?)`)
    .run(type, description, refId ?? null, refTable ?? null)
}

function calcNextDue(startDate, frequency, lastPayment) {
  const base = lastPayment ? new Date(lastPayment) : new Date(startDate)
  const d = new Date(base)
  if (frequency === 'monthly')   d.setMonth(d.getMonth() + 1)
  if (frequency === 'quarterly') d.setMonth(d.getMonth() + 3)
  if (frequency === 'annual')    d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

function packageFundingStatus(pkg) {
  const fulfilled = db.prepare(
    `SELECT COALESCE(SUM(amount_paid),0) as total FROM fulfillments WHERE package_id = ?`
  ).get(pkg.id).total

  const subscribed = db.prepare(
    `SELECT COALESCE(SUM(amount_per_cycle),0) as total FROM subscriptions WHERE package_id = ? AND status = 'active'`
  ).get(pkg.id).total

  if (pkg.frequency === 'one_time') {
    if (fulfilled <= 0) return 'Unfunded'
    if (fulfilled >= pkg.cost) return 'Fulfilled'
    return 'Partially Funded'
  } else {
    if (subscribed <= 0) return 'Unfunded'
    if (subscribed >= pkg.cost) return 'Fully Funded'
    return 'Partially Funded'
  }
}

// ─── IPC handlers ────────────────────────────────────────────────────────────

function registerHandlers(ipcMain) {

  // ── PACKAGES ──────────────────────────────────────────────────────────────

  ipcMain.handle('packages:list', (_, filters = {}) => {
    let sql = `SELECT * FROM packages WHERE 1=1`
    const params = []
    if (filters.status)   { sql += ` AND status = ?`;   params.push(filters.status) }
    if (filters.tier)     { sql += ` AND tier = ?`;     params.push(filters.tier) }
    if (filters.category) { sql += ` AND category = ?`; params.push(filters.category) }
    sql += ` ORDER BY created_at DESC`
    const rows = db.prepare(sql).all(...params)
    return rows.map(p => ({ ...p, fundingStatus: packageFundingStatus(p) }))
  })

  ipcMain.handle('packages:get', (_, id) => {
    const pkg = db.prepare(`SELECT * FROM packages WHERE id = ?`).get(id)
    if (!pkg) return null
    const fulfillments = db.prepare(
      `SELECT f.*, d.name as donor_name FROM fulfillments f JOIN donors d ON d.id = f.donor_id WHERE f.package_id = ?`
    ).all(id)
    const subscriptions = db.prepare(
      `SELECT s.*, d.name as donor_name FROM subscriptions s JOIN donors d ON d.id = s.donor_id WHERE s.package_id = ?`
    ).all(id)
    const totalFulfilled = fulfillments.reduce((s, f) => s + f.amount_paid, 0)
    const totalSubscribed = subscriptions.filter(s => s.status === 'active').reduce((s, sub) => s + sub.amount_per_cycle, 0)
    return { ...pkg, fulfillments, subscriptions, totalFulfilled, totalSubscribed, fundingStatus: packageFundingStatus(pkg) }
  })

  ipcMain.handle('packages:create', (_, data) => {
    const stmt = db.prepare(`
      INSERT INTO packages (name, tier, category, description, impact, cost, frequency, sadaqah_type)
      VALUES (@name, @tier, @category, @description, @impact, @cost, @frequency, @sadaqah_type)
    `)
    const result = stmt.run(data)
    logActivity('package_created', `Package created: ${data.name}`, result.lastInsertRowid, 'packages')
    return { id: result.lastInsertRowid }
  })

  ipcMain.handle('packages:update', (_, id, data) => {
    db.prepare(`
      UPDATE packages SET name=@name, tier=@tier, category=@category, description=@description,
        impact=@impact, cost=@cost, frequency=@frequency, sadaqah_type=@sadaqah_type, updated_at=@updated_at
      WHERE id=@id
    `).run({ ...data, id, updated_at: now() })
    return { success: true }
  })

  ipcMain.handle('packages:archive', (_, id) => {
    db.prepare(`UPDATE packages SET status='archived', updated_at=? WHERE id=?`).run(now(), id)
    return { success: true }
  })

  // ── DONORS ────────────────────────────────────────────────────────────────

  ipcMain.handle('donors:list', (_, filters = {}) => {
    let sql = `SELECT * FROM donors WHERE 1=1`
    const params = []
    if (filters.search) {
      sql += ` AND (name LIKE ? OR phone LIKE ? OR email LIKE ?)`
      const q = `%${filters.search}%`
      params.push(q, q, q)
    }
    if (filters.type) { sql += ` AND type = ?`; params.push(filters.type) }
    sql += ` ORDER BY name ASC`
    const rows = db.prepare(sql).all(...params)
    return rows.map(d => {
      const total = db.prepare(
        `SELECT COALESCE(SUM(amount_paid),0) as t FROM fulfillments WHERE donor_id = ?`
      ).get(d.id).t +
      db.prepare(
        `SELECT COALESCE(SUM(amount_per_cycle),0) as t FROM subscriptions WHERE donor_id = ? AND status='active'`
      ).get(d.id).t
      return { ...d, totalContributed: total }
    })
  })

  ipcMain.handle('donors:get', (_, id) => {
    const donor = db.prepare(`SELECT * FROM donors WHERE id = ?`).get(id)
    if (!donor) return null
    const fulfillments = db.prepare(
      `SELECT f.*, p.name as package_name FROM fulfillments f JOIN packages p ON p.id = f.package_id WHERE f.donor_id = ?`
    ).all(id)
    const subscriptions = db.prepare(
      `SELECT s.*, p.name as package_name FROM subscriptions s JOIN packages p ON p.id = s.package_id WHERE s.donor_id = ?`
    ).all(id)
    const totalFulfilled = fulfillments.reduce((s, f) => s + f.amount_paid, 0)
    const totalSubscribed = subscriptions.filter(s => s.status === 'active').reduce((s, sub) => s + sub.amount_per_cycle, 0)
    return { ...donor, fulfillments, subscriptions, totalFulfilled, totalSubscribed }
  })

  ipcMain.handle('donors:create', (_, data) => {
    const result = db.prepare(`
      INSERT INTO donors (name, phone, email, type, notes, is_anonymous)
      VALUES (@name, @phone, @email, @type, @notes, @is_anonymous)
    `).run(data)
    logActivity('donor_created', `Donor added: ${data.name}`, result.lastInsertRowid, 'donors')
    return { id: result.lastInsertRowid }
  })

  ipcMain.handle('donors:update', (_, id, data) => {
    db.prepare(`
      UPDATE donors SET name=@name, phone=@phone, email=@email, type=@type, notes=@notes,
        is_anonymous=@is_anonymous, updated_at=@updated_at WHERE id=@id
    `).run({ ...data, id, updated_at: now() })
    return { success: true }
  })

  // ── FULFILLMENTS ──────────────────────────────────────────────────────────

  ipcMain.handle('fulfillments:list', (_, filters = {}) => {
    let sql = `
      SELECT f.*, p.name as package_name, p.cost as package_cost, d.name as donor_name
      FROM fulfillments f
      JOIN packages p ON p.id = f.package_id
      JOIN donors d ON d.id = f.donor_id
      WHERE 1=1`
    const params = []
    if (filters.package_id) { sql += ` AND f.package_id = ?`; params.push(filters.package_id) }
    if (filters.donor_id)   { sql += ` AND f.donor_id = ?`;   params.push(filters.donor_id) }
    sql += ` ORDER BY f.date_fulfilled DESC`
    return db.prepare(sql).all(...params)
  })

  ipcMain.handle('fulfillments:create', (_, data) => {
    const result = db.prepare(`
      INSERT INTO fulfillments (package_id, donor_id, amount_paid, date_fulfilled, notes)
      VALUES (@package_id, @donor_id, @amount_paid, @date_fulfilled, @notes)
    `).run(data)

    // Check if package is now fully fulfilled
    const pkg = db.prepare(`SELECT * FROM packages WHERE id = ?`).get(data.package_id)
    const total = db.prepare(
      `SELECT COALESCE(SUM(amount_paid),0) as t FROM fulfillments WHERE package_id = ?`
    ).get(data.package_id).t
    if (total >= pkg.cost) {
      db.prepare(`UPDATE fulfillments SET is_fully_fulfilled=1 WHERE package_id=?`).run(data.package_id)
    }

    const donor = db.prepare(`SELECT name FROM donors WHERE id=?`).get(data.donor_id)
    logActivity('fulfillment_recorded',
      `Fulfillment recorded: ${pkg.name} by ${donor.name} — ₦${data.amount_paid.toLocaleString()}`,
      result.lastInsertRowid, 'fulfillments')
    return { id: result.lastInsertRowid }
  })

  ipcMain.handle('fulfillments:update', (_, id, data) => {
    db.prepare(`
      UPDATE fulfillments SET amount_paid=@amount_paid, date_fulfilled=@date_fulfilled,
        notes=@notes, updated_at=@updated_at WHERE id=@id
    `).run({ ...data, id, updated_at: now() })
    return { success: true }
  })

  ipcMain.handle('fulfillments:remove', (_, id) => {
    db.prepare(`DELETE FROM fulfillments WHERE id=?`).run(id)
    return { success: true }
  })

  // ── SUBSCRIPTIONS ─────────────────────────────────────────────────────────

  ipcMain.handle('subscriptions:list', (_, filters = {}) => {
    let sql = `
      SELECT s.*, p.name as package_name, p.cost as package_cost, d.name as donor_name
      FROM subscriptions s
      JOIN packages p ON p.id = s.package_id
      JOIN donors d ON d.id = s.donor_id
      WHERE 1=1`
    const params = []
    if (filters.package_id) { sql += ` AND s.package_id = ?`; params.push(filters.package_id) }
    if (filters.donor_id)   { sql += ` AND s.donor_id = ?`;   params.push(filters.donor_id) }
    if (filters.status)     { sql += ` AND s.status = ?`;     params.push(filters.status) }
    sql += ` ORDER BY s.next_due_date ASC`
    return db.prepare(sql).all(...params)
  })

  ipcMain.handle('subscriptions:get', (_, id) => {
    return db.prepare(`
      SELECT s.*, p.name as package_name, p.cost as package_cost, d.name as donor_name
      FROM subscriptions s JOIN packages p ON p.id=s.package_id JOIN donors d ON d.id=s.donor_id
      WHERE s.id=?`).get(id)
  })

  ipcMain.handle('subscriptions:create', (_, data) => {
    const nextDue = calcNextDue(data.start_date, data.frequency, null)
    const result = db.prepare(`
      INSERT INTO subscriptions (package_id, donor_id, amount_per_cycle, frequency, start_date, next_due_date, status, notes)
      VALUES (@package_id, @donor_id, @amount_per_cycle, @frequency, @start_date, @next_due_date, 'active', @notes)
    `).run({ ...data, next_due_date: nextDue })

    const pkg = db.prepare(`SELECT name FROM packages WHERE id=?`).get(data.package_id)
    const donor = db.prepare(`SELECT name FROM donors WHERE id=?`).get(data.donor_id)
    logActivity('subscription_created',
      `Subscription: ${donor.name} → ${pkg.name} ₦${data.amount_per_cycle}/${data.frequency}`,
      result.lastInsertRowid, 'subscriptions')
    return { id: result.lastInsertRowid }
  })

  ipcMain.handle('subscriptions:update', (_, id, data) => {
    db.prepare(`
      UPDATE subscriptions SET amount_per_cycle=@amount_per_cycle, frequency=@frequency,
        status=@status, notes=@notes, updated_at=@updated_at WHERE id=@id
    `).run({ ...data, id, updated_at: now() })
    return { success: true }
  })

  ipcMain.handle('subscriptions:confirmPayment', (_, id, data) => {
    const sub = db.prepare(`SELECT * FROM subscriptions WHERE id=?`).get(id)
    const nextDue = calcNextDue(sub.start_date, sub.frequency, data.date_paid)
    db.prepare(`
      UPDATE subscriptions SET last_payment_date=?, next_due_date=?, status='active', updated_at=? WHERE id=?
    `).run(data.date_paid, nextDue, now(), id)
    db.prepare(`
      INSERT INTO subscription_payments (subscription_id, amount_paid, date_paid, notes)
      VALUES (?,?,?,?)
    `).run(id, data.amount_paid, data.date_paid, data.notes ?? null)

    const donor = db.prepare(`SELECT name FROM donors WHERE id=?`).get(sub.donor_id)
    const pkg = db.prepare(`SELECT name FROM packages WHERE id=?`).get(sub.package_id)
    logActivity('payment_confirmed',
      `Payment confirmed: ${donor.name} → ${pkg.name} ₦${data.amount_paid}`,
      id, 'subscriptions')
    return { success: true, nextDue }
  })

  ipcMain.handle('subscriptions:payments', (_, id) => {
    return db.prepare(`SELECT * FROM subscription_payments WHERE subscription_id=? ORDER BY date_paid DESC`).all(id)
  })

  // ── DASHBOARD ─────────────────────────────────────────────────────────────

  ipcMain.handle('dashboard:summary', () => {
    const totalPackages    = db.prepare(`SELECT COUNT(*) as n FROM packages WHERE status='active'`).get().n
    const totalFulfilled   = db.prepare(`
      SELECT COUNT(DISTINCT package_id) as n FROM fulfillments f
      JOIN packages p ON p.id=f.package_id
      WHERE p.frequency='one_time'
      GROUP BY package_id HAVING SUM(f.amount_paid) >= p.cost
    `).all().length

    const activeSubscriptions = db.prepare(`SELECT COUNT(*) as n FROM subscriptions WHERE status='active'`).get().n

    // Funding gap: sum of (cost - subscribed) for recurring unfulfilled
    const recurringGap = db.prepare(`
      SELECT COALESCE(SUM(p.cost - COALESCE(s.total,0)),0) as gap
      FROM packages p
      LEFT JOIN (
        SELECT package_id, SUM(amount_per_cycle) as total
        FROM subscriptions WHERE status='active' GROUP BY package_id
      ) s ON s.package_id = p.id
      WHERE p.status='active' AND p.frequency != 'one_time'
        AND COALESCE(s.total,0) < p.cost
    `).get().gap

    const oneTimeGap = db.prepare(`
      SELECT COALESCE(SUM(p.cost - COALESCE(f.total,0)),0) as gap
      FROM packages p
      LEFT JOIN (
        SELECT package_id, SUM(amount_paid) as total FROM fulfillments GROUP BY package_id
      ) f ON f.package_id = p.id
      WHERE p.status='active' AND p.frequency='one_time'
        AND COALESCE(f.total,0) < p.cost
    `).get().gap

    return { totalPackages, totalFulfilled, activeSubscriptions, totalGap: recurringGap + oneTimeGap }
  })

  ipcMain.handle('dashboard:upcomingRenewals', () => {
    const today = new Date().toISOString().slice(0, 10)
    const d30   = new Date(Date.now() + 30*864e5).toISOString().slice(0, 10)
    const d60   = new Date(Date.now() + 60*864e5).toISOString().slice(0, 10)
    const d90   = new Date(Date.now() + 90*864e5).toISOString().slice(0, 10)

    return db.prepare(`
      SELECT s.*, p.name as package_name, d.name as donor_name,
        CASE
          WHEN s.next_due_date < ? THEN 'overdue'
          WHEN s.next_due_date <= ? THEN 'due_30'
          WHEN s.next_due_date <= ? THEN 'due_60'
          WHEN s.next_due_date <= ? THEN 'due_90'
        END as urgency
      FROM subscriptions s
      JOIN packages p ON p.id=s.package_id
      JOIN donors d ON d.id=s.donor_id
      WHERE s.status='active' AND s.next_due_date <= ?
      ORDER BY s.next_due_date ASC
    `).all(today, d30, d60, d90, d90)
  })

  ipcMain.handle('dashboard:recentActivity', () => {
    return db.prepare(`SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 10`).all()
  })

  ipcMain.handle('dashboard:tierBreakdown', () => {
    return db.prepare(`
      SELECT tier, COUNT(*) as count,
        SUM(cost) as total_cost,
        COALESCE(SUM(f.total),0) as total_fulfilled
      FROM packages p
      LEFT JOIN (SELECT package_id, SUM(amount_paid) as total FROM fulfillments GROUP BY package_id) f
        ON f.package_id = p.id
      WHERE p.status='active'
      GROUP BY tier
    `).all()
  })

  ipcMain.handle('dashboard:categoryBreakdown', () => {
    return db.prepare(`
      SELECT category, COUNT(*) as count, SUM(cost) as total_cost
      FROM packages WHERE status='active'
      GROUP BY category
    `).all()
  })

  // ── REPORTS ───────────────────────────────────────────────────────────────

  ipcMain.handle('reports:fundingGap', () => {
    return db.prepare(`
      SELECT p.*,
        COALESCE(f.total,0) as total_fulfilled,
        COALESCE(s.total,0) as total_subscribed,
        CASE
          WHEN p.frequency='one_time' THEN p.cost - COALESCE(f.total,0)
          ELSE p.cost - COALESCE(s.total,0)
        END as gap
      FROM packages p
      LEFT JOIN (SELECT package_id, SUM(amount_paid) as total FROM fulfillments GROUP BY package_id) f ON f.package_id=p.id
      LEFT JOIN (SELECT package_id, SUM(amount_per_cycle) as total FROM subscriptions WHERE status='active' GROUP BY package_id) s ON s.package_id=p.id
      WHERE p.status='active'
      HAVING gap > 0
      ORDER BY gap DESC
    `).all()
  })

  ipcMain.handle('reports:donorSummary', (_, filters = {}) => {
    return db.prepare(`
      SELECT d.*,
        COALESCE(f.total,0) as total_fulfillments,
        COALESCE(s.total,0) as total_subscriptions,
        COALESCE(f.total,0) + COALESCE(s.total,0) as grand_total
      FROM donors d
      LEFT JOIN (SELECT donor_id, SUM(amount_paid) as total FROM fulfillments GROUP BY donor_id) f ON f.donor_id=d.id
      LEFT JOIN (SELECT donor_id, SUM(amount_per_cycle) as total FROM subscriptions WHERE status='active' GROUP BY donor_id) s ON s.donor_id=d.id
      ORDER BY grand_total DESC
    `).all()
  })

  ipcMain.handle('reports:packageStatus', () => {
    const packages = db.prepare(`SELECT * FROM packages WHERE status='active' ORDER BY tier, category`).all()
    return packages.map(p => ({ ...p, fundingStatus: packageFundingStatus(p) }))
  })

  ipcMain.handle('reports:subscriptionForecast', (_, months = 3) => {
    const subs = db.prepare(`
      SELECT s.*, p.name as package_name
      FROM subscriptions s JOIN packages p ON p.id=s.package_id
      WHERE s.status='active'
    `).all()

    const forecast = []
    const today = new Date()
    for (let m = 0; m < months; m++) {
      const monthDate = new Date(today.getFullYear(), today.getMonth() + m, 1)
      const label = monthDate.toLocaleString('default', { month: 'long', year: 'numeric' })
      let expected = 0
      subs.forEach(s => {
        if (s.frequency === 'monthly') expected += s.amount_per_cycle
        else if (s.frequency === 'quarterly' && m % 3 === 0) expected += s.amount_per_cycle
        else if (s.frequency === 'annual' && m === 0) expected += s.amount_per_cycle
      })
      forecast.push({ month: label, expected })
    }
    return forecast
  })
}

// ─── Excel export ────────────────────────────────────────────────────────────

async function exportAllToExcel(filePath) {
  const ExcelJS = require('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Bidaaya DMS'
  wb.created = new Date()

  function applyHeader(ws) {
    const row = ws.getRow(1)
    row.font      = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    row.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF166534' } }
    row.alignment = { vertical: 'middle' }
    row.height    = 22
  }

  const ws1 = wb.addWorksheet('Packages')
  ws1.columns = [
    { header: 'ID',           key: 'id',           width: 6  },
    { header: 'Name',         key: 'name',         width: 35 },
    { header: 'Tier',         key: 'tier',         width: 14 },
    { header: 'Category',     key: 'category',     width: 16 },
    { header: 'Description',  key: 'description',  width: 40 },
    { header: 'Impact',       key: 'impact',       width: 40 },
    { header: 'Cost (₦)',     key: 'cost',         width: 14 },
    { header: 'Frequency',    key: 'frequency',    width: 12 },
    { header: 'Sadaqah Type', key: 'sadaqah_type', width: 14 },
    { header: 'Status',       key: 'status',       width: 10 },
    { header: 'Created',      key: 'created_at',   width: 22 },
  ]
  db.prepare('SELECT * FROM packages ORDER BY id').all().forEach(r => ws1.addRow(r))
  applyHeader(ws1)

  const ws2 = wb.addWorksheet('Donors')
  ws2.columns = [
    { header: 'ID',        key: 'id',           width: 6  },
    { header: 'Name',      key: 'name',         width: 30 },
    { header: 'Phone',     key: 'phone',        width: 18 },
    { header: 'Email',     key: 'email',        width: 25 },
    { header: 'Type',      key: 'type',         width: 14 },
    { header: 'Anonymous', key: 'is_anonymous', width: 11 },
    { header: 'Notes',     key: 'notes',        width: 30 },
    { header: 'Created',   key: 'created_at',   width: 22 },
  ]
  db.prepare('SELECT * FROM donors ORDER BY id').all().forEach(r => ws2.addRow(r))
  applyHeader(ws2)

  const ws3 = wb.addWorksheet('Fulfillments')
  ws3.columns = [
    { header: 'ID',              key: 'id',                  width: 6  },
    { header: 'Package',         key: 'package_name',        width: 35 },
    { header: 'Donor',           key: 'donor_name',          width: 28 },
    { header: 'Amount Paid (₦)', key: 'amount_paid',         width: 16 },
    { header: 'Date Fulfilled',  key: 'date_fulfilled',      width: 16 },
    { header: 'Notes',           key: 'notes',               width: 40 },
    { header: 'Fully Fulfilled', key: 'is_fully_fulfilled',  width: 15 },
    { header: 'Created',         key: 'created_at',          width: 22 },
  ]
  db.prepare(`
    SELECT f.id, p.name as package_name, d.name as donor_name,
      f.amount_paid, f.date_fulfilled, f.notes, f.is_fully_fulfilled, f.created_at
    FROM fulfillments f
    JOIN packages p ON p.id = f.package_id
    JOIN donors   d ON d.id = f.donor_id
    ORDER BY f.id
  `).all().forEach(r => ws3.addRow(r))
  applyHeader(ws3)

  const ws4 = wb.addWorksheet('Subscriptions')
  ws4.columns = [
    { header: 'ID',                key: 'id',                width: 6  },
    { header: 'Package',           key: 'package_name',      width: 35 },
    { header: 'Donor',             key: 'donor_name',        width: 28 },
    { header: 'Amount/Cycle (₦)', key: 'amount_per_cycle',  width: 17 },
    { header: 'Frequency',         key: 'frequency',         width: 12 },
    { header: 'Start Date',        key: 'start_date',        width: 13 },
    { header: 'Last Payment',      key: 'last_payment_date', width: 14 },
    { header: 'Next Due',          key: 'next_due_date',     width: 13 },
    { header: 'Status',            key: 'status',            width: 10 },
    { header: 'Notes',             key: 'notes',             width: 30 },
    { header: 'Created',           key: 'created_at',        width: 22 },
  ]
  db.prepare(`
    SELECT s.id, p.name as package_name, d.name as donor_name,
      s.amount_per_cycle, s.frequency, s.start_date, s.last_payment_date,
      s.next_due_date, s.status, s.notes, s.created_at
    FROM subscriptions s
    JOIN packages p ON p.id = s.package_id
    JOIN donors   d ON d.id = s.donor_id
    ORDER BY s.id
  `).all().forEach(r => ws4.addRow(r))
  applyHeader(ws4)

  await wb.xlsx.writeFile(filePath)
}

// ─── PDF donor acknowledgement ────────────────────────────────────────────────

function generateAcknowledgement(donorId, filePath) {
  const PDFDocument = require('pdfkit')
  const fsSync      = require('fs')

  return new Promise((resolve, reject) => {
    const donor = db.prepare('SELECT * FROM donors WHERE id = ?').get(donorId)
    if (!donor) return reject(new Error('Donor not found'))

    const fulfillments = db.prepare(`
      SELECT f.*, p.name as package_name
      FROM fulfillments f JOIN packages p ON p.id = f.package_id
      WHERE f.donor_id = ? ORDER BY f.date_fulfilled DESC
    `).all(donorId)

    const subscriptions = db.prepare(`
      SELECT s.*, p.name as package_name
      FROM subscriptions s JOIN packages p ON p.id = s.package_id
      WHERE s.donor_id = ? ORDER BY s.start_date DESC
    `).all(donorId)

    const totalFulfilled  = fulfillments.reduce((s, f) => s + f.amount_paid, 0)
    const totalSubscribed = subscriptions
      .filter(s => s.status === 'active')
      .reduce((s, sub) => s + sub.amount_per_cycle, 0)

    const fmt     = n   => '₦' + Number(n).toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
    const fmtDate = iso => iso
      ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—'

    const doc    = new PDFDocument({ margin: 55, size: 'A4' })
    const stream = fsSync.createWriteStream(filePath)
    doc.pipe(stream)
    stream.on('finish', resolve)
    stream.on('error', reject)

    const GREEN  = '#166534'
    const BLUE   = '#1d4ed8'
    const L      = 55
    const R      = 540

    // ── Header ──────────────────────────────────────────────────────────────
    doc.fontSize(20).font('Helvetica-Bold').fillColor(GREEN)
       .text('BIDAAYA INSTITUTE', { align: 'center' })
    doc.fontSize(11).font('Helvetica').fillColor('#555')
       .text('Donor Acknowledgement', { align: 'center' })
    doc.moveDown(0.3)
    doc.fontSize(9).fillColor('#999')
       .text(`Generated: ${fmtDate(new Date().toISOString())}`, { align: 'center' })
    doc.moveDown(0.8)
    doc.moveTo(L, doc.y).lineTo(R, doc.y).strokeColor(GREEN).lineWidth(2).stroke()
    doc.moveDown(1)

    // ── Donor block ──────────────────────────────────────────────────────────
    doc.fontSize(16).font('Helvetica-Bold').fillColor('#111').text(donor.name)
    doc.fontSize(10).font('Helvetica').fillColor('#666')
    doc.text(
      donor.type.charAt(0).toUpperCase() + donor.type.slice(1) +
      (donor.is_anonymous ? ' · Anonymous' : '')
    )
    if (donor.phone) doc.text(`Phone: ${donor.phone}`)
    if (donor.email) doc.text(`Email: ${donor.email}`)
    doc.fillColor('#000').moveDown(1.2)

    // ── One-time contributions ───────────────────────────────────────────────
    if (fulfillments.length > 0) {
      doc.fontSize(12).font('Helvetica-Bold').fillColor(GREEN)
         .text('One-Time Contributions')
      doc.moveDown(0.5)

      fulfillments.forEach((f, i) => {
        const y = doc.y
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#111')
           .text(f.package_name, L, y, { width: 310 })
        const yAfterName = doc.y
        doc.fontSize(10).font('Helvetica-Bold').fillColor(GREEN)
           .text(fmt(f.amount_paid), L + 320, y, { width: 165, align: 'right' })

        const subY = Math.max(yAfterName, doc.y)
        const sub  = [fmtDate(f.date_fulfilled), f.notes].filter(Boolean).join('  ·  ')
        doc.fontSize(8.5).font('Helvetica').fillColor('#666')
           .text(sub, L, subY, { width: 485 })
        doc.fillColor('#000')

        if (i < fulfillments.length - 1) {
          doc.moveDown(0.3)
          doc.moveTo(L, doc.y).lineTo(R, doc.y).strokeColor('#eee').lineWidth(0.5).stroke()
          doc.moveDown(0.3)
        }
      })

      doc.moveDown(0.8)
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#111')
         .text(`Subtotal:  ${fmt(totalFulfilled)}`, { align: 'right' })
      doc.fillColor('#000').moveDown(1.5)
    }

    // ── Recurring subscriptions ──────────────────────────────────────────────
    if (subscriptions.length > 0) {
      doc.fontSize(12).font('Helvetica-Bold').fillColor(BLUE)
         .text('Recurring Subscriptions')
      doc.moveDown(0.5)

      const statusColors = { active: GREEN, lapsed: '#dc2626', paused: '#d97706', ended: '#888' }

      subscriptions.forEach((s, i) => {
        const y        = doc.y
        const freqStr  = s.frequency.charAt(0).toUpperCase() + s.frequency.slice(1)
        const statStr  = s.status.charAt(0).toUpperCase() + s.status.slice(1)

        doc.fontSize(10).font('Helvetica-Bold').fillColor('#111')
           .text(s.package_name, L, y, { width: 310 })
        const yAfterName = doc.y
        doc.fontSize(10).font('Helvetica-Bold').fillColor(BLUE)
           .text(fmt(s.amount_per_cycle) + '/cycle', L + 320, y, { width: 165, align: 'right' })

        const subY = Math.max(yAfterName, doc.y)
        doc.fontSize(8.5).font('Helvetica').fillColor('#666')
           .text(`${freqStr}  ·  Started: ${fmtDate(s.start_date)}  ·  `, L, subY, { continued: true })
        doc.fillColor(statusColors[s.status] || '#888').text(statStr)
        doc.fillColor('#000')

        if (i < subscriptions.length - 1) {
          doc.moveDown(0.3)
          doc.moveTo(L, doc.y).lineTo(R, doc.y).strokeColor('#eee').lineWidth(0.5).stroke()
          doc.moveDown(0.3)
        }
      })

      doc.moveDown(0.8)
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#111')
         .text(`Active subscriptions/cycle:  ${fmt(totalSubscribed)}`, { align: 'right' })
      doc.fillColor('#000').moveDown(1.5)
    }

    if (fulfillments.length === 0 && subscriptions.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor('#888')
         .text('No contributions recorded for this donor.', { align: 'center' })
      doc.moveDown(2)
    }

    // ── Grand total ──────────────────────────────────────────────────────────
    doc.moveTo(L, doc.y).lineTo(R, doc.y).strokeColor(GREEN).lineWidth(1.5).stroke()
    doc.moveDown(0.8)
    doc.fontSize(14).font('Helvetica-Bold').fillColor(GREEN)
       .text(`Total Contributed:  ${fmt(totalFulfilled + totalSubscribed)}`, { align: 'right' })
    doc.fillColor('#000').moveDown(3)

    // ── Footer ───────────────────────────────────────────────────────────────
    doc.moveTo(L, doc.y).lineTo(R, doc.y).strokeColor('#ddd').lineWidth(0.5).stroke()
    doc.moveDown(0.5)
    doc.fontSize(8).font('Helvetica').fillColor('#bbb')
       .text('This acknowledgement was generated by Bidaaya Institute Donation Management System.', { align: 'center' })
    doc.text('Jazakumullahu Khayran for your generous support.', { align: 'center' })

    doc.end()
  })
}

module.exports = { initDatabase, registerHandlers, exportAllToExcel, generateAcknowledgement }
