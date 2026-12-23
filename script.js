const products=[
 {name:'لپ‌تاپ ASUS Vivobook 15',price:'۵۸,۹۰۰,۰۰۰',old:'۶۴,۰۰۰,۰۰۰',tag:'٪۸ تخفیف',image:'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600'},
 {name:'مانیتور گیمینگ UltraView 27',price:'۲۱,۴۰۰,۰۰۰',old:'۲۴,۰۰۰,۰۰۰',tag:'پرفروش',image:'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600'},
 {name:'کیبورد مکانیکال Nova RGB',price:'۴,۸۵۰,۰۰۰',old:'',tag:'جدید',image:'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600'},
 {name:'هدفون بی‌سیم Pulse Pro',price:'۳,۲۹۰,۰۰۰',old:'۳,۹۰۰,۰۰۰',tag:'٪۱۵ تخفیف',image:'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'}
];
const fa=n=>n.toLocaleString('fa-IR');
const grid=document.querySelector('#productGrid');
grid.innerHTML=products.map((p,i)=>`<article class="product-card"><span class="badge">${p.tag}</span><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"></div><h3>${p.name}</h3><div class="product-meta"><div>${p.old?`<small style="text-decoration:line-through;display:block">${p.old}</small>`:''}<span class="price">${p.price} <small>تومان</small></span></div><button class="add-btn" data-name="${p.name}" aria-label="افزودن ${p.name}">+</button></div></article>`).join('');
let count=0;const toast=document.querySelector('#toast');
document.querySelectorAll('.add-btn').forEach(btn=>btn.addEventListener('click',()=>{count++;document.querySelector('#cartCount').textContent=fa(count);toast.textContent=`${btn.dataset.name} به سبد خرید اضافه شد ✓`;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)}));
document.querySelector('#categoryToggle').addEventListener('click',()=>document.querySelector('#categoryMenu').classList.toggle('active'));
document.addEventListener('click',e=>{if(!e.target.closest('#categoryToggle')&&!e.target.closest('#categoryMenu'))document.querySelector('#categoryMenu').classList.remove('active')});
document.querySelector('#cartBtn').addEventListener('click',()=>{toast.textContent=count?`سبد خرید شما ${fa(count)} کالا دارد`:'سبد خرید شما خالی است';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)});
document.querySelector('#accountBtn').addEventListener('click',()=>{toast.textContent='بخش ورود به‌زودی فعال می‌شود';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)});
document.querySelector('#searchInput').addEventListener('input',e=>{const q=e.target.value.trim();document.querySelectorAll('.product-card').forEach(card=>card.style.display=!q||card.textContent.includes(q)?'block':'none')});
