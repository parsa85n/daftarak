import argparse
import os
import time

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.prod")
import django

django.setup()

from django.db import transaction
from django.utils import timezone

from inventory.models import StockItem
from orders.models import Order, Reservation
from payments.models import Payment


def release_expired_reservations():
    now = timezone.now()
    expired_ids = list(
        Order.objects.filter(
            status=Order.Status.PENDING_PAYMENT,
            expires_at__lte=now,
        ).order_by("pk").values_list("pk", flat=True)[:500]
    )
    processed = 0
    for order_id in expired_ids:
        with transaction.atomic():
            order = Order.objects.select_for_update().filter(pk=order_id).first()
            if (
                order is None
                or order.status != Order.Status.PENDING_PAYMENT
                or order.expires_at > timezone.now()
            ):
                continue
            reservations = list(
                Reservation.objects.select_for_update().filter(
                    order=order, status=Reservation.Status.ACTIVE
                ).order_by("product_id")
            )
            stocks = list(
                StockItem.objects.select_for_update().filter(
                    product_id__in=[r.product_id for r in reservations]
                ).order_by("product_id")
            )
            stock_by_product = {stock.product_id: stock for stock in stocks}
            current = timezone.now()
            for reservation in reservations:
                stock = stock_by_product.get(reservation.product_id)
                if stock is None or stock.reserved < reservation.quantity:
                    raise RuntimeError(f"Reservation invariant violated for order {order.pk}.")
                stock.reserved -= reservation.quantity
                stock.updated_at = current
                stock.save(update_fields=["reserved", "updated_at"])
                reservation.status = Reservation.Status.RELEASED
                reservation.updated_at = current
                reservation.save(update_fields=["status", "updated_at"])
            Payment.objects.filter(order=order, status=Payment.Status.PENDING).update(
                status=Payment.Status.FAILED,
                updated_at=current,
            )
            order.status = Order.Status.EXPIRED
            order.updated_at = current
            order.save(update_fields=["status", "updated_at"])
            processed += 1
    return processed


def main():
    parser = argparse.ArgumentParser(description="آزادسازی امن رزروهای منقضی‌شده")
    parser.add_argument("--once", action="store_true", help="فقط یک دور اجرا کن")
    args = parser.parse_args()
    while True:
        release_expired_reservations()
        if args.once:
            return
        time.sleep(60)


if __name__ == "__main__":
    main()
