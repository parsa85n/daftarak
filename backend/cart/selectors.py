from cart.models import Cart


def cart_for_user(user):
    return Cart.objects.filter(owner=user).prefetch_related("items__product").first()
