from .base import *

if not SECRET_KEY:
    raise ImproperlyConfigured("متغیر SECRET_KEY در محیط production الزامی است.")
if os.environ.get("DEBUG", "False").lower() == "true":
    raise ImproperlyConfigured("DEBUG در production باید False باشد.")
DEBUG = False
ALLOWED_HOSTS = [host.strip() for host in os.environ.get("ALLOWED_HOSTS", "").split(",") if host.strip()]
if not ALLOWED_HOSTS:
    raise ImproperlyConfigured("متغیر ALLOWED_HOSTS در محیط production الزامی است.")
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_CONTENT_TYPE_NOSNIFF = True
