from django.db import models

from cards.models import Card
from members.models import Member


class DuelStatus(models.TextChoices):
    PENDING = "pending"
    ACTIVE = "active"
    FINISHED = "finished"
    CANCELLED = "cancelled"


class Duel(models.Model):
    challenger = models.ForeignKey(
        Member, on_delete=models.CASCADE, related_name="duels_sent"
    )
    opponent = models.ForeignKey(
        Member, on_delete=models.CASCADE, related_name="duels_received"
    )
    status = models.CharField(
        max_length=16, choices=DuelStatus, default=DuelStatus.PENDING
    )
    total_rounds = models.PositiveSmallIntegerField(default=5)
    current_round = models.PositiveSmallIntegerField(default=1)
    challenger_score = models.PositiveSmallIntegerField(default=0)
    opponent_score = models.PositiveSmallIntegerField(default=0)
    stake = models.PositiveSmallIntegerField(default=10)
    winner = models.ForeignKey(
        Member,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="duels_won",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "duels"
        ordering = ["-created_at"]


class DuelCard(models.Model):
    duel = models.ForeignKey(
        Duel, on_delete=models.CASCADE, related_name="deck_cards"
    )
    member = models.ForeignKey(
        Member, on_delete=models.CASCADE, related_name="duel_cards"
    )
    card = models.ForeignKey(Card, on_delete=models.CASCADE)
    played_round = models.PositiveSmallIntegerField(null=True, blank=True)

    class Meta:
        db_table = "duel_cards"
        constraints = [
            models.UniqueConstraint(
                fields=["duel", "member", "card"], name="uq_duel_member_card"
            ),
        ]


class DuelRound(models.Model):
    duel = models.ForeignKey(Duel, on_delete=models.CASCADE, related_name="rounds")
    round_number = models.PositiveSmallIntegerField()
    challenger_card = models.ForeignKey(
        Card, on_delete=models.CASCADE, null=True, blank=True, related_name="+"
    )
    opponent_card = models.ForeignKey(
        Card, on_delete=models.CASCADE, null=True, blank=True, related_name="+"
    )
    winner = models.ForeignKey(
        Member, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    resolved = models.BooleanField(default=False)

    class Meta:
        db_table = "duel_rounds"
        ordering = ["round_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["duel", "round_number"], name="uq_duel_round_number"
            ),
        ]
