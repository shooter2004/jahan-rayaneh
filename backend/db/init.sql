-- Jahan Rayaneh shop database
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
  image TEXT NOT NULL,
  short_desc TEXT NOT NULL,
  specs JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'new',   -- new | contacted | done | canceled
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name TEXT,
  contact TEXT NOT NULL,          -- email or phone
  body TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
