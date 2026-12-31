import os

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.local")
import django

django.setup()

from django.db import transaction

from catalog.models import Category, Product
from inventory.models import StockItem


@transaction.atomic
def seed():
    category, _ = Category.objects.get_or_create(
        slug="stationery",
        defaults={"name": "لوازم‌التحریر", "active": True},
    )
    examples = [
        ("notebook-a5", "دفتر A5", "دفتر ۸۰ برگ", 450000, 30),
        ("pen-blue", "خودکار آبی", "خودکار نوشتاری آبی", 85000, 100),
        ("pencil-hb", "مداد HB", "مداد مشکی HB", 60000, 80),
    ]
    for sku, name, description, price_irr, on_hand in examples:
        product, _ = Product.objects.get_or_create(
            sku=sku,
            defaults={
                "category": category,
                "name": name,
                "description": description,
                "price_irr": price_irr,
                "active": True,
            },
        )
        StockItem.objects.get_or_create(product=product, defaults={"on_hand": on_hand})


if __name__ == "__main__":
    seed()
