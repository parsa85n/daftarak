from django.urls import path

from reports import api

urlpatterns = [
    path("reports/sales", api.sales, name="sales-report"),
]
