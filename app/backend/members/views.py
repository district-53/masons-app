from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from gate.permissions import HasGatePass
from rest_framework.response import Response
from django.db.models import Q

from . import services
from .models import Invite, Member
from .serializers import InviteCreateSerializer, InviteSerializer, MemberSerializer, BalanceChangeSerializer
from notifications.email import EmailNotSent
from .balance import get_balance


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_invite(request):
    serializer = InviteCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        invite = services.create_invite(serializer.validated_data["email"], request.user)
    except EmailNotSent:
        return Response(
            {"detail": "Could not send the invite email. Try again later."},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    return Response(InviteSerializer(invite).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([HasGatePass])
def check_invite(request, token):
    invite = get_object_or_404(Invite.objects.open(), token=token)
    return Response(InviteSerializer(invite).data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_my_balance(request):
    return Response({"balance": get_balance(request.user)})

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_my_balance_history(request):
    changes = request.user.balance_changes.order_by("-created_at")
    return Response(BalanceChangeSerializer(changes, many=True).data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_my_profile(request):
    return Response(MemberSerializer(request.user).data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_profile(request, member_id):
    member = get_object_or_404(Member, id=member_id)
    data = MemberSerializer(member).data
    if member != request.user:
        for field in ["email", "gets_news", "collection_visible"]:
            data.pop(field)
        if not member.collection_visible:
            data["cards"] = []
    return Response(data)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_members(request):
    members = Member.objects.all()
    search = request.query_params.get("search")
    limit = request.query_params.get("limit")
    if search:
        members = members.filter(
            Q(username__icontains=search)
            | Q(first_name__icontains=search)
            | Q(last_name__icontains=search)
        ).distinct()
    if limit:
        members = members[: int(limit)]
    return Response(MemberSerializer(members, many=True).data)
