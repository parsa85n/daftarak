from orders.models import Order


def orders_for_user(user):
    return Order.objects.filter(owner=user).prefetch_related("items").order_by("-created_at", "-pk")


def order_by_id(order_id):
    return Order.objects.filter(pk=order_id).prefetch_related("items").first()
