from django.urls import path

from orders import api

urlpatterns = [
    path("orders", api.orders, name="orders"),
    path("orders/<int:order_id>", api.order_detail, name="order-detail"),
    path("orders/<int:order_id>/cancel", api.cancel, name="order-cancel"),
]
