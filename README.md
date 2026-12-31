# جهان رایانه

فروشگاه آنلاین تجهیزات دیجیتال — بک‌اند Node.js، پایگاه‌داده PostgreSQL و فرانت‌اند استاتیک، همه با Docker Compose.

## ساختار پروژه

```
Default Project/
├── frontend/          ← رابط کاربری (HTML/CSS/JS) + Dockerfile آن (nginx)
│   ├── index.html     ← سایت اصلی
│   ├── admin.html     ← پنل مدیریت
│   ├── assets/        ← css, js, عکس محصولات (روی دیسک)
│   ├── Dockerfile
│   └── nginx.conf
├── backend/           ← REST API (Node.js/Express) + Dockerfile آن
│   ├── server.js
│   ├── package.json
│   └── Dockerfile
├── database/          ← اسکیمای PostgreSQL + داده اولیه
│   └── init.sql
└── docker-compose.yml ← سه کانتینر: web + api + db
```

## اجرا

```bash
docker compose up --build
```

- سایت: **http://localhost:8080**
- پنل مدیریت: **http://localhost:8080/admin.html** (کلید: `jahan-admin-key`)
- داده‌ها در volume پایدار `db-data` ذخیره می‌شوند

## امکانات

- مشاهده محصولات از دیتابیس (دسته‌بندی، برند، جست‌وجو)
- ثبت‌نام / ورود کاربران (موبایل + رمز، هش scrypt، سشن توکنی)
- سبد خرید ماندگار در دیتابیس + ثبت درخواست خرید (پرداخت حضوری)
- پنل مدیریت: سفارش‌ها، پیام‌ها، کاربران، محصولات

## API

| متد | مسیر | توضیح |
|---|---|---|
| GET | `/api/products` | محصولات (`?category=laptop&brand=HP&search=...`) |
| GET | `/api/categories` · `/api/brands` | دسته‌ها و برندها |
| POST | `/api/auth/register` | ثبت‌نام |
| POST | `/api/auth/login` | ورود |
| GET | `/api/auth/me` | کاربر جاری (هدر `Authorization: Bearer`) |
| GET/POST | `/api/basket` | سبد کاربر |
| POST | `/api/basket/items` | افزودن کالا |
| PATCH/DELETE | `/api/basket/items/:pid` | تغییر تعداد / حذف |
| POST | `/api/basket/checkout` | ثبت سفارش و خالی کردن سبد |
| POST | `/api/messages` | تماس / خبرنامه |
| GET | `/api/admin/*` | مدیریت (هدر `x-admin-key`) |

## استودیو تصویر هوشمند (Smart Product Image Studio)

ساخت خودکار گالری ۵ تصویری محصول: ۴ عکس چند‌زاویه‌ای از اینترنت + ۱ پوستر حرفه‌ای مشخصات، همه با برندینگ جهان رایانه (گوشه سفید منحنی + لوگو اصلی)، ابعاد ۱۲۰۰×۱۲۰۰ و گوشه‌های گرد.

**استفاده:** پنل مدیریت → افزودن/ویرایش محصول → پر کردن نام، برند، دسته و مشخصات → «ذخیره محصول» → «⚡ ساخت گالری کامل» → بازبینی/تأیید/جابه‌جایی/آپلود دستی → «💾 ذخیره در گالری محصول».

**تنظیمات جستجو (متغیرهای محیطی در docker-compose یا .env):**

| متغیر | توضیح |
|---|---|
| `IMAGE_PROVIDER` | `auto` (پیش‌فرض): Google در صورت وجود کلید، سپس Openverse، سپس Wikimedia Commons |
| `GOOGLE_API_KEY` + `GOOGLE_CSE_ID` | کلید Google Custom Search JSON API (رایگان تا ۱۰۰ کوئری/روز) — برای بهترین تطابق مدل |

بدون کلید، Openverse و Wikimedia Commons (بدون کلید) استفاده می‌شوند؛ نتایج ممکن است تطابق مدل کمتری داشته باشند — به همین دلیل تصاویرِ بی‌تطابق قطعی با برچسب «نیاز به تأیید مدل» نمایش داده می‌شوند و فقط پس از تأیید دستی ذخیره می‌گردند. حذف پس‌زمینه هوشمند (سوژه‌برش AI) در این نسخه شبیه‌سازی نشده؛ به‌جای آن پس‌زمینه یکنواخت بریده و بوم تمیز می‌شود.

**API های استودیو:** `POST /api/admin/image-search` · `POST /api/admin/gallery/generate` · `POST /api/admin/gallery/process` · `POST /api/admin/gallery/save` — فایل‌ها در `./storage/products/` ذخیره و از `/storage/...` سرو می‌شوند.

## نکات امنیتی

کلید ادمین (`jahan-admin-key`) و رمز دیتابیس (`jahan_secret`) مقادیر پیش‌فرض توسعه هستند و پیش از انتشار عمومی باید تغییر کنند.
