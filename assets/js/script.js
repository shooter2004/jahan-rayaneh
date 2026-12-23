const products=[
 {name:'لپ‌تاپ گیمینگ HP Victus 15',tag:'٪۸ تخفیف',image:'assets/images/product-1.jpg',desc:'Core i5-13420H · رم 16GB · SSD 512GB · RTX 3050 6GB',config:['پردازنده: Intel Core i5-13420H','رم: ۱۶ گیگابایت DDR4','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ Full HD 144Hz','گرافیک: NVIDIA RTX 3050 6GB']},
 {name:'لپ‌تاپ گیمینگ Lenovo LOQ 15IRH8',tag:'پرفروش',image:'assets/images/product-2.jpg',desc:'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 4050 6GB',config:['پردازنده: Intel Core i7-13620H','رم: ۱۶ گیگابایت DDR5','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ 144Hz','گرافیک: NVIDIA RTX 4050 6GB']},
 {name:'لپ‌تاپ طراحی ASUS Creator Q Q530VJ',tag:'مخصوص طراحی و رندر',image:'assets/images/product-3.jpg',desc:'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 3050 · OLED',config:['پردازنده: Intel Core i7-13620H','رم: ۱۶ گیگابایت DDR5','حافظه: ۵۱۲ گیگابایت SSD','نمایشگر: ۱۵.۶ اینچ OLED از ۱۹۲۰×۱۰۸۰','گرافیک: NVIDIA RTX 3050 6GB']},
 {name:'سیستم گیمینگ آماده TUF Gaming',tag:'قابل سفارشی‌سازی',image:'assets/images/product-4.jpg',desc:'کیس گیمینگ TUF · نورپردازی RGB · همراه با مانیتور',config:['کیس گیمینگ TUF Gaming','نورپردازی RGB','همراه با مانیتور','قطعات متناسب با بودجه شما','برای مشخصات دقیق و قیمت تماس بگیرید']}
];
const fa=n=>n.toLocaleString('fa-IR');
const grid=document.querySelector('#productGrid');
grid.innerHTML=products.map((p,i)=>`<article class="product-card"><span class="badge">${p.tag}</span><div class="product-image" data-index="${i}" title="مشاهده جزئیات و مشخصات"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="zoom-hint">🔎</span></div><h3 class="product-title" data-index="${i}">${p.name}</h3><p class="product-desc">${p.desc}</p><div class="product-meta"><div><small class="price-note">برای استعلام قیمت تماس بگیرید</small></div><button class="add-btn" data-name="${p.name}" aria-label="افزودن ${p.name}">+</button></div></article>`).join('');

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
