import math

from rest_framework import serializers

from members.models import Member, Rank
from .models import Voting


RANK_ELIGIBLE_VOTERS = {
    Rank.SILVER: ([Rank.SILVER, Rank.GOLD], 0.75),
    Rank.GOLD: ([Rank.GOLD], 0.90),
}


def get_voting_requirements(target_rank):
    ranks, ratio = RANK_ELIGIBLE_VOTERS[target_rank]
    eligible_count = Member.objects.filter(rank__in=ranks).count()
    required_votes = math.ceil(eligible_count * ratio)
    return eligible_count, required_votes


class VotingSerializer(serializers.ModelSerializer):
    member_username = serializers.CharField(source="member.username", read_only=True)
    vote_yes = serializers.SerializerMethodField()
    vote_no = serializers.SerializerMethodField()
    total_members = serializers.SerializerMethodField()
    required_votes = serializers.SerializerMethodField()
    voted = serializers.SerializerMethodField()

    def get_voted(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.votes.filter(member=request.user).exists()

    def get_vote_yes(self, obj):
        return obj.votes.filter(choice=True).count()

    def get_vote_no(self, obj):
        return obj.votes.filter(choice=False).count()

    def get_total_members(self, obj):
        eligible_count, _ = get_voting_requirements(obj.target_rank)
        return eligible_count

    def get_required_votes(self, obj):
        _, required_votes = get_voting_requirements(obj.target_rank)
        return required_votes

    class Meta:
        model = Voting
        fields = [
            "id",
            "member",
            "member_username",
            "target_rank",
            "status",
            "total_members",
            "required_votes",
            "vote_yes",
            "vote_no",
            "voted",
            "created_at",
            "expires_at",
        ]
        read_only_fields = ["id", "member", "target_rank", "status", "created_at", "expires_at"]


