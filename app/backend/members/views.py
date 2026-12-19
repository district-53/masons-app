from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from gate.permissions import HasGatePass
from rest_framework.response import Response

from . import services
from .models import Invite
from .serializers import InviteCreateSerializer, InviteSerializer


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_invite(request):
    serializer = InviteCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    invite = services.create_invite(serializer.validated_data["email"], request.user)
    return Response(InviteSerializer(invite).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([HasGatePass])
def check_invite(request, token):
    invite = get_object_or_404(Invite.objects.open(), token=token)
    return Response(InviteSerializer(invite).data)
