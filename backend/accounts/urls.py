from django.urls import path

from accounts import api

urlpatterns = [
    path("register", api.register, name="register"),
    path("login", api.login, name="login"),
    path("logout", api.logout, name="logout"),
    path("me", api.me, name="me"),
]
