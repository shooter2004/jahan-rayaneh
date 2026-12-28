// ===== Smart config page: 4 tabs (ready configs / quick match / custom wizard / parts search) =====
const $ = s => document.querySelector(s);
const fa = n => n.toLocaleString('fa-IR');
const TOKEN_KEY = 'jr_token';
const authHeaders = () => { const t = localStorage.getItem(TOKEN_KEY); return t ? { Authorization: 'Bearer ' + t } : {}; };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); }

let products = [];
const FALLBACK = [
  { id: 1, name: 'لپ‌تاپ گیمینگ HP Victus 15', category_slug: 'laptop', brand: 'HP', tag: '٪۸ تخفیف', image: 'assets/images/product-1.jpg', short_desc: 'Core i5-13420H · رم 16GB · SSD 512GB · RTX 3050 6GB', specs: ['پردازنده: Intel Core i5-13420H', 'رم: ۱۶ گیگابایت DDR4', 'حافظه: ۵۱۲ گیگابایت SSD', 'نمایشگر: ۱۵.۶ اینچ Full HD 144Hz', 'گرافیک: NVIDIA RTX 3050 6GB'] },
  { id: 2, name: 'لپ‌تاپ گیمینگ Lenovo LOQ 15IRH8', category_slug: 'laptop', brand: 'LENOVO', tag: 'پرفروش', image: 'assets/images/product-2.jpg', short_desc: 'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 4050 6GB', specs: ['پردازنده: Intel Core i7-13620H', 'رم: ۱۶ گیگابایت DDR5', 'حافظه: ۵۱۲ گیگابایت SSD', 'نمایشگر: ۱۵.۶ اینچ 144Hz', 'گرافیک: NVIDIA RTX 4050 6GB'] },
  { id: 3, name: 'لپ‌تاپ طراحی ASUS Creator Q Q530VJ', category_slug: 'laptop', brand: 'ASUS', tag: 'مخصوص طراحی و رندر', image: 'assets/images/product-3.jpg', short_desc: 'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 3050 · OLED', specs: ['پردازنده: Intel Core i7-13620H', 'رم: ۱۶ گیگابایت DDR5', 'حافظه: ۵۱۲ گیگابایت SSD', 'نمایشگر: ۱۵.۶ اینچ OLED از ۱۹۲۰×۱۰۸۰', 'گرافیک: NVIDIA RTX 3050 6GB'] },
  { id: 4, name: 'سیستم گیمینگ آماده TUF Gaming', category_slug: 'office', image: 'assets/images/product-4.jpg', short_desc: 'کیس گیمینگ TUF · نورپردازی RGB · همراه با مانیتور', specs: ['کیس گیمینگ TUF Gaming', 'نورپردازی RGB', 'همراه با مانیتور', 'قطعات متناسب با بودجه شما', 'برای مشخصات دقیق و قیمت تماس بگیرید'] }
];

const USAGE = [
  { id: 'gaming', icon: '🎮', title: 'گیمینگ', desc: 'بازی‌های روز و نرخ فریم بالا' },
  { id: 'design', icon: '🎨', title: 'طراحی و رندر', desc: 'فتوشاپ، 3D Max، بلندر' },
  { id: 'editing', icon: '🎬', title: 'مونتاژ و تدوین', desc: 'پریمیر، افترافکت، داوینچی' },
  { id: 'office', icon: '🏢', title: 'اداری و خانگی', desc: 'آفیس، مرورگر، کار روزمره' }
];
const BUDGET = [
  { id: 'eco', icon: '🪙', title: 'اقتصادی', desc: 'بهترین قیمت ممکن' },
  { id: 'mid', icon: '💠', title: 'میان‌رده', desc: 'تعادل قیمت و قدرت' },
  { id: 'high', icon: '🚀', title: 'پرچم‌دار', desc: 'قدرت بدون محدودیت' }
];
const RULES = {
  gaming: { eco: [1], mid: [2], high: [2, 4] },
  design: { eco: [1], mid: [3], high: [3] },
  editing: { eco: [1], mid: [3], high: [3, 4] },
  office: { eco: [1], mid: [4], high: [4] }
};
// fit percentage per usage+resolution tier (adapted bottleneck-style verdicts)
const FIT = {
  gaming: { '1080p': { best: [2], good: [1, 4], low: [] }, '1440p': { best: [2, 4], good: [3], low: [1] }, '4k': { best: [], good: [2, 4], low: [1, 3] } },
  design: { '1080p': { best: [3], good: [1, 2], low: [] }, '1440p': { best: [3], good: [2, 4], low: [1] }, '4k': { best: [3, 4], good: [2], low: [1] } },
  editing: { '1080p': { best: [3], good: [1, 2], low: [] }, '1440p': { best: [3], good: [2, 4], low: [1] }, '4k': { best: [3, 4], good: [2], low: [1] } },
  office: { '1080p': { best: [1, 4], good: [2, 3], low: [] }, '1440p': { best: [4], good: [1, 2, 3], low: [] }, '4k': { best: [4], good: [2, 3], low: [1] } }
};
const RES_OPTIONS = [
  { id: '1080p', title: 'Full HD', desc: '1920×1080' },
  { id: '1440p', title: '2K / QHD', desc: '2560×1440' },
  { id: '4k', title: '4K', desc: '3840×2160' }
];

async function loadProducts() {
  try {
    const r = await fetch('/api/products');
    if (!r.ok) throw 0;
    const rows = await r.json();
    if (Array.isArray(rows) && rows.length) products = rows;
  } catch (_e) { products = FALLBACK; }
}

// ---- tabs ----
document.querySelectorAll('.page-tab').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.page-tab').forEach(b => b.classList.toggle('active', b === btn));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + btn.dataset.tab));
}));

// ---- basket helper ----
async function addToBasket(pid, name) {
  if (!localStorage.getItem(TOKEN_KEY)) {
    toast('برای سفارش، اول در فروشگاه وارد حساب شوید');
    return;
  }
  try {
    const r = await fetch('/api/basket/items', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() }, body: JSON.stringify({ product_id: pid, quantity: 1 }) });
    if (!r.ok) throw 0;
    toast(`${name} به سبد خرید اضافه شد ✓ — از صفحه فروشگاه ادامه دهید`);
  } catch (_e) { toast('سرویس سبد خرید در دسترس نیست'); }
}

function specsList(p) {
  return `<ul class="cfg-parts">${(p.specs || []).map(s => `<li><strong>${s}</strong></li>`).join('')}</ul>`;
}

// ===== TAB 1: ready configs =====
function renderConfigs() {
  const grid = $('#configsGrid');
  const usageOf = p => ({ 1: 'گیمینگ و کار روزمره', 2: 'گیمینگ پرچم‌دار', 3: 'طراحی و رندر', 4: 'سیستم اسمبل گیمینگ' })[p.id] || 'پیشنهاد جهان رایانه';
  grid.innerHTML = products.map(p => `
    <article class="cfg-card">
      <div class="cfg-photo"><img src="${p.image}" alt="${p.name}" loading="lazy"></div>
      <span class="usage">${usageOf(p)}</span>
      <h3>${p.name}</h3>
      ${specsList(p)}
      <div class="cfg-cta">
        <button class="cfg-btn primary" data-pid="${p.id}" data-name="${p.name}">سفارش این کانفیگ</button>
        <a class="cfg-btn ghost" href="tel:03442260148">استعلام قیمت ☎</a>
      </div>
    </article>`).join('');
  grid.querySelectorAll('[data-pid]').forEach(b => b.addEventListener('click', () => addToBasket(Number(b.dataset.pid), b.dataset.name)));
}

// ===== TAB 2: quick match =====
let qUsage = null, qRes = null;
function renderQuick() {
  $('#quickUsage').innerHTML = USAGE.map(u => `<button class="field-card" data-u="${u.id}"><span class="field-icon">${u.icon}</span><span class="field-title">${u.title}</span><span class="field-desc">${u.desc}</span></button>`).join('');
  $('#quickRes').innerHTML = RES_OPTIONS.map(r => `<button class="res-card" data-r="${r.id}"><b>${r.title}</b><small>${r.desc}</small></button>`).join('');
  $('#quickUsage').querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => { qUsage = b.dataset.u; $('#quickUsage').querySelectorAll('.field-card').forEach(c => c.classList.toggle('selected', c === b)); }));
  $('#quickRes').querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { qRes = b.dataset.r; $('#quickRes').querySelectorAll('.res-card').forEach(c => c.classList.toggle('selected', c === b)); }));
}
$('#quickMatchBtn').addEventListener('click', () => {
  if (!qUsage || !qRes) return toast('نوع کار و رزولوشن را انتخاب کنید');
  const t = FIT[qUsage][qRes];
  const badge = tier => tier === 'best' ? ['is-good', 'تطبیق کامل'] : tier === 'good' ? ['is-mid', 'تطبیق خوب'] : ['is-low', 'محدود'];
  const rows = [];
  [['best', t.best], ['good', t.good], ['low', t.low]].forEach(([tier, ids]) => ids.forEach(id => {
    const p = products.find(x => x.id === id); if (!p) return;
    const [cls, label] = badge(tier);
    const pct = tier === 'best' ? 95 : tier === 'good' ? 72 : 45;
    rows.push(`<li class="${cls}"><b>${label} — ${fa(pct)}٪</b><strong>${p.name}</strong><span class="fit-meter"><i style="width:${pct}%"></i></span><em>${p.short_desc}</em></li>`);
  }));
  $('#quickResult').innerHTML = rows.length ? `
    <div class="match-card">
      <div><h3>نتیجه تطبیق کانفیگ</h3><p class="m-desc">کاربری: ${USAGE.find(u => u.id === qUsage).title} · رزولوشن: ${RES_OPTIONS.find(r => r.id === qRes).title} — کانفیگ‌ها بر اساس موجودی فعلی فروشگاه رتبه‌بندی شده‌اند.</p>
      <ul class="fit-list">${rows.join('')}</ul></div>
    </div>` : '<div class="match-card"><p class="m-desc">گزینه‌ای یافت نشد — برای کانفیگ اختصاصی با ما تماس بگیرید: ☎ ۰۳۴-۴۲۲۶۰۱۴۸</p></div>';
  $('#quickResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

// ===== TAB 3: custom wizard =====
let wUsage = null, wBudget = null, wStep = 1;
function renderWizard() {
  $('#wizUsage').innerHTML = USAGE.map(u => `<button class="field-card" data-wu="${u.id}"><span class="field-icon">${u.icon}</span><span class="field-title">${u.title}</span><span class="field-desc">${u.desc}</span></button>`).join('');
  $('#wizBudget').innerHTML = BUDGET.map(b => `<button class="field-card" data-wb="${b.id}"><span class="field-icon">${b.icon}</span><span class="field-title">${b.title}</span><span class="field-desc">${b.desc}</span></button>`).join('');
  $('#wizUsage').querySelectorAll('[data-wu]').forEach(b => b.addEventListener('click', () => { wUsage = b.dataset.wu; $('#wizUsage').querySelectorAll('.field-card').forEach(c => c.classList.toggle('selected', c === b)); }));
  $('#wizBudget').querySelectorAll('[data-wb]').forEach(b => b.addEventListener('click', () => { wBudget = b.dataset.wb; $('#wizBudget').querySelectorAll('.field-card').forEach(c => c.classList.toggle('selected', c === b)); }));
  document.querySelectorAll('[data-next],[data-prev]').forEach(b => b.addEventListener('click', () => {
    const target = b.dataset.next || b.dataset.prev;
    if (b.dataset.next === '2' && !wUsage) return toast('نوع کار را انتخاب کنید');
    if (b.dataset.next === '3' && !wBudget) return toast('بودجه را انتخاب کنید');
    if (b.dataset.next === '3') renderWizardResult();
    wStep = Number(target);
    document.querySelectorAll('.wiz-step').forEach(s => s.classList.toggle('hidden', Number(s.dataset.step) !== wStep));
    $('#wizBar').style.width = (wStep / 3 * 100) + '%';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
  $('#wizRestart').addEventListener('click', () => {
    wUsage = wBudget = null; wStep = 1;
    $('#wizUsage').querySelectorAll('.field-card').forEach(c => c.classList.remove('selected'));
    $('#wizBudget').querySelectorAll('.field-card').forEach(c => c.classList.remove('selected'));
    document.querySelectorAll('.wiz-step').forEach(s => s.classList.toggle('hidden', Number(s.dataset.step) !== 1));
    $('#wizBar').style.width = '33%';
  });
}
function renderWizardResult() {
  const ids = (RULES[wUsage] || {})[wBudget] || [];
  const picks = ids.map(id => products.find(p => p.id === id)).filter(Boolean);
  const usageTitle = USAGE.find(u => u.id === wUsage).title;
  const budgetTitle = BUDGET.find(b => b.id === wBudget).title;
  $('#wizResult').innerHTML = picks.length ? `
    <div class="wiz-result-grid">${picks.map(p => `
      <div class="wiz-result-card">
        <div class="r-img"><img src="${p.image}" alt="${p.name}" loading="lazy"></div>
        <div><h4>${p.name}</h4><p>${p.short_desc}</p>${specsList(p)}
        <div class="cfg-cta"><button class="cfg-btn primary" data-pid="${p.id}" data-name="${p.name}">افزودن به سبد</button><a class="cfg-btn ghost" href="tel:03442260148">استعلام قیمت ☎</a></div></div>
      </div>`).join('')}</div>
    <p class="wiz-note">پیشنهاد بر اساس «${usageTitle}» و بودجه «${budgetTitle}» از بین کالاهای موجود فروشگاه انتخاب شده است. برای کانفیگ دقیق‌تر با قطعات مشخص با ما تماس بگیرید: ☎ ۰۳۴-۴۲۲۶۰۱۴۸</p>`
    : '<p class="wiz-note">فعلاً کالای آماده‌ای برای این ترکیب نداریم؛ تماس بگیرید تا برایتان اسمبل کنیم: ☎ ۰۳۴-۴۲۲۶۰۱۴۸</p>';
  $('#wizResult').querySelectorAll('[data-pid]').forEach(b => b.addEventListener('click', () => addToBasket(Number(b.dataset.pid), b.dataset.name)));
}

// ===== TAB 4: parts search =====
let sQuery = '', sCat = 'all';
function renderSearchCats() {
  const cats = [['all', 'همه'], ['laptop', 'لپ‌تاپ'], ['accessory', 'جانبی'], ['office', 'سیستم']];
  $('#searchCats').innerHTML = cats.map(([id, l]) => `<button data-c="${id}" class="${sCat === id ? 'active' : ''}">${l}</button>`).join('');
  $('#searchCats').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { sCat = b.dataset.c; renderSearchCats(); runSearch(); }));
}
async function runSearch() {
  const box = $('#searchResults');
  box.innerHTML = '<div class="sr-empty">در حال جستجو...</div>';
  let rows;
  try {
    const q = encodeURIComponent(sQuery);
    const c = sCat === 'all' ? '' : '&category=' + sCat;
    const r = await fetch(`/api/products?search=${q}${c}`);
    if (!r.ok) throw 0;
    rows = await r.json();
  } catch (_e) {
    rows = FALLBACK.filter(p => (!sQuery || (p.name + p.short_desc).includes(sQuery)) && (sCat === 'all' || p.category_slug === sCat));
  }
  $('#searchCount').textContent = `${fa(rows.length)} نتیجه برای «${sQuery || 'همه محصولات'}»`;
  box.innerHTML = rows.length ? rows.map(p => `
    <div class="sr-item">
      <img src="${p.image}" alt="" loading="lazy">
      <div><h4>${p.name}</h4><small>${p.short_desc}${p.brand ? ' · ' + p.brand : ''}</small>
      <div class="sr-actions"><button class="mini-add" data-pid="${p.id}" data-name="${p.name}">افزودن به سبد</button><a class="cfg-btn ghost" style="padding:5px 12px;font-size:10px" href="tel:03442260148">استعلام ☎</a></div></div>
    </div>`).join('')
    : '<div class="sr-empty">نتیجه‌ای یافت نشد — عبارت دیگری امتحان کنید یا تماس بگیرید: ☎ ۰۳۴-۴۲۲۶۰۱۴۸</div>';
  box.querySelectorAll('[data-pid]').forEach(b => b.addEventListener('click', () => addToBasket(Number(b.dataset.pid), b.dataset.name)));
}
let searchTimer = null;
$('#partsSearch').addEventListener('input', e => {
  sQuery = e.target.value.trim();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(runSearch, 350);
});

// ===== boot =====
(async () => {
  await loadProducts();
  renderConfigs();
  renderQuick();
  renderWizard();
  renderSearchCats();
  runSearch();
})();
