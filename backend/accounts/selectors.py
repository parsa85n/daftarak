from django.contrib.auth.models import User


def user_by_id(user_id):
    return User.objects.filter(pk=user_id, is_active=True).first()
