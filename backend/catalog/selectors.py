from catalog.models import Product


def active_products():
    return Product.objects.filter(active=True, category__active=True).select_related("category", "stock").order_by("pk")


def active_product(product_id):
    return active_products().filter(pk=product_id).first()
