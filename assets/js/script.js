const products=[
 {name:'لپ‌تاپ ASUS Vivobook 15',tag:'٪۸ تخفیف',image:'assets/images/product-1.jpg'},
 {name:'مانیتور گیمینگ UltraView 27',tag:'پرفروش',image:'assets/images/product-2.jpg'},
 {name:'کیبورد مکانیکال Nova RGB',tag:'جدید',image:'assets/images/product-3.jpg'},
 {name:'ست گیمینگ و تجهیزات جانبی',tag:'٪۱۵ تخفیف',image:'assets/images/product-4.jpg'}
];
const fa=n=>n.toLocaleString('fa-IR');
const grid=document.querySelector('#productGrid');
grid.innerHTML=products.map((p,i)=>`<article class="product-card"><span class="badge">${p.tag}</span><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"></div><h3>${p.name}</h3><div class="product-meta"><div><small class="price-note">برای استعلام قیمت تماس بگیرید</small></div><button class="add-btn" data-name="${p.name}" aria-label="افزودن ${p.name}">+</button></div></article>`).join('');
let count=0;const toast=document.querySelector('#toast');
document.querySelectorAll('.add-btn').forEach(btn=>btn.addEventListener('click',()=>{count++;document.querySelector('#cartCount').textContent=fa(count);toast.textContent=`${btn.dataset.name} به سبد خرید اضافه شد ✓`;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)}));
document.querySelector('#categoryToggle').addEventListener('click',()=>document.querySelector('#categoryMenu').classList.toggle('active'));
document.addEventListener('click',e=>{if(!e.target.closest('#categoryToggle')&&!e.target.closest('#categoryMenu'))document.querySelector('#categoryMenu').classList.remove('active')});
document.querySelector('#cartBtn').addEventListener('click',()=>{toast.textContent=count?`سبد خرید شما ${fa(count)} کالا دارد`:'سبد خرید شما خالی است';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)});
document.querySelector('#accountBtn').addEventListener('click',()=>{toast.textContent='بخش ورود به‌زودی فعال می‌شود';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)});
document.querySelector('#searchInput').addEventListener('input',e=>{const q=e.target.value.trim();document.querySelectorAll('.product-card').forEach(card=>card.style.display=!q||card.textContent.includes(q)?'block':'none')});
