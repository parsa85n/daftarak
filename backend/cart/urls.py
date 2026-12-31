from django.urls import path

from cart import api

urlpatterns = [
    path("cart", api.current_cart, name="cart"),
    path("cart/items", api.add, name="cart-add"),
    path("cart/items/<int:item_id>", api.item, name="cart-item"),
]
