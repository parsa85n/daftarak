from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from common.api import integer_value, json_object, path_id, validate_query_params
from cart import services


@api_view(["GET"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def current_cart(request):
    validate_query_params(request, set())
    return Response(services.cart_summary(request.user))


@api_view(["POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def add(request):
    validate_query_params(request, set())
    payload = json_object(request, required=("product_id", "quantity"))
    product_id = integer_value(payload, "product_id", minimum=1)
    quantity = integer_value(payload, "quantity", minimum=1, maximum=2**31 - 1)
    services.add_item(request.user, product_id, quantity)
    return Response(services.cart_summary(request.user), status=201)


@api_view(["PATCH", "DELETE"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def item(request, item_id):
    validate_query_params(request, set())
    item_id = path_id(item_id, "item_id")
    if request.method == "DELETE":
        if request.body:
            raise DomainError("بدنه برای DELETE پشتیبانی نمی‌شود.", code="validation_error")
        services.remove_item(request.user, item_id)
        return Response(status=204)
    payload = json_object(request, required=("quantity",))
    quantity = integer_value(payload, "quantity", minimum=1, maximum=2**31 - 1)
    services.change_item_quantity(request.user, item_id, quantity)
    return Response(services.cart_summary(request.user))
