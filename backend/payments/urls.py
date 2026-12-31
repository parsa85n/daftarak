from django.urls import path

from payments import api

urlpatterns = [
    path("payments/<int:order_id>/start", api.start, name="payment-start"),
    path("payments/<int:payment_id>", api.detail, name="payment-detail"),
    path("payments/callback", api.callback, name="payment-callback"),
]
