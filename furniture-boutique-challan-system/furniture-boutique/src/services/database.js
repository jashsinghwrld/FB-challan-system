/**
 * Database Service - Furniture Boutique Challan Management System
 * Uses sql.js (WebAssembly SQLite) for local, offline storage
 * Data is persisted to localStorage for the demo/web version
 */

import initSqlJs from 'sql.js';

let db = null;
let SQL = null;

const DB_KEY = 'furniture_boutique_db';

// Initialize the database
export async function initDatabase() {
  if (db) return db;

  SQL = await initSqlJs({
    locateFile: file => `/sql-wasm/${file}`
  });

  // Try to load existing database from localStorage
  const savedDb = localStorage.getItem(DB_KEY);
  if (savedDb) {
    const uint8Array = new Uint8Array(JSON.parse(savedDb));
    db = new SQL.Database(uint8Array);
    runMigrations();
  } else {
    db = new SQL.Database();
    createSchema();
    seedInitialData();
    saveDatabase();
  }

  return db;
}

// Run migrations for existing databases (add new columns safely)
function runMigrations() {
  try {
    db.run(`ALTER TABLE challan_items ADD COLUMN product_code TEXT DEFAULT ''`);
    saveDatabase();
  } catch (e) {
    // Column already exists, ignore
  }
}

function createSchema() {
  db.run(`PRAGMA foreign_keys = ON;`);

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Employee', 'Administrator')),
      full_name TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS company_settings (
      setting_id INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_name TEXT UNIQUE NOT NULL,
      setting_value TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS customers (
      customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone_number TEXT UNIQUE NOT NULL,
      address TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS challans (
      challan_id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER NOT NULL,
      challan_date TEXT NOT NULL,
      total_cost REAL NOT NULL DEFAULT 0,
      discount REAL DEFAULT 0,
      delivery_charge REAL DEFAULT 0,
      final_amount REAL NOT NULL DEFAULT 0,
      amount_paid REAL DEFAULT 0,
      payment_mode TEXT,
      outstanding_balance REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
      FOREIGN KEY (created_by) REFERENCES users(user_id)
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS challan_items (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      challan_id INTEGER NOT NULL,
      product_code TEXT,
      product_name TEXT NOT NULL,
      product_description TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL DEFAULT 0,
      item_total REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (challan_id) REFERENCES challans(challan_id) ON DELETE CASCADE
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS payments (
      payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      challan_id INTEGER NOT NULL,
      payment_date TEXT DEFAULT (datetime('now')),
      amount REAL NOT NULL,
      payment_mode TEXT NOT NULL,
      recorded_by INTEGER NOT NULL,
      notes TEXT,
      FOREIGN KEY (challan_id) REFERENCES challans(challan_id),
      FOREIGN KEY (recorded_by) REFERENCES users(user_id)
    );
  `);

  // Indexes
  db.run(`CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone_number);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_challans_customer ON challans(customer_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_challans_date ON challans(challan_date);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_challans_bill ON challans(bill_number);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_items_challan ON challan_items(challan_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_payments_challan ON payments(challan_id);`);
}

function seedInitialData() {
  // Import bcryptjs for hashing - use a fixed hash for default passwords
  // admin/admin123, employee/emp123
  const adminHash = '$2b$10$tITTgmumkye5FyxeEm1.e.T/NdmCEXcPh5JBnRBaLjdvnHWtQtxie'; // admin123
  const empHash = '$2b$10$NnTiNLa6mBcOEVDKbF6DzeVxaHh3NPmfZ4gvMj4JLr0aXPGmvlItC'; // emp123

  // Create default admin user
  db.run(`
    INSERT OR IGNORE INTO users (username, password_hash, role, full_name)
    VALUES ('admin', ?, 'Administrator', 'System Administrator')
  `, [adminHash]);

  db.run(`
    INSERT OR IGNORE INTO users (username, password_hash, role, full_name)
    VALUES ('employee', ?, 'Employee', 'Staff Member')
  `, [empHash]);

  // Default company settings
  const settings = [
    ['brand_name', 'Furniture Boutique'],
    ['gst_number', '27AABCU9603R1ZX'],
    ['business_address', '123 Furniture Street, Market Square\nIndore, Madhya Pradesh - 452001'],
    ['business_phone', '+91 98765 43210'],
    ['business_email', 'info@furnitureboutique.in'],
    ['authorized_signature', 'Authorized Signatory'],
    ['challan_prefix', 'FB'],
    ['tagline', 'Premium Furniture, Timeless Elegance'],
    ['footer_text', 'Thank you for choosing Furniture Boutique. Goods once sold will not be taken back.'],
    ['currency', 'INR'],
  ];

  const stmt = db.prepare(`INSERT OR IGNORE INTO company_settings (setting_name, setting_value) VALUES (?, ?)`);
  settings.forEach(([name, value]) => stmt.run([name, value]));
  stmt.free();
}

export function saveDatabase() {
  if (!db) return;
  const data = db.export();
  localStorage.setItem(DB_KEY, JSON.stringify(Array.from(data)));
}

export function getDb() {
  return db;
}

// ─── Generic Query Helpers ───────────────────────────────────────────────────

export function queryAll(sql, params = []) {
  if (!db) throw new Error('Database not initialized');
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

export function execute(sql, params = []) {
  if (!db) throw new Error('Database not initialized');
  db.run(sql, params);
  saveDatabase();
}

export function getLastInsertId() {
  try {
    const result = queryOne(`SELECT last_insert_rowid() as id`);
    console.log('[getLastInsertId] Result:', result);
    
    if (result && result.id) {
      return result.id;
    }
    
    // Fallback: query the max ID from the table
    console.warn('[getLastInsertId] last_insert_rowid() failed, using fallback');
    return null;
  } catch (err) {
    console.error('[getLastInsertId] ERROR:', err);
    return null;
  }
}

// ─── Company Settings ────────────────────────────────────────────────────────

export function getSettings() {
  const rows = queryAll(`SELECT setting_name, setting_value FROM company_settings`);
  const settings = {};
  rows.forEach(r => { settings[r.setting_name] = r.setting_value; });
  return settings;
}

export function updateSetting(name, value) {
  execute(`INSERT OR REPLACE INTO company_settings (setting_name, setting_value) VALUES (?, ?)`, [name, value]);
}

// ─── Users ───────────────────────────────────────────────────────────────────

export function getUserByUsername(username) {
  return queryOne(`SELECT * FROM users WHERE username = ? AND is_active = 1`, [username]);
}

export function getAllUsers() {
  return queryAll(`SELECT user_id, username, role, full_name, is_active, created_at FROM users ORDER BY created_at DESC`);
}

export function createUser(username, passwordHash, role, fullName) {
  execute(`INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)`,
    [username, passwordHash, role, fullName]);
  return getLastInsertId();
}

export function updateUser(userId, data) {
  const fields = [];
  const values = [];
  if (data.full_name !== undefined) { fields.push('full_name = ?'); values.push(data.full_name); }
  if (data.role !== undefined) { fields.push('role = ?'); values.push(data.role); }
  if (data.is_active !== undefined) { fields.push('is_active = ?'); values.push(data.is_active); }
  if (data.password_hash !== undefined) { fields.push('password_hash = ?'); values.push(data.password_hash); }
  fields.push("updated_at = datetime('now')");
  values.push(userId);
  execute(`UPDATE users SET ${fields.join(', ')} WHERE user_id = ?`, values);
}

// ─── Customers ───────────────────────────────────────────────────────────────

export function searchCustomers(query) {
  const q = `%${query}%`;
  return queryAll(`
    SELECT c.*, 
      COUNT(ch.challan_id) as total_challans,
      COALESCE(SUM(ch.final_amount), 0) as total_purchases,
      COALESCE(SUM(ch.outstanding_balance), 0) as total_outstanding
    FROM customers c
    LEFT JOIN challans ch ON c.customer_id = ch.customer_id
    WHERE c.name LIKE ? OR c.phone_number LIKE ? OR c.address LIKE ?
    GROUP BY c.customer_id
    ORDER BY c.name
    LIMIT 50
  `, [q, q, q]);
}

export function getCustomerById(id) {
  return queryOne(`SELECT * FROM customers WHERE customer_id = ?`, [id]);
}

export function getOrCreateCustomer(name, phone, address) {
  try {
    const existing = queryOne(`SELECT * FROM customers WHERE phone_number = ?`, [phone]);
    if (existing) {
      // Update address/name if changed
      execute(`UPDATE customers SET name = ?, address = ?, updated_at = datetime('now') WHERE customer_id = ?`,
        [name, address, existing.customer_id]);
      console.log('[getOrCreateCustomer] Found existing customer:', existing.customer_id);
      return existing.customer_id;
    }
    console.log('[getOrCreateCustomer] Inserting new customer:', { name, phone, address });
    execute(`INSERT INTO customers (name, phone_number, address) VALUES (?, ?, ?)`, [name, phone, address]);
    
    // Verify the insert worked
    const allCustomers = queryAll(`SELECT * FROM customers ORDER BY customer_id DESC LIMIT 1`);
    if (allCustomers.length > 0) {
      console.log('[getOrCreateCustomer] Latest customer:', allCustomers[0]);
      return allCustomers[0].customer_id;
    }
    
    const customer_id = getLastInsertId();
    console.log('[getOrCreateCustomer] Created new customer with ID:', customer_id);
    return customer_id;
  } catch (err) {
    console.error('[getOrCreateCustomer] ERROR:', err);
    throw err;
  }
}

export function updateCustomer(id, name, phone, address) {
  execute(`UPDATE customers SET name = ?, phone_number = ?, address = ?, updated_at = datetime('now') WHERE customer_id = ?`,
    [name, phone, address, id]);
}

export function deleteCustomer(customerId) {
  // Delete all payments for this customer's challans
  execute(`DELETE FROM payments WHERE challan_id IN (SELECT challan_id FROM challans WHERE customer_id = ?)`, [customerId]);
  // Delete all items for this customer's challans
  execute(`DELETE FROM challan_items WHERE challan_id IN (SELECT challan_id FROM challans WHERE customer_id = ?)`, [customerId]);
  // Delete challans
  execute(`DELETE FROM challans WHERE customer_id = ?`, [customerId]);
  // Delete customer
  execute(`DELETE FROM customers WHERE customer_id = ?`, [customerId]);
}

export function getCustomerStats(customerId) {
  return queryOne(`
    SELECT 
      COUNT(*) as total_challans,
      COALESCE(SUM(final_amount), 0) as total_purchases,
      COALESCE(SUM(outstanding_balance), 0) as total_outstanding
    FROM challans WHERE customer_id = ?
  `, [customerId]);
}

// ─── Challans ────────────────────────────────────────────────────────────────

export function generateBillNumber() {
  const settings = getSettings();
  const prefix = settings.challan_prefix || 'FB';
  const year = new Date().getFullYear().toString().slice(-2);
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const existing = queryOne(`SELECT COUNT(*) as cnt FROM challans WHERE bill_number LIKE ?`, [`${prefix}${year}${month}%`]);
  const seq = String((existing?.cnt || 0) + 1).padStart(4, '0');
  return `${prefix}${year}${month}${seq}`;
}

export function createChallan(data) {
  const { bill_number, customer_id, challan_date, items, discount, delivery_charge, amount_paid, payment_mode, notes, created_by } = data;
  
  console.log('[createChallan] Creating challan:', { bill_number, customer_id, items: items.length });
  
  const total_cost = items.reduce((sum, item) => sum + item.item_total, 0);
  const final_amount = total_cost - (discount || 0) + (delivery_charge || 0);
  const outstanding_balance = final_amount - (amount_paid || 0);

  try {
    execute(`
      INSERT INTO challans (bill_number, customer_id, challan_date, total_cost, discount, delivery_charge, final_amount, amount_paid, payment_mode, outstanding_balance, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [bill_number, customer_id, challan_date, total_cost, discount || 0, delivery_charge || 0, final_amount, amount_paid || 0, payment_mode, outstanding_balance, notes || '', created_by]);

    // Verify the insert worked by getting the latest challan
    const latestChallans = queryAll(`SELECT * FROM challans ORDER BY challan_id DESC LIMIT 1`);
    let challan_id;
    
    if (latestChallans.length > 0) {
      challan_id = latestChallans[0].challan_id;
      console.log('[createChallan] Challan inserted with ID (via query):', challan_id);
    } else {
      challan_id = getLastInsertId();
      console.log('[createChallan] Challan inserted with ID (via getLastInsertId):', challan_id);
    }

    if (!challan_id) {
      throw new Error('Failed to get challan ID from database');
    }

    // Insert items
    const stmt = db.prepare(`
      INSERT INTO challan_items (challan_id, product_code, product_name, product_description, quantity, unit_price, item_total)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    items.forEach(item => {
      stmt.run([challan_id, item.product_code || '', item.product_name, item.product_description || '', item.quantity, item.unit_price, item.item_total]);
    });
    stmt.free();
    console.log('[createChallan] Items inserted:', items.length);

    // Record initial payment if any
    if (amount_paid > 0) {
      execute(`INSERT INTO payments (challan_id, amount, payment_mode, recorded_by) VALUES (?, ?, ?, ?)`,
        [challan_id, amount_paid, payment_mode, created_by]);
      console.log('[createChallan] Payment recorded:', amount_paid);
    }

    saveDatabase();
    console.log('[createChallan] Database saved successfully');
    
    // Verify the challan can be retrieved
    const verify = queryOne(`SELECT * FROM challans WHERE challan_id = ?`, [challan_id]);
    console.log('[createChallan] Verification query result:', verify);
    
    return challan_id;
  } catch (err) {
    console.error('[createChallan] ERROR:', err);
    throw err;
  }
}

export function getChallanById(id) {
  console.log('[getChallanById] Looking for challan:', id);
  
  // First check if challan exists
  const basicChallan = queryOne(`SELECT * FROM challans WHERE challan_id = ?`, [id]);
  if (!basicChallan) {
    console.error('[getChallanById] Challan not found:', id);
    return null;
  }
  console.log('[getChallanById] Challan found:', basicChallan.bill_number);
  
  // Check if user exists
  const user = queryOne(`SELECT * FROM users WHERE user_id = ?`, [basicChallan.created_by]);
  console.log('[getChallanById] Created by user:', user?.full_name || 'NOT FOUND');
  
  // If user doesn't exist, we need to handle it gracefully
  let challan;
  if (user) {
    challan = queryOne(`
      SELECT ch.*, c.name as customer_name, c.phone_number, c.address as customer_address,
             u.full_name as created_by_name
      FROM challans ch
      JOIN customers c ON ch.customer_id = c.customer_id
      JOIN users u ON ch.created_by = u.user_id
      WHERE ch.challan_id = ?
    `, [id]);
  } else {
    // Fallback if user doesn't exist
    challan = queryOne(`
      SELECT ch.*, c.name as customer_name, c.phone_number, c.address as customer_address
      FROM challans ch
      JOIN customers c ON ch.customer_id = c.customer_id
      WHERE ch.challan_id = ?
    `, [id]);
    if (challan) {
      challan.created_by_name = 'Unknown User';
    }
  }
  
  if (!challan) {
    console.error('[getChallanById] Query failed for challan:', id);
    return null;
  }
  
  challan.items = queryAll(`SELECT * FROM challan_items WHERE challan_id = ? ORDER BY item_id`, [id]);
  challan.payments = queryAll(`
    SELECT p.*, u.full_name as recorded_by_name FROM payments p
    JOIN users u ON p.recorded_by = u.user_id
    WHERE p.challan_id = ? ORDER BY p.payment_date
  `, [id]);
  
  console.log('[getChallanById] Challan retrieved successfully:', { bill_number: challan.bill_number, items: challan.items.length });
  return challan;
}

export function getChallanByBillNumber(billNumber) {
  const challan = queryOne(`
    SELECT ch.*, c.name as customer_name, c.phone_number, c.address as customer_address
    FROM challans ch JOIN customers c ON ch.customer_id = c.customer_id
    WHERE ch.bill_number = ?
  `, [billNumber]);
  if (!challan) return null;
  challan.items = queryAll(`SELECT * FROM challan_items WHERE challan_id = ? ORDER BY item_id`, [challan.challan_id]);
  return challan;
}

export function searchChallans(query, startDate, endDate) {
  let sql = `
    SELECT ch.*, c.name as customer_name, c.phone_number
    FROM challans ch JOIN customers c ON ch.customer_id = c.customer_id
    WHERE 1=1
  `;
  const params = [];

  if (query) {
    sql += ` AND (ch.bill_number LIKE ? OR c.name LIKE ? OR c.phone_number LIKE ?)`;
    const q = `%${query}%`;
    params.push(q, q, q);
  }
  if (startDate) { sql += ` AND ch.challan_date >= ?`; params.push(startDate); }
  if (endDate) { sql += ` AND ch.challan_date <= ?`; params.push(endDate + ' 23:59:59'); }

  sql += ` ORDER BY ch.challan_date DESC, ch.challan_id DESC LIMIT 100`;
  
  try {
    const results = queryAll(sql, params);
    console.log('[searchChallans] Found', results.length, 'challans');
    return results;
  } catch (err) {
    console.error('[searchChallans] ERROR:', err);
    throw err;
  }
}

export function getCustomerChallans(customerId) {
  const challans = queryAll(`
    SELECT * FROM challans WHERE customer_id = ? ORDER BY challan_date DESC
  `, [customerId]);
  return challans.map(ch => {
    ch.items = queryAll(`SELECT * FROM challan_items WHERE challan_id = ?`, [ch.challan_id]);
    return ch;
  });
}

export function updateChallan(challanId, data) {
  const { items, discount, delivery_charge, amount_paid, payment_mode, notes, challan_date } = data;
  const total_cost = items.reduce((sum, item) => sum + item.item_total, 0);
  const final_amount = total_cost - (discount || 0) + (delivery_charge || 0);
  const outstanding_balance = final_amount - (amount_paid || 0);

  execute(`
    UPDATE challans SET challan_date=?, total_cost=?, discount=?, delivery_charge=?, 
    final_amount=?, amount_paid=?, payment_mode=?, outstanding_balance=?, notes=?, 
    updated_at=datetime('now') WHERE challan_id=?
  `, [challan_date, total_cost, discount || 0, delivery_charge || 0, final_amount, amount_paid || 0, payment_mode, outstanding_balance, notes || '', challanId]);

  execute(`DELETE FROM challan_items WHERE challan_id = ?`, [challanId]);
  const stmt = db.prepare(`INSERT INTO challan_items (challan_id, product_code, product_name, product_description, quantity, unit_price, item_total) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  items.forEach(item => stmt.run([challanId, item.product_code || '', item.product_name, item.product_description || '', item.quantity, item.unit_price, item.item_total]));
  stmt.free();
  saveDatabase();
}

export function deleteChallan(challanId) {
  execute(`DELETE FROM payments WHERE challan_id = ?`, [challanId]);
  execute(`DELETE FROM challan_items WHERE challan_id = ?`, [challanId]);
  execute(`DELETE FROM challans WHERE challan_id = ?`, [challanId]);
}

export function addPayment(challanId, amount, paymentMode, userId, notes = '') {
  execute(`INSERT INTO payments (challan_id, amount, payment_mode, recorded_by, notes) VALUES (?, ?, ?, ?, ?)`,
    [challanId, amount, paymentMode, userId, notes]);
  
  // Update challan outstanding balance
  const challan = queryOne(`SELECT * FROM challans WHERE challan_id = ?`, [challanId]);
  if (challan) {
    const newPaid = (challan.amount_paid || 0) + amount;
    const newOutstanding = challan.final_amount - newPaid;
    execute(`UPDATE challans SET amount_paid = ?, outstanding_balance = ?, updated_at = datetime('now') WHERE challan_id = ?`,
      [newPaid, newOutstanding, challanId]);
  }
}

export function deletePayment(paymentId) {
  // Get the payment first
  const payment = queryOne(`SELECT * FROM payments WHERE payment_id = ?`, [paymentId]);
  if (!payment) return;
  // Remove the payment
  execute(`DELETE FROM payments WHERE payment_id = ?`, [paymentId]);
  // Recalculate the challan balance
  const challan = queryOne(`SELECT * FROM challans WHERE challan_id = ?`, [payment.challan_id]);
  if (challan) {
    const newPaid = (challan.amount_paid || 0) - payment.amount;
    const newOutstanding = challan.final_amount - newPaid;
    execute(`UPDATE challans SET amount_paid = ?, outstanding_balance = ?, updated_at = datetime('now') WHERE challan_id = ?`,
      [Math.max(0, newPaid), Math.max(0, newOutstanding), payment.challan_id]);
  }
}

// ─── Reports ─────────────────────────────────────────────────────────────────

export function getDailySalesReport(date) {
  const summary = queryOne(`
    SELECT COUNT(*) as total_challans, COALESCE(SUM(final_amount),0) as total_sales,
           COALESCE(SUM(amount_paid),0) as total_collected,
           COALESCE(SUM(outstanding_balance),0) as total_outstanding
    FROM challans WHERE date(challan_date) = ?
  `, [date]);
  const challans = queryAll(`
    SELECT ch.*, c.name as customer_name, c.phone_number
    FROM challans ch JOIN customers c ON ch.customer_id = c.customer_id
    WHERE date(ch.challan_date) = ? ORDER BY ch.challan_date DESC
  `, [date]);
  return { summary, challans };
}

export function getSalesReport(startDate, endDate) {
  const summary = queryOne(`
    SELECT COUNT(*) as total_challans, COALESCE(SUM(final_amount),0) as total_sales,
           COALESCE(SUM(amount_paid),0) as total_collected,
           COALESCE(SUM(outstanding_balance),0) as total_outstanding,
           COALESCE(SUM(discount),0) as total_discounts
    FROM challans WHERE date(challan_date) >= ? AND date(challan_date) <= ?
  `, [startDate, endDate]);
  const challans = queryAll(`
    SELECT ch.*, c.name as customer_name, c.phone_number
    FROM challans ch JOIN customers c ON ch.customer_id = c.customer_id
    WHERE date(ch.challan_date) >= ? AND date(ch.challan_date) <= ?
    ORDER BY ch.challan_date DESC
  `, [startDate, endDate]);
  return { summary, challans };
}

export function getOutstandingPayments() {
  return queryAll(`
    SELECT ch.challan_id, ch.bill_number, ch.challan_date, ch.final_amount, 
           ch.amount_paid, ch.outstanding_balance, ch.payment_mode,
           c.name as customer_name, c.phone_number, c.address as customer_address
    FROM challans ch JOIN customers c ON ch.customer_id = c.customer_id
    WHERE ch.outstanding_balance > 0
    ORDER BY ch.outstanding_balance DESC
  `);
}

export function getDashboardStats() {
  const today = new Date().toISOString().split('T')[0];
  const todaySales = queryOne(`SELECT COALESCE(SUM(final_amount),0) as total FROM challans WHERE date(challan_date) = ?`, [today]);
  const todayCount = queryOne(`SELECT COUNT(*) as cnt FROM challans WHERE date(challan_date) = ?`, [today]);
  const totalOutstanding = queryOne(`SELECT COALESCE(SUM(outstanding_balance),0) as total FROM challans`);
  const totalCustomers = queryOne(`SELECT COUNT(*) as cnt FROM customers`);
  const totalChallans = queryOne(`SELECT COUNT(*) as cnt FROM challans`);
  const recentChallans = queryAll(`
    SELECT ch.*, c.name as customer_name FROM challans ch
    JOIN customers c ON ch.customer_id = c.customer_id
    ORDER BY ch.created_at DESC LIMIT 5
  `);
  
  return {
    todaySales: todaySales?.total || 0,
    todayChallans: todayCount?.cnt || 0,
    totalOutstanding: totalOutstanding?.total || 0,
    totalCustomers: totalCustomers?.cnt || 0,
    totalChallans: totalChallans?.cnt || 0,
    recentChallans,
  };
}

// ─── Backup & Restore ────────────────────────────────────────────────────────

export function exportDatabase() {
  if (!db) return null;
  const data = db.export();
  return Array.from(data);
}

export function importDatabase(uint8Array) {
  db = new SQL.Database(uint8Array);
  saveDatabase();
}

export function clearAllData() {
  // Wipe all business data but keep users and settings
  execute(`DELETE FROM payments`);
  execute(`DELETE FROM challan_items`);
  execute(`DELETE FROM challans`);
  execute(`DELETE FROM customers`);
  saveDatabase();
}

export default { initDatabase, getDb, queryAll, queryOne, execute };
