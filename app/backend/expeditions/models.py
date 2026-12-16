from django.db import models

from members.models import Member, Rank
from world.models import Place


class ExpeditionStatus(models.TextChoices):
    OPEN = "open"
    RUNNING = "running"
    CHOOSING = "choosing"
    FINISHED = "finished"
    CANCELLED = "cancelled"


class Expedition(Place):
    explorer = models.ForeignKey(Member, on_delete=models.SET_NULL, null=True, related_name="created_expeditions")
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    min_rank = models.CharField(max_length=10, choices=Rank, default=Rank.SILVER)
    min_gold = models.PositiveIntegerField(default=0)
    max_members = models.PositiveSmallIntegerField(null=True)
    status = models.CharField(max_length=10, choices=ExpeditionStatus, default=ExpeditionStatus.OPEN)
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "expeditions"


class ExpeditionMember(models.Model):
    expedition = models.ForeignKey(Expedition, on_delete=models.CASCADE, related_name="participants")
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="joined_expeditions")
    invested_gold = models.PositiveIntegerField(default=0)
    joined_at = models.DateTimeField(auto_now_add=True)
    pick_order = models.PositiveSmallIntegerField(null=True)  # set when the expedition ends

    class Meta:
        db_table = "expedition_members"
        constraints = [
            models.UniqueConstraint(fields=["expedition", "member"], name="uq_join_once"),
            models.UniqueConstraint(fields=["expedition", "pick_order"], name="uq_pick_order"),
        ]
