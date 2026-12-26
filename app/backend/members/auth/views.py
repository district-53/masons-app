from django.contrib.auth import login, logout, update_session_auth_hash
from django.db import transaction
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import ScopedRateThrottle
from gate.permissions import HasGatePass
from gate.services import pass_invite_id
from members.balance import give_login_coins
from members.wipe import wipe_everything

from .serializers import (
    DeleteAccountSerializer,
    EditSerializer,
    LoginSerializer,
    MemberSerializer,
    RegisterSerializer,
)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"detail": "ok"})


class RegisterView(APIView):
    permission_classes = [HasGatePass]

    def post(self, request):
        s = RegisterSerializer(data=request.data, context={"invite_id": pass_invite_id(request.session)})
        s.is_valid(raise_exception=True)
        user = s.save()
        login(request, user)
        give_login_coins(user)
        return Response(MemberSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        s = LoginSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        user = s.validated_data["user"]
        login(request, user)
        give_login_coins(user)
        return Response(MemberSerializer(user).data)


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(MemberSerializer(request.user).data)

    def post(self, request):
        s = EditSerializer(request.user, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        if s.validated_data.get("password"):
            update_session_auth_hash(request, request.user)
        return Response(MemberSerializer(request.user).data)

    def delete(self, request):
        s = DeleteAccountSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        with transaction.atomic():
            request.user.delete()
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class WipeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        s = DeleteAccountSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        wipe_everything()
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)
