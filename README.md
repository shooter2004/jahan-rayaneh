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

## نکات امنیتی

کلید ادمین (`jahan-admin-key`) و رمز دیتابیس (`jahan_secret`) مقادیر پیش‌فرض توسعه هستند و پیش از انتشار عمومی باید تغییر کنند.
