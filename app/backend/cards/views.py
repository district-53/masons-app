from collections import defaultdict

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import TradeRequest, Card, CollectionItem
from .serializers import TradeRequestCreateSerializer, TradeRequestSerializer, CardSerializer, CollectionItemSerializer

from members.models import Member

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_trade(request):
    serializer = TradeRequestCreateSerializer(
        data=request.data, context={"request": request}
    )
    serializer.is_valid(raise_exception=True)
    trade = serializer.save()
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_trade(request, trade_id):
    trade = get_object_or_404(TradeRequest, id=trade_id)
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_trades(request):
    trades = TradeRequest.objects.filter(Q(sender=request.user) | Q(receiver=request.user))
    return Response(TradeRequestSerializer(trades, many=True).data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def accept_trade(request, trade_id):
    with transaction.atomic():
        trade = get_object_or_404(
            TradeRequest.objects.select_for_update(),
            id=trade_id,
            receiver=request.user,
        )
        if trade.accepted is not None:
            return Response(
                {"detail": "Trade request has already been responded to."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        items = list(trade.trade_items.all())
        offered_ids = [item.card_id for item in items if item.offered]
        requested_ids = [item.card_id for item in items if not item.offered]
        collection_items = list(
            CollectionItem.objects.select_for_update()
            .filter(
                member_id__in=[trade.sender_id, trade.receiver_id],
                card_id__in=set(offered_ids) | set(requested_ids),
            )
            .order_by("pk")
        )
        owned_items = defaultdict(list)
        for collection_item in collection_items:
            owned_items[(collection_item.member_id, collection_item.card_id)].append(
                collection_item
            )

        sender_rows = []
        for card_id in offered_ids:
            available = owned_items[(trade.sender_id, card_id)]
            sender_rows.append(available.pop(0) if available else None)

        receiver_rows = []
        for card_id in requested_ids:
            available = owned_items[(trade.receiver_id, card_id)]
            receiver_rows.append(available.pop(0) if available else None)

        if any(row is None for row in sender_rows + receiver_rows):
            return Response(
                {
                    "detail": (
                        "One or more cards are no longer owned by the expected member."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        transferred_items = [
            CollectionItem(member=trade.receiver, card_id=row.card_id)
            for row in sender_rows
        ] + [
            CollectionItem(member=trade.sender, card_id=row.card_id)
            for row in receiver_rows
        ]
        CollectionItem.objects.filter(
            pk__in=[row.pk for row in sender_rows + receiver_rows]
        ).delete()
        CollectionItem.objects.bulk_create(transferred_items)

        trade.accepted = True
        trade.save(update_fields=["accepted"])
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reject_trade(request, trade_id):
    trade = get_object_or_404(TradeRequest, id=trade_id, receiver=request.user)
    if trade.accepted is not None:
        return Response(
            {"detail": "Trade request has already been responded to."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    trade.accepted = False
    trade.save()
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def decline_trade(request, trade_id):
    trade = get_object_or_404(TradeRequest, id=trade_id, sender=request.user)
    if trade.accepted is not None:
        return Response(
            {"detail": "Trade request has already been responded to."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    trade.delete()
    return Response({"detail": "Trade request declined."}, status=status.HTTP_200_OK)



class CardListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cards = Card.objects.all().order_by("id")
        serializer = CardSerializer(cards, many=True)
        return Response(serializer.data)


class MemberCollectionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, member_id):
        member = get_object_or_404(Member, pk=member_id)
        if member != request.user and not member.collection_visible:
            return Response(
                {"detail": "This collection is hidden."},
                status=status.HTTP_403_FORBIDDEN,
            )
        items = CollectionItem.objects.filter(member=member).select_related("card").order_by("-received_at")
        serializer = CollectionItemSerializer(items, many=True)
        return Response(serializer.data)
