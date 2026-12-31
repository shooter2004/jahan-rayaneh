// ===== Data (fallback = same content as the database seed) =====
const DEFAULT_SUBS={
 laptop:[{name:'گیمینگ',search:'گیمینگ'},{name:'طراحی و رندر',search:'Creator'},{name:'اداری و خانگی',search:'Victus'}],
 accessory:[{name:'کیبورد و ماوس',search:''},{name:'هدفون و هدست',search:''},{name:'کیف و کوله',search:''}],
 office:[{name:'سیستم‌های آماده',search:'TUF'},{name:'پرینتر و اداری',search:''}]
};
const DEFAULT_HERO=[
 {tag:'جدیدترین تجهیزات ۱۴۰۵',title:'تکنولوژی که<br>با شما رشد می‌کند',text:'با مشاوره تخصصی، ضمانت اصالت و ارسال سریع به سراسر کشور',btn:'مشاهده محصولات',link:'#offers',grad:'g-purple',art:'💻'},
 {tag:'فرصت محدود',title:'پیشنهادهای<br>شگفت‌انگیز امروز',text:'تخفیف‌های ویژه روی منتخب لپ‌تاپ‌ها و سیستم‌های گیمینگ',btn:'دیدن تخفیف‌ها',link:'#offers',grad:'g-pink',art:'🔥'},
 {tag:'مشاوره هوشمند',title:'کانفیگ مناسب<br>شما را انتخاب کنید',text:'کار و بودجه‌تان را بگویید؛ بهترین گزینه‌های موجود را پیشنهاد می‌دهیم',btn:'شروع پیشنهاد هوشمند',link:'config.html',grad:'g-navy',art:'✨'}
];
const DEFAULT_CATEGORIES=[
 {slug:'all',label:'همه محصولات'},
 {slug:'laptop',label:'لپ‌تاپ'},
 {slug:'accessory',label:'جانبی'},
 {slug:'office',label:'ماشین‌های اداری'}
];
const DEFAULT_BRANDS=['ASUS','LENOVO','HP','MSI'];
const DEFAULT_PRODUCTS=[
 {id:1,name:'لپ‌تاپ گیمینگ HP Victus 15',tag:'٪۸ تخفیف',category:'laptop',brand:'HP',image:'assets/images/product-1.jpg',desc:'Core i5-13420H · رم 16GB · SSD 512GB · RTX 3050 6GB',config:['پردازنده: Intel Core i5-13420H','رم: ۱۶ گیگابایت DDR4','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ Full HD 144Hz','گرافیک: NVIDIA RTX 3050 6GB']},
 {id:2,name:'لپ‌تاپ گیمینگ Lenovo LOQ 15IRH8',tag:'پرفروش',category:'laptop',brand:'LENOVO',image:'assets/images/product-2.jpg',desc:'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 4050 6GB',config:['پردازنده: Intel Core i7-13620H','رم: ۱۶ گیگابایت DDR5','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ 144Hz','گرافیک: NVIDIA RTX 4050 6GB']},
 {id:3,name:'لپ‌تاپ طراحی ASUS Creator Q Q530VJ',tag:'مخصوص طراحی و رندر',category:'laptop',brand:'ASUS',image:'assets/images/product-3.jpg',desc:'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 3050 · OLED',config:['پردازنده: Intel Core i7-13620H','رم: ۱۶ گیگابایت DDR5','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ OLED از ۱۹۲۰×۱۰۸۰','گرافیک: NVIDIA RTX 3050 6GB']},
 {id:4,name:'سیستم گیمینگ آماده TUF Gaming',tag:'قابل سفارشی‌سازی',category:'office',image:'assets/images/product-4.jpg',desc:'کیس گیمینگ TUF · نورپردازی RGB · همراه با مانیتور',config:['کیس گیمینگ TUF Gaming','نورپردازی RGB','همراه با مانیتور','قطعات متناسب با بودجه شما','برای مشخصات دقیق و قیمت تماس بگیرید']}
];

let categories=DEFAULT_CATEGORIES, brands=DEFAULT_BRANDS, products=DEFAULT_PRODUCTS;

// Try the REST API first (works inside Docker); fall back silently on GitHub Pages
async function loadData(){
  try{
    const res=await fetch('/api/products');
    if(!res.ok) throw new Error('api not reachable');
    const rows=await res.json();
    if(Array.isArray(rows) && rows.length){
      products=rows.map(r=>({id:r.id,name:r.name,tag:r.tag||'',category:r.category_slug,brand:r.brand||null,
        image:r.main_image||r.image,images:r.images||[],desc:r.short_desc,config:r.specs||[]}));
    }
  }catch(_e){/* keep fallback data */}
}

const fa=n=>n.toLocaleString('fa-IR');
let count=0;const toast=document.querySelector('#toast');
function showToast(msg){toast.textContent=msg;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)}

// ===== Auth & basket (works with the backend; degrades gracefully on GitHub Pages) =====
const TOKEN_KEY='jr_token';
let user=null;
const authHeaders=()=>{const t=localStorage.getItem(TOKEN_KEY);return t?{Authorization:'Bearer '+t}:{}};
async function refreshUser(){
  try{
    const r=await fetch('/api/auth/me',{headers:authHeaders()});
    if(r.ok){user=await r.json();updateAccountUI();refreshBasketCount()}
    else if(r.status===401){localStorage.removeItem(TOKEN_KEY);user=null;updateAccountUI()}
  }catch(_e){/* no backend (static demo) */}
}
function updateAccountUI(){
  document.querySelector('#accountBtn small').textContent=user?user.full_name.split(' ')[0]:'ورود / ثبت‌نام';
}
async function refreshBasketCount(){
  try{
    const r=await fetch('/api/basket',{headers:authHeaders()});
    if(r.ok){const items=await r.json();count=items.reduce((s,i)=>s+i.quantity,0);
      document.querySelector('#cartCount').textContent=fa(count)}
  }catch(_e){}
}
function openModal(id){document.querySelector(id).classList.add('open');document.body.style.overflow='hidden'}
function closeModal(id){document.querySelector(id).classList.remove('open');document.body.style.overflow=''}

// --- auth modal wiring ---
const authModal=document.querySelector('#authModal');
function showAuthMode(mode){
  document.querySelectorAll('.auth-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
  document.querySelector('#loginForm').classList.toggle('hidden',mode!=='login');
  document.querySelector('#registerForm').classList.toggle('hidden',mode!=='register');
  document.querySelector('#authLoggedOut').classList.toggle('hidden',!!user);
  document.querySelector('#authLoggedIn').classList.toggle('hidden',!user);
  if(user){document.querySelector('#accountName').textContent='سلام '+user.full_name+' 👋';
    document.querySelector('#accountPhone').textContent=user.phone+(user.email?' · '+user.email:'')}
}
document.querySelector('#accountBtn').addEventListener('click',()=>{showAuthMode('login');openModal('#authModal')});
document.querySelector('#authClose').addEventListener('click',()=>closeModal('#authModal'));
document.querySelectorAll('.auth-tabs button').forEach(b=>b.addEventListener('click',()=>showAuthMode(b.dataset.mode)));
document.querySelector('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({phone:document.querySelector('#loginId').value.trim(),password:document.querySelector('#loginPass').value})});
    const data=await r.json();
    if(!r.ok)return showToast(data.error||'خطا در ورود');
    localStorage.setItem(TOKEN_KEY,data.token);user=data.user;
    updateAccountUI();
    showToast('خوش آمدید '+data.user.full_name+' ✓');
    showAuthMode('login');closeModal('#authModal');refreshBasketCount();
  }catch(_e){showToast('سرویس حساب کاربری در دسترس نیست (حالت دموی استاتیک)')}
});
document.querySelector('#registerForm').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const r=await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({full_name:document.querySelector('#regName').value.trim(),
        phone:document.querySelector('#regPhone').value.trim(),
        email:document.querySelector('#regEmail').value.trim()||null,
        password:document.querySelector('#regPass').value})});
    const data=await r.json();
    if(!r.ok)return showToast(data.error||'خطا در ثبت‌نام');
    localStorage.setItem(TOKEN_KEY,data.token);user=data.user;
    updateAccountUI();
    showToast('حساب شما ساخته شد ✓ خوش آمدید');
    showAuthMode('login');closeModal('#authModal');
  }catch(_e){showToast('سرویس حساب کاربری در دسترس نیست (حالت دموی استاتیک)')}
});
document.querySelector('#logoutBtn').addEventListener('click',async()=>{
  try{await fetch('/api/auth/logout',{method:'POST',headers:authHeaders()})}catch(_e){}
  localStorage.removeItem(TOKEN_KEY);user=null;count=0;
  document.querySelector('#cartCount').textContent='۰';
  showAuthMode('login');showToast('از حساب خارج شدید');
});

// --- basket modal wiring ---
const basketModal=document.querySelector('#basketModal');
document.querySelector('#cartBtn').addEventListener('click',async()=>{
  if(!user){showToast('برای مشاهده سبد خرید وارد حساب شوید');showAuthMode('login');return openModal('#authModal')}
  openModal('#basketModal');renderBasket();
});
document.querySelector('#basketClose').addEventListener('click',()=>closeModal('#basketModal'));
async function renderBasket(){
  const box=document.querySelector('#basketItems');
  try{
    const items=await(await fetch('/api/basket',{headers:authHeaders()})).json();
    if(!items.length){box.innerHTML='<p class="basket-empty">سبد خرید شما خالی است</p>';return}
    box.innerHTML=items.map(i=>`<div class="basket-item"><img src="${i.image}" alt=""><div class="bi-name">${i.name}<span class="bi-desc">${i.short_desc}</span></div><div class="qty-controls"><button data-act="dec" data-pid="${i.product_id}">−</button><b>${fa(i.quantity)}</b><button data-act="inc" data-pid="${i.product_id}">+</button><button data-act="del" data-pid="${i.product_id}" title="حذف">🗑</button></div></div>`).join('');
    box.querySelectorAll('.qty-controls button').forEach(b=>b.addEventListener('click',async()=>{
      const pid=Number(b.dataset.pid);
      if(b.dataset.act==='del'){
        await fetch(`/api/basket/items/${pid}`,{method:'DELETE',headers:authHeaders()});
      }else{
        const qEl=b.closest('.qty-controls').querySelector('b');
        const digits=qEl.textContent.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
        let q=Number(digits);
        q=b.dataset.act==='inc'?q+1:Math.max(0,q-1);
        await fetch(`/api/basket/items/${pid}`,{method:'PATCH',
          headers:{'Content-Type':'application/json',...authHeaders()},
          body:JSON.stringify({quantity:q})});
      }
      refreshBasketCountAndRender();
    }));
  }catch(_e){box.innerHTML='<p class="basket-empty">سرویس سبد خرید در دسترس نیست</p>'}
}
async function refreshBasketCountAndRender(){await refreshBasketCount();renderBasket()}
document.querySelector('#checkoutBtn').addEventListener('click',()=>{
  if(!count)return showToast('سبد خرید شما خالی است');
  window.location.href='checkout.html';
});

const grid=document.querySelector('#productGrid');
const filterBar=document.querySelector('#filterBar');
const brandBar=document.querySelector('#brandBar');
let activeCat='all',activeBrand=null,activeSearch='';

filterBar.innerHTML=categories.map(c=>`<button class="filter-chip${c.slug==='all'?' active':''}" data-cat="${c.slug}">${c.label}</button>`).join('');
brandBar.innerHTML=brands.map(b=>`<button class="brand-chip" data-brand="${b}">${b}</button>`).join('');

function renderProducts(){
  const items=products.map((p,i)=>({p,i})).filter(({p})=>{
    const catOk=activeCat==='all'||p.category===activeCat;
    const brandOk=activeCat!=='laptop'||!activeBrand||p.brand===activeBrand;
    const searchOk=!activeSearch||(p.name+' '+(p.desc||'')).includes(activeSearch);
    return catOk&&brandOk&&searchOk;
  });
  grid.innerHTML=items.length?items.map(({p,i})=>`<article class="product-card"><span class="badge">${p.tag}</span>${p.brand?`<span class="brand-tag">${p.brand}</span>`:''}<div class="product-image" data-index="${i}" title="مشاهده جزئیات و مشخصات"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="zoom-hint">🔎</span></div><h3 class="product-title" data-index="${i}">${p.name}</h3><p class="product-desc">${p.desc}</p><div class="product-meta"><div><small class="price-note">برای استعلام قیمت تماس بگیرید</small></div><button class="add-btn" data-name="${p.name}" data-pid="${p.id||''}" aria-label="افزودن ${p.name}">+</button></div></article>`).join('')
  :'<p class="empty-note">محصولی در این دسته موجود نیست — برای سفارش با ما تماس بگیرید</p>';
  bindCards();
}
function bindCards(){
  document.querySelectorAll('.product-image,.product-title').forEach(el=>{
    el.addEventListener('click',()=>openLightbox(Number(el.dataset.index)));
  });
  document.querySelectorAll('.add-btn').forEach(btn=>btn.addEventListener('click',()=>addToBasket(Number(btn.dataset.pid),btn.dataset.name)));
}
async function addToBasket(pid,name){
  if(!user){showToast('برای افزودن به سبد خرید وارد حساب شوید');showAuthMode('login');return openModal('#authModal')}
  if(!pid){showToast('در حالت دموی استاتیک سبد خرید فعال نیست');return}
  try{
    const r=await fetch('/api/basket/items',{method:'POST',
      headers:{'Content-Type':'application/json',...authHeaders()},
      body:JSON.stringify({product_id:pid,quantity:1})});
    if(!r.ok)throw 0;
    await refreshBasketCount();
    showToast(`${name} به سبد خرید اضافه شد ✓`);
  }catch(_e){showToast('سرویس سبد خرید در دسترس نیست')}
}

// ===== پیشنهاد کانفیگ هوشمند (smart config advisor) =====
const SMART_USAGE=[
 {id:'gaming',label:'گیمینگ 🎮'},
 {id:'design',label:'طراحی و رندر 🎨'},
 {id:'office',label:'اداری و خانگی 🏢'},
 {id:'editing',label:'مونتاژ و تدوین 🎬'}
];
const SMART_BUDGET=[
 {id:'eco',label:'اقتصادی'},
 {id:'mid',label:'میان‌رده'},
 {id:'high',label:'پرچم‌دار'}
];
const SMART_RULES={
 gaming:{eco:[1],mid:[2],high:[2,4]},
 design:{eco:[1],mid:[3],high:[3]},
 office:{eco:[1],mid:[4],high:[4]},
 editing:{eco:[1],mid:[3],high:[3,4]}
};
let smartUsage=null,smartBudget=null;
function initStaticCTAs(){
  // category tiles (fafa-style) -> apply filter and jump to the products
  document.querySelectorAll('.category-tiles button').forEach(b=>b.addEventListener('click',()=>{
    setFilter(b.dataset.cat,b.dataset.brand||null);
    document.querySelector('#offers').scrollIntoView({behavior:'smooth'});
  }));
  // sample assembly CTAs -> add to basket
  document.querySelectorAll('.asm-cta').forEach(b=>b.addEventListener('click',()=>addToBasket(Number(b.dataset.spid),b.dataset.sname)));
}
function initSmartConfig(){
  const box=document.querySelector('#smart-config');if(!box)return;
  document.querySelector('#usageChips').innerHTML=SMART_USAGE.map(u=>`<button class="smart-chip" data-u="${u.id}">${u.label}</button>`).join('');
  document.querySelector('#budgetChips').innerHTML=SMART_BUDGET.map(b=>`<button class="smart-chip" data-b="${b.id}">${b.label}</button>`).join('');
  box.addEventListener('click',e=>{
    const u=e.target.closest('[data-u]');if(u){smartUsage=u.dataset.u;
      box.querySelectorAll('[data-u]').forEach(c=>c.classList.toggle('active',c===u));return}
    const b=e.target.closest('[data-b]');if(b){smartBudget=b.dataset.b;
      box.querySelectorAll('[data-b]').forEach(c=>c.classList.toggle('active',c===b))}
  });
  document.querySelector('#smartBtn').addEventListener('click',()=>{
    if(!smartUsage||!smartBudget)return showToast('اول کاربرد و بودجه را انتخاب کنید');
    const ids=SMART_RULES[smartUsage][smartBudget];
    const picks=ids.map(id=>products.find(p=>p.id===id)).filter(Boolean);
    const res=document.querySelector('#smartResults');
    if(!picks.length){res.innerHTML='<p class="smart-empty">فعلاً گزینه‌ای برای این ترکیب نداریم — با ما تماس بگیرید: ☎ ۰۳۴-۴۲۲۶۰۱۴۸</p>';return}
    res.innerHTML=picks.map(p=>`<div class="smart-result"><div class="sr-img"><img src="${p.image}" alt="${p.name}" loading="lazy"></div><h4>${p.name}</h4><p>${p.desc}</p><button class="add-mini" data-spid="${p.id}" data-sname="${p.name}">افزودن به سبد</button></div>`).join('');
    res.querySelectorAll('.add-mini').forEach(b=>b.addEventListener('click',()=>addToBasket(Number(b.dataset.spid),b.dataset.sname)));
    res.scrollIntoView({behavior:'smooth',block:'nearest'});
  });
}
function setFilter(cat,brand,search){
  activeCat=cat;activeBrand=brand;activeSearch=search||'';
  filterBar.querySelectorAll('.filter-chip').forEach(c=>c.classList.toggle('active',c.dataset.cat===activeCat));
  brandBar.style.display=activeCat==='laptop'?'flex':'none';
  brandBar.querySelectorAll('.brand-chip').forEach(c=>c.classList.toggle('active',c.dataset.brand===activeBrand));
  renderProducts();
}
filterBar.addEventListener('click',e=>{
  const chip=e.target.closest('.filter-chip');if(!chip)return;
  setFilter(chip.dataset.cat,null,'');
});
brandBar.addEventListener('click',e=>{
  const chip=e.target.closest('.brand-chip');if(!chip)return;
  setFilter('laptop',activeBrand===chip.dataset.brand?null:chip.dataset.brand,'');
});

// ===== Lightbox: large product view with specs =====
const lightbox=document.querySelector('#lightbox');
const lbImg=lightbox.querySelector('.lb-image');
const lbTitle=lightbox.querySelector('.lb-title');
const lbBadge=lightbox.querySelector('.lb-badge');
const lbSpecs=lightbox.querySelector('.lb-specs');
function openLightbox(i){
  const p=products[i];if(!p)return;
  const imgs=(p.images&&p.images.length)?p.images.map(g=>g.url):[p.image];
  let cur=0;
  lbImg.src=imgs[0];lbImg.alt=p.name;
  lbTitle.textContent=p.name;
  lbBadge.textContent=p.tag||'';
  lbSpecs.innerHTML=p.config.map(s=>`<li>${s}</li>`).join('')+(imgs.length>1?`<li style="border:0"><div style="display:flex;gap:6px;margin-top:6px" id="lbThumbs">${imgs.map((u,k)=>`<img src="${u}" data-lb="${k}" style="width:44px;height:34px;object-fit:cover;border-radius:6px;cursor:pointer;border:2px solid ${k===0?'var(--purple)':'transparent'}">`).join('')}</div></li>`:'');
  const thumbs=lightbox.querySelector('#lbThumbs');
  if(thumbs)thumbs.querySelectorAll('img').forEach(t=>t.addEventListener('click',()=>{cur=Number(t.dataset.lb);lbImg.src=imgs[cur];thumbs.querySelectorAll('img').forEach(x=>x.style.borderColor=x===t?'var(--purple)':'transparent')}));
  lightbox.classList.add('open');
  document.body.style.overflow='hidden';
}
function closeLightbox(){
  lightbox.classList.remove('open');
  document.body.style.overflow='';
}
lightbox.addEventListener('click',e=>{if(e.target===lightbox||e.target.closest('.lb-close'))closeLightbox()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLightbox()});

// ===== Header, cart, misc =====
document.querySelector('#categoryToggle').addEventListener('click',()=>document.querySelector('#categoryMenu').classList.toggle('active'));
document.addEventListener('click',e=>{if(!e.target.closest('#categoryToggle')&&!e.target.closest('#categoryMenu'))document.querySelector('#categoryMenu').classList.remove('active')});
document.querySelector('#searchInput').addEventListener('input',e=>{const q=e.target.value.trim();document.querySelectorAll('.product-card').forEach(card=>card.style.display=!q||card.textContent.includes(q)?'block':'none')});

// Newsletter -> saved in the database (messages table)
const newsletter=document.querySelector('.newsletter');
if(newsletter){
  newsletter.querySelector('button').addEventListener('click',async()=>{
    const input=newsletter.querySelector('input');
    const email=input.value.trim();if(!email)return showToast('ایمیل خود را وارد کنید');
    try{
      await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'newsletter',contact:email,body:'عضویت در خبرنامه'})});
      showToast('عضویت شما ثبت شد ✓');input.value='';
    }catch(_e){showToast('ارتباط با سرور برقرار نشد')}
  });
}

function bootUI(){renderProducts();refreshUser();initSmartConfig();initStaticCTAs();initLionHeader();initContentMenus()}
loadData().then(bootUI);

// ===== Lion-style header & hero behavior =====
function initLionHeader(){
  const slider=document.querySelector('#bigSlider');
  if(slider){
    const slides=[...slider.querySelectorAll('.lr-slide')];
    const dots=slider.querySelector('#lrDots');
    let idx=0,timer=null;
    slides.forEach((_,n)=>{const d=document.createElement('button');d.className='lr-dot'+(n===0?' active':'');d.setAttribute('aria-label','اسلاید '+(n+1));d.addEventListener('click',()=>go(n));dots.appendChild(d)});
    function go(n){idx=(n+slides.length)%slides.length;slides.forEach((s,k)=>s.classList.toggle('active',k===idx));dots.querySelectorAll('.lr-dot').forEach((d,k)=>d.classList.toggle('active',k===idx))}
    slider.querySelector('.lr-next').addEventListener('click',()=>go(idx+1));
    slider.querySelector('.lr-prev').addEventListener('click',()=>go(idx-1));
    function arm(){clearInterval(timer);timer=setInterval(()=>go(idx+1),5000)}
    slider.addEventListener('mouseenter',()=>clearInterval(timer));
    slider.addEventListener('mouseleave',arm);
    arm();
  }
  const trig=document.querySelector('#categoryToggle'),mega=document.querySelector('#categoryMenu');
  if(trig&&mega){
    // exo-style: mega opens on hover (desktop) and on click
    const openM=()=>mega.classList.add('active');
    const closeM=()=>mega.classList.remove('active');
    [trig,mega].forEach(el=>{
      el.addEventListener('mouseenter',openM);
      el.addEventListener('mouseleave',closeM);
    });
  }
  const header=document.querySelector('.site-header');
  window.addEventListener('scroll',()=>{if(header)header.classList.toggle('scrolled',window.scrollY>96)},{passive:true});
  document.querySelectorAll('[data-mnav]').forEach(b=>b.addEventListener('click',()=>{
    const a=b.dataset.mnav;
    if(a==='cats')document.querySelector('#categoryToggle').click();
    else if(a==='search'){window.scrollTo({top:0,behavior:'smooth'});setTimeout(()=>document.querySelector('#searchInput').focus(),380)}
    else if(a==='account')document.querySelector('#accountBtn').click();
    else if(a==='cart')document.querySelector('#cartBtn').click();
    else window.scrollTo({top:0,behavior:'smooth'});
  }));
}

// ===== exo-style mega menu + hero slides from database (CMS) =====
async function initContentMenus(){
  // hero slides
  let hero=DEFAULT_HERO;
  try{
    const r=await fetch('/api/content');
    if(r.ok){const c=await r.json();if(Array.isArray(c.hero_slides)&&c.hero_slides.length)hero=c.hero_slides}
  }catch(_e){}
  const slidesBox=document.querySelector('.lr-slides');
  if(slidesBox){
    slidesBox.innerHTML=hero.map((s,i)=>`
      <div class="lr-slide ${s.grad||'g-purple'}${i===0?' active':''}">
        <div class="lr-slide-copy"><span class="lr-slide-tag">${s.tag||''}</span><h2>${s.title||''}</h2><p>${s.text||''}</p><a href="${s.link||'#offers'}" class="lr-slide-btn">${s.btn||'مشاهده'} <span>←</span></a></div>
        <div class="lr-slide-art">${s.art||'✦'}</div>
      </div>`).join('');
  }
  // menu: categories with subs
  let menuCats=Object.entries(DEFAULT_SUBS).map(([slug,subs])=>({slug,subs}));
  let menuBrands=DEFAULT_BRANDS;
  try{
    const r=await fetch('/api/menu');
    if(r.ok){const m=await r.json();if(m.categories&&m.categories.length)menuCats=m.categories;if(m.brands&&m.brands.length)menuBrands=m.brands}
  }catch(_e){}
  const mega=document.querySelector('#categoryMenu');
  if(mega){
    const labels={laptop:'لپ‌تاپ',accessory:'لوازم جانبی',office:'ماشین‌های اداری'};
    const cols=menuCats.map(c=>`
      <div class="lm-col"><h4>${c.label||labels[c.slug]||c.slug}</h4>
        <a href="#offers" data-cat="${c.slug}" data-search="">همه ${(c.label||labels[c.slug]||'')}</a>
        ${(c.subs||[]).map(s=>`<a href="#offers" data-cat="${c.slug}" data-search="${s.search||''}" data-sub="${s.name}">${s.name}</a>`).join('')}
      </div>`).join('');
    const brandCol=menuCats.some(c=>c.slug==='laptop')?`
      <div class="lm-col"><h4>برند لپ‌تاپ</h4><div class="sub-brands lm-brands">${menuBrands.map(b=>`<button data-cat="laptop" data-brand="${b}" data-search="">${b}</button>`).join('')}</div></div>`:'';
    mega.innerHTML=cols+brandCol+`
      <div class="lm-col"><h4>دسترسی سریع</h4>
        <a href="#assemblies">نمونه اسمبل‌ها</a>
        <a href="config.html">پیشنهاد کانفیگ هوشمند</a>
        <a href="#offers">پیشنهاد شگفت‌انگیز</a>
        <a href="#blog">مجله جهان رایانه</a>
      </div>`;
  }
}
