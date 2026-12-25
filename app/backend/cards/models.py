from django.db import models
from django.db.models import Q

from expeditions.models import Expedition
from members.models import Member


class Rarity(models.TextChoices):
    COMMON = "common"
    RARE = "rare"
    EPIC = "epic"
    LEGENDARY = "legendary"


class CardType(models.TextChoices):
    CREATURE = "creature"
    WEAPON = "weapon"
    EQUIPMENT = "equipment"
    BUFF = "buff"


class Card(models.Model):
    name = models.CharField(max_length=64, unique=True)
    description = models.TextField()
    rarity = models.CharField(max_length=16, choices=Rarity)
    picture = models.CharField(max_length=100)
    type = models.CharField(max_length=16, choices=CardType, default=CardType.CREATURE)
    # stats for creatures, a boost for the other types
    attack = models.PositiveSmallIntegerField(default=0)
    health = models.PositiveSmallIntegerField(default=0)
    story = models.TextField(blank=True)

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

class TradeRequest(models.Model):
    sender = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="sent_trade_requests")
    receiver = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="received_trade_requests")
    created_at = models.DateTimeField(auto_now_add=True)
    accepted = models.BooleanField(null=True)  # None for pending, True for accepted, False for rejected

    class Meta:
        db_table = "trade_requests"
        constraints = [
            models.UniqueConstraint(
                fields=["sender", "receiver"],
                condition=Q(accepted=None),
                name="uq_trade_request",
            ),
        ]

class TradeItem(models.Model):
    trade_request = models.ForeignKey(TradeRequest, on_delete=models.CASCADE, related_name="trade_items")
    card = models.ForeignKey(Card, on_delete=models.CASCADE, related_name="offered_in_trades")
    offered = models.BooleanField() # True if the card is offered by the sender, False if it's requested from the receiver

    class Meta:
        db_table = "trade_items"
