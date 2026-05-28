const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'contacts.db');

let db = null;

async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();

  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    console.log('📂 Loaded existing database');
  } else {
    db = new SQL.Database();
    console.log('🆕 Created new database');
  }

  db.run('PRAGMA journal_mode = WAL;');
  db.run('PRAGMA foreign_keys = ON;');

  initializeDatabase();
  return db;
}

function saveDb() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      category TEXT DEFAULT 'Personal',
      is_favorite INTEGER DEFAULT 0,
      is_deleted INTEGER DEFAULT 0,
      address TEXT DEFAULT '',
      company TEXT DEFAULT '',
      city TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      avatar_color TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME DEFAULT NULL
    );
  `);

  // Auto-migration: add missing columns to existing DB
  const migrations = [
    { col: 'is_deleted', sql: "ALTER TABLE contacts ADD COLUMN is_deleted INTEGER DEFAULT 0" },
    { col: 'deleted_at', sql: "ALTER TABLE contacts ADD COLUMN deleted_at DATETIME DEFAULT NULL" },
    { col: 'company', sql: "ALTER TABLE contacts ADD COLUMN company TEXT DEFAULT ''" },
    { col: 'city', sql: "ALTER TABLE contacts ADD COLUMN city TEXT DEFAULT ''" },
    // Upgrade 3 — Rich Profiles & Birthday Intelligence
    { col: 'birthday', sql: "ALTER TABLE contacts ADD COLUMN birthday TEXT DEFAULT ''" },
    { col: 'linkedin_url', sql: "ALTER TABLE contacts ADD COLUMN linkedin_url TEXT DEFAULT ''" },
    { col: 'twitter_url', sql: "ALTER TABLE contacts ADD COLUMN twitter_url TEXT DEFAULT ''" },
    { col: 'profile_pic', sql: "ALTER TABLE contacts ADD COLUMN profile_pic TEXT DEFAULT ''" },
    { col: 'tags', sql: "ALTER TABLE contacts ADD COLUMN tags TEXT DEFAULT ''" },
  ];

  for (const m of migrations) {
    try {
      const info = db.exec(`PRAGMA table_info(contacts)`);
      const cols = info[0].values.map(r => r[1]);
      if (!cols.includes(m.col)) {
        db.run(m.sql);
        console.log(`✅ Migrated: added '${m.col}' column`);
      }
    } catch (e) {
      // Column might already exist
    }
  }

  // Seed sample data if the table is empty
  const result = db.exec('SELECT COUNT(*) as count FROM contacts');
  const count = result[0].values[0][0];
  if (count === 0) {
    seedData();
  }
  saveDb();
}

function generateAvatarColor() {
  const colors = [
    '#6C5CE7', '#00B894', '#E17055', '#0984E3',
    '#D63031', '#E84393', '#00CEC9', '#FDCB6E',
    '#A29BFE', '#55EFC4', '#FAB1A0', '#74B9FF',
    '#FF7675', '#FD79A8', '#81ECEC', '#FFEAA7',
    '#636E72', '#2D3436', '#B2BEC3', '#DFE6E9'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

function seedData() {
  const contacts = [
    { first_name: 'Aarav', last_name: 'Sharma', phone: '+91 98100 12345', email: 'aarav.sharma@gmail.com', category: 'Work', is_favorite: 1, address: '12 MG Road, New Delhi', company: 'TechCorp India', city: 'New Delhi', notes: 'Project manager at TechCorp' },
    { first_name: 'Priya', last_name: 'Patel', phone: '+91 87654 32100', email: 'priya.patel@outlook.com', category: 'Friends', is_favorite: 1, address: '45 Jubilee Hills, Hyderabad', company: 'Infosys', city: 'Hyderabad', notes: 'College friend, works at Infosys' },
    { first_name: 'Rohan', last_name: 'Gupta', phone: '+91 99887 76543', email: 'rohan.g@yahoo.com', category: 'Family', is_favorite: 0, address: '78 Sector 15, Noida', company: '', city: 'Noida', notes: 'Cousin brother' },
    { first_name: 'Sneha', last_name: 'Reddy', phone: '+91 77665 54321', email: 'sneha.reddy@gmail.com', category: 'Work', is_favorite: 0, address: '23 Koramangala, Bangalore', company: 'Flipkart', city: 'Bangalore', notes: 'UI/UX Designer' },
    { first_name: 'Vikram', last_name: 'Singh', phone: '+91 88990 01122', email: 'vikram.singh@hotmail.com', category: 'Personal', is_favorite: 1, address: '56 Civil Lines, Jaipur', company: '', city: 'Jaipur', notes: 'Gym trainer' },
    { first_name: 'Ananya', last_name: 'Iyer', phone: '+91 70012 34567', email: 'ananya.iyer@gmail.com', category: 'Friends', is_favorite: 0, address: '90 T Nagar, Chennai', company: 'Zoho', city: 'Chennai', notes: 'Met at design conference' },
    { first_name: 'Kabir', last_name: 'Mehta', phone: '+91 93456 78901', email: 'kabir.mehta@company.co', category: 'Work', is_favorite: 0, address: '34 BKC, Mumbai', company: 'Tata Digital', city: 'Mumbai', notes: 'Backend developer, same team' },
    { first_name: 'Diya', last_name: 'Verma', phone: '+91 81234 56789', email: 'diya.v@gmail.com', category: 'Family', is_favorite: 1, address: '67 Gomti Nagar, Lucknow', company: '', city: 'Lucknow', notes: 'Sister' },
    { first_name: 'Arjun', last_name: 'Nair', phone: '+91 96543 21098', email: 'arjun.nair@proton.me', category: 'Personal', is_favorite: 0, address: '12 Marine Drive, Kochi', company: 'Freelance', city: 'Kochi', notes: 'Freelance photographer' },
    { first_name: 'Meera', last_name: 'Joshi', phone: '+91 85678 90123', email: 'meera.joshi@work.com', category: 'Work', is_favorite: 0, address: '45 Aundh, Pune', company: 'Wipro', city: 'Pune', notes: 'HR Manager' },
    { first_name: 'Ishaan', last_name: 'Kapoor', phone: '+91 72345 67890', email: 'ishaan.k@gmail.com', category: 'Friends', is_favorite: 1, address: '89 Chandigarh Sector 17', company: '', city: 'Chandigarh', notes: 'Best friend since school' },
    { first_name: 'Tara', last_name: 'Bhat', phone: '+91 90876 54321', email: 'tara.bhat@outlook.com', category: 'Personal', is_favorite: 0, address: '23 Indiranagar, Bangalore', company: '', city: 'Bangalore', notes: 'Yoga instructor' },
  ];

  const stmt = db.prepare(`
    INSERT INTO contacts (first_name, last_name, phone, email, category, is_favorite, address, company, city, notes, avatar_color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const c of contacts) {
    stmt.run([c.first_name, c.last_name, c.phone, c.email, c.category, c.is_favorite, c.address, c.company, c.city, c.notes, generateAvatarColor()]);
  }
  stmt.free();

  console.log('✅ Database seeded with sample contacts');
}

// Helper functions
function queryAll(sql, params = {}) {
  const result = db.exec(sql, paramsToArray(sql, params));
  if (result.length === 0) return [];
  const { columns, values } = result[0];
  return values.map(row => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

function queryOne(sql, params = {}) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runSql(sql, params = {}) {
  const arr = paramsToArray(sql, params);
  db.run(sql, arr);
  saveDb();
  const result = db.exec('SELECT last_insert_rowid() as id');
  return { lastInsertRowid: result[0].values[0][0] };
}

function paramsToArray(sql, params) {
  if (Array.isArray(params)) return params;
  return params;
}

// Transactional bulk insert — wraps all rows in one BEGIN/COMMIT
function bulkInsertContacts(contacts) {
  let imported = 0;
  let skipped = 0;

  db.run('BEGIN');
  try {
    const stmt = db.prepare(
      `INSERT INTO contacts (first_name, last_name, phone, email, category, address, company, city, notes, avatar_color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const c of contacts) {
      if (!c.first_name || !c.phone) { skipped++; continue; }

      const phone = c.phone.trim();
      // Duplicate check inside the transaction
      const existing = queryOne(
        'SELECT id FROM contacts WHERE phone = ? AND is_deleted = 0', [phone]
      );
      if (existing) { skipped++; continue; }

      stmt.run([
        c.first_name.trim(),
        (c.last_name || '').trim(),
        phone,
        (c.email || '').trim(),
        c.category || 'Personal',
        (c.address || '').trim(),
        (c.company || '').trim(),
        (c.city || '').trim(),
        (c.notes || '').trim(),
        generateAvatarColor(),
      ]);
      imported++;
    }

    stmt.free();
    db.run('COMMIT');
    saveDb(); // single disk write for the whole batch
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  return { imported, skipped, total: contacts.length };
}

module.exports = { getDb, saveDb, generateAvatarColor, queryAll, queryOne, runSql, bulkInsertContacts };

