export interface LocalCategory {
  id: number;
  name: string;
  slug?: string;
}

export interface LocalProduct {
  id: number;
  name: string;
  sku: string;
  description: string;
  price_irr: number;
  category: LocalCategory;
  in_stock: boolean;
}

export const localCategories: LocalCategory[] = [
  {"id": 1, "name": "دفتر و کاغذ", "slug": "notebooks-paper"},
  {"id": 2, "name": "نوشت‌افزار", "slug": "writing-tools"},
  {"id": 3, "name": "برنامه‌ریزی و پلنر", "slug": "planners"},
  {"id": 4, "name": "رنگ و طراحی", "slug": "art-coloring"},
  {"id": 5, "name": "لوازم میز کار", "slug": "desk-accessories"},
  {"id": 6, "name": "ابزار و لوازم تحریر", "slug": "school-tools"},
];

export const localProducts: LocalProduct[] = [
  {"id": 1, "name": "دفتر کتان جلد سخت A5", "sku": "SMP-DF-NB-001", "description": "نمونهٔ نمایشی؛ دفتر ۱۶۰ برگ با جلد کتان سرمه‌ای و کاغذ کرم ۸۰ گرمی.", "price_irr": 4850000, "category": {"id": 1, "name": "دفتر و کاغذ"}, "in_stock": true},
  {"id": 2, "name": "دفتر نقطه‌ای سیمی B5", "sku": "SMP-DF-NB-002", "description": "نمونهٔ نمایشی؛ دفتر ۱۲۰ برگ با صحافی فنری و کاغذ نقطه‌ای مناسب یادداشت و طراحی.", "price_irr": 3280000, "category": {"id": 1, "name": "دفتر و کاغذ"}, "in_stock": true},
  {"id": 3, "name": "دفتر مشق خط‌دار ۸۰ برگ", "sku": "SMP-DF-NB-003", "description": "نمونهٔ نمایشی؛ دفتر دانش‌آموزی با جلد مقوایی رنگی و کاغذ تحریر ۷۰ گرمی.", "price_irr": 690000, "category": {"id": 1, "name": "دفتر و کاغذ"}, "in_stock": true},
  {"id": 4, "name": "دفتر طراحی بی‌خط A4", "sku": "SMP-DF-NB-004", "description": "نمونهٔ نمایشی؛ دفتر ۶۰ برگ با کاغذ سفید ۱۲۰ گرمی و جلد سخت.", "price_irr": 2450000, "category": {"id": 1, "name": "دفتر و کاغذ"}, "in_stock": true},
  {"id": 5, "name": "یادداشت‌نامه جیبی جلد چرمی B7", "sku": "SMP-DF-NB-005", "description": "نمونهٔ نمایشی؛ یادداشت‌نامه کوچک با جلد مصنوعی قهوه‌ای و کش نگهدارنده.", "price_irr": 1180000, "category": {"id": 1, "name": "دفتر و کاغذ"}, "in_stock": false},
  {"id": 6, "name": "کاغذ تحریر سفید A4 بسته ۵۰۰ برگ", "sku": "SMP-DF-NB-006", "description": "نمونهٔ نمایشی؛ کاغذ ۸۰ گرمی مناسب چاپ روزمره و استفاده اداری.", "price_irr": 3250000, "category": {"id": 1, "name": "دفتر و کاغذ"}, "in_stock": true},
  {"id": 7, "name": "دفتر شطرنجی ریاضی A4", "sku": "SMP-DF-NB-007", "description": "نمونهٔ نمایشی؛ ۵۰ برگ شطرنجی با خطوط کم‌رنگ و کاغذ ۹۰ گرمی.", "price_irr": 980000, "category": {"id": 1, "name": "دفتر و کاغذ"}, "in_stock": true},
  {"id": 8, "name": "خودکار روان‌نویس آبی ۰٫۵ میلی‌متر", "sku": "SMP-DF-WR-001", "description": "نمونهٔ نمایشی؛ بدنه مات و گریپ نرم، مناسب نوشتن پیوسته.", "price_irr": 245000, "category": {"id": 2, "name": "نوشت‌افزار"}, "in_stock": true},
  {"id": 9, "name": "خودکار ژله‌ای مشکی ۰٫۷ میلی‌متر", "sku": "SMP-DF-WR-002", "description": "نمونهٔ نمایشی؛ جوهر روان و بدنه شفاف با گیره جیبی.", "price_irr": 185000, "category": {"id": 2, "name": "نوشت‌افزار"}, "in_stock": true},
  {"id": 10, "name": "مداد مشکی HB بسته ۱۲ عددی", "sku": "SMP-DF-WR-003", "description": "نمونهٔ نمایشی؛ مغزی HB برای نوشتن و طراحی مقدماتی، همراه پاک‌کن انتهایی.", "price_irr": 890000, "category": {"id": 2, "name": "نوشت‌افزار"}, "in_stock": true},
  {"id": 11, "name": "مداد رنگی جعبه فلزی ۲۴ رنگ", "sku": "SMP-DF-WR-004", "description": "نمونهٔ نمایشی؛ مغزی نرم و رنگ‌های ترکیب‌پذیر در جعبه فلزی.", "price_irr": 3850000, "category": {"id": 2, "name": "نوشت‌افزار"}, "in_stock": true},
  {"id": 12, "name": "خودنویس بدنه آلومینیومی سرمه‌ای", "sku": "SMP-DF-WR-005", "description": "نمونهٔ نمایشی؛ بدنه سبک آلومینیومی با نوک متوسط و مبدل جوهر.", "price_irr": 8950000, "category": {"id": 2, "name": "نوشت‌افزار"}, "in_stock": true},
  {"id": 13, "name": "جوهر خودنویس آبی ۳۰ میلی‌لیتر", "sku": "SMP-DF-WR-006", "description": "نمونهٔ نمایشی؛ جوهر آبی در بطری شیشه‌ای کوچک با درپوش پیچی.", "price_irr": 1490000, "category": {"id": 2, "name": "نوشت‌افزار"}, "in_stock": true},
  {"id": 14, "name": "ماژیک وایت‌برد مشکی نوک گرد", "sku": "SMP-DF-WR-007", "description": "نمونهٔ نمایشی؛ نوک گرد متوسط و بدنه قابل شارژ برای استفاده کلاسی.", "price_irr": 320000, "category": {"id": 2, "name": "نوشت‌افزار"}, "in_stock": false},
  {"id": 15, "name": "پلنر هفتگی بدون تاریخ A5", "sku": "SMP-DF-PL-001", "description": "نمونهٔ نمایشی؛ برنامه‌ریز ۵۲ هفته‌ای با بخش اولویت‌ها و یادداشت آزاد.", "price_irr": 4250000, "category": {"id": 3, "name": "برنامه‌ریزی و پلنر"}, "in_stock": true},
  {"id": 16, "name": "پلنر روزانه فنری B6", "sku": "SMP-DF-PL-002", "description": "نمونهٔ نمایشی؛ صفحه‌بندی روزانه با بخش زمان‌بندی و فهرست کارها.", "price_irr": 2780000, "category": {"id": 3, "name": "برنامه‌ریزی و پلنر"}, "in_stock": true},
  {"id": 17, "name": "تقویم رومیزی ماه‌شمار", "sku": "SMP-DF-PL-003", "description": "نمونهٔ نمایشی؛ پایه مقوایی سخت و برگه‌های ماهانه با فضای یادداشت.", "price_irr": 1380000, "category": {"id": 3, "name": "برنامه‌ریزی و پلنر"}, "in_stock": true},
  {"id": 18, "name": "دفتر ثبت عادت و هدف", "sku": "SMP-DF-PL-004", "description": "نمونهٔ نمایشی؛ دفتر ۹۰ روزه با جدول پیگیری عادت و مرور هفتگی.", "price_irr": 1950000, "category": {"id": 3, "name": "برنامه‌ریزی و پلنر"}, "in_stock": true},
  {"id": 19, "name": "دفتر برنامه‌ریزی درسی دانش‌آموز", "sku": "SMP-DF-PL-005", "description": "نمونهٔ نمایشی؛ جدول هفتگی درس و تکلیف با کاغذ خط‌دار.", "price_irr": 1290000, "category": {"id": 3, "name": "برنامه‌ریزی و پلنر"}, "in_stock": true},
  {"id": 20, "name": "برگه برنامه روزانه رومیزی", "sku": "SMP-DF-PL-006", "description": "نمونهٔ نمایشی؛ بلوک ۵۰ برگی با بخش برنامه، یادداشت و اولویت روز.", "price_irr": 740000, "category": {"id": 3, "name": "برنامه‌ریزی و پلنر"}, "in_stock": true},
  {"id": 21, "name": "ماژیک نقاشی دو سر ۱۲ رنگ", "sku": "SMP-DF-CL-001", "description": "نمونهٔ نمایشی؛ یک سر ظریف و یک سر تخت برای رنگ‌آمیزی و نشانه‌گذاری.", "price_irr": 2950000, "category": {"id": 4, "name": "رنگ و طراحی"}, "in_stock": true},
  {"id": 22, "name": "هایلایتر پاستلی ۶ رنگ", "sku": "SMP-DF-CL-002", "description": "نمونهٔ نمایشی؛ جوهر کم‌رنگ و نوک تخت برای علامت‌گذاری متن.", "price_irr": 1680000, "category": {"id": 4, "name": "رنگ و طراحی"}, "in_stock": true},
  {"id": 23, "name": "مداد طراحی گرافیتی ۶ درجه", "sku": "SMP-DF-CL-003", "description": "نمونهٔ نمایشی؛ مجموعه درجات HB تا 6B در جعبه مقوایی.", "price_irr": 1180000, "category": {"id": 4, "name": "رنگ و طراحی"}, "in_stock": true},
  {"id": 24, "name": "آبرنگ دانش‌آموزی ۱۲ رنگ", "sku": "SMP-DF-CL-004", "description": "نمونهٔ نمایشی؛ قرص‌های آبرنگ همراه قلم‌مو و جعبه دردار.", "price_irr": 2150000, "category": {"id": 4, "name": "رنگ و طراحی"}, "in_stock": true},
  {"id": 25, "name": "قلم‌مو آبرنگ گرد بسته ۴ عددی", "sku": "SMP-DF-CL-005", "description": "نمونهٔ نمایشی؛ چهار سایز کاربردی با دسته سبک و موی مصنوعی.", "price_irr": 960000, "category": {"id": 4, "name": "رنگ و طراحی"}, "in_stock": true},
  {"id": 26, "name": "روان‌نویس ظریف ۰٫۴ میلی‌متر بسته ۵ عددی", "sku": "SMP-DF-CL-006", "description": "نمونهٔ نمایشی؛ خطوط یکنواخت در پنج رنگ برای یادداشت و طراحی.", "price_irr": 1420000, "category": {"id": 4, "name": "رنگ و طراحی"}, "in_stock": true},
  {"id": 27, "name": "برچسب نشانه‌گذار رنگی ۵ بسته", "sku": "SMP-DF-CL-007", "description": "نمونهٔ نمایشی؛ نوارهای باریک نیمه‌شفاف برای جداکردن بخش‌های کتاب.", "price_irr": 490000, "category": {"id": 4, "name": "رنگ و طراحی"}, "in_stock": false},
  {"id": 28, "name": "نظم‌دهنده رومیزی فلز و چوب", "sku": "SMP-DF-DS-001", "description": "نمونهٔ نمایشی؛ محفظه چندبخشی با بدنه فلزی ذغالی و کف چوبی.", "price_irr": 7950000, "category": {"id": 5, "name": "لوازم میز کار"}, "in_stock": true},
  {"id": 29, "name": "جامدادی رومیزی پارچه‌ای", "sku": "SMP-DF-DS-002", "description": "نمونهٔ نمایشی؛ محفظه برزنتی ایستاده با زیپ و آستر قابل شست‌وشو.", "price_irr": 1890000, "category": {"id": 5, "name": "لوازم میز کار"}, "in_stock": true},
  {"id": 30, "name": "پایه نگهدارنده کتاب رومیزی", "sku": "SMP-DF-DS-003", "description": "نمونهٔ نمایشی؛ پایه فلزی تاشو با زاویه قابل تنظیم برای مطالعه.", "price_irr": 2480000, "category": {"id": 5, "name": "لوازم میز کار"}, "in_stock": true},
  {"id": 31, "name": "گیره کاغذ رنگی بسته ۳۰ عددی", "sku": "SMP-DF-DS-004", "description": "نمونهٔ نمایشی؛ گیره فلزی کوچک در رنگ‌های متنوع برای بایگانی.", "price_irr": 390000, "category": {"id": 5, "name": "لوازم میز کار"}, "in_stock": true},
  {"id": 32, "name": "منگنه رومیزی کوچک", "sku": "SMP-DF-DS-005", "description": "نمونهٔ نمایشی؛ بدنه فلزی با ظرفیت ۱۵ برگ و جایگاه سوزن استاندارد.", "price_irr": 1260000, "category": {"id": 5, "name": "لوازم میز کار"}, "in_stock": true},
  {"id": 33, "name": "پایه چسب رومیزی", "sku": "SMP-DF-DS-006", "description": "نمونهٔ نمایشی؛ پایه سنگین با تیغه فلزی و مناسب رول چسب باریک.", "price_irr": 980000, "category": {"id": 5, "name": "لوازم میز کار"}, "in_stock": true},
  {"id": 34, "name": "کلاسور حلقه‌ای A4 عطف ۵ سانتی‌متر", "sku": "SMP-DF-SC-001", "description": "نمونهٔ نمایشی؛ جلد مقوایی روکش‌دار با قفل فلزی چهارحلقه.", "price_irr": 1580000, "category": {"id": 6, "name": "ابزار و لوازم تحریر"}, "in_stock": true},
  {"id": 35, "name": "پوشه دکمه‌دار A4 بسته ۵ عددی", "sku": "SMP-DF-SC-002", "description": "نمونهٔ نمایشی؛ پوشه پلاستیکی نیمه‌شفاف برای نگهداری برگه‌ها.", "price_irr": 850000, "category": {"id": 6, "name": "ابزار و لوازم تحریر"}, "in_stock": true},
  {"id": 36, "name": "خط‌کش شفاف ۳۰ سانتی‌متر", "sku": "SMP-DF-SC-003", "description": "نمونهٔ نمایشی؛ خط‌کش پلاستیکی مدرج با لبه صاف و خوانا.", "price_irr": 190000, "category": {"id": 6, "name": "ابزار و لوازم تحریر"}, "in_stock": true},
  {"id": 37, "name": "قیچی تحریر تیغه استیل ۱۷ سانتی‌متر", "sku": "SMP-DF-SC-004", "description": "نمونهٔ نمایشی؛ دسته ارگونومیک و تیغه استیل برای کارهای روزمره.", "price_irr": 690000, "category": {"id": 6, "name": "ابزار و لوازم تحریر"}, "in_stock": true},
  {"id": 38, "name": "پاک‌کن سفید بدون لاتکس بسته ۲ عددی", "sku": "SMP-DF-SC-005", "description": "نمونهٔ نمایشی؛ پاک‌کنندگی تمیز برای مداد گرافیتی روی کاغذ.", "price_irr": 220000, "category": {"id": 6, "name": "ابزار و لوازم تحریر"}, "in_stock": true},
  {"id": 39, "name": "تراش مخزن‌دار دو سوراخه", "sku": "SMP-DF-SC-006", "description": "نمونهٔ نمایشی؛ تیغه فلزی و مخزن جمع‌آوری تراشه با درپوش.", "price_irr": 430000, "category": {"id": 6, "name": "ابزار و لوازم تحریر"}, "in_stock": true},
  {"id": 40, "name": "یادداشت چسب‌دار مربع ۷۶ میلی‌متر", "sku": "SMP-DF-SC-007", "description": "نمونهٔ نمایشی؛ بسته چندرنگ برای یادداشت کوتاه و علامت‌گذاری.", "price_irr": 560000, "category": {"id": 6, "name": "ابزار و لوازم تحریر"}, "in_stock": true},
];

export const localCatalog = { categories: localCategories, products: localProducts };
