from rest_framework import serializers

from cards.serializers import CardSerializer

from .models import Duel, DuelCard, DuelRound


class DuelRoundSerializer(serializers.ModelSerializer):
    challenger_card = serializers.SerializerMethodField()
    opponent_card = serializers.SerializerMethodField()
    challenger_played = serializers.SerializerMethodField()
    opponent_played = serializers.SerializerMethodField()
    winner_name = serializers.CharField(source="winner.username", read_only=True, default=None)

    class Meta:
        model = DuelRound
        fields = [
            "round_number",
            "challenger_card",
            "opponent_card",
            "challenger_played",
            "opponent_played",
            "winner",
            "winner_name",
            "resolved",
        ]

    def _viewer(self):
        request = self.context.get("request")
        return request.user if request else None

    def get_challenger_played(self, obj):
        return obj.challenger_card_id is not None

    def get_opponent_played(self, obj):
        return obj.opponent_card_id is not None

    def get_challenger_card(self, obj):
        if obj.challenger_card_id is None:
            return None
        viewer = self._viewer()
        if not obj.resolved and (viewer is None or viewer.pk != obj.duel.challenger_id):
            return None
        return CardSerializer(obj.challenger_card, context=self.context).data

    def get_opponent_card(self, obj):
        if obj.opponent_card_id is None:
            return None
        viewer = self._viewer()
        if not obj.resolved and (viewer is None or viewer.pk != obj.duel.opponent_id):
            return None
        return CardSerializer(obj.opponent_card, context=self.context).data


class DuelCardSerializer(serializers.ModelSerializer):
    card = CardSerializer(read_only=True)

    class Meta:
        model = DuelCard
        fields = ["card", "played_round"]


class DuelSummarySerializer(serializers.ModelSerializer):
    challenger_name = serializers.CharField(source="challenger.username", read_only=True)
    opponent_name = serializers.CharField(source="opponent.username", read_only=True)
    winner_name = serializers.CharField(source="winner.username", read_only=True, default=None)

    class Meta:
        model = Duel
        fields = [
            "id",
            "challenger",
            "challenger_name",
            "opponent",
            "opponent_name",
            "status",
            "stake",
            "total_rounds",
            "current_round",
            "challenger_score",
            "opponent_score",
            "winner",
            "winner_name",
            "created_at",
            "started_at",
            "finished_at",
        ]


class DuelDetailSerializer(DuelSummarySerializer):
    my_hand = serializers.SerializerMethodField()
    opponent_cards_left = serializers.SerializerMethodField()
    rounds = DuelRoundSerializer(many=True, read_only=True)

    class Meta(DuelSummarySerializer.Meta):
        fields = DuelSummarySerializer.Meta.fields + [
            "my_hand",
            "opponent_cards_left",
            "rounds",
        ]

    def get_my_hand(self, obj):
        request = self.context.get("request")
        if not request:
            return []
        cards = obj.deck_cards.filter(member=request.user).select_related("card")
        return DuelCardSerializer(cards, many=True, context=self.context).data

    def get_opponent_cards_left(self, obj):
        request = self.context.get("request")
        if not request:
            return 0
        opponent_id = (
            obj.opponent_id if request.user.pk == obj.challenger_id else obj.challenger_id
        )
        return obj.deck_cards.filter(member_id=opponent_id, played_round__isnull=True).count()
