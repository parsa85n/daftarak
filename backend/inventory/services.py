from django.db import IntegrityError, transaction
from django.utils import timezone

from catalog.models import Product
from common.errors import DomainError, NotFoundError, PermissionDeniedError
from inventory.models import StockItem


def require_staff(user):
    if not user.is_authenticated or not user.is_staff:
        raise PermissionDeniedError("این عملیات فقط برای مدیر فروشگاه مجاز است.")


@transaction.atomic
def set_stock(user, product_id, on_hand):
    require_staff(user)
    product = Product.objects.select_for_update().filter(pk=product_id).first()
    if product is None:
        raise NotFoundError("کالا یافت نشد.")
    stock, _ = StockItem.objects.get_or_create(product=product)
    stock = StockItem.objects.select_for_update().get(pk=stock.pk)
    if on_hand < stock.reserved:
        raise DomainError(
            "موجودی نمی‌تواند کمتر از مقدار رزروشده باشد.",
            code="insufficient_stock",
            fields={"on_hand": "کمتر از موجودی رزروشده است."},
        )
    stock.on_hand = on_hand
    stock.updated_at = timezone.now()
    stock.save(update_fields=["on_hand", "updated_at"])
    return stock


def available_units(stock):
    return stock.on_hand - stock.reserved
