from rest_framework.permissions import BasePermission

from .services import has_pass


class HasGatePass(BasePermission):
    message = "Enter the daily password first."

    def has_permission(self, request, view):
        return request.user.is_authenticated or has_pass(request.session)
