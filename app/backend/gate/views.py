from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from members.models import Invite
from members.services import count_failed_attempt

from . import services


@api_view(["POST"])
@permission_classes([AllowAny])
def gate(request):
    with transaction.atomic():
        invite = Invite.objects.open().select_for_update().filter(token=request.data.get("invite", "")).first()
        if invite is None:
            return Response({"detail": "This invite link is no longer valid."}, status=status.HTTP_404_NOT_FOUND)
        if not services.check_password(str(request.data.get("password", ""))):
            count_failed_attempt(invite)
            return Response({"detail": "Wrong password."}, status=status.HTTP_400_BAD_REQUEST)
    services.give_pass(request.session, invite)
    return Response({"passed": True})
