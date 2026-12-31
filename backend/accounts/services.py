from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from rest_framework.authtoken.models import Token

from common.errors import DomainError


@transaction.atomic
def register(username, password, email=""):
    try:
        user = User.objects.create_user(username=username, password=password, email=email)
    except IntegrityError:
        raise DomainError(
            "نام کاربری قبلاً استفاده شده است.", code="validation_error",
            fields={"username": "این نام کاربری در دسترس نیست."},
        )
    return user, Token.objects.create(user=user)


def login(username, password):
    user = authenticate(username=username, password=password)
    if user is None:
        raise DomainError("نام کاربری یا گذرواژه نادرست است.", code="invalid_credentials", status_code=401)
    token, _ = Token.objects.get_or_create(user=user)
    return user, token


@transaction.atomic
def logout(user):
    Token.objects.filter(user=user).delete()


def update_profile(user, email):
    user.email = email
    user.save(update_fields=["email"])
    return user
