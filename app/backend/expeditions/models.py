from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from members.models import Member
from config.validators import check_photo


class Kind(models.TextChoices):
    CREATURE = "creature"
    PHENOMENON = "phenomenon"
    ARTIFACT = "artifact"
    PLACE = "place"
    OTHER = "other"


class Status(models.TextChoices):
    OPEN = "open"
    FINISHED = "finished"
    CANCELLED = "cancelled"
    FULL = "full"


class Expedition(models.Model):
    leader = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="led_expeditions")
    photo = models.ImageField(upload_to="expeditions/", blank=True, null=True, validators=[check_photo])
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    kind = models.CharField(max_length=16, choices=Kind, default=Kind.OTHER)
    status = models.CharField(max_length=16, choices=Status, default=Status.OPEN)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, validators=[MinValueValidator(-90), MaxValueValidator(90)])
    longitude = models.DecimalField(max_digits=9, decimal_places=6, validators=[MinValueValidator(-180), MaxValueValidator(180)])
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    max_members = models.PositiveIntegerField(null=True)
    pick_until = models.DateTimeField(null=True)  # until when the next member can pick a card
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "expeditions"


class Participant(models.Model):
    expedition = models.ForeignKey(Expedition, on_delete=models.CASCADE, related_name="participants")
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="joined_expeditions")
    joined_at = models.DateTimeField(auto_now_add=True)
    investment = models.PositiveIntegerField(default=0)
    card_picked = models.BooleanField(default=False)

    class Meta:
        db_table = "participants"
        constraints = [
            models.UniqueConstraint(fields=["expedition", "member"], name="uq_join_once"),
        ]


class RewardCard(models.Model):
    expedition = models.ForeignKey(Expedition, on_delete=models.CASCADE, related_name="reward_cards")
    card = models.ForeignKey("cards.Card", on_delete=models.CASCADE, related_name="+")

    class Meta:
        db_table = "reward_cards"


class Comment(models.Model):
    # extra information that any member can add
    expedition = models.ForeignKey(Expedition, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="comments")
    text = models.CharField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "comments"
