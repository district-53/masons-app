from rest_framework import serializers

from .models import Card, CollectionItem


class CardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Card
        fields = ["id", "name", "description", "rarity", "picture"]


class CollectionItemSerializer(serializers.ModelSerializer):
    card = CardSerializer(read_only=True)

    class Meta:
        model = CollectionItem
        fields = ["id", "card", "expedition", "received_at"]
