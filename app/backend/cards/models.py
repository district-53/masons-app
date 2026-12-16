from django.db import models

from expeditions.models import Expedition
from members.models import Member


class Rarity(models.TextChoices):
    COMMON = "common"
    RARE = "rare"
    EPIC = "epic"
    LEGENDARY = "legendary"


class Card(models.Model):
    name = models.CharField(max_length=64, unique=True)
    description = models.TextField()
    rarity = models.CharField(max_length=16, choices=Rarity)
    picture = models.CharField(max_length=100)

    class Meta:
        db_table = "cards"


class CollectionItem(models.Model):
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="collection")
    card = models.ForeignKey(Card, on_delete=models.CASCADE, related_name="owners")
    expedition = models.ForeignKey(Expedition, on_delete=models.SET_NULL, null=True, related_name="rewards")
    received_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "collection_items"
        constraints = [
            models.UniqueConstraint(fields=["expedition", "member"], name="uq_one_reward"),
        ]
