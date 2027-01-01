from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from common.api import integer_value, json_object, paginated_response, path_id, query_value, validate_query_params
from common.errors import NotFoundError
from inventory import selectors, services
from inventory.services import require_staff


def stock_data(stock):
    return {
        "product_id": stock.product_id,
        "product_name": stock.product.name,
        "on_hand": stock.on_hand,
        "reserved": stock.reserved,
        "available": services.available_units(stock),
    }


@api_view(["GET"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def items(request):
    validate_query_params(request, {"page", "page_size", "product_id"})
    require_staff(request.user)
    queryset = selectors.stock_items()
    product_id = query_value(request, "product_id", default=None, maximum=2**63 - 1)
    if product_id is not None:
        queryset = queryset.filter(product_id=product_id)
    return paginated_response(
        request,
        queryset,
        lambda values, many: [stock_data(v) for v in values],
        extra_query_params={"product_id"},
    )


@api_view(["PUT"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def item(request, product_id):
    validate_query_params(request, set())
    product_id = path_id(product_id, "product_id")
    payload = json_object(request, required=("on_hand",))
    count = integer_value(payload, "on_hand", minimum=0, maximum=2**31 - 1)
    stock = services.set_stock(request.user, product_id, count)
    return Response(stock_data(stock))
