from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from common.api import validate_query_params
from reports import selectors


@api_view(["GET"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def sales(request):
    validate_query_params(request, set())
    return Response(selectors.sales_summary(request.user))
