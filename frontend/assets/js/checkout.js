// ===== Checkout flow: shipping -> review -> payment (sandbox gateway) =====
const $ = s => document.querySelector(s);
const fa = n => n.toLocaleString('fa-IR');
const TOKEN_KEY = 'jr_token';
const token = () => localStorage.getItem(TOKEN_KEY) || '';
const authHeaders = () => token() ? { Authorization: 'Bearer ' + token() } : {};

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); }

// guard: must be logged in
if (!token()) {
  document.body.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;text-align:center;font-family:Estedad,Arial,sans-serif"><div><h2>برای تکمیل سفارش وارد حساب شوید</h2><p style="color:#817b91;font-size:12px">سپس دوباره روی «ثبت درخواست خرید» بزنید.</p><a class="primary-btn" href="index.html" style="text-decoration:none;margin-top:12px;display:inline-flex">بازگشت به فروشگاه</a></div></div>';
} else {
  boot();
}

let orderId = null;

async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(opts.headers || {}) } });
  if (r.status === 401) { localStorage.removeItem(TOKEN_KEY); location.href = 'index.html'; throw new Error('auth'); }
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error || 'api error'), { data });
  return data;
}

function setStep(n) {
  [1, 2, 3].forEach(s => {
    document.querySelector(`#step${s}`).classList.toggle('hidden', s !== n);
    const chip = document.querySelector(`.step[data-step="${s}"]`);
    chip.classList.toggle('active', s === n);
    chip.classList.toggle('done', s < n);
  });
  window.scrollTo({ top: 0 });
}

async function boot() {
  // prefill from account
  try {
    const me = await api('/api/auth/me');
    $('#fullName').value = me.full_name; $('#fullName').readOnly = true;
    $('#phone').value = me.phone; $('#phone').readOnly = true;
  } catch (_e) {}
  // load basket for review
  try {
    const items = await api('/api/basket');
    if (!items.length) {
      document.querySelector('.wrap').innerHTML = '<div class="co-card" style="text-align:center"><h2>سبد خرید شما خالی است</h2><a class="primary-btn" href="index.html" style="text-decoration:none;display:inline-flex">رفتن به فروشگاه</a></div>';
      return;
    }
    $('#reviewItems').innerHTML = items.map(i =>
      `<div class="rv-item"><img src="${i.image}" alt=""><div class="n">${i.name}<span class="d">${i.short_desc}</span></div><span class="q">تعداد ${fa(i.quantity)}</span></div>`).join('');
  } catch (_e) { toast('خطا در دریافت سبد خرید'); }
  setStep(1);
}

// ---- step navigation ----
$('#toStep2').addEventListener('click', () => {
  const address = $('#address').value.trim();
  if (!address) return toast('لطفاً آدرس کامل را وارد کنید');
  $('#reviewShipping').innerHTML =
    `<div><b>گیرنده:</b> ${$('#fullName').value} — ${$('#phone').value}</div>` +
    `<div><b>آدرس:</b> ${address}${$('#postalCode').value.trim() ? ' — کدپستی ' + $('#postalCode').value.trim() : ''}</div>` +
    ($('#note').value.trim() ? `<div><b>یادداشت:</b> ${$('#note').value.trim()}</div>` : '');
  setStep(2);
});
$('#backTo1').addEventListener('click', () => setStep(1));
$('#backTo2').addEventListener('click', () => setStep(3));

// ---- place order (creates the order with shipping info) ----
$('#placeOrder').addEventListener('click', async () => {
  try {
    const data = await api('/api/basket/checkout', { method: 'POST', body: JSON.stringify({
      address: $('#address').value.trim(),
      postal_code: $('#postalCode').value.trim() || null,
      note: $('#note').value.trim() || null
    })});
    orderId = data.order_id;
    $('#orderRefLine').textContent = `سفارش شماره ${fa(orderId)} ثبت شد — اکنون روش پرداخت را انتخاب کنید.`;
    setStep(3);
  } catch (e) { toast(e.message || 'خطا در ثبت سفارش'); }
});

// ---- payment methods ----
$('#payCash').addEventListener('click', async () => {
  try {
    await api(`/api/orders/${orderId}/method`, { method: 'POST', body: JSON.stringify({ method: 'cash' }) });
    showResult(true, {
      title: 'سفارش شما ثبت شد ✓',
      detail: `<div>شماره سفارش: <b>${fa(orderId)}</b></div><div>روش پرداخت: <b>حضوری در فروشگاه</b></div><div>برای هماهنگی ارسال با شما تماس می‌گیریم.</div>`
    });
  } catch (e) { toast(e.message || 'خطا'); }
});
$('#payOnline').addEventListener('click', () => { $('#gateway').classList.add('open'); });

$('#gwCancel').addEventListener('click', () => $('#gateway').classList.remove('open'));
$('#gwNumber').addEventListener('input', e => {
  const d = e.target.value.replace(/\D/g, '').slice(0, 16);
  e.target.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
});

$('#gwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#gwError'); err.textContent = '';
  const number = $('#gwNumber').value.replace(/\D/g, '');
  const month = $('#gwMonth').value.trim(), year = $('#gwYear').value.trim(), cvv2 = $('#gwCvv').value.trim();
  if (number.length !== 16) { err.textContent = 'شماره کارت باید ۱۶ رقم باشد'; return; }
  if (!(Number(month) >= 1 && Number(month) <= 12)) { err.textContent = 'ماه نامعتبر است'; return; }
  if (!(Number(year) >= 1400 && Number(year) <= 1500)) { err.textContent = 'سال نامعتبر است'; return; }
  if (!/^\d{3,4}$/.test(cvv2)) { err.textContent = 'CVV2 نامعتبر است'; return; }

  $('#gwForm').classList.add('hidden'); $('#gwProcessing').classList.remove('hidden');
  try {
    const r = await fetch(`/api/orders/${orderId}/pay`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ number, exp_month: month, exp_year: year, cvv2 })
    });
    const data = await r.json();
    $('#gwProcessing').classList.add('hidden'); $('#gateway').classList.remove('open');
    $('#gwForm').classList.remove('hidden');
    if (!r.ok) { err.textContent = data.error || 'پرداخت ناموفق بود'; return; }
    const paid = data.payment_status === 'paid';
    showResult(paid, paid ? {
      title: 'پرداخت با موفقیت انجام شد ✓',
      detail: `<div>شماره سفارش: <b>${fa(data.order_id)}</b></div><div>کد رهگیری پرداخت: <b>${data.payment_ref}</b></div><div>رسید پرداخت به‌صورت آزمایشی صادر شد — در نسخه واقعی، رسید بانکی نمایش داده می‌شود.</div>`
    } : {
      title: 'پرداخت ناموفق بود ✕',
      detail: `<div>شماره سفارش: <b>${fa(data.order_id)}</b></div><div>پرداخت انجام نشد؛ می‌توانید دوباره تلاش کنید یا روش پرداخت حضوری را انتخاب کنید.</div>`
    });
  } catch (_e) {
    $('#gwProcessing').classList.add('hidden'); $('#gwForm').classList.remove('hidden');
    err.textContent = 'خطا در اتصال به درگاه پرداخت';
  }
});

function showResult(ok, cfg) {
  setStep(3);
  [1, 2, 3].forEach(s => { document.querySelector(`#step${s}`).classList.add('hidden'); document.querySelector(`.step[data-step="${s}"]`).classList.remove('active'); });
  $('#stepResult').classList.remove('hidden');
  $('#resultBody').innerHTML =
    `<div class="result-icon">${ok ? '✅' : '⚠️'}</div>` +
    `<div class="result-title">${cfg.title}</div>` +
    `<div class="result-detail">${cfg.detail}</div>`;
}
