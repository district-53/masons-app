from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

from .services import has_pass


class HasGatePass(BasePermission):

    def has_permission(self, request, view):
        if request.user.is_authenticated:
            raise PermissionDenied("You are already a member.")
        if not has_pass(request.session):
            raise PermissionDenied("Enter the daily password first.")
        return True
