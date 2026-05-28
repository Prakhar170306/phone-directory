const express = require('express');
const cors = require('cors');
const path = require('path');
const { getDb, saveDb, generateAvatarColor, queryAll, queryOne, runSql, bulkInsertContacts } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ──────────────────────────────────────────────
// GET /api/contacts — List (excludes deleted)
// ──────────────────────────────────────────────
app.get('/api/contacts', (req, res) => {
  try {
    const {
      search = '',
      category = '',
      favorites = '',
      letter = '',
      page = '1',
      limit = '12',
      sort = 'first_name',
      order = 'ASC'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const offset = (pageNum - 1) * limitNum;

    const sortMap = {
      name_asc:    'first_name ASC, last_name ASC',
      name_desc:   'first_name DESC, last_name DESC',
      date_newest: 'created_at DESC',
      date_oldest: 'created_at ASC',
      last_edited: 'updated_at DESC',
    };
    const orderBy = sortMap[sort] || 'first_name ASC';

    let whereClauses = ['is_deleted = 0'];
    let params = [];

    // Search
    if (search.trim()) {
      whereClauses.push(`(
        first_name LIKE ? OR last_name LIKE ? OR phone LIKE ? OR
        email LIKE ? OR company LIKE ? OR city LIKE ? OR
        (first_name || ' ' || last_name) LIKE ?
      )`);
      const s = `%${search.trim()}%`;
      params.push(s, s, s, s, s, s, s);
    }

    // Category
    if (category && category !== 'All') {
      whereClauses.push('category = ?');
      params.push(category);
    }

    // Favorites
    if (favorites === 'true') {
      whereClauses.push('is_favorite = 1');
    }

    // Letter filter (A-Z)
    if (letter && letter.length === 1) {
      whereClauses.push('UPPER(first_name) LIKE ?');
      params.push(`${letter.toUpperCase()}%`);
    }

    const whereSQL = 'WHERE ' + whereClauses.join(' AND ');

    const countRow = queryOne(`SELECT COUNT(*) as total FROM contacts ${whereSQL}`, params);
    const total = countRow ? countRow.total : 0;

    const contacts = queryAll(
      `SELECT * FROM contacts ${whereSQL} ORDER BY is_favorite DESC, ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      contacts,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// ──────────────────────────────────────────────
// GET /api/contacts/export — Export all contacts
// ──────────────────────────────────────────────
app.get('/api/contacts/export', (req, res) => {
  try {
    const contacts = queryAll('SELECT * FROM contacts WHERE is_deleted = 0 ORDER BY first_name ASC');
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to export contacts' });
  }
});

// ──────────────────────────────────────────────
// POST /api/contacts/bulk-import — Transactional bulk import
// ──────────────────────────────────────────────
app.post('/api/contacts/bulk-import', (req, res) => {
  try {
    const { contacts } = req.body;
    if (!Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ error: 'No contacts provided' });
    }
    const result = bulkInsertContacts(contacts);
    res.json(result);
  } catch (error) {
    console.error('Bulk import error:', error);
    res.status(500).json({ error: 'Import failed — transaction rolled back. ' + error.message });
  }
});

// Legacy alias — also uses the transactional path
app.post('/api/contacts/import', (req, res) => {
  try {
    const { contacts } = req.body;
    if (!Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ error: 'No contacts to import' });
    }
    const result = bulkInsertContacts(contacts);
    res.json(result);
  } catch (error) {
    console.error('Error importing:', error);
    res.status(500).json({ error: 'Failed to import contacts' });
  }
});

// ──────────────────────────────────────────────
// GET /api/contacts/:id — Single contact
// ──────────────────────────────────────────────
app.get('/api/contacts/:id', (req, res) => {
  try {
    const contact = queryOne('SELECT * FROM contacts WHERE id = ?', [parseInt(req.params.id)]);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });
    res.json(contact);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch contact' });
  }
});

// ──────────────────────────────────────────────
// POST /api/contacts — Create
// ──────────────────────────────────────────────
app.post('/api/contacts', (req, res) => {
  try {
    const { first_name, last_name, phone, email, category, address, company, city, notes,
            birthday, linkedin_url, twitter_url, profile_pic, tags } = req.body;

    const errors = [];
    if (!first_name || !first_name.trim()) errors.push('First name is required');
    if (!last_name  || !last_name.trim())  errors.push('Last name is required');
    if (!phone      || !phone.trim())      errors.push('Phone number is required');
    if (errors.length > 0) return res.status(400).json({ error: errors.join(', ') });

    const existingPhone = queryOne('SELECT id FROM contacts WHERE phone = ? AND is_deleted = 0', [phone.trim()]);
    if (existingPhone) return res.status(409).json({ error: 'A contact with this phone number already exists' });

    if (email && email.trim()) {
      const existingEmail = queryOne('SELECT id FROM contacts WHERE email = ? AND is_deleted = 0 AND email != ""', [email.trim()]);
      if (existingEmail) return res.status(409).json({ error: 'A contact with this email already exists', type: 'duplicate_email' });
    }

    const avatar_color = generateAvatarColor();
    const result = runSql(
      `INSERT INTO contacts (first_name, last_name, phone, email, category, address, company, city, notes, avatar_color,
                             birthday, linkedin_url, twitter_url, profile_pic, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [first_name.trim(), last_name.trim(), phone.trim(), (email || '').trim(),
       category || 'Personal', (address || '').trim(), (company || '').trim(),
       (city || '').trim(), (notes || '').trim(), avatar_color,
       (birthday || '').trim(), (linkedin_url || '').trim(), (twitter_url || '').trim(),
       (profile_pic || '').trim(), (tags || '').trim()]
    );

    const newContact = queryOne('SELECT * FROM contacts WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json(newContact);
  } catch (error) {
    console.error('Error creating contact:', error);
    res.status(500).json({ error: 'Failed to create contact' });
  }
});

// ──────────────────────────────────────────────
// PUT /api/contacts/:id — Update
// ──────────────────────────────────────────────
app.put('/api/contacts/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const contact = queryOne('SELECT * FROM contacts WHERE id = ?', [id]);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });

    const { first_name, last_name, phone, email, category, address, company, city, notes,
            birthday, linkedin_url, twitter_url, profile_pic, tags } = req.body;

    const errors = [];
    if (!first_name || !first_name.trim()) errors.push('First name is required');
    if (!last_name  || !last_name.trim())  errors.push('Last name is required');
    if (!phone      || !phone.trim())      errors.push('Phone number is required');
    if (errors.length > 0) return res.status(400).json({ error: errors.join(', ') });

    const existingPhone = queryOne('SELECT id FROM contacts WHERE phone = ? AND id != ? AND is_deleted = 0', [phone.trim(), id]);
    if (existingPhone) return res.status(409).json({ error: 'Another contact already has this phone number' });

    runSql(
      `UPDATE contacts SET first_name=?, last_name=?, phone=?, email=?, category=?,
       address=?, company=?, city=?, notes=?,
       birthday=?, linkedin_url=?, twitter_url=?, profile_pic=?, tags=?,
       updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [first_name.trim(), last_name.trim(), phone.trim(), (email || '').trim(),
       category || 'Personal', (address || '').trim(), (company || '').trim(),
       (city || '').trim(), (notes || '').trim(),
       (birthday || '').trim(), (linkedin_url || '').trim(), (twitter_url || '').trim(),
       (profile_pic || '').trim(), (tags || '').trim(), id]
    );

    const updated = queryOne('SELECT * FROM contacts WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

// ──────────────────────────────────────────────
// DELETE /api/contacts/:id — Soft Delete
// ──────────────────────────────────────────────
app.delete('/api/contacts/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const contact = queryOne('SELECT * FROM contacts WHERE id = ? AND is_deleted = 0', [id]);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });

    runSql('UPDATE contacts SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
    res.json({ message: 'Contact moved to Recycle Bin', contact });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

// ──────────────────────────────────────────────
// PATCH /api/contacts/:id/favorite — Toggle
// ──────────────────────────────────────────────
app.patch('/api/contacts/:id/favorite', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const contact = queryOne('SELECT * FROM contacts WHERE id = ?', [id]);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });

    const newFav = contact.is_favorite ? 0 : 1;
    runSql('UPDATE contacts SET is_favorite = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newFav, id]);
    const updated = queryOne('SELECT * FROM contacts WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to toggle favorite' });
  }
});

// ──────────────────────────────────────────────
// GET /api/bin — Recycle Bin
// ──────────────────────────────────────────────
app.get('/api/bin', (req, res) => {
  try {
    const contacts = queryAll('SELECT * FROM contacts WHERE is_deleted = 1 ORDER BY deleted_at DESC');
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch recycle bin' });
  }
});

// ──────────────────────────────────────────────
// PATCH /api/bin/:id/restore — Restore from bin
// ──────────────────────────────────────────────
app.patch('/api/bin/:id/restore', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const contact = queryOne('SELECT * FROM contacts WHERE id = ? AND is_deleted = 1', [id]);
    if (!contact) return res.status(404).json({ error: 'Contact not found in bin' });

    runSql('UPDATE contacts SET is_deleted = 0, deleted_at = NULL WHERE id = ?', [id]);
    res.json({ message: 'Contact restored successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to restore contact' });
  }
});

// ──────────────────────────────────────────────
// DELETE /api/bin/:id/permanent — Permanent delete
// ──────────────────────────────────────────────
app.delete('/api/bin/:id/permanent', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const contact = queryOne('SELECT * FROM contacts WHERE id = ? AND is_deleted = 1', [id]);
    if (!contact) return res.status(404).json({ error: 'Contact not found in bin' });

    runSql('DELETE FROM contacts WHERE id = ?', [id]);
    res.json({ message: 'Contact permanently deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to permanently delete' });
  }
});

// ──────────────────────────────────────────────
// GET /api/upcoming-birthdays — Next 30 days
// ──────────────────────────────────────────────
app.get('/api/upcoming-birthdays', (req, res) => {
  try {
    const contacts = queryAll(
      `SELECT id, first_name, last_name, birthday, avatar_color, profile_pic, category
       FROM contacts WHERE birthday IS NOT NULL AND birthday != '' AND is_deleted = 0`
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = contacts
      .map(c => {
        const bDate = new Date(c.birthday);
        if (isNaN(bDate.getTime())) return null;
        // compute next occurrence of this month/day
        const next = new Date(today.getFullYear(), bDate.getMonth(), bDate.getDate());
        if (next < today) next.setFullYear(today.getFullYear() + 1);
        const daysLeft = Math.round((next - today) / 86400000);
        return { ...c, daysLeft, nextDate: next.toISOString().split('T')[0] };
      })
      .filter(c => c && c.daysLeft <= 30)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 10);

    res.json(upcoming);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch upcoming birthdays' });
  }
});

// ──────────────────────────────────────────────
// GET /api/stats — Dashboard statistics
// ──────────────────────────────────────────────
app.get('/api/stats', (req, res) => {
  try {
    const totalRow = queryOne('SELECT COUNT(*) as count FROM contacts WHERE is_deleted = 0');
    const favRow = queryOne('SELECT COUNT(*) as count FROM contacts WHERE is_favorite = 1 AND is_deleted = 0');
    const binRow = queryOne('SELECT COUNT(*) as count FROM contacts WHERE is_deleted = 1');
    const categories = queryAll('SELECT category, COUNT(*) as count FROM contacts WHERE is_deleted = 0 GROUP BY category ORDER BY count DESC');
    const recentRow = queryOne('SELECT COUNT(*) as count FROM contacts WHERE created_at >= datetime("now", "-7 days") AND is_deleted = 0');

    res.json({
      total: totalRow ? totalRow.count : 0,
      favorites: favRow ? favRow.count : 0,
      recent: recentRow ? recentRow.count : 0,
      binCount: binRow ? binRow.count : 0,
      categories
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ──────────────────────────────────────────────
// BACKUP & RESTORE
// ──────────────────────────────────────────────

// GET /api/backup — Export entire database as JSON
app.get('/api/backup', (req, res) => {
  try {
    const contacts = queryAll('SELECT * FROM contacts');
    const backup = {
      exported_at: new Date().toISOString(),
      total: contacts.length,
      contacts: contacts
    };
    res.setHeader('Content-Disposition', 'attachment; filename=nexora_backup.json');
    res.json(backup);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate backup' });
  }
});

// POST /api/restore — Restore from JSON backup (Transactional)
app.post('/api/restore', (req, res) => {
  try {
    const { contacts } = req.body;
    if (!contacts || !Array.isArray(contacts)) {
      return res.status(400).json({ error: 'Invalid backup format' });
    }
    const result = bulkInsertContacts(contacts);
    res.json({ message: `Successfully restored ${result.imported} contacts`, ...result });
  } catch (error) {
    console.error('Restore error:', error);
    res.status(500).json({ error: 'Failed to restore database' });
  }
});

// Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start
async function start() {
  await getDb();
  console.log('📦 Database connected');
  app.listen(PORT, () => {
    console.log(`\n🚀 Nexora Server running at http://localhost:${PORT}\n`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
