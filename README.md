# Kuwait Store Directory - Pipeline شامل لجمع بيانات المتاجر

## نظرة عامة

مشروع متكامل لبناء قاعدة بيانات ضخمة لمحلات ومتاجر الكويت مع التركيز على الحسابات النشطة على Instagram.

## المكونات

| المكون | التقنية | الوصف |
|--------|---------|-------|
| **Frontend** | React 19 + TypeScript + Tailwind + shadcn/ui | واجهة المستخدم |
| **Backend** | Hono + tRPC + Drizzle ORM | API وقاعدة البيانات |
| **Database** | MySQL | تخزين البيانات |
| **Scrapers** | Python + Playwright + httpx | جمع البيانات |

## Pipeline البيانات (3 مراحل)

### المرحلة 1: Google Maps Scraping
- **الملف**: `scrapers/google_maps_scraper.py`
- **التقنية**: Playwright browser automation
- **المخرجات**: اسم المتجر، العنوان، الهاتف، الموقع، المنطقة، الإحداثيات
- **الأمر**:
  ```bash
  cd scrapers
  python google_maps_scraper.py --all-areas --query "متجر" --max 50
  python google_maps_scraper.py --area "السالمية" --query "ملابس" --max 100
  python google_maps_scraper.py --categories --max 30
  ```

### المرحلة 2: Website Data Extraction
- **الملف**: `scrapers/website_extractor.py`
- **التقنية**: httpx + BeautifulSoup
- **المخرجات**: رابط Instagram، البريد، واتساب، مواقع التواصل
- **الأمر**:
  ```bash
  python website_extractor.py --file data/google_maps_stores.json
  ```

### المرحلة 3: Instagram Profile Scraping
- **الملف**: `scrapers/instagram_scraper.py`
- **التقنية**: Instagram Internal API (`i.instagram.com/api/v1/users/web_profile_info/`)
- **المخرجات**: عدد المتابعين، البايو، المنشورات، تصنيف الأعمال
- **الأمر**:
  ```bash
  # حساب واحد
  python instagram_scraper.py --username store_name

 # ملف متعدد
  python instagram_scraper.py --file usernames.txt

 # إثراء بيانات Google Maps
  python instagram_scraper.py --enrich data/google_maps_stores.json
  ```

### Pipeline كامل
```bash
python scrapers/pipeline.py --full-pipeline
```

## البدء السريع

```bash
# 1. تثبيت الاعتماديات
npm install
pip install playwright httpx beautifulsoup4 curl_cffi fake-useragent
playwright install chromium

# 2. تحديث قاعدة البيانات
npm run db:push

# 3. ملء البيانات الأساسية
npx tsx db/seed.ts

# 4. تشغيل التطبيق
npm run dev

# 5. تشغيل Scrapers
python scrapers/google_maps_scraper.py --all-areas
python scrapers/instagram_scraper.py --enrich data/google_maps_stores.json
```

## API Endpoints

| Endpoint | الوصف |
|----------|-------|
| `store.list` | قائمة المتاجر (بحث + فلترة + تصفح) |
| `store.getById` | تفاصيل متجر واحد |
| `store.create` | إضافة متجر جديد |
| `store.update` | تحديث متجر |
| `store.delete` | حذف متجر |
| `store.stats` | إحصائيات Dashboard |
| `job.list` | قائمة مهام Scraping |
| `job.create` | إنشاء مهمة جديدة |
| `job.updateStatus` | تحديث حالة مهمة |
| `category.list` | قائمة الفئات |
| `area.list` | قائمة المناطق |

## استراتيجية البحث والمصادر

### المصادر الرئيسية (مجانية)

| # | المصدر | الطريقة | التكلفة | الاحتمالية |
|---|--------|---------|---------|------------|
| 1 | **Google Maps** | Playwright scraping | مجاني | ⭐⭐⭐⭐⭐ |
| 2 | **Instagram API** | Internal `web_profile_info` | مجاني | ⭐⭐⭐⭐ |
| 3 | **مواقع المتاجر** | httpx + BeautifulSoup | مجاني | ⭐⭐⭐⭐ |
| 4 | **Instagram Locations** | `/explore/locations/KW/` | مجاني | ⭐⭐⭐ |

### خدمات مساعدة (Free Tier)

| # | الخدمة | الاستخدام | Free Tier |
|---|--------|-----------|-----------|
| 1 | **Outscraper** | Google Maps API | 500 سجل/شهر |
| 2 | **Apify** | Google Maps Actor | $5 شهرياً |
| 3 | **lobstr.io** | Instagram scraping | 50 طلب مجاني |

### استراتيجية البحث عن حسابات Instagram

1. **من Google Maps**: استخراج رابط Instagram من `website` field
2. **من موقع المتجر**: البحث عن رابط Instagram في الصفحة الرئيسية
3. **من الاسم**: تحويل اسم المتجر إلى username محتمل
4. **من البحث**: البحث في Google عن `"store name" site:instagram.com`
5. **من Hashtags**: البحث عن `#kuwaitstore #q8shop` (يتطلب login)
6. **من التصنيفات**: Instagram location pages لكل منطقة

## هيكل قاعدة البيانات

### جدول `stores`
- اسم المتجر، اسم المستخدم، رابط Instagram
- الفئة، عدد المتابعين، البايو
- الهاتف، البريد، الموقع، واتساب
- العنوان، المنطقة، المحافظة، الإحداثيات
- بيانات Google Maps (rating، reviews، hours)
- المصدر، الحالة، الملاحظات

### جدول `scrape_jobs`
- نوع المهمة، الحالة، التقدم
- عدد العناصر، النجاحات، الأخطاء

### جدول `raw_data_queue`
- البيانات الخام، نوع البيانات
- حالة المعالجة

### جدول `categories`
- اسم الفئة (عربي/إنجليزي)

### جدول `kuwait_areas`
- اسم المنطقة (عربي/إنجليزي)
- المحافظة، الإحداثيات
