from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from catalog.models import Category, Product
from inventory.models import StockItem


CATEGORIES = (
    ("notebooks-paper", "دفتر و کاغذ"),
    ("writing-tools", "نوشت‌افزار"),
    ("planners", "برنامه‌ریزی و پلنر"),
    ("art-coloring", "رنگ و طراحی"),
    ("desk-accessories", "لوازم میز کار"),
    ("school-tools", "ابزار و لوازم تحریر"),
)

PRODUCTS = (
    (
        "SMP-DF-NB-001", "notebooks-paper", "دفتر کتان جلد سخت A5",
        "نمونهٔ نمایشی؛ دفتر ۱۶۰ برگ با جلد کتان سرمه‌ای و کاغذ کرم ۸۰ گرمی.",
        4850000, 28,
    ),
    (
        "SMP-DF-NB-002", "notebooks-paper", "دفتر نقطه‌ای سیمی B5",
        "نمونهٔ نمایشی؛ دفتر ۱۲۰ برگ با صحافی فنری و کاغذ نقطه‌ای مناسب یادداشت و طراحی.",
        3280000, 16,
    ),
    (
        "SMP-DF-NB-003", "notebooks-paper", "دفتر مشق خط‌دار ۸۰ برگ",
        "نمونهٔ نمایشی؛ دفتر دانش‌آموزی با جلد مقوایی رنگی و کاغذ تحریر ۷۰ گرمی.",
        690000, 45,
    ),
    (
        "SMP-DF-NB-004", "notebooks-paper", "دفتر طراحی بی‌خط A4",
        "نمونهٔ نمایشی؛ دفتر ۶۰ برگ با کاغذ سفید ۱۲۰ گرمی و جلد سخت.",
        2450000, 12,
    ),
    (
        "SMP-DF-NB-005", "notebooks-paper", "یادداشت‌نامه جیبی جلد چرمی B7",
        "نمونهٔ نمایشی؛ یادداشت‌نامه کوچک با جلد مصنوعی قهوه‌ای و کش نگهدارنده.",
        1180000, 0,
    ),
    (
        "SMP-DF-NB-006", "notebooks-paper", "کاغذ تحریر سفید A4 بسته ۵۰۰ برگ",
        "نمونهٔ نمایشی؛ کاغذ ۸۰ گرمی مناسب چاپ روزمره و استفاده اداری.",
        3250000, 32,
    ),
    (
        "SMP-DF-NB-007", "notebooks-paper", "دفتر شطرنجی ریاضی A4",
        "نمونهٔ نمایشی؛ ۵۰ برگ شطرنجی با خطوط کم‌رنگ و کاغذ ۹۰ گرمی.",
        980000, 21,
    ),
    (
        "SMP-DF-WR-001", "writing-tools", "خودکار روان‌نویس آبی ۰٫۵ میلی‌متر",
        "نمونهٔ نمایشی؛ بدنه مات و گریپ نرم، مناسب نوشتن پیوسته.",
        245000, 80,
    ),
    (
        "SMP-DF-WR-002", "writing-tools", "خودکار ژله‌ای مشکی ۰٫۷ میلی‌متر",
        "نمونهٔ نمایشی؛ جوهر روان و بدنه شفاف با گیره جیبی.",
        185000, 64,
    ),
    (
        "SMP-DF-WR-003", "writing-tools", "مداد مشکی HB بسته ۱۲ عددی",
        "نمونهٔ نمایشی؛ مغزی HB برای نوشتن و طراحی مقدماتی، همراه پاک‌کن انتهایی.",
        890000, 37,
    ),
    (
        "SMP-DF-WR-004", "writing-tools", "مداد رنگی جعبه فلزی ۲۴ رنگ",
        "نمونهٔ نمایشی؛ مغزی نرم و رنگ‌های ترکیب‌پذیر در جعبه فلزی.",
        3850000, 9,
    ),
    (
        "SMP-DF-WR-005", "writing-tools", "خودنویس بدنه آلومینیومی سرمه‌ای",
        "نمونهٔ نمایشی؛ بدنه سبک آلومینیومی با نوک متوسط و مبدل جوهر.",
        8950000, 6,
    ),
    (
        "SMP-DF-WR-006", "writing-tools", "جوهر خودنویس آبی ۳۰ میلی‌لیتر",
        "نمونهٔ نمایشی؛ جوهر آبی در بطری شیشه‌ای کوچک با درپوش پیچی.",
        1490000, 14,
    ),
    (
        "SMP-DF-WR-007", "writing-tools", "ماژیک وایت‌برد مشکی نوک گرد",
        "نمونهٔ نمایشی؛ نوک گرد متوسط و بدنه قابل شارژ برای استفاده کلاسی.",
        320000, 0,
    ),
    (
        "SMP-DF-PL-001", "planners", "پلنر هفتگی بدون تاریخ A5",
        "نمونهٔ نمایشی؛ برنامه‌ریز ۵۲ هفته‌ای با بخش اولویت‌ها و یادداشت آزاد.",
        4250000, 18,
    ),
    (
        "SMP-DF-PL-002", "planners", "پلنر روزانه فنری B6",
        "نمونهٔ نمایشی؛ صفحه‌بندی روزانه با بخش زمان‌بندی و فهرست کارها.",
        2780000, 11,
    ),
    (
        "SMP-DF-PL-003", "planners", "تقویم رومیزی ماه‌شمار",
        "نمونهٔ نمایشی؛ پایه مقوایی سخت و برگه‌های ماهانه با فضای یادداشت.",
        1380000, 23,
    ),
    (
        "SMP-DF-PL-004", "planners", "دفتر ثبت عادت و هدف",
        "نمونهٔ نمایشی؛ دفتر ۹۰ روزه با جدول پیگیری عادت و مرور هفتگی.",
        1950000, 17,
    ),
    (
        "SMP-DF-PL-005", "planners", "دفتر برنامه‌ریزی درسی دانش‌آموز",
        "نمونهٔ نمایشی؛ جدول هفتگی درس و تکلیف با کاغذ خط‌دار.",
        1290000, 26,
    ),
    (
        "SMP-DF-PL-006", "planners", "برگه برنامه روزانه رومیزی",
        "نمونهٔ نمایشی؛ بلوک ۵۰ برگی با بخش برنامه، یادداشت و اولویت روز.",
        740000, 31,
    ),
    (
        "SMP-DF-CL-001", "art-coloring", "ماژیک نقاشی دو سر ۱۲ رنگ",
        "نمونهٔ نمایشی؛ یک سر ظریف و یک سر تخت برای رنگ‌آمیزی و نشانه‌گذاری.",
        2950000, 13,
    ),
    (
        "SMP-DF-CL-002", "art-coloring", "هایلایتر پاستلی ۶ رنگ",
        "نمونهٔ نمایشی؛ جوهر کم‌رنگ و نوک تخت برای علامت‌گذاری متن.",
        1680000, 34,
    ),
    (
        "SMP-DF-CL-003", "art-coloring", "مداد طراحی گرافیتی ۶ درجه",
        "نمونهٔ نمایشی؛ مجموعه درجات HB تا 6B در جعبه مقوایی.",
        1180000, 20,
    ),
    (
        "SMP-DF-CL-004", "art-coloring", "آبرنگ دانش‌آموزی ۱۲ رنگ",
        "نمونهٔ نمایشی؛ قرص‌های آبرنگ همراه قلم‌مو و جعبه دردار.",
        2150000, 8,
    ),
    (
        "SMP-DF-CL-005", "art-coloring", "قلم‌مو آبرنگ گرد بسته ۴ عددی",
        "نمونهٔ نمایشی؛ چهار سایز کاربردی با دسته سبک و موی مصنوعی.",
        960000, 15,
    ),
    (
        "SMP-DF-CL-006", "art-coloring", "روان‌نویس ظریف ۰٫۴ میلی‌متر بسته ۵ عددی",
        "نمونهٔ نمایشی؛ خطوط یکنواخت در پنج رنگ برای یادداشت و طراحی.",
        1420000, 22,
    ),
    (
        "SMP-DF-CL-007", "art-coloring", "برچسب نشانه‌گذار رنگی ۵ بسته",
        "نمونهٔ نمایشی؛ نوارهای باریک نیمه‌شفاف برای جداکردن بخش‌های کتاب.",
        490000, 0,
    ),
    (
        "SMP-DF-DS-001", "desk-accessories", "نظم‌دهنده رومیزی فلز و چوب",
        "نمونهٔ نمایشی؛ محفظه چندبخشی با بدنه فلزی ذغالی و کف چوبی.",
        7950000, 5,
    ),
    (
        "SMP-DF-DS-002", "desk-accessories", "جامدادی رومیزی پارچه‌ای",
        "نمونهٔ نمایشی؛ محفظه برزنتی ایستاده با زیپ و آستر قابل شست‌وشو.",
        1890000, 19,
    ),
    (
        "SMP-DF-DS-003", "desk-accessories", "پایه نگهدارنده کتاب رومیزی",
        "نمونهٔ نمایشی؛ پایه فلزی تاشو با زاویه قابل تنظیم برای مطالعه.",
        2480000, 7,
    ),
    (
        "SMP-DF-DS-004", "desk-accessories", "گیره کاغذ رنگی بسته ۳۰ عددی",
        "نمونهٔ نمایشی؛ گیره فلزی کوچک در رنگ‌های متنوع برای بایگانی.",
        390000, 48,
    ),
    (
        "SMP-DF-DS-005", "desk-accessories", "منگنه رومیزی کوچک",
        "نمونهٔ نمایشی؛ بدنه فلزی با ظرفیت ۱۵ برگ و جایگاه سوزن استاندارد.",
        1260000, 10,
    ),
    (
        "SMP-DF-DS-006", "desk-accessories", "پایه چسب رومیزی",
        "نمونهٔ نمایشی؛ پایه سنگین با تیغه فلزی و مناسب رول چسب باریک.",
        980000, 12,
    ),
    (
        "SMP-DF-SC-001", "school-tools", "کلاسور حلقه‌ای A4 عطف ۵ سانتی‌متر",
        "نمونهٔ نمایشی؛ جلد مقوایی روکش‌دار با قفل فلزی چهارحلقه.",
        1580000, 18,
    ),
    (
        "SMP-DF-SC-002", "school-tools", "پوشه دکمه‌دار A4 بسته ۵ عددی",
        "نمونهٔ نمایشی؛ پوشه پلاستیکی نیمه‌شفاف برای نگهداری برگه‌ها.",
        850000, 27,
    ),
    (
        "SMP-DF-SC-003", "school-tools", "خط‌کش شفاف ۳۰ سانتی‌متر",
        "نمونهٔ نمایشی؛ خط‌کش پلاستیکی مدرج با لبه صاف و خوانا.",
        190000, 52,
    ),
    (
        "SMP-DF-SC-004", "school-tools", "قیچی تحریر تیغه استیل ۱۷ سانتی‌متر",
        "نمونهٔ نمایشی؛ دسته ارگونومیک و تیغه استیل برای کارهای روزمره.",
        690000, 16,
    ),
    (
        "SMP-DF-SC-005", "school-tools", "پاک‌کن سفید بدون لاتکس بسته ۲ عددی",
        "نمونهٔ نمایشی؛ پاک‌کنندگی تمیز برای مداد گرافیتی روی کاغذ.",
        220000, 39,
    ),
    (
        "SMP-DF-SC-006", "school-tools", "تراش مخزن‌دار دو سوراخه",
        "نمونهٔ نمایشی؛ تیغه فلزی و مخزن جمع‌آوری تراشه با درپوش.",
        430000, 25,
    ),
    (
        "SMP-DF-SC-007", "school-tools", "یادداشت چسب‌دار مربع ۷۶ میلی‌متر",
        "نمونهٔ نمایشی؛ بسته چندرنگ برای یادداشت کوتاه و علامت‌گذاری.",
        560000, 33,
    ),
)


class Command(BaseCommand):
    help = "Safely add the optional Daftarak demonstration catalog without changing existing records."

    def handle(self, *args, **options):
        created_categories = 0
        created_products = 0
        existing_products = 0

        with transaction.atomic():
            categories = {}
            for slug, name in CATEGORIES:
                category, created = Category.objects.get_or_create(
                    slug=slug,
                    defaults={"name": name, "active": True},
                )
                if not category.active:
                    raise CommandError(
                        f"Category '{slug}' already exists but is inactive; "
                        "no sample catalog records were changed."
                    )
                if category.name != name:
                    raise CommandError(
                        f"Category '{slug}' already has a different name; "
                        "no sample catalog records were changed."
                    )
                categories[slug] = category
                created_categories += int(created)

            for sku, category_slug, name, description, price_irr, on_hand in PRODUCTS:
                product, created = Product.objects.get_or_create(
                    sku=sku,
                    defaults={
                        "category": categories[category_slug],
                        "name": name,
                        "description": description,
                        "price_irr": price_irr,
                        "active": True,
                    },
                )
                if created:
                    StockItem.objects.create(product=product, on_hand=on_hand)
                    created_products += 1
                else:
                    existing_products += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Sample catalog complete: {created_categories} categories and "
                f"{created_products} products created; {existing_products} sample SKUs already existed."
            )
        )
