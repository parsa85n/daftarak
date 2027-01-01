from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from common.api import paginated_response, path_id, query_value, validate_query_params
from common.errors import NotFoundError
from catalog import selectors


def product_data(product):
    stock = getattr(product, "stock", None)
    return {
        "id": product.pk,
        "name": product.name,
        "sku": product.sku,
        "description": product.description,
        "price_irr": product.price_irr,
        "category": {"id": product.category_id, "name": product.category.name},
        "in_stock": stock is not None and stock.on_hand > stock.reserved,
    }


@api_view(["GET"])
@permission_classes([AllowAny])
def products(request):
    validate_query_params(request, {"page", "page_size", "category_id"})
    queryset = selectors.active_products()
    category_id = query_value(request, "category_id", default=None, maximum=2**63 - 1)
    if category_id is not None:
        queryset = queryset.filter(category_id=category_id)
    return paginated_response(
        request,
        queryset,
        lambda items, many: [product_data(item) for item in items],
        extra_query_params={"category_id"},
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def product_detail(request, product_id):
    validate_query_params(request, set())
    product_id = path_id(product_id, "product_id")
    product = selectors.active_product(product_id)
    if product is None:
        raise NotFoundError("کالا یافت نشد.")
    return Response(product_data(product))
