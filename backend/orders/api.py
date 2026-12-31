from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from common.api import paginated_response, path_id, validate_query_params
from common.errors import DomainError
from orders import selectors, services
from orders.models import Order


def order_data(order):
    return {
        "id": order.pk,
        "status": order.status,
        "total_irr": order.total_irr,
        "expires_at": order.expires_at.isoformat(),
        "created_at": order.created_at.isoformat(),
        "items": [{
            "product_id": item.product_id,
            "name": item.product_name,
            "quantity": item.quantity,
            "unit_price_irr": item.unit_price_irr,
            "line_total_irr": item.line_total_irr,
        } for item in order.items.all()],
    }


@api_view(["GET", "POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def orders(request):
    if request.method == "POST":
        validate_query_params(request, set())
    if request.method == "POST":
        if request.body:
            raise DomainError("برای ثبت سفارش بدنه ارسال نکنید.", code="validation_error")
        order = services.create_order(request.user)
        return Response(order_data(order), status=201)
    return paginated_response(request, selectors.orders_for_user(request.user), lambda values, many: [order_data(v) for v in values])


@api_view(["GET"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def order_detail(request, order_id):
    validate_query_params(request, set())
    order_id = path_id(order_id, "order_id")
    return Response(order_data(services.get_order(request.user, order_id)))


@api_view(["POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cancel(request, order_id):
    validate_query_params(request, set())
    order_id = path_id(order_id, "order_id")
    if request.body:
        raise DomainError("برای لغو سفارش بدنه ارسال نکنید.", code="validation_error")
    return Response(order_data(services.cancel_order(request.user, order_id)))
