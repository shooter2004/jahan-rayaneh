const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'db',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'jahan',
  password: process.env.DB_PASSWORD || 'jahan_secret',
  database: process.env.DB_NAME || 'jahanrayaneh'
});

const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me';
const requireAdmin = (req, res, next) => {
  if ((req.headers['x-admin-key'] || '') !== ADMIN_KEY) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  next();
};

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'up' });
  } catch (e) {
    res.status(500).json({ status: 'ok', db: 'down' });
  }
});

// --- Public catalog ---
app.get('/api/categories', async (_req, res) => {
  const { rows } = await pool.query('SELECT slug, label FROM categories ORDER BY id');
  res.json(rows);
});

app.get('/api/brands', async (_req, res) => {
  const { rows } = await pool.query('SELECT name FROM brands ORDER BY id');
  res.json(rows.map(r => r.name));
});

app.get('/api/products', async (req, res) => {
  const { category, brand, search } = req.query;
  const conds = ['p.is_active = TRUE'];
  const params = [];
  if (category && category !== 'all') { params.push(category); conds.push(`p.category_slug = $${params.length}`); }
  if (brand) { params.push(brand); conds.push(`p.brand = $${params.length}`); }
  if (search) { params.push(`%${search}%`); conds.push(`p.name ILIKE $${params.length}`); }
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.category_slug, p.brand, p.tag, p.image, p.short_desc, p.specs, p.created_at
     FROM products p WHERE ${conds.join(' AND ')} ORDER BY p.id DESC`, params);
  res.json(rows);
});

app.get('/api/products/:id', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1 AND is_active = TRUE', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

// --- Orders (frontend cart -> request a quote) ---
app.post('/api/orders', async (req, res) => {
  const { customer_name, phone, note, items } = req.body || {};
  if (!customer_name || !phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'customer_name, phone and items are required' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const orderRes = await client.query(
      'INSERT INTO orders (customer_name, phone, note) VALUES ($1,$2,$3) RETURNING id, created_at',
      [customer_name, phone, note || null]);
    const orderId = orderRes.rows[0].id;
    for (const it of items) {
      if (!it || !it.product_name) continue;
      await client.query(
        'INSERT INTO order_items (order_id, product_id, product_name, quantity) VALUES ($1,$2,$3,$4)',
        [orderId, it.product_id || null, it.product_name, Math.max(1, Number(it.quantity) || 1)]);
    }
    await client.query('COMMIT');
    res.status(201).json({ id: orderId, created_at: orderRes.rows[0].created_at });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'failed to save order' });
  } finally {
    client.release();
  }
});

// --- Contact / newsletter messages ---
app.post('/api/messages', async (req, res) => {
  const { name, contact, body } = req.body || {};
  if (!contact) return res.status(400).json({ error: 'contact is required' });
  const { rows } = await pool.query(
    'INSERT INTO messages (name, contact, body) VALUES ($1,$2,$3) RETURNING id',
    [name || null, contact, body || null]);
  res.status(201).json({ id: rows[0].id });
});

// --- Admin ---
app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT o.id, o.customer_name, o.phone, o.note, o.status, o.created_at,
           COALESCE(json_agg(json_build_object('product', oi.product_name, 'qty', oi.quantity))
                    FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
    FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
    GROUP BY o.id ORDER BY o.id DESC`);
  res.json(rows);
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const allowed = ['new', 'contacted', 'done', 'canceled'];
  if (!allowed.includes(req.body?.status)) return res.status(400).json({ error: 'bad status' });
  const { rows } = await pool.query('UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, status',
    [req.body.status, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

app.get('/api/admin/messages', requireAdmin, async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM messages ORDER BY id DESC');
  res.json(rows);
});

// --- Admin product management ---
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const { name, category_slug, brand, tag, image, short_desc, specs } = req.body || {};
  if (!name || !category_slug || !image || !short_desc) {
    return res.status(400).json({ error: 'name, category_slug, image and short_desc are required' });
  }
  const { rows } = await pool.query(
    `INSERT INTO products (name, category_slug, brand, tag, image, short_desc, specs)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [name, category_slug, brand || null, tag || null, image, short_desc,
     JSON.stringify(Array.isArray(specs) ? specs : [])]);
  res.status(201).json(rows[0]);
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const fields = ['name', 'category_slug', 'brand', 'tag', 'image', 'short_desc', 'specs', 'is_active'];
  const sets = [], params = [];
  for (const f of fields) if (f in (req.body || {})) {
    params.push(f === 'specs' ? JSON.stringify(req.body[f]) : req.body[f]);
    sets.push(`${f} = $${params.length}`);
  }
  if (!sets.length) return res.status(400).json({ error: 'nothing to update' });
  params.push(req.params.id);
  const { rows } = await pool.query(
    `UPDATE products SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING *`, params);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const { rows } = await pool.query('UPDATE products SET is_active = FALSE WHERE id = $1 RETURNING id', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json({ deactivated: rows[0].id });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API listening on :${port}`));
