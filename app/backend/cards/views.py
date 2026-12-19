from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from gate.permissions import HasGatePass
from rest_framework.response import Response

from .models import TradeRequest, TradeItem, Card
from .serializers import TradeRequestSerializer, TradeItemSerializer, CardSerializer


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_trade(request):
    serializer = TradeRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    trade = serializer.save(sender=request.user, accepted=None)
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_201_CREATED)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_trade(request, trade_id):
    trade = get_object_or_404(TradeRequest, id=trade_id)
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_200_OK)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_trades(request):
    trades = TradeRequest.objects.filter(sender=request.user)
    return Response(TradeRequestSerializer(trades, many=True).data, status=status.HTTP_200_OK)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def accept_trade(request, trade_id):
    trade = get_object_or_404(TradeRequest, id=trade_id, receiver=request.user)
    if trade.accepted is not None:
        return Response({"detail": "Trade request has already been responded to."}, status=status.HTTP_400_BAD_REQUEST)

    trade.accepted = True
    trade.save()
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_200_OK)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reject_trade(request, trade_id):
    trade = get_object_or_404(TradeRequest, id=trade_id, receiver=request.user)
    if trade.accepted is not None:
        return Response({"detail": "Trade request has already been responded to."}, status=status.HTTP_400_BAD_REQUEST)

    trade.accepted = False
    trade.save()
    return Response(TradeRequestSerializer(trade).data, status=status.HTTP_200_OK)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def decline_trade(request, trade_id):
    trade = get_object_or_404(TradeRequest, id=trade_id, sender=request.user)
    if trade.accepted is not None:
        return Response({"detail": "Trade request has already been responded to."}, status=status.HTTP_400_BAD_REQUEST)

    trade.delete()
    return Response({"detail": "Trade request declined."}, status=status.HTTP_200_OK)
