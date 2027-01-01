import json

from django.core.paginator import EmptyPage, PageNotAnInteger, Paginator
from rest_framework.exceptions import ParseError
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler

from common.errors import DomainError

def api_exception_handler(exc, context):
    response = drf_exception_handler(exc, context)
    if response is None:
        return None
    code = getattr(exc, "error_code", getattr(exc, "default_code", "request_error"))
    detail = getattr(exc, "detail", "درخواست نامعتبر است.")
    fields = getattr(exc, "fields", {})
    if isinstance(detail, dict):
        fields = detail
        message = "یک یا چند فیلد نامعتبر است."
    elif isinstance(detail, list):
        message = "درخواست نامعتبر است."
    else:
        message = str(detail)
    response.data = {
        "error": {
            "code": str(code),
            "message": message,
            "fields": fields,
        }
    }
    return response


def json_object(request, required=(), optional=()):
    if not request.content_type or request.content_type.split(";")[0] != "application/json":
        raise ParseError("Content-Type باید application/json باشد.")
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise ParseError("JSON معتبر نیست.")
    if not isinstance(payload, dict):
        raise ParseError("بدنه درخواست باید یک شیء JSON باشد.")
    fields = {}
    for key in required:
        if key not in payload:
            fields[key] = "این فیلد الزامی است."
    allowed = set(required) | set(optional)
    for key in payload.keys() - allowed:
        fields[key] = "این فیلد پشتیبانی نمی‌شود."
    if fields:
        raise DomainError("یک یا چند فیلد نامعتبر است.", code="validation_error", fields=fields)
    return payload


def string_value(payload, name, *, required=True, max_length=255, allow_empty=False):
    if name not in payload:
        if required:
            raise DomainError(
                "یک یا چند فیلد نامعتبر است.", code="validation_error",
                fields={name: "این فیلد الزامی است."},
            )
        return None
    value = payload[name]
    if not isinstance(value, str):
        raise DomainError(
            "یک یا چند فیلد نامعتبر است.", code="validation_error",
            fields={name: "باید رشته باشد."},
        )
    value = value.strip()
    if (not value and not allow_empty) or len(value) > max_length:
        message = "این فیلد نمی‌تواند خالی باشد." if not value else f"حداکثر {max_length} نویسه مجاز است."
        raise DomainError("یک یا چند فیلد نامعتبر است.", code="validation_error", fields={name: message})
    return value


def integer_value(payload, name, *, minimum=0, maximum=2**63 - 1):
    value = payload.get(name)
    if isinstance(value, bool) or not isinstance(value, int):
        raise DomainError(
            "یک یا چند فیلد نامعتبر است.", code="validation_error",
            fields={name: "باید عدد صحیح باشد."},
        )
    if value < minimum or value > maximum:
        raise DomainError(
            "یک یا چند فیلد نامعتبر است.", code="validation_error",
            fields={name: f"باید بین {minimum} و {maximum} باشد."},
        )
    return value


def path_id(value, name="id"):
    if isinstance(value, bool) or not isinstance(value, int) or not 1 <= value <= 2**63 - 1:
        raise DomainError(
            "شناسه نامعتبر است.",
            code="validation_error",
            fields={name: "باید عدد صحیح مثبت در محدوده مجاز باشد."},
        )
    return value


def query_value(request, name, *, default=None, minimum=1, maximum=100000):
    raw = request.query_params.get(name)
    if raw is None:
        return default
    if not raw.isascii() or not raw.isdecimal():
        raise DomainError(
            "پارامتر نامعتبر است.", code="validation_error",
            fields={name: "باید عدد صحیح مثبت باشد."},
        )
    value = int(raw)
    if not minimum <= value <= maximum:
        raise DomainError(
            "پارامتر نامعتبر است.", code="validation_error",
            fields={name: f"باید بین {minimum} و {maximum} باشد."},
        )
    return value


def validate_query_params(request, allowed):
    invalid = sorted(set(request.query_params.keys()) - set(allowed))
    if invalid:
        raise DomainError(
            "پارامتر نامعتبر است.",
            code="validation_error",
            fields={name: "این پارامتر پشتیبانی نمی‌شود." for name in invalid},
        )


def paginated_response(request, queryset, serializer, *, page_size=20, extra_query_params=()):
    validate_query_params(request, {"page", "page_size", *extra_query_params})
    page_number = query_value(request, "page", default=1)
    page_size = query_value(request, "page_size", default=page_size, maximum=100)
    paginator = Paginator(queryset, page_size)
    try:
        page = paginator.page(page_number)
    except (EmptyPage, PageNotAnInteger):
        page = paginator.page(paginator.num_pages or 1)
    return Response({
        "count": paginator.count,
        "page": page.number,
        "page_size": page_size,
        "results": serializer(page.object_list, many=True),
    })
