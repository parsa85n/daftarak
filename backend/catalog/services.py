from django.utils import timezone

from common.errors import NotFoundError
from catalog.models import Product


def require_active_product(product_id):
    product = Product.objects.select_related("category").filter(
        pk=product_id, active=True, category__active=True
    ).first()
    if product is None:
        raise NotFoundError("کالا یافت نشد یا فعال نیست.")
    return product


def set_product_price(product, price_irr):
    product.price_irr = price_irr
    product.updated_at = timezone.now()
    product.save(update_fields=["price_irr", "updated_at"])
    return product
