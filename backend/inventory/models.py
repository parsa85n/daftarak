from django.db import models
from django.utils import timezone

from common.models import TimeStampedModel


class StockItem(TimeStampedModel):
    product = models.OneToOneField("catalog.Product", on_delete=models.PROTECT, related_name="stock")
    on_hand = models.PositiveIntegerField(default=0)
    reserved = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["product_id"]

    def save(self, *args, **kwargs):
        max_value = 2**31 - 1
        if any(isinstance(v, bool) or not isinstance(v, int) or not 0 <= v <= max_value for v in (self.on_hand, self.reserved)):
            raise ValueError("موجودی باید عدد صحیح نامنفی در محدوده ستون باشد.")
        if self.reserved > self.on_hand:
            raise ValueError("موجودی رزروشده نمی‌تواند از موجودی کل بیشتر باشد.")
        self.updated_at = timezone.now()
        super().save(*args, **kwargs)
