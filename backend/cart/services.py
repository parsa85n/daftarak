from django.db import IntegrityError, transaction
from django.utils import timezone

from catalog.services import require_active_product
from common.errors import DomainError, NotFoundError
from cart.models import Cart, CartItem
from cart.selectors import cart_for_user
from inventory.models import StockItem


def cart_summary(user):
    cart = cart_for_user(user)
    if cart is None:
        return {"items": [], "total_irr": 0}
    items = list(cart.items.all())
    total = 0
    result = []
    for item in items:
        line_total = item.product.price_irr * item.quantity
        if line_total > 2**63 - 1 or total > 2**63 - 1 - line_total:
            raise DomainError("مجموع سبد از محدوده مبلغ مجاز بیشتر است.", code="amount_overflow")
        total += line_total
        result.append({
            "id": item.pk,
            "product_id": item.product_id,
            "name": item.product.name,
            "quantity": item.quantity,
            "unit_price_irr": item.product.price_irr,
            "line_total_irr": line_total,
        })
    return {"items": result, "total_irr": total}


@transaction.atomic
def add_item(user, product_id, quantity):
    product = require_active_product(product_id)
    cart, _ = Cart.objects.get_or_create(owner=user)
    cart = Cart.objects.select_for_update().get(pk=cart.pk)
    stock = StockItem.objects.select_for_update().filter(product_id=product.pk).first()
    if stock is None:
        raise DomainError("برای کالا موجودی ثبت نشده است.", code="insufficient_stock")
    item = CartItem.objects.select_for_update().filter(cart=cart, product=product).first()
    total_quantity = quantity + (item.quantity if item else 0)
    if total_quantity > 2**31 - 1:
        raise DomainError("تعداد از محدوده مجاز بیشتر است.", code="validation_error", fields={"quantity": "بیش از حد مجاز است."})
    if total_quantity > stock.on_hand - stock.reserved:
        raise DomainError("موجودی کافی نیست.", code="insufficient_stock", fields={"quantity": "بیش از موجودی قابل فروش است."})
    line_total = product.price_irr * total_quantity
    if line_total > 2**63 - 1:
        raise DomainError("مبلغ ردیف سبد از محدوده BIGINT بیشتر است.", code="amount_overflow", fields={"quantity": "مبلغ بیش از سقف مجاز است."})
    if item is None:
        try:
            return CartItem.objects.create(cart=cart, product=product, quantity=quantity)
        except IntegrityError:
            raise DomainError("سبد هم‌زمان تغییر کرده است؛ دوباره تلاش کنید.", code="conflict", status_code=409)
    item.quantity = total_quantity
    item.updated_at = timezone.now()
    item.save(update_fields=["quantity", "updated_at"])
    return item


@transaction.atomic
def change_item_quantity(user, item_id, quantity):
    item = CartItem.objects.select_for_update().select_related("cart", "product").filter(pk=item_id).first()
    if item is None:
        raise NotFoundError("ردیف سبد یافت نشد.")
    if item.cart.owner_id != user.pk:
        raise NotFoundError("ردیف سبد یافت نشد.")
    stock = StockItem.objects.select_for_update().filter(product_id=item.product_id).first()
    if stock is None or quantity > stock.on_hand - stock.reserved:
        raise DomainError("موجودی کافی نیست.", code="insufficient_stock", fields={"quantity": "بیش از موجودی قابل فروش است."})
    if item.product.price_irr * quantity > 2**63 - 1:
        raise DomainError("مبلغ ردیف سبد از محدوده BIGINT بیشتر است.", code="amount_overflow", fields={"quantity": "مبلغ بیش از سقف مجاز است."})
    CartItem.objects.filter(pk=item.pk).update(quantity=quantity, updated_at=timezone.now())
    item.quantity = quantity
    return item


@transaction.atomic
def remove_item(user, item_id):
    item = CartItem.objects.select_for_update().select_related("cart").filter(pk=item_id, cart__owner=user).first()
    if item is None:
        raise NotFoundError("ردیف سبد یافت نشد.")
    item.delete()
