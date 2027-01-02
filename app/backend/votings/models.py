from django.conf import settings
from django.db import models
from django.db.models import Q

from members.models import Rank


class VotingStatus(models.TextChoices):
    ACTIVE = "active"
    PASSED = "passed"
    EXPIRED = "expired"


class Voting(models.Model):
    member = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    target_rank = models.CharField(max_length=6, choices=Rank, default=Rank.SILVER)
    status = models.CharField(
        max_length=8,
        choices=VotingStatus,
        default=VotingStatus.ACTIVE,
        db_default=VotingStatus.ACTIVE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = "votings"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["status"],
                condition=Q(status=VotingStatus.ACTIVE),
                name="uq_one_active_voting",
            )
        ]


class Vote(models.Model):
    voting = models.ForeignKey(Voting, on_delete=models.CASCADE, related_name="votes")
    member = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    choice = models.BooleanField()

    class Meta:
        db_table = "votes"
        constraints = [
            models.UniqueConstraint(
                fields=["voting", "member"],
                name="unique_vote_per_member",
            )
        ]

