from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from common.api import json_object, string_value, validate_query_params
from common.errors import DomainError
from accounts import services


def user_data(user):
    return {
        "id": user.pk,
        "username": user.username,
        "email": user.email,
        "is_staff": user.is_staff,
        "is_superuser": user.is_superuser,
    }


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    validate_query_params(request, set())
    payload = json_object(request, required=("username", "password"), optional=("email",))
    username = string_value(payload, "username", max_length=150)
    password = string_value(payload, "password", max_length=128)
    email = string_value(payload, "email", required=False, max_length=254, allow_empty=True) or ""
    if email:
        try:
            validate_email(email)
        except DjangoValidationError:
            raise DomainError("یک یا چند فیلد نامعتبر است.", code="validation_error", fields={"email": "نشانی ایمیل معتبر نیست."})
    try:
        validate_password(password)
    except DjangoValidationError as exc:
        raise DomainError("گذرواژه شرایط لازم را ندارد.", code="validation_error", fields={"password": list(exc.messages)})
    user, token = services.register(username, password, email)
    return Response({"user": user_data(user), "token": token.key}, status=201)


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    validate_query_params(request, set())
    payload = json_object(request, required=("username", "password"))
    user, token = services.login(
        string_value(payload, "username", max_length=150),
        string_value(payload, "password", max_length=128),
    )
    return Response({"user": user_data(user), "token": token.key})


@api_view(["POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def logout(request):
    validate_query_params(request, set())
    if request.body:
        raise DomainError("برای خروج بدنه ارسال نکنید.", code="validation_error")
    services.logout(request.user)
    return Response(status=204)


@api_view(["GET", "PATCH"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def me(request):
    validate_query_params(request, set())
    if request.method == "PATCH":
        payload = json_object(request, required=("email",))
        email = string_value(payload, "email", max_length=254, allow_empty=True)
        if email:
            try:
                validate_email(email)
            except DjangoValidationError:
                raise DomainError("یک یا چند فیلد نامعتبر است.", code="validation_error", fields={"email": "نشانی ایمیل معتبر نیست."})
        request.user = services.update_profile(request.user, email)
    return Response({"user": user_data(request.user)})
