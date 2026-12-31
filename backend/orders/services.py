from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from cart.models import Cart, CartItem
from common.errors import DomainError, NotFoundError
from inventory.models import StockItem
from orders.models import Order, OrderItem, Reservation


MAX_MONEY = 2**63 - 1
MAX_COUNT = 2**31 - 1


def _owned_order(user, order_id, *, lock=False):
    queryset = Order.objects
    if lock:
        queryset = queryset.select_for_update()
    order = queryset.filter(pk=order_id).first()
    if order is None or order.owner_id != user.pk:
        raise NotFoundError("سفارش یافت نشد.")
    return order


@transaction.atomic
def create_order(user):
    cart = Cart.objects.filter(owner=user).first()
    if cart is None:
        raise DomainError("سبد خرید خالی است.", code="empty_cart")
    cart = Cart.objects.select_for_update().get(pk=cart.pk)
    items = list(CartItem.objects.select_for_update().filter(cart=cart).select_related("product").order_by("product_id"))
    if not items:
        raise DomainError("سبد خرید خالی است.", code="empty_cart")
    product_ids = [item.product_id for item in items]
    stocks = list(
        StockItem.objects.select_for_update().filter(product_id__in=product_ids).order_by("product_id")
    )
    stock_by_product = {stock.product_id: stock for stock in stocks}
    total = 0
    for item in items:
        product = item.product
        if not product.active or not product.category.active:
            raise DomainError("یکی از کالاها دیگر فعال نیست.", code="inactive_product", fields={"product_id": "کالا فعال نیست."})
        if item.quantity < 1 or item.quantity > MAX_COUNT:
            raise DomainError("تعداد کالا نامعتبر است.", code="validation_error", fields={"quantity": "تعداد خارج از محدوده است."})
        stock = stock_by_product.get(item.product_id)
        if stock is None or item.quantity > stock.on_hand - stock.reserved:
            raise DomainError("موجودی کافی نیست.", code="insufficient_stock", fields={"product_id": f"موجودی کالای {product.name} کافی نیست."})
        line_total = product.price_irr * item.quantity
        if line_total > MAX_MONEY or total > MAX_MONEY - line_total:
            raise DomainError("مبلغ سفارش از محدوده BIGINT بیشتر است.", code="amount_overflow", fields={"total_irr": "مبلغ بیش از سقف مجاز است."})
        total += line_total
    now = timezone.now()
    order = Order.objects.create(
        owner=user,
        total_irr=total,
        expires_at=now + timedelta(minutes=settings.RESERVATION_MINUTES),
    )
    for item in items:
        stock = stock_by_product[item.product_id]
        line_total = item.product.price_irr * item.quantity
        OrderItem.objects.create(
            order=order,
            product=item.product,
            product_name=item.product.name,
            quantity=item.quantity,
            unit_price_irr=item.product.price_irr,
            line_total_irr=line_total,
        )
        Reservation.objects.create(order=order, product=item.product, quantity=item.quantity)
        stock.reserved += item.quantity
        stock.updated_at = now
        stock.save(update_fields=["reserved", "updated_at"])
    CartItem.objects.filter(cart=cart).delete()
    cart.updated_at = now
    cart.save(update_fields=["updated_at"])
    return order


def get_order(user, order_id):
    order = _owned_order(user, order_id)
    return Order.objects.prefetch_related("items").get(pk=order.pk)


@transaction.atomic
def cancel_order(user, order_id):
    order = _owned_order(user, order_id, lock=True)
    if order.status != Order.Status.PENDING_PAYMENT:
        raise DomainError("فقط سفارش در انتظار پرداخت قابل لغو است.", code="invalid_status_transition")
    reservations = list(
        Reservation.objects.select_for_update().filter(order=order, status=Reservation.Status.ACTIVE).order_by("product_id")
    )
    stocks = list(
        StockItem.objects.select_for_update().filter(product_id__in=[r.product_id for r in reservations]).order_by("product_id")
    )
    stock_by_product = {stock.product_id: stock for stock in stocks}
    now = timezone.now()
    for reservation in reservations:
        stock = stock_by_product.get(reservation.product_id)
        if stock is None or stock.reserved < reservation.quantity:
            raise DomainError("رزرو موجودی با داده ناسازگار روبه‌رو شد.", code="reservation_inconsistent", status_code=409)
        stock.reserved -= reservation.quantity
        stock.updated_at = now
        stock.save(update_fields=["reserved", "updated_at"])
        reservation.status = Reservation.Status.RELEASED
        reservation.updated_at = now
        reservation.save(update_fields=["status", "updated_at"])
    order.status = Order.Status.CANCELLED
    order.updated_at = now
    order.save(update_fields=["status", "updated_at"])
    return order
