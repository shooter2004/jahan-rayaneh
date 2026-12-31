// ============================================================
// Smart Product Image Studio — Jahan Rayaneh
// Internet image search → download → validate → dedupe →
// process (clean bg, 1200×1200, rounded corners, curved white
// branding area + original JR logo) → spec poster → storage
// ============================================================
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const STORAGE_DIR = process.env.STORAGE_DIR || path.join(__dirname, 'storage');
const URL_BASE = '/storage';
const BRAND_LOGO = process.env.BRAND_LOGO || '/app/branding/logo.jpg';
const CANVAS = 1200;
const MAX_DOWNLOAD_BYTES = 12 * 1024 * 1024;

const ANGLE_SETS = {
  laptop: [
    { key: 'front', fa: 'نمای جلو', q: 'front view open keyboard' },
    { key: 'rear', fa: 'نمای پشت', q: 'rear back view hinge logo' },
    { key: 'closed', fa: 'نمای بسته', q: 'closed lid top cover' },
    { key: 'angled', fa: 'نمای سه‌رخ باز', q: 'open three quarter angle side ports' }
  ],
  office: [
    { key: 'front', fa: 'نمای جلو', q: 'front view' },
    { key: 'rear', fa: 'نمای پشت', q: 'back panel ports view' },
    { key: 'closed', fa: 'نمای بسته', q: 'side view case' },
    { key: 'angled', fa: 'نمای سه‌رخ', q: 'three quarter angle view' }
  ],
  'graphics-card': [
    { key: 'front', fa: 'نمای جلو', q: 'front fans view' },
    { key: 'rear', fa: 'نمای پشت', q: 'backplate IO ports view' },
    { key: 'closed', fa: 'نمای بسته', q: 'top shroud view' },
    { key: 'angled', fa: 'نمای سه‌رخ', q: 'angled three quarter view' }
  ],
  monitor: [
    { key: 'front', fa: 'نمای جلو', q: 'front screen view' },
    { key: 'rear', fa: 'نمای پشت', q: 'back view stand' },
    { key: 'closed', fa: 'نمای بسته', q: 'side profile view' },
    { key: 'angled', fa: 'نمای سه‌رخ', q: 'angled three quarter view' }
  ],
  generic: [
    { key: 'front', fa: 'نمای جلو', q: 'front view' },
    { key: 'rear', fa: 'نمای پشت', q: 'back view' },
    { key: 'closed', fa: 'نمای بسته', q: 'top view' },
    { key: 'angled', fa: 'نمای سه‌رخ', q: 'angled three quarter view' }
  ]
};
const CAT_ALIASES = {
  laptop: 'laptop', office: 'office', accessory: 'generic',
  'graphics-card': 'graphics-card', monitor: 'monitor'
};
const anglesFor = (category) => ANGLE_SETS[CAT_ALIASES[category] || category] || ANGLE_SETS.generic;

// ---------- http helpers ----------
function fetchFollow(url, { maxBytes = MAX_DOWNLOAD_BYTES, timeout = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? require('https') : require('http');
    const req = mod.get(url, { headers: { 'User-Agent': 'JahanRayanehImageStudio/1.0', Accept: 'image/*,*/*' }, timeout }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        const next = new URL(res.headers.location, url).href;
        if (!/^https?:/.test(next)) return reject(new Error('bad redirect'));
        return resolve(fetchFollow(next, { maxBytes, timeout }));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const type = String(res.headers['content-type'] || '');
      if (!/image\//.test(type) && !/octet-stream/.test(type)) { res.resume(); return reject(new Error('not an image')); }
      const chunks = []; let size = 0;
      res.on('data', c => { size += c.length; if (size > maxBytes) { req.destroy(); reject(new Error('too large')); } else chunks.push(c); });
      res.on('end', () => resolve({ buffer: Buffer.concat(chunks), contentType: type, finalUrl: url }));
      res.on('error', reject);
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    req.on('error', reject);
  });
}
function fetchJson(url, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? require('https') : require('http');
    const req = mod.get(url, { headers: { 'User-Agent': 'JahanRayanehImageStudio/1.0', Accept: 'application/json' }, timeout }, res => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { reject(e); } });
      res.on('error', reject);
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    req.on('error', reject);
  });
}

// ---------- providers ----------
async function searchGoogle(q) {
  const key = process.env.GOOGLE_API_KEY, cx = process.env.GOOGLE_CSE_ID;
  const data = await fetchJson(`https://www.googleapis.com/customsearch/v1?key=${key}&cx=${cx}&q=${encodeURIComponent(q)}&searchType=image&num=10&imgSize=lg&safe=active`);
  return (data.items || []).map(it => ({
    url: it.link, title: it.title || '', page: it.image && it.image.contextLink || '',
    width: it.image && it.image.width || 0, height: it.image && it.image.height || 0,
    provider: 'google', source: it.displayLink || ''
  }));
}
async function searchOpenverse(q) {
  const data = await fetchJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=15`);
  return (data.results || []).map(it => ({
    url: it.url, title: it.title || '', page: it.foreign_landing_url || '',
    width: it.width || 0, height: it.height || 0,
    provider: 'openverse', source: it.source || 'openverse'
  }));
}
async function searchWikimedia(q) {
  const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&gsrlimit=14&gsrnamespace=6&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1200`);
  const pages = data.query && data.query.pages ? Object.values(data.query.pages) : [];
  return pages.map(p => {
    const ii = (p.imageinfo || [])[0] || {};
    return {
      url: ii.thumburl || ii.url, title: p.title || '', page: ii.descriptionurl || '',
      width: ii.thumbwidth || ii.width || 0, height: ii.thumbheight || ii.height || 0,
      provider: 'wikimedia', source: 'commons.wikimedia.org'
    };
  }).filter(r => r.url && /\.(jpe?g|png)$/i.test(r.url));
}
const SEARCH_CACHE = new Map();
async function searchImages(q) {
  const cached = SEARCH_CACHE.get(q);
  if (cached && Date.now() - cached.t < 10 * 60 * 1000) return cached.r;
  const provider = process.env.IMAGE_PROVIDER || 'auto';
  const hasGoogle = process.env.GOOGLE_API_KEY && process.env.GOOGLE_CSE_ID;
  const chain = [];
  if (provider !== 'openverse' && hasGoogle) chain.push(searchGoogle);
  if (provider !== 'wikimedia') chain.push(searchOpenverse);
  chain.push(searchWikimedia);
  let results = null, lastErr = null;
  for (const fn of chain) {
    try { const r = await fn(q); if (r && r.length) { results = r; break; } }
    catch (e) { lastErr = e; try { await new Promise(r => setTimeout(r, 1500)); } catch (_e) {} }
  }
  if (!results) throw lastErr || new Error('no image provider succeeded');
  SEARCH_CACHE.set(q, { t: Date.now(), r: results });
  return results;
}

// ---------- validation / dedupe ----------
function sniff(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return 'jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50) return 'png';
  if (buffer.slice(0, 4).toString() === 'RIFF') return 'webp';
  return null;
}
async function aHash(buffer) {
  const raw = await sharp(buffer).removeAlpha().resize(8, 8, { fit: 'fill' }).grayscale().raw().toBuffer();
  const avg = raw.reduce((a, b) => a + b, 0) / 64;
  return [...raw].map(v => v > avg ? '1' : '0').join('');
}
const hamming = (a, b) => a.split('').filter((c, i) => c !== b[i]).length;

// ---------- storage ----------
function ensureDirs() { fs.mkdirSync(path.join(STORAGE_DIR, 'products'), { recursive: true }); }
function saveProductImage(name, buffer) {
  ensureDirs();
  const file = `${name}.jpg`;
  fs.writeFileSync(path.join(STORAGE_DIR, 'products', file), buffer);
  return { file, url: `${URL_BASE}/products/${file}` };
}
function slugify(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'item';
}

// ---------- processing ----------
const BRAND_CORNER = (logoB64) => Buffer.from(`
<svg width="${CANVAS}" height="${CANVAS}" xmlns="http://www.w3.org/2000/svg">
  <path d="M ${CANVAS} ${CANVAS - 300} A 300 300 0 0 0 ${CANVAS - 300} ${CANVAS} L ${CANVAS} ${CANVAS} Z" fill="#ffffff"/>
  <path d="M ${CANVAS} ${CANVAS - 318} A 318 318 0 0 0 ${CANVAS - 318} ${CANVAS} L ${CANVAS - 44} ${CANVAS} A 274 274 0 0 1 ${CANVAS} ${CANVAS - 274} Z" fill="#f6f3fb"/>
  <image href="data:image/jpeg;base64,${logoB64}" x="${CANVAS - 190}" y="${CANVAS - 190}" width="150" height="150"/>
</svg>`);
const ROUNDED_MASK = Buffer.from(`<svg width="${CANVAS}" height="${CANVAS}"><rect width="${CANVAS}" height="${CANVAS}" rx="42" ry="42" fill="#fff"/></svg>`);

async function processProductImage(buffer, slug) {
  const logoB64 = fs.readFileSync(BRAND_LOGO).toString('base64');
  let trimmed;
  try { trimmed = await sharp(buffer).trim({ threshold: 22 }).toBuffer(); }
  catch (_e) { trimmed = buffer; }
  const product = await sharp(trimmed)
    .resize(1000, 1000, { fit: 'inside', withoutEnlargement: false })
    .modulate({ brightness: 1.04, saturation: 1.05 })
    .sharpen({ sigma: 1.1 })
    .toBuffer();
  const canvas = sharp({
    create: { width: CANVAS, height: CANVAS, channels: 4, background: { r: 246, g: 243, b: 251 } }
  }).composite([
    // subtle shadow
    { input: Buffer.from(`<svg width="${CANVAS}" height="${CANVAS}"><ellipse cx="600" cy="880" rx="360" ry="42" fill="rgba(60,40,90,0.16)"/></svg>`), top: 0, left: 0 },
    { input: product, top: 100, left: 100 },
    { input: BRAND_CORNER(logoB64), top: 0, left: 0 },
    { input: ROUNDED_MASK, blend: 'dest-in', top: 0, left: 0 }
  ]).jpeg({ quality: 88 });
  const out = await canvas.toBuffer();
  return saveProductImage(slug, out);
}

// ---------- spec poster ----------
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const GRADS = {
  'g-purple': ['#3d1d78', '#6c35cf', '#9c4ed2'], 'g-pink': ['#b1256b', '#ef4c9a', '#f47ab4'], 'g-navy': ['#1d1440', '#31205e', '#4b2f8a']
};
async function buildSpecPoster({ imageBuffer, name, brand, specs, category }) {
  const logoB64 = fs.readFileSync(BRAND_LOGO).toString('base64');
  const grad = GRADS[gradKey(category)] || GRADS['g-purple'];
  const rows = (specs || []).slice(0, 6);
  const rowH = 64, startY = 620;
  const rowsSvg = rows.map((s, i) => {
    const y = startY + i * rowH;
    const parts = String(s).split(':');
    const label = parts[0]; const value = parts.slice(1).join(':').trim() || s;
    return `
      <circle cx="1040" cy="${y + 20}" r="18" fill="rgba(255,255,255,0.18)"/>
      <text x="1040" y="${y + 27}" text-anchor="middle" font-family="Noto Sans, Noto Sans Arabic" font-size="16" fill="#fff">${esc(iconFor(label))}</text>
      <text x="1010" y="${y + 16}" text-anchor="end" font-family="Noto Sans Arabic" font-size="17" font-weight="700" fill="#ffffff">${esc(label)}</text>
      <text x="1010" y="${y + 40}" text-anchor="end" font-family="Noto Sans Arabic" font-size="14" fill="#e8ddff">${esc(value)}</text>`;
  }).join('');
  const svg = Buffer.from(`
  <svg width="${CANVAS}" height="${CANVAS}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${grad[0]}"/><stop offset="55%" stop-color="${grad[1]}"/><stop offset="100%" stop-color="${grad[2]}"/>
      </linearGradient>
      <clipPath id="imgClip"><rect x="60" y="60" width="1080" height="440" rx="30"/></clipPath>
    </defs>
    <rect width="${CANVAS}" height="${CANVAS}" fill="url(#bg)"/>
    <circle cx="140" cy="1150" r="220" fill="rgba(255,255,255,0.06)"/>
    <circle cx="1120" cy="90" r="160" fill="rgba(255,255,255,0.07)"/>
    <text x="1140" y="96" text-anchor="end" font-family="Noto Sans Arabic" font-size="26" font-weight="800" fill="#ffffff">${esc(brand && name && !name.toLowerCase().startsWith(String(brand).toLowerCase()) ? brand + ' ' + name : name || '')}</text>
    <text x="1140" y="128" text-anchor="end" font-family="Noto Sans Arabic" font-size="15" fill="#e8ddff">مشخصات فنی — جهان رایانه</text>
    <g clip-path="url(#imgClip)">
      <rect x="60" y="60" width="1080" height="440" fill="rgba(255,255,255,0.12)"/>
    </g>
    <g>
      ${rowsSvg}
    </g>
    <path d="M ${CANVAS} ${CANVAS - 300} A 300 300 0 0 0 ${CANVAS - 300} ${CANVAS} L ${CANVAS} ${CANVAS} Z" fill="#ffffff"/>
    <path d="M ${CANVAS} ${CANVAS - 318} A 318 318 0 0 0 ${CANVAS - 318} ${CANVAS} L ${CANVAS - 44} ${CANVAS} A 274 274 0 0 1 ${CANVAS} ${CANVAS - 274} Z" fill="#f6f3fb"/>
    <image href="data:image/jpeg;base64,${logoB64}" x="${CANVAS - 190}" y="${CANVAS - 190}" width="150" height="150"/>
  </svg>`);
  const base = sharp({
    create: { width: CANVAS, height: CANVAS, channels: 4, background: { r: 30, g: 20, b: 55 } }
  });
  const product = await sharp(imageBuffer)
    .resize(1060, 420, { fit: 'inside', withoutEnlargement: false })
    .modulate({ brightness: 1.05 }).toBuffer();
  const pm = await sharp(product).metadata();
  const out = await base.composite([
    { input: svg, top: 0, left: 0 },
    { input: product, top: Math.max(66, 280 - Math.round(pm.height / 2)), left: Math.round((CANVAS - pm.width) / 2) },
    { input: ROUNDED_MASK, blend: 'dest-in', top: 0, left: 0 }
  ]).jpeg({ quality: 90 }).toBuffer();
  return out;
}
function gradKey(category) {
  return { laptop: 'g-purple', office: 'g-navy', accessory: 'g-pink', 'graphics-card': 'g-navy', monitor: 'g-purple' }[category] || 'g-purple';
}
function iconFor(label) {
  const l = label.toLowerCase();
  if (l.includes('پردازنده') || l.includes('cpu')) return '⚙';
  if (l.includes('رم') || l.includes('ram')) return '▤';
  if (l.includes('حافظه') || l.includes('ssd') || l.includes('هارد')) return '⛁';
  if (l.includes('گرافیک') || l.includes('gpu')) return '◨';
  if (l.includes('نمایشگر') || l.includes('display')) return '▭';
  return '◈';
}

module.exports = {
  ANGLE_SETS, anglesFor, searchImages, fetchFollow, sniff, aHash, hamming,
  processProductImage, buildSpecPoster, saveProductImage, slugify, ensureDirs, STORAGE_DIR, URL_BASE
};
