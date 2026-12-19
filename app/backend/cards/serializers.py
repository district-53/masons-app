from rest_framework import serializers
from .models import TradeRequest, TradeItem, Card

class CardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Card
        fields = ["id", "name", "description", "rarity", "picture"]
        read_only_fields = ["id", "name", "description", "rarity", "picture"]

class TradeItemSerializer(serializers.ModelSerializer):
    card = CardSerializer(read_only=True)

    class Meta:
        model = TradeItem
        fields = ["id", "trade_request", "card", "offered"]
        read_only_fields = ["id"]

class TradeRequestSerializer(serializers.ModelSerializer):
    sender_items = serializers.SerializerMethodField()
    receiver_items = serializers.SerializerMethodField()

    def get_sender_items(self, trade_request):
        items = trade_request.trade_items.filter(offered=True)
        return TradeItemSerializer(items, many=True, context=self.context).data

    def get_receiver_items(self, trade_request):
        items = trade_request.trade_items.filter(offered=False)
        return TradeItemSerializer(items, many=True, context=self.context).data

    class Meta:
        model = TradeRequest
        fields = ["id", "sender", "receiver", "created_at", "accepted", "sender_items", "receiver_items"]
        read_only_fields = ["id", "created_at"]
