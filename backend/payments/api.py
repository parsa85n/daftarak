from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from common.api import integer_value, json_object, path_id, string_value, validate_query_params
from common.errors import DomainError, NotFoundError
from payments import services
from payments.models import Payment
from payments.presenters import payment_data


@api_view(["POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def start(request, order_id):
    validate_query_params(request, set())
    order_id = path_id(order_id, "order_id")
    if request.body:
        raise DomainError("برای شروع پرداخت بدنه ارسال نکنید.", code="validation_error")
    payment, created = services.start_payment(request.user, order_id)
    return Response(payment_data(payment), status=201 if created else 200)


@api_view(["GET"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def detail(request, payment_id):
    validate_query_params(request, set())
    payment_id = path_id(payment_id, "payment_id")
    payment = Payment.objects.select_related("order").filter(pk=payment_id).first()
    if payment is None:
        raise NotFoundError("پرداخت یافت نشد.")
    services.assert_payment_owner(request.user, payment)
    return Response(payment_data(payment))


@api_view(["POST"])
@permission_classes([AllowAny])
def callback(request):
    validate_query_params(request, set())
    payload = json_object(request, required=("payment_id", "reference"))
    payment_id = integer_value(payload, "payment_id", minimum=1)
    reference = string_value(payload, "reference", max_length=160)
    payment, reconciliation_required = services.process_callback(payment_id, reference)
    if reconciliation_required:
        return Response(
            {
                "error": {
                    "code": "payment_reconciliation_required",
                    "message": "پرداخت پس از پایان سفارش تأیید شد و نیازمند تطبیق دستی است.",
                    "fields": {},
                }
            },
            status=409,
        )
    return Response(payment_data(payment))
