# جهان رایانه

فروشگاه استاتیک تجهیزات دیجیتال با تم بنفش-صورتی و چیدمان راست‌به‌چپ.

## اجرا

فایل `index.html` را مستقیماً در مرورگر باز کنید. برای توسعه محلی نیز می‌توانید هر static server دلخواه را اجرا کنید.

## اجرای کامل با Docker (frontend + backend + database)

```bash
docker compose up --build
```

سپس سایت روی http://localhost:8080 در دسترس است.

- **frontend:** nginx (پورت 8080)
- **backend:** Node.js/Express روی مسیر `/api/`
- **database:** PostgreSQL 16 با داده اولیه محصولات

### API ها

| متد | مسیر | توضیح |
|---|---|---|
| GET | `/api/products` | لیست محصولات (فیلتر `?category=laptop&brand=HP&search=...`) |
| GET | `/api/products/:id` | جزئیات یک محصول |
| GET | `/api/categories` | دسته‌بندی‌ها |
| GET | `/api/brands` | برندها |
| POST | `/api/orders` | ثبت درخواست خرید (سبد خرید) |
| POST | `/api/messages` | تماس / خبرنامه |
| GET | `/api/admin/orders` | سفارش‌ها (هدر `x-admin-key`) |
| GET | `/api/admin/messages` | پیام‌ها |
| POST/PUT/DELETE | `/api/admin/products` | مدیریت محصولات |

کلید ادمین پیش‌فرض: `jahan-admin-key` (در `docker-compose.yml` قابل تغییر است)

## شخصی‌سازی

- نام کسب‌وکار و متن‌ها: `index.html`
- رنگ‌ها و چیدمان: `assets/css/styles.css`
- محصولات و تعاملات: `assets/js/script.js`
- تصاویر محصولات: `assets/images/`
- صفحات مجله: `blog/`

