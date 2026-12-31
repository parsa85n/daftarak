from django.db import models
from django.utils import timezone

from common.models import TimeStampedModel


class Category(TimeStampedModel):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name", "pk"]

    def __str__(self):
        return self.name


class Product(TimeStampedModel):
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    name = models.CharField(max_length=200)
    sku = models.CharField(max_length=64, unique=True)
    description = models.TextField(blank=True)
    price_irr = models.BigIntegerField()
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name", "pk"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not isinstance(self.price_irr, int) or isinstance(self.price_irr, bool) or not 0 <= self.price_irr <= 2**63 - 1:
            raise ValueError("price_irr باید عدد صحیح نامنفی در بازه BIGINT باشد.")
        self.updated_at = timezone.now()
        super().save(*args, **kwargs)
