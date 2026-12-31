from rest_framework.exceptions import APIException


class DomainError(APIException):
    status_code = 400
    default_code = "domain_error"
    default_detail = "درخواست قابل انجام نیست."

    def __init__(self, detail=None, code=None, fields=None, status_code=None):
        super().__init__(detail=detail or self.default_detail, code=code or self.default_code)
        self.error_code = code or self.default_code
        self.fields = fields or {}
        if status_code is not None:
            self.status_code = status_code


class NotFoundError(DomainError):
    status_code = 404
    default_code = "not_found"
    default_detail = "مورد درخواستی یافت نشد."


class PermissionDeniedError(DomainError):
    status_code = 403
    default_code = "permission_denied"
    default_detail = "دسترسی مجاز نیست."
