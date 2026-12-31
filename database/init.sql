-- Jahan Rayaneh shop database
-- ============ Catalog ============
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,      -- all | laptop | accessory | office
  label TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS brands (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category_slug TEXT NOT NULL REFERENCES categories(slug),
  brand TEXT REFERENCES brands(name),
  tag TEXT,
  image TEXT NOT NULL,             -- path under the frontend assets folder (on disk)
  short_desc TEXT NOT NULL,
  specs JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ User accounts ============
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,     -- scrypt: salt:hash
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,          -- random 64-hex token
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ Shopping basket ============
CREATE TABLE IF NOT EXISTS basket_items (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  PRIMARY KEY (user_id, product_id)
);

-- ============ Product image galleries (Smart Image Studio) ============
ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN IF NOT EXISTS main_image TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS gallery_approved BOOLEAN NOT NULL DEFAULT FALSE;

-- ============ Orders (placed from the basket, paid via gateway or on delivery) ============
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  customer_name TEXT NOT NULL,     -- snapshot at checkout time
  phone TEXT NOT NULL,
  address TEXT,                    -- shipping address (checkout step)
  postal_code TEXT,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'new',   -- new | contacted | done | canceled
  payment_method TEXT,             -- online | cash
  payment_status TEXT NOT NULL DEFAULT 'unpaid',  -- unpaid | paid | failed | cash_on_delivery
  payment_ref TEXT,                -- gateway reference (sandbox or real)
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1
);

-- ============ Admin panel accounts (two roles) ============
CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','accounting'))  -- admin = everything, accounting = orders/messages + product management
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token TEXT PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ Subcategories (exo-style menu) ============
CREATE TABLE IF NOT EXISTS subcategories (
  id SERIAL PRIMARY KEY,
  category_slug TEXT NOT NULL REFERENCES categories(slug) ON DELETE CASCADE,
  name TEXT NOT NULL,
  search TEXT,                      -- optional keyword used to filter products
  sort INTEGER NOT NULL DEFAULT 0
);

-- ============ Editable site content (CMS) ============
CREATE TABLE IF NOT EXISTS site_content (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

INSERT INTO subcategories (category_slug, name, search, sort) VALUES
  ('laptop', 'گیمینگ', 'گیمینگ', 1),
  ('laptop', 'طراحی و رندر', 'Creator', 2),
  ('laptop', 'اداری و خانگی', 'Victus', 3),
  ('accessory', 'کیبورد و ماوس', NULL, 1),
  ('accessory', 'هدفون و هدست', NULL, 2),
  ('accessory', 'کیف و کوله', NULL, 3),
  ('office', 'سیستم‌های آماده', 'TUF', 1),
  ('office', 'پرینتر و اداری', NULL, 2)
ON CONFLICT DO NOTHING;

INSERT INTO site_content (key, value) VALUES
  ('hero_slides', '[
    {"tag":"جدیدترین تجهیزات ۱۴۰۵","title":"تکنولوژی که<br>با شما رشد می‌کند","text":"با مشاوره تخصصی، ضمانت اصالت و ارسال سریع به سراسر کشور","btn":"مشاهده محصولات","link":"#offers","grad":"g-purple","art":"💻"},
    {"tag":"فرصت محدود","title":"پیشنهادهای<br>شگفت‌انگیز امروز","text":"تخفیف‌های ویژه روی منتخب لپ‌تاپ‌ها و سیستم‌های گیمینگ","btn":"دیدن تخفیف‌ها","link":"#offers","grad":"g-pink","art":"🔥"},
    {"tag":"مشاوره هوشمند","title":"کانفیگ مناسب<br>شما را انتخاب کنید","text":"کار و بودجه‌تان را بگویید؛ بهترین گزینه‌های موجود را پیشنهاد می‌دهیم","btn":"شروع پیشنهاد هوشمند","link":"config.html","grad":"g-navy","art":"✨"}
  ]'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ============ Contact / newsletter ============
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  name TEXT,
  contact TEXT NOT NULL,
  body TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ Seed data ============
INSERT INTO categories (slug, label) VALUES
  ('all', 'همه محصولات'),
  ('laptop', 'لپ‌تاپ'),
  ('accessory', 'جانبی'),
  ('office', 'ماشین‌های اداری')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO brands (name) VALUES ('ASUS'), ('LENOVO'), ('HP'), ('MSI')
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (name, category_slug, brand, tag, image, short_desc, specs) VALUES
  ('لپ‌تاپ گیمینگ HP Victus 15', 'laptop', 'HP', '٪۸ تخفیف', 'assets/images/product-1.jpg',
   'Core i5-13420H · رم 16GB · SSD 512GB · RTX 3050 6GB',
   '["پردازنده: Intel Core i5-13420H","رم: ۱۶ گیگابایت DDR4","حافظه: ۵۱۲ گیگابایت SSD","نمایشگر: ۱۵.۶ اینچ Full HD 144Hz","گرافیک: NVIDIA RTX 3050 6GB"]'),
  ('لپ‌تاپ گیمینگ Lenovo LOQ 15IRH8', 'laptop', 'LENOVO', 'پرفروش', 'assets/images/product-2.jpg',
   'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 4050 6GB',
   '["پردازنده: Intel Core i7-13620H","رم: ۱۶ گیگابایت DDR5","حافظه: ۵۱۲ گیگابایت SSD","نمایشگر: ۱۵.۶ اینچ 144Hz","گرافیک: NVIDIA RTX 4050 6GB"]'),
  ('لپ‌تاپ طراحی ASUS Creator Q Q530VJ', 'laptop', 'ASUS', 'مخصوص طراحی و رندر', 'assets/images/product-3.jpg',
   'Core i7-13620H · رم 16GB DDR5 · SSD 512GB · RTX 3050 · OLED',
   '["پردازنده: Intel Core i7-13620H","رم: ۱۶ گیگابایت DDR5","حافظه: ۵۱۲ گیگابایت SSD","نمایشگر: ۱۵.۶ اینچ OLED از ۱۹۲۰×۱۰۸۰","گرافیک: NVIDIA RTX 3050 6GB"]'),
  ('سیستم گیمینگ آماده TUF Gaming', 'office', NULL, 'قابل سفارشی‌سازی', 'assets/images/product-4.jpg',
   'کیس گیمینگ TUF · نورپردازی RGB · همراه با مانیتور',
   '["کیس گیمینگ TUF Gaming","نورپردازی RGB","همراه با مانیتور","قطعات متناسب با بودجه شما","برای مشخصات دقیق و قیمت تماس بگیرید"]')
ON CONFLICT DO NOTHING;
