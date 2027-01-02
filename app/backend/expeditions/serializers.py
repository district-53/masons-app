from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from cards.serializers import CardSerializer

from .models import Comment, Expedition, Participant, RewardCard
from .services import MIN_INVESTMENT, get_picker


class CommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(
        source="author.username", read_only=True
    )

    class Meta:
        model = Comment
        fields = ["id", "author", "author_username", "text", "created_at"]
        read_only_fields = ["id", "author", "author_username", "created_at"]


class InvestmentSerializer(serializers.Serializer):
    investment = serializers.IntegerField(min_value=MIN_INVESTMENT)


class PickCardSerializer(serializers.Serializer):
    reward_card = serializers.IntegerField()


class ExpeditionSerializer(serializers.ModelSerializer):
    investment = serializers.IntegerField(min_value=MIN_INVESTMENT, write_only=True)
    leader_username = serializers.CharField(
        source="leader.username", read_only=True
    )
    participants_count = serializers.IntegerField(
        source="participants.count", read_only=True
    )
    joined = serializers.SerializerMethodField()
    comments = CommentSerializer(many=True, read_only=True)

    class Meta:
        model = Expedition
        fields = [
            "id",
            "leader",
            "leader_username",
            "photo",
            "title",
            "description",
            "kind",
            "status",
            "latitude",
            "longitude",
            "starts_at",
            "ends_at",
            "max_members",
            "investment",
            "participants_count",
            "joined",
            "comments",
            "created_at",
        ]
        read_only_fields = ["id", "leader", "leader_username", "status", "created_at"]

    def validate(self, attrs):
        if attrs["starts_at"] <= timezone.now():
            raise serializers.ValidationError({"starts_at": "The expedition must start in the future."})
        if attrs["ends_at"] < attrs["starts_at"] + timedelta(days=1):
            raise serializers.ValidationError({"ends_at": "The expedition must last at least one day."})
        return attrs

    def get_joined(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.participants.filter(member=request.user).exists()


class ParticipantSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="member.username", read_only=True)
    rank = serializers.CharField(source="member.rank", read_only=True)

    class Meta:
        model = Participant
        fields = ["member", "username", "rank", "investment", "card_picked"]


class RewardCardSerializer(serializers.ModelSerializer):
    card = CardSerializer(read_only=True)

    class Meta:
        model = RewardCard
        fields = ["id", "card"]


class ExpeditionDetailSerializer(ExpeditionSerializer):
    # one expedition: everything from the list, plus who invested how much and the cards to pick
    participants = serializers.SerializerMethodField()
    reward_cards = RewardCardSerializer(many=True, read_only=True)
    picker = serializers.SerializerMethodField()

    class Meta(ExpeditionSerializer.Meta):
        fields = [*ExpeditionSerializer.Meta.fields, "participants", "reward_cards", "picker", "pick_until"]

    def get_participants(self, expedition):
        participants = expedition.participants.select_related("member").order_by("-investment", "joined_at")
        return ParticipantSerializer(participants, many=True).data

    def get_picker(self, expedition):
        participant = get_picker(expedition)
        return participant.member_id if participant else None
