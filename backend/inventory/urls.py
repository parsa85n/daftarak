from django.urls import path

from inventory import api

urlpatterns = [
    path("items", api.items, name="inventory-items"),
    path("items/<int:product_id>", api.item, name="inventory-item"),
]
