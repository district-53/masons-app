from collections import Counter

from django.db import transaction
from django.db.models import Count
from rest_framework import serializers

from .models import Card, CollectionItem, TradeItem, TradeRequest


class CardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Card
        fields = ["id", "name", "description", "rarity", "picture", "type", "attack", "health"]
        read_only_fields = fields


class TradeItemSerializer(serializers.ModelSerializer):
    card = CardSerializer(read_only=True)

    class Meta:
        model = TradeItem
        fields = ["id", "trade_request", "card", "offered"]
        read_only_fields = ["id"]


class TradeRequestCreateSerializer(serializers.ModelSerializer):
    sender = serializers.PrimaryKeyRelatedField(read_only=True)
    sender_items = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(queryset=Card.objects.all()),
        allow_empty=False,
        write_only=True,
    )
    receiver_items = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(queryset=Card.objects.all()),
        allow_empty=False,
        write_only=True,
    )

    class Meta:
        model = TradeRequest
        fields = [
            "id",
            "sender",
            "receiver",
            "created_at",
            "accepted",
            "sender_items",
            "receiver_items",
        ]
        read_only_fields = ["id", "created_at", "accepted"]

    def validate(self, attrs):
        sender = self.context["request"].user
        receiver = attrs["receiver"]
        errors = {}

        if sender == receiver:
            raise serializers.ValidationError(
                {"receiver": "You cannot create a trade request to yourself."}
            )

        for field, owner in (
            ("sender_items", sender),
            ("receiver_items", receiver),
        ):
            cards = attrs[field]
            card_ids = [card.pk for card in cards]
            requested_counts = Counter(card_ids)

            owned_counts = dict(
                CollectionItem.objects.filter(
                    member=owner, card_id__in=requested_counts.keys()
                )
                .values("card_id")
                .annotate(total=Count("id"))
                .values_list("card_id", "total")
            )
            missing_ids = sorted(
                card_id
                for card_id, qty in requested_counts.items()
                if owned_counts.get(card_id, 0) < qty
            )
            if missing_ids:
                errors[field] = (
                    f"These cards are not owned in the requested quantity by the "
                    f"{'sender' if field == 'sender_items' else 'receiver'}: {missing_ids}."
                )

        if errors:
            raise serializers.ValidationError(errors)
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        sender_items = validated_data.pop("sender_items")
        receiver_items = validated_data.pop("receiver_items")
        trade = TradeRequest.objects.create(
            **validated_data, sender=self.context["request"].user, accepted=None
        )
        TradeItem.objects.bulk_create(
            [
                TradeItem(trade_request=trade, card=card, offered=True)
                for card in sender_items
            ]
            + [
                TradeItem(trade_request=trade, card=card, offered=False)
                for card in receiver_items
            ]
        )
        return trade


class TradeRequestSerializer(serializers.ModelSerializer):
    sender_items = serializers.SerializerMethodField()
    receiver_items = serializers.SerializerMethodField()

    def get_sender_items(self, trade_request):
        items = trade_request.trade_items.filter(offered=True)
        return TradeItemSerializer(items, many=True, context=self.context).data

    def get_receiver_items(self, trade_request):
        items = trade_request.trade_items.filter(offered=False)
        return TradeItemSerializer(items, many=True, context=self.context).data

    sender_name = serializers.CharField(source='sender.username', read_only=True)
    receiver_name = serializers.CharField(source='receiver.username', read_only=True)

    class Meta:
        model = TradeRequest
        fields = [
            "id",
            "sender",
            "receiver",
            "created_at",
            "accepted",
            "sender_items",
            "receiver_items",
            "sender_name",
            "receiver_name",
        ]
        read_only_fields = ["id", "created_at"]


class CollectionItemSerializer(serializers.ModelSerializer):
    card = CardSerializer(read_only=True)

    class Meta:
        model = CollectionItem
        fields = ["id", "card", "expedition", "received_at"]
