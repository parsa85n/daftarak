from django.urls import path

from catalog import api

urlpatterns = [
    path("products", api.products, name="products"),
    path("products/<int:product_id>", api.product_detail, name="product-detail"),
]
