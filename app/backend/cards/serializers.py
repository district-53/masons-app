from rest_framework import serializers
from .models import CollectionItem, Card

class CardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Card
        fields = ["id", "name", "description", "rarity", "picture"]
