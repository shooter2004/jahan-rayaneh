const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { Pool } = require('pg');
const studio = require('./mediastudio');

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

// ---- default panel accounts (seeded once) ----
async function ensureAdmins() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM admins');
  if (rows[0].n > 0) return;
  await pool.query(`INSERT INTO admins (username, password_hash, role) VALUES
    ($1,$2,'admin'), ($3,$4,'accounting')`,
    ['admin', hashPassword('admin1234'), 'hesabdar', hashPassword('hesab1234')]);
  console.log('Seeded default panel accounts: admin/admin1234, hesabdar/hesab1234');
}

// admin panel auth: accepts the master key OR an admin-session token
async function requireAdmin(req, res, next) {
  if ((req.headers['x-admin-key'] || '') === ADMIN_KEY) {
    req.adminRole = 'admin';
    return next();
  }
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'unauthorized' });
  const { rows } = await pool.query(
    `SELECT a.role FROM admin_sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token = $1`, [token]);
  if (!rows[0]) return res.status(401).json({ error: 'unauthorized' });
  req.adminRole = rows[0].role;
  next();
}
const requireRoleAdmin = (req, res, next) => {
  if (req.adminRole !== 'admin') return res.status(403).json({ error: 'این بخش فقط برای مدیر است' });
  next();
};

// ---------- password hashing (scrypt, no extra deps) ----------
const hashPassword = (password, salt = crypto.randomBytes(16).toString('hex')) =>
  salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
const verifyPassword = (password, stored) => {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
};

// ---------- auth middleware ----------
async function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'not logged in' });
  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.phone, u.email FROM sessions s
     JOIN users u ON u.id = s.user_id WHERE s.token = $1`, [token]);
  if (!rows[0]) return res.status(401).json({ error: 'session expired' });
  req.user = rows[0];
  req.token = token;
  next();
}

const createSession = async (userId) => {
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query('INSERT INTO sessions (token, user_id) VALUES ($1,$2)', [token, userId]);
  return token;
};
const publicUser = (u) => ({ id: u.id, full_name: u.full_name, phone: u.phone, email: u.email });

// ---------- health ----------
app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', db: 'up' }); }
  catch (_e) { res.status(500).json({ status: 'degraded', db: 'down' }); }
});

// ---------- auth ----------
app.post('/api/auth/register', async (req, res) => {
  const { full_name, phone, email, password } = req.body || {};
  if (!full_name || !phone || !password) return res.status(400).json({ error: 'full_name, phone and password are required' });
  if (password.length < 6) return res.status(400).json({ error: 'password must be at least 6 characters' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (full_name, phone, email, password_hash) VALUES ($1,$2,$3,$4)
       RETURNING id, full_name, phone, email`,
      [full_name.trim(), phone.trim(), email ? email.trim() : null, hashPassword(password)]);
    const token = await createSession(rows[0].id);
    res.status(201).json({ token, user: publicUser(rows[0]) });
  } catch (e) {
    if (e.code === '23505') {
      return res.status(409).json({ error: e.constraint && e.constraint.includes('email') ? 'email already registered' : 'phone already registered' });
    }
    res.status(500).json({ error: 'failed to register' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { phone, email, password } = req.body || {};
  const identifier = phone || email;
  if (!identifier || !password) return res.status(400).json({ error: 'phone/email and password are required' });
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE phone = $1 OR email = $1', [identifier.trim()]);
  if (!rows[0] || !verifyPassword(password, rows[0].password_hash)) {
    return res.status(401).json({ error: 'wrong credentials' });
  }
  const token = await createSession(rows[0].id);
  res.json({ token, user: publicUser(rows[0]) });
});

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  await pool.query('DELETE FROM sessions WHERE token = $1', [req.token]);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => res.json(req.user));

// ---------- basket ----------
app.get('/api/basket', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.product_id, b.quantity, p.name, p.image, p.short_desc, p.brand
     FROM basket_items b JOIN products p ON p.id = b.product_id
     WHERE b.user_id = $1 ORDER BY b.product_id`, [req.user.id]);
  res.json(rows);
});

app.post('/api/basket/items', requireAuth, async (req, res) => {
  const productId = Number(req.body?.product_id);
  const quantity = Math.max(1, Number(req.body?.quantity) || 1);
  if (!productId) return res.status(400).json({ error: 'product_id is required' });
  const { rows } = await pool.query(
    `INSERT INTO basket_items (user_id, product_id, quantity) VALUES ($1,$2,$3)
     ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = basket_items.quantity + $3
     RETURNING *`, [req.user.id, productId, quantity]);
  res.status(201).json(rows[0]);
});

app.patch('/api/basket/items/:productId', requireAuth, async (req, res) => {
  const quantity = Number(req.body?.quantity);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
    return res.status(400).json({ error: 'invalid quantity' });
  }
  if (quantity === 0) {
    await pool.query('DELETE FROM basket_items WHERE user_id = $1 AND product_id = $2', [req.user.id, req.params.productId]);
    return res.json({ ok: true, removed: true });
  }
  const { rows } = await pool.query(
    `UPDATE basket_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3 RETURNING *`,
    [quantity, req.user.id, req.params.productId]);
  if (!rows[0]) return res.status(404).json({ error: 'not in basket' });
  res.json(rows[0]);
});

app.delete('/api/basket/items/:productId', requireAuth, async (req, res) => {
  await pool.query('DELETE FROM basket_items WHERE user_id = $1 AND product_id = $2', [req.user.id, req.params.productId]);
  res.json({ ok: true });
});

app.post('/api/basket/checkout', requireAuth, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const basket = await client.query(
      `SELECT b.product_id, b.quantity, p.name FROM basket_items b
       JOIN products p ON p.id = b.product_id WHERE b.user_id = $1 FOR UPDATE`, [req.user.id]);
    if (!basket.rows.length) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'basket is empty' }); }
    const order = await client.query(
      `INSERT INTO orders (user_id, customer_name, phone, address, postal_code, note)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, created_at`,
      [req.user.id, req.user.full_name, req.user.phone,
       req.body?.address || null, req.body?.postal_code || null, req.body?.note || null]);
    for (const it of basket.rows) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, product_name, quantity) VALUES ($1,$2,$3,$4)',
        [order.rows[0].id, it.product_id, it.name, it.quantity]);
    }
    await client.query('DELETE FROM basket_items WHERE user_id = $1', [req.user.id]);
    await client.query('COMMIT');
    res.status(201).json({ order_id: order.rows[0].id, items: basket.rows.length, created_at: order.rows[0].created_at });
  } catch (_e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'checkout failed' });
  } finally {
    client.release();
  }
});

// ---------- order details (owner only) ----------
app.get('/api/orders/:id', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, customer_name, phone, address, postal_code, note, status, payment_method,
            payment_status, payment_ref, paid_at, created_at
     FROM orders WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  const items = await pool.query(
    'SELECT product_name, quantity FROM order_items WHERE order_id = $1', [req.params.id]);
  res.json({ ...rows[0], items: items.rows });
});

// choose payment method: cash on delivery, or go to the gateway
app.post('/api/orders/:id/method', requireAuth, async (req, res) => {
  const method = req.body?.method;
  if (!['online', 'cash'].includes(method)) return res.status(400).json({ error: 'bad method' });
  const paymentStatus = method === 'cash' ? 'cash_on_delivery' : 'unpaid';
  const { rows } = await pool.query(
    `UPDATE orders SET payment_method = $1, payment_status = $2
     WHERE id = $3 AND user_id = $4 AND payment_status = 'unpaid' RETURNING id, payment_status`,
    [method, paymentStatus, req.params.id, req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found or already paid' });
  res.json(rows[0]);
});

// ---------- SANDBOX payment gateway ----------
// Simulates an Iranian PSP (like Zarinpal/سپ). The customer's card data is
// validated here and then DISCARDED — nothing card-related is ever stored.
// Rules for testing: any Luhn-valid card succeeds; CVV2 = 000 simulates a
// failed payment.
const luhnValid = (digits) => {
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d; dbl = !dbl;
  }
  return digits.length >= 12 && sum % 10 === 0;
};

app.post('/api/orders/:id/pay', requireAuth, async (req, res) => {
  const { number, exp_month, exp_year, cvv2 } = req.body || {};
  const digits = String(number || '').replace(/\D/g, '');
  // validate then throw the card data away immediately
  const valid = /^\d{3,4}$/.test(String(cvv2 || '')) &&
    Number(exp_month) >= 1 && Number(exp_month) <= 12 &&
    Number(exp_year) >= 1400 && Number(exp_year) <= 1500 &&
    luhnValid(digits);
  if (!valid) return res.status(400).json({ error: 'اطلاعات کارت نامعتبر است' });

  const failed = String(cvv2) === '000' || digits.endsWith('0000');
  const ref = failed ? null : 'JR' + crypto.randomInt(100000, 999999).toString();
  const status = failed ? 'failed' : 'paid';
  const { rows } = await pool.query(
    `UPDATE orders SET payment_method = 'online', payment_status = $1, payment_ref = $2,
            paid_at = CASE WHEN $1 = 'paid' THEN now() ELSE NULL END
     WHERE id = $3 AND user_id = $4 AND payment_status IN ('unpaid','failed') RETURNING id, payment_status, payment_ref`,
    [status, ref, req.params.id, req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found or already paid' });
  res.json({ order_id: rows[0].id, payment_status: rows[0].payment_status, payment_ref: rows[0].payment_ref });
});

// ---------- public menu (categories + subs + brands) ----------
app.get('/api/menu', async (_req, res) => {
  const cats = await pool.query('SELECT slug, label FROM categories WHERE slug <> $1 ORDER BY id', ['all']);
  const subs = await pool.query('SELECT id, category_slug, name, search FROM subcategories ORDER BY category_slug, sort, id');
  const brands = await pool.query('SELECT name FROM brands ORDER BY id');
  res.json({
    categories: cats.rows.map(c => ({ ...c, subs: subs.rows.filter(s => s.category_slug === c.slug) })),
    brands: brands.rows.map(b => b.name)
  });
});

// ---------- public editable site content ----------
app.get('/api/content', async (_req, res) => {
  const { rows } = await pool.query('SELECT key, value FROM site_content');
  res.json(Object.fromEntries(rows.map(r => [r.key, r.value])));
});

// ---------- Smart Product Image Studio (admin + accounting) ----------
app.post('/api/admin/image-search', requireAdmin, async (req, res) => {
  try {
    const { q } = req.body || {};
    if (!q) return res.status(400).json({ error: 'q is required' });
    const results = await studio.searchImages(q);
    res.json({ results: results.slice(0, 15) });
  } catch (e) {
    if (/openverse|HTTP 4/.test(e.message) && !process.env.GOOGLE_API_KEY) {
      return res.status(503).json({ error: 'سرویس جستجوی تصویر موقتاً در دسترس نیست — دوباره تلاش کنید یا تصویر را دستی آپلود کنید' });
    }
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/admin/gallery/generate', requireAdmin, async (req, res) => {
  const { name, brand, category, specs, product_id } = req.body || {};
  if (!name || !category) return res.status(400).json({ error: 'name and category are required' });
  const angles = studio.anglesFor(category);
  const manualSources = req.body?.sources || {};
  const baseQuery = `${brand || ''} ${name}`.trim();
  const latinQuery = baseQuery.replace(/[^\u0000-\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = latinQuery.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  const gallery = { images: [], poster: null, warnings: [] };
  const usedHashes = [];
  for (const angle of angles) {
    try {
      const manual = manualSources[angle.key];
      let candidates;
      if (manual) candidates = [{ url: manual, title: baseQuery, page: manual, width: 1200, height: 900, provider: 'manual', source: 'manual url' }];
      else candidates = (await studio.searchImages(`${latinQuery} ${angle.q}`.trim()))
        .filter(c => (c.width || 0) >= 400);
      const matched = manual ? candidates : candidates.filter(c => tokens.some(t => (c.title || '').toLowerCase().includes(t)) || tokens.some(t => (c.page || '').toLowerCase().includes(t)));
      let chosen = null, verified = true;
      const pool = matched.length ? matched : candidates;
      for (const c of pool) {
        try {
          const { buffer } = await studio.fetchFollow(c.url);
          if (!studio.sniff(buffer)) throw new Error('bad image');
          const h = await studio.aHash(buffer);
          if (usedHashes.some(u => studio.hamming(u, h) < 6)) continue; // duplicate
          chosen = { c, buffer, h };
          break;
        } catch (_e) { /* try next candidate */ }
      }
      if (!chosen) { gallery.warnings.push(`نمای «${angle.fa}» یافت نشد — می‌توانید دستی آپلود کنید`); gallery.images.push({ angle: angle.key, fa: angle.fa, status: 'missing', source: '', url: '' }); continue; }
      if (!matched.length) { verified = false; gallery.warnings.push(`نمای «${angle.fa}»: تصویری با تطابق دقیق مدل یافت نشد؛ بهترین گزینه به‌عنوان «نیازمند تأیید» گذاشته شد — بازبینی کنید`); }
      usedHashes.push(chosen.h);
      const slug = studio.slugify(`${brand || ''}-${name}-${angle.key}`);
      const saved = await studio.processProductImage(chosen.buffer, slug);
      gallery.images.push({ angle: angle.key, fa: angle.fa, status: verified ? 'ok' : 'unverified', ...saved, source: chosen.c.page || chosen.c.url });
    } catch (e) {
      gallery.warnings.push(`خطا در نمای «${angle.fa}»: ${e.message}`);
      gallery.images.push({ angle: angle.key, fa: angle.fa, status: 'error', source: '', url: '' });
    }
  }
  // poster from the first successful photo
  try {
    const okImg = gallery.images.find(g => g.url);
    if (okImg) {
      const buf = fs.readFileSync(path.join(studio.STORAGE_DIR, 'products', okImg.file));
      const poster = await studio.buildSpecPoster({ imageBuffer: buf, name, brand, specs: specs || [], category });
      gallery.poster = { angle: 'poster', fa: 'پوستر مشخصات', status: okImg.status === 'ok' ? 'ok' : 'unverified', ...studio.saveProductImage(studio.slugify(`${brand || ''}-${name}-poster`), poster), source: okImg.source };
    } else gallery.warnings.push('پوستر مشخصات به علت نبود عکس محصول ساخته نشد');
  } catch (e) { gallery.warnings.push('خطا در ساخت پوستر: ' + e.message); }
  if (product_id) await pool.query('UPDATE products SET images = $1 WHERE id = $2', [JSON.stringify({ ...gallery, saved: false }), product_id]);
  res.json(gallery);
});

app.post('/api/admin/gallery/process', requireAdmin, async (req, res) => {
  try {
    const { image, angle, category, name, brand } = req.body || {};
    let buffer;
    if (image && image.startsWith('data:')) {
      const b64 = image.split(',')[1];
      buffer = Buffer.from(b64, 'base64');
    } else if (image && /^https?:\/\//.test(image)) {
      buffer = (await studio.fetchFollow(image)).buffer;
    } else return res.status(400).json({ error: 'image (dataURL or URL) is required' });
    if (!studio.sniff(buffer)) return res.status(400).json({ error: 'فایل تصویر معتبر نیست' });
    const slug = studio.slugify(`${brand || ''}-${name || 'item'}-${angle || 'manual'}-${Date.now() % 100000}`);
    const saved = await studio.processProductImage(buffer, slug);
    res.json({ angle: angle || 'manual', fa: angle || 'دستی', status: 'ok', ...saved, source: /^https?:/.test(image) ? image : 'manual upload' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/admin/gallery/save', requireAdmin, async (req, res) => {
  try {
    const { product_id, images, poster, main } = req.body || {};
    if (!product_id) return res.status(400).json({ error: 'product_id is required' });
    const okImages = (images || []).filter(i => i.status === 'ok');
    const list = [];
    if ((main === 'poster' || !main) && poster && poster.url) list.push({ angle: 'poster', url: poster.url, source: poster.source || '' });
    for (const i of okImages) list.push({ angle: i.angle, url: i.url, source: i.source || '' });
    const mainUrl = list[0] ? list[0].url : null;
    const { rows } = await pool.query(
      `UPDATE products SET images = $1, main_image = $2, image = COALESCE($2, image), gallery_approved = TRUE WHERE id = $3 RETURNING id, images, main_image`,
      [JSON.stringify(list), mainUrl, product_id]);
    if (!rows[0]) return res.status(404).json({ error: 'product not found' });
    res.json({ saved: list.length, product: rows[0] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

// ---------- admin: subcategories CRUD (admin + accounting) ----------
app.post('/api/admin/subcategories', requireAdmin, async (req, res) => {
  const { category_slug, name, search } = req.body || {};
  if (!category_slug || !name) return res.status(400).json({ error: 'category_slug and name are required' });
  const { rows } = await pool.query(
    'INSERT INTO subcategories (category_slug, name, search) VALUES ($1,$2,$3) RETURNING *',
    [category_slug, name.trim(), search ? search.trim() : null]);
  res.status(201).json(rows[0]);
});
app.delete('/api/admin/subcategories/:id', requireAdmin, async (req, res) => {
  const { rows } = await pool.query('DELETE FROM subcategories WHERE id = $1 RETURNING id', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json({ deleted: rows[0].id });
});

// ---------- admin: editable site content ----------
app.put('/api/admin/content/:key', requireAdmin, async (req, res) => {
  const allowed = ['hero_slides'];
  if (!allowed.includes(req.params.key)) return res.status(400).json({ error: 'unknown content key' });
  const { rows } = await pool.query(
    `INSERT INTO site_content (key, value) VALUES ($1,$2)
     ON CONFLICT (key) DO UPDATE SET value = $2 RETURNING key, value`,
    [req.params.key, JSON.stringify(req.body?.value ?? null)]);
  res.json(rows[0]);
});

// ---------- public catalog ----------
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
  if (search) { params.push(`%${search}%`); conds.push(`(p.name ILIKE $${params.length} OR p.short_desc ILIKE $${params.length} OR p.specs::text ILIKE $${params.length})`); }
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.category_slug, p.brand, p.tag, p.image, p.main_image, p.images, p.short_desc, p.specs, p.created_at
     FROM products p WHERE ${conds.join(' AND ')} ORDER BY p.id DESC`, params);
  res.json(rows);
});
app.get('/api/products/:id', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1 AND is_active = TRUE', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

// ---------- guest contact (also stored for logged-in users) ----------
app.post('/api/messages', async (req, res) => {
  const { name, contact, body } = req.body || {};
  if (!contact) return res.status(400).json({ error: 'contact is required' });
  const { rows } = await pool.query(
    'INSERT INTO messages (name, contact, body) VALUES ($1,$2,$3) RETURNING id',
    [name || null, contact, body || null]);
  res.status(201).json({ id: rows[0].id });
});

// ---------- admin ----------
// ---------- admin panel: login & role-based access ----------
async function ensureAdminsWithRetry(maxTries = 15) {
  for (let i = 1; i <= maxTries; i++) {
    try { await ensureAdmins(); return; }
    catch (_e) { await new Promise(r => setTimeout(r, 2000)); }
  }
  console.error('admin seed failed after retries');
}
app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password are required' });
  const { rows } = await pool.query('SELECT * FROM admins WHERE username = $1', [username.trim()]);
  if (!rows[0] || !verifyPassword(password, rows[0].password_hash)) {
    return res.status(401).json({ error: 'نام کاربری یا رمز اشتباه است' });
  }
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query('INSERT INTO admin_sessions (token, admin_id) VALUES ($1,$2)', [token, rows[0].id]);
  res.json({ token, role: rows[0].role, username: rows[0].username });
});
app.post('/api/admin/logout', requireAdmin, async (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (token) await pool.query('DELETE FROM admin_sessions WHERE token = $1', [token]);
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT o.id, o.customer_name, o.phone, o.address, o.postal_code, o.note, o.status,
           o.payment_method, o.payment_status, o.payment_ref, o.created_at, u.full_name AS account_name,
           COALESCE(json_agg(json_build_object('product', oi.product_name, 'qty', oi.quantity))
                    FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
    FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
    LEFT JOIN users u ON u.id = o.user_id
    GROUP BY o.id, u.full_name ORDER BY o.id DESC`);
  res.json(rows);
});
app.patch('/api/admin/orders/:id', requireAdmin, requireRoleAdmin, async (req, res) => {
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
app.get('/api/admin/users', requireAdmin, requireRoleAdmin, async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.phone, u.email, u.created_at,
            (SELECT COUNT(*)::int FROM orders o WHERE o.user_id = u.id) AS orders_count
     FROM users u ORDER BY u.id DESC`);
  res.json(rows);
});

app.get('/api/admin/stats', requireAdmin, async (_req, res) => {
  const q = async (sql) => (await pool.query(sql)).rows[0];
  const orders = await q(`SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE payment_status = 'paid')::int AS paid,
      COUNT(*) FILTER (WHERE payment_status = 'failed')::int AS failed,
      COUNT(*) FILTER (WHERE payment_status = 'cash_on_delivery')::int AS cash,
      COUNT(*) FILTER (WHERE payment_status = 'unpaid')::int AS unpaid,
      COUNT(*) FILTER (WHERE status = 'new')::int AS new_status
    FROM orders`);
  const users = await q('SELECT COUNT(*)::int AS n FROM users');
  const products = await q('SELECT COUNT(*)::int AS n FROM products WHERE is_active = TRUE');
  const messages = await q('SELECT COUNT(*)::int AS n FROM messages');
  res.json({
    orders: orders, users: users.n, products: products.n, messages: messages.n
  });
});
app.get('/api/admin/products', requireAdmin, async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM products ORDER BY id');
  res.json(rows);
});
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const { name, category_slug, brand, tag, image, short_desc, specs } = req.body || {};
  if (!name || !category_slug || !short_desc) {
    return res.status(400).json({ error: 'name, category_slug and short_desc are required' });
  }
  const { rows } = await pool.query(
    `INSERT INTO products (name, category_slug, brand, tag, image, short_desc, specs)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [name, category_slug, brand || null, tag || null, image || 'assets/images/product-1.jpg', short_desc,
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
ensureAdminsWithRetry();
app.listen(port, () => console.log(`API listening on :${port}`));
