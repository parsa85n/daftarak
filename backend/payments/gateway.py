import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings

from common.errors import DomainError


def _post(url, payload):
    if not url or not url.startswith("https://"):
        raise DomainError("درگاه پرداخت پیکربندی نشده است.", code="payment_gateway_unavailable", status_code=503)
    body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if settings.PAYMENT_GATEWAY_TOKEN:
        headers["Authorization"] = f"Bearer {settings.PAYMENT_GATEWAY_TOKEN}"
    req = Request(url, data=body, headers=headers, method="POST")
    try:
        with urlopen(req, timeout=10) as response:
            result = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, OSError, UnicodeDecodeError, json.JSONDecodeError):
        raise DomainError("ارتباط امن با درگاه پرداخت ناموفق بود.", code="payment_gateway_unavailable", status_code=502)
    if not isinstance(result, dict):
        raise DomainError("پاسخ درگاه پرداخت نامعتبر است.", code="payment_gateway_invalid", status_code=502)
    return result


def create_checkout(payment):
    if not settings.PAYMENT_CALLBACK_URL:
        raise DomainError("نشانی callback درگاه پیکربندی نشده است.", code="payment_gateway_unavailable", status_code=503)
    result = _post(settings.PAYMENT_GATEWAY_CREATE_URL, {
        "payment_id": payment.pk,
        "amount_irr": payment.amount_irr,
        "callback_url": settings.PAYMENT_CALLBACK_URL,
    })
    reference = result.get("reference")
    checkout_url = result.get("checkout_url")
    if (
        not isinstance(reference, str) or not reference or len(reference) > 160
        or not isinstance(checkout_url, str) or not checkout_url.startswith("https://")
    ):
        raise DomainError("پاسخ ایجاد پرداخت درگاه نامعتبر است.", code="payment_gateway_invalid", status_code=502)
    return reference, checkout_url


def verify_payment(reference):
    return _post(settings.PAYMENT_GATEWAY_VERIFY_URL, {"reference": reference})
