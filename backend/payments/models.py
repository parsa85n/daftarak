from django.db import models
from django.utils import timezone

from common.models import TimeStampedModel


class Payment(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "در انتظار"
        SUCCEEDED = "succeeded", "موفق"
        FAILED = "failed", "ناموفق"
        RECONCILIATION_REQUIRED = "reconciliation_required", "نیازمند تطبیق مالی"

    order = models.ForeignKey("orders.Order", on_delete=models.PROTECT, related_name="payments")
    amount_irr = models.BigIntegerField()
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.PENDING)
    provider_reference = models.CharField(max_length=160, blank=True)
    checkout_url = models.URLField(max_length=1000, blank=True)

    class Meta:
        ordering = ["-created_at", "-pk"]

    def save(self, *args, **kwargs):
        if isinstance(self.amount_irr, bool) or not isinstance(self.amount_irr, int) or not 0 <= self.amount_irr <= 2**63 - 1:
            raise ValueError("amount_irr باید عدد صحیح نامنفی در بازه BIGINT باشد.")
        self.updated_at = timezone.now()
        super().save(*args, **kwargs)
