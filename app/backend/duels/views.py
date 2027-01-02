from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from members.models import Member

from .models import Duel
from .serializers import DuelDetailSerializer, DuelSummarySerializer
from .services import accept_duel, create_duel, decline_duel, play_round_card, cancel_expired_duels


class DuelListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cancel_expired_duels()
        duels = (
            Duel.objects.filter(Q(challenger=request.user) | Q(opponent=request.user))
            .select_related("challenger", "opponent", "winner")
            .order_by("-created_at")
        )
        serializer = DuelSummarySerializer(duels, many=True, context={"request": request})
        return Response(serializer.data)

    def post(self, request):
        opponent_id = request.data.get("opponent_id")
        card_ids = request.data.get("card_ids", [])
        if not opponent_id:
            return Response(
                {"opponent_id": "This field is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not isinstance(card_ids, list):
            return Response(
                {"card_ids": "Must be a list of card IDs."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        opponent = get_object_or_404(Member, pk=opponent_id)
        duel = create_duel(request.user, opponent, card_ids)
        serializer = DuelDetailSerializer(duel, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class DuelDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, duel_id):
        cancel_expired_duels()
        duel = get_object_or_404(
            Duel.objects.select_related("challenger", "opponent", "winner").prefetch_related(
                "rounds", "rounds__challenger_card", "rounds__opponent_card", "rounds__winner"
            ),
            Q(challenger=request.user) | Q(opponent=request.user),
            pk=duel_id,
        )
        serializer = DuelDetailSerializer(duel, context={"request": request})
        return Response(serializer.data)


class DuelAcceptView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, duel_id):
        duel = get_object_or_404(Duel, pk=duel_id)
        card_ids = request.data.get("card_ids", [])
        if not isinstance(card_ids, list):
            return Response(
                {"card_ids": "Must be a list of card IDs."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        duel = accept_duel(duel, request.user, card_ids)
        serializer = DuelDetailSerializer(duel, context={"request": request})
        return Response(serializer.data)


class DuelDeclineView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, duel_id):
        duel = get_object_or_404(Duel, pk=duel_id)
        duel = decline_duel(duel, request.user)
        serializer = DuelSummarySerializer(duel, context={"request": request})
        return Response(serializer.data)


class DuelPlayCardView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, duel_id):
        cancel_expired_duels()
        duel = get_object_or_404(Duel, pk=duel_id)
        card_id = request.data.get("card_id")
        if not card_id:
            return Response(
                {"card_id": "This field is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        duel = play_round_card(duel, request.user, int(card_id))
        serializer = DuelDetailSerializer(duel, context={"request": request})
        return Response(serializer.data)
