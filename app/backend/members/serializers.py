from rest_framework import serializers
from .models import Invite, Member, BalanceChange
from django.db.models import Q
from cards.models import CollectionItem
from expeditions.models import Expedition


class InviteCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        value = value.lower()
        if Member.objects.filter(email=value).exists():
            raise serializers.ValidationError("This person is already a member.")
        return value


class InviteSerializer(serializers.ModelSerializer):

    class Meta:
        model = Invite
        fields = ["email", "expires_at"]

class MemberCardSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source="card_id", read_only=True)
    name = serializers.CharField(source="card.name", read_only=True)
    description = serializers.CharField(source="card.description", read_only=True)
    rarity = serializers.CharField(source="card.rarity", read_only=True)
    imageUrl = serializers.FileField(source="card.picture", read_only=True)
    type = serializers.CharField(source="card.type", read_only=True)
    attack = serializers.IntegerField(source="card.attack", read_only=True)
    health = serializers.IntegerField(source="card.health", read_only=True)
    story = serializers.CharField(source="card.story", read_only=True)

    class Meta:
        model = CollectionItem
        fields = ["id", "name", "description", "rarity", "imageUrl", "type", "attack", "health", "story"]


class MemberExpeditionSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="title", read_only=True)

    class Meta:
        model = Expedition
        fields = ["id", "name", "status"]


class MemberSerializer(serializers.ModelSerializer):
    cards = MemberCardSerializer(source="collection", many=True, read_only=True)
    expeditions = serializers.SerializerMethodField()

    class Meta:
        model = Member
        fields = [
            "id", "username", "email", "first_name", "last_name", "rank",
            "gets_news", "collection_visible", "cards", "expeditions",
            "date_joined", "last_login"
        ]

    def get_expeditions(self, member):
        expeditions = Expedition.objects.filter(
            Q(leader=member) | Q(participants__member=member)
        ).distinct()
        return MemberExpeditionSerializer(expeditions, many=True).data

class MemberListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Member
        fields = ["id", "username", "first_name", "last_name", "rank"]

class BalanceChangeSerializer(serializers.ModelSerializer):
    class Meta:
        model = BalanceChange
        fields = ["id", "amount", "reason", "created_at"]
