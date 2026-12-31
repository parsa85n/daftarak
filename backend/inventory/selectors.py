from inventory.models import StockItem


def stock_items():
    return StockItem.objects.select_related("product").order_by("product_id")


def stock_for_product(product_id):
    return StockItem.objects.filter(product_id=product_id).first()
