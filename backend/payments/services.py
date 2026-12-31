from django.db import transaction
from django.utils import timezone

from common.errors import DomainError, NotFoundError, PermissionDeniedError
from inventory.models import StockItem
from orders.models import Order, Reservation
from payments import gateway
from payments.models import Payment


@transaction.atomic
def start_payment(user, order_id):
    order = Order.objects.select_for_update().filter(pk=order_id).first()
    if order is None or order.owner_id != user.pk:
        raise NotFoundError("سفارش یافت نشد.")
    if order.status != Order.Status.PENDING_PAYMENT or order.expires_at <= timezone.now():
        raise DomainError("این سفارش دیگر قابل پرداخت نیست.", code="invalid_status_transition")
    payment = Payment.objects.select_for_update().filter(
        order=order, status=Payment.Status.PENDING
    ).order_by("pk").first()
    if payment and payment.checkout_url:
        return payment, False
    if payment is None:
        payment = Payment.objects.create(order=order, amount_irr=order.total_irr)
    reference, checkout_url = gateway.create_checkout(payment)
    payment.provider_reference = reference
    payment.checkout_url = checkout_url
    payment.updated_at = timezone.now()
    payment.save(update_fields=["provider_reference", "checkout_url", "updated_at"])
    return payment, True


@transaction.atomic
def process_callback(payment_id, reference):
    payment = Payment.objects.filter(pk=payment_id).first()
    if payment is None:
        raise NotFoundError("پرداخت یافت نشد.")
    order = Order.objects.select_for_update().filter(pk=payment.order_id).first()
    payment = Payment.objects.select_for_update().get(pk=payment_id)
    if not reference or reference != payment.provider_reference:
        raise DomainError("شناسه پرداخت معتبر نیست.", code="invalid_payment_reference", status_code=400)
    verification = gateway.verify_payment(reference)
    verified = verification.get("verified") is True
    paid = verification.get("status") == "paid"
    amount = verification.get("amount_irr")
    if isinstance(amount, bool) or not isinstance(amount, int) or amount != payment.amount_irr:
        raise DomainError("مبلغ تأییدشده با مبلغ سفارش یکسان نیست.", code="payment_amount_mismatch", status_code=400)
    if not verified:
        raise DomainError("درگاه پرداخت را تأیید نکرد.", code="payment_not_verified", status_code=400)
    if payment.amount_irr != order.total_irr:
        raise DomainError("مبلغ پرداخت با مبلغ ثبت‌شده سفارش هم‌خوانی ندارد.", code="payment_amount_mismatch", status_code=409)
    now = timezone.now()
    if payment.status == Payment.Status.SUCCEEDED and order.status == Order.Status.PAID:
        return payment, False
    if payment.status == Payment.Status.RECONCILIATION_REQUIRED:
        return payment, True
    if not paid:
        if payment.status != Payment.Status.FAILED:
            payment.status = Payment.Status.FAILED
            payment.updated_at = now
            payment.save(update_fields=["status", "updated_at"])
        return payment, False
    if order.status != Order.Status.PENDING_PAYMENT or order.expires_at <= now:
        if order.status == Order.Status.PENDING_PAYMENT:
            reservations = list(
                Reservation.objects.select_for_update().filter(
                    order=order, status=Reservation.Status.ACTIVE
                ).order_by("product_id")
            )
            stocks = list(
                StockItem.objects.select_for_update().filter(
                    product_id__in=[reservation.product_id for reservation in reservations]
                ).order_by("product_id")
            )
            stock_by_product = {stock.product_id: stock for stock in stocks}
            for reservation in reservations:
                stock = stock_by_product.get(reservation.product_id)
                if stock is None or stock.reserved < reservation.quantity:
                    raise DomainError("رزرو موجودی ناسازگار است.", code="reservation_inconsistent", status_code=409)
                stock.reserved -= reservation.quantity
                stock.updated_at = now
                stock.save(update_fields=["reserved", "updated_at"])
                reservation.status = Reservation.Status.RELEASED
                reservation.updated_at = now
                reservation.save(update_fields=["status", "updated_at"])
            order.status = Order.Status.EXPIRED
            order.updated_at = now
            order.save(update_fields=["status", "updated_at"])
        payment.status = Payment.Status.RECONCILIATION_REQUIRED
        payment.updated_at = now
        payment.save(update_fields=["status", "updated_at"])
        return payment, True
    reservations = list(
        Reservation.objects.select_for_update().filter(
            order=order, status=Reservation.Status.ACTIVE
        ).order_by("product_id")
    )
    stocks = list(
        StockItem.objects.select_for_update().filter(
            product_id__in=[reservation.product_id for reservation in reservations]
        ).order_by("product_id")
    )
    stock_by_product = {stock.product_id: stock for stock in stocks}
    for reservation in reservations:
        stock = stock_by_product.get(reservation.product_id)
        if stock is None or stock.reserved < reservation.quantity or stock.on_hand < reservation.quantity:
            raise DomainError("موجودی رزروشده ناسازگار است.", code="reservation_inconsistent", status_code=409)
    for reservation in reservations:
        stock = stock_by_product[reservation.product_id]
        stock.on_hand -= reservation.quantity
        stock.reserved -= reservation.quantity
        stock.updated_at = now
        stock.save(update_fields=["on_hand", "reserved", "updated_at"])
        reservation.status = Reservation.Status.CONSUMED
        reservation.updated_at = now
        reservation.save(update_fields=["status", "updated_at"])
    payment.status = Payment.Status.SUCCEEDED
    payment.updated_at = now
    payment.save(update_fields=["status", "updated_at"])
    order.status = Order.Status.PAID
    order.updated_at = now
    order.save(update_fields=["status", "updated_at"])
    return payment, False


def assert_payment_owner(user, payment):
    if not user.is_authenticated or payment.order.owner_id != user.pk:
        raise PermissionDeniedError("دسترسی به پرداخت مجاز نیست.")
