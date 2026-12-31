from django.db.models import Sum

from common.errors import DomainError, PermissionDeniedError
from orders.models import Order, OrderItem
from payments.models import Payment


def sales_summary(user):
    if not user.is_staff:
        raise PermissionDeniedError("گزارش فروش فقط برای مدیر فروشگاه مجاز است.")
    paid = Order.objects.filter(status=Order.Status.PAID)
    revenue = paid.aggregate(total=Sum("total_irr"))["total"] or 0
    if revenue > 2**63 - 1:
        raise DomainError("مجموع فروش از محدوده BIGINT بیشتر است.", code="amount_overflow")
    return {
        "paid_order_count": paid.count(),
        "revenue_irr": revenue,
        "reconciliation_required_count": Payment.objects.filter(
            status=Payment.Status.RECONCILIATION_REQUIRED
        ).count(),
        "sold_units": OrderItem.objects.filter(order__status=Order.Status.PAID).aggregate(total=Sum("quantity"))["total"] or 0,
        "top_products": list(
            OrderItem.objects.filter(order__status=Order.Status.PAID)
            .values("product_id", "product_name")
            .annotate(quantity=Sum("quantity"), revenue_irr=Sum("line_total_irr"))
            .order_by("-quantity", "product_id")[:10]
        ),
    }
