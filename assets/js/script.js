// ===== Data (fallback = same content as the database seed) =====
const DEFAULT_CATEGORIES=[
 {slug:'all',label:'همه محصولات'},
 {slug:'laptop',label:'لپ‌تاپ'},
 {slug:'accessory',label:'جانبی'},
 {slug:'office',label:'ماشین‌های اداری'}
];
const DEFAULT_BRANDS=['ASUS','LENOVO','HP','MSI'];
const DEFAULT_PRODUCTS=[
 {name:'لپ‌تاپ گیمینگ HP Victus 15',tag:'٪۸ تخفیف',category:'laptop',brand:'HP',image:'assets/images/product-1.jpg',desc:'Core i5-13420H · رم 16GB · SSD 512GB · RTX 3050 6GB',config:['پردازنده: Intel Core i5-13420H','رم: ۱۶ گیگابایت DDR4','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ Full HD 144Hz','گرافیک: NVIDIA RTX 3050 6GB']},
 {name:'لپ‌تاپ گیمینگ Lenovo LOQ 15IRH8',tag:'پرفروش',category:'laptop',brand:'LENOVO',image:'assets/images/product-2.jpg',desc:'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 4050 6GB',config:['پردازنده: Intel Core i7-13620H','رم: ۱۶ گیگابایت DDR5','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ 144Hz','گرافیک: NVIDIA RTX 4050 6GB']},
 {name:'لپ‌تاپ طراحی ASUS Creator Q Q530VJ',tag:'مخصوص طراحی و رندر',category:'laptop',brand:'ASUS',image:'assets/images/product-3.jpg',desc:'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 3050 · OLED',config:['پردازنده: Intel Core i7-13620H','رم: ۱۶ گیگابایت DDR5','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ OLED از ۱۹۲۰×۱۰۸۰','گرافیک: NVIDIA RTX 3050 6GB']},
 {name:'سیستم گیمینگ آماده TUF Gaming',tag:'قابل سفارشی‌سازی',category:'office',image:'assets/images/product-4.jpg',desc:'کیس گیمینگ TUF · نورپردازی RGB · همراه با مانیتور',config:['کیس گیمینگ TUF Gaming','نورپردازی RGB','همراه با مانیتور','قطعات متناسب با بودجه شما','برای مشخصات دقیق و قیمت تماس بگیرید']}
];

let categories=DEFAULT_CATEGORIES, brands=DEFAULT_BRANDS, products=DEFAULT_PRODUCTS;

// Try the REST API first (works inside Docker); fall back silently on GitHub Pages
async function loadData(){
  try{
    const res=await fetch('/api/products');
    if(!res.ok) throw new Error('api not reachable');
    const rows=await res.json();
    if(Array.isArray(rows) && rows.length){
      products=rows.map(r=>({name:r.name,tag:r.tag||'',category:r.category_slug,brand:r.brand||null,
        image:r.image,desc:r.short_desc,config:r.specs||[]}));
    }
  }catch(_e){/* keep fallback data */}
}

const fa=n=>n.toLocaleString('fa-IR');
let count=0;const toast=document.querySelector('#toast');
function showToast(msg){toast.textContent=msg;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)}

const grid=document.querySelector('#productGrid');
const filterBar=document.querySelector('#filterBar');
const brandBar=document.querySelector('#brandBar');
let activeCat='all',activeBrand=null;

filterBar.innerHTML=categories.map(c=>`<button class="filter-chip${c.slug==='all'?' active':''}" data-cat="${c.slug}">${c.label}</button>`).join('');
brandBar.innerHTML=brands.map(b=>`<button class="brand-chip" data-brand="${b}">${b}</button>`).join('');

function renderProducts(){
  const items=products.map((p,i)=>({p,i})).filter(({p})=>{
    const catOk=activeCat==='all'||p.category===activeCat;
    const brandOk=activeCat!=='laptop'||!activeBrand||p.brand===activeBrand;
    return catOk&&brandOk;
  });
  grid.innerHTML=items.length?items.map(({p,i})=>`<article class="product-card"><span class="badge">${p.tag}</span>${p.brand?`<span class="brand-tag">${p.brand}</span>`:''}<div class="product-image" data-index="${i}" title="مشاهده جزئیات و مشخصات"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="zoom-hint">🔎</span></div><h3 class="product-title" data-index="${i}">${p.name}</h3><p class="product-desc">${p.desc}</p><div class="product-meta"><div><small class="price-note">برای استعلام قیمت تماس بگیرید</small></div><button class="add-btn" data-name="${p.name}" aria-label="افزودن ${p.name}">+</button></div></article>`).join('')
  :'<p class="empty-note">محصولی در این دسته موجود نیست — برای سفارش با ما تماس بگیرید</p>';
  bindCards();
}
function bindCards(){
  document.querySelectorAll('.product-image,.product-title').forEach(el=>{
    el.addEventListener('click',()=>openLightbox(Number(el.dataset.index)));
  });
  document.querySelectorAll('.add-btn').forEach(btn=>btn.addEventListener('click',()=>{count++;document.querySelector('#cartCount').textContent=fa(count);showToast(`${btn.dataset.name} به سبد خرید اضافه شد ✓`)}));
}
function setFilter(cat,brand){
  activeCat=cat;activeBrand=brand;
  filterBar.querySelectorAll('.filter-chip').forEach(c=>c.classList.toggle('active',c.dataset.cat===activeCat));
  brandBar.style.display=activeCat==='laptop'?'flex':'none';
  brandBar.querySelectorAll('.brand-chip').forEach(c=>c.classList.toggle('active',c.dataset.brand===activeBrand));
  renderProducts();
}
filterBar.addEventListener('click',e=>{
  const chip=e.target.closest('.filter-chip');if(!chip)return;
  setFilter(chip.dataset.cat,null);
});
brandBar.addEventListener('click',e=>{
  const chip=e.target.closest('.brand-chip');if(!chip)return;
  setFilter('laptop',activeBrand===chip.dataset.brand?null:chip.dataset.brand);
});

// ===== Lightbox: large product view with specs =====
const lightbox=document.querySelector('#lightbox');
const lbImg=lightbox.querySelector('.lb-image');
const lbTitle=lightbox.querySelector('.lb-title');
const lbBadge=lightbox.querySelector('.lb-badge');
const lbSpecs=lightbox.querySelector('.lb-specs');
function openLightbox(i){
  const p=products[i];if(!p)return;
  lbImg.src=p.image;lbImg.alt=p.name;
  lbTitle.textContent=p.name;
  lbBadge.textContent=p.tag||'';
  lbSpecs.innerHTML=p.config.map(s=>`<li>${s}</li>`).join('');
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
document.querySelector('#categoryMenu').addEventListener('click',e=>{
  const item=e.target.closest('[data-cat]');if(!item)return;
  setFilter(item.dataset.cat,item.dataset.brand||null);
  document.querySelector('#categoryMenu').classList.remove('active');
  document.querySelector('#offers').scrollIntoView({behavior:'smooth'});
});
document.querySelector('#cartBtn').addEventListener('click',()=>{showToast(count?`سبد خرید شما ${fa(count)} کالا دارد — برای ثبت سفارش با ما تماس بگیرید`:'سبد خرید شما خالی است')});
document.querySelector('#accountBtn').addEventListener('click',()=>showToast('بخش ورود به‌زودی فعال می‌شود'));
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

function bootUI(){renderProducts()}
loadData().then(bootUI);
