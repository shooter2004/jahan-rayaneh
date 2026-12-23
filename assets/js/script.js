const products=[
 {name:'لپ‌تاپ گیمینگ HP Victus 15',tag:'٪۸ تخفیف',image:'assets/images/product-1.jpg',config:['پردازنده: Intel Core i5-13420H','رم: ۱۶ گیگابایت DDR4','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ Full HD 144Hz','گرافیک: NVIDIA RTX 3050 6GB']},
 {name:'مانیتور گیمینگ UltraView 27',tag:'پرفروش',image:'assets/images/product-2.jpg',config:['اندازه: ۲۷ اینچ نامدار','رزولوشن: QHD 2560×1440','نرخ نوسازی: ۱۶۵ هرتز','زمان پاسخ: ۱ میلی‌ثانیه','پنل: IPS با پوشش رنگی ۹۹٪ sRGB']},
 {name:'کیبورد مکانیکال Nova RGB',tag:'جدید',image:'assets/images/product-3.jpg',config:['سوییچ: مکانیکال آبی','نورپردازی: RGB قابل شخصی‌سازی','اتصال: سیمی USB-C','کی‌کپ: دومالاستیک قابل تعویض','ساخت: بدنه آلومینیومی']},
 {name:'ست گیمینگ و تجهیزات جانبی',tag:'٪۱۵ تخفیف',image:'assets/images/product-4.jpg',config:['شامل: کیبورد، ماوس و هدفون','حسگر ماوس: ۱۲۸۰۰ DPI','نورپردازی: RGB هماهنگ','اتصال: سیمی و بی‌سیم','گارانتی: ۱۲ ماه جهان رایانه']}
];
const fa=n=>n.toLocaleString('fa-IR');
const grid=document.querySelector('#productGrid');
grid.innerHTML=products.map((p,i)=>`<article class="product-card"><span class="badge">${p.tag}</span><div class="product-image" data-index="${i}" title="مشاهده جزئیات و مشخصات"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="zoom-hint">🔎</span></div><h3 class="product-title" data-index="${i}">${p.name}</h3><div class="product-meta"><div><small class="price-note">برای استعلام قیمت تماس بگیرید</small></div><button class="add-btn" data-name="${p.name}" aria-label="افزودن ${p.name}">+</button></div></article>`).join('');

// Lightbox: large product view with specs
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
document.querySelectorAll('.product-image,.product-title').forEach(el=>{
  el.addEventListener('click',()=>openLightbox(Number(el.dataset.index)));
});
lightbox.addEventListener('click',e=>{if(e.target===lightbox||e.target.closest('.lb-close'))closeLightbox()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLightbox()});
let count=0;const toast=document.querySelector('#toast');
document.querySelectorAll('.add-btn').forEach(btn=>btn.addEventListener('click',()=>{count++;document.querySelector('#cartCount').textContent=fa(count);toast.textContent=`${btn.dataset.name} به سبد خرید اضافه شد ✓`;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)}));
document.querySelector('#categoryToggle').addEventListener('click',()=>document.querySelector('#categoryMenu').classList.toggle('active'));
document.addEventListener('click',e=>{if(!e.target.closest('#categoryToggle')&&!e.target.closest('#categoryMenu'))document.querySelector('#categoryMenu').classList.remove('active')});
document.querySelector('#cartBtn').addEventListener('click',()=>{toast.textContent=count?`سبد خرید شما ${fa(count)} کالا دارد`:'سبد خرید شما خالی است';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)});
document.querySelector('#accountBtn').addEventListener('click',()=>{toast.textContent='بخش ورود به‌زودی فعال می‌شود';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)});
document.querySelector('#searchInput').addEventListener('input',e=>{const q=e.target.value.trim();document.querySelectorAll('.product-card').forEach(card=>card.style.display=!q||card.textContent.includes(q)?'block':'none')});
