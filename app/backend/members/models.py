import secrets

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models import Q
from django.utils import timezone

class Rank(models.TextChoices):
    BRONZE = "bronze"
    SILVER = "silver"
    GOLD = "gold"

class Member(AbstractUser):
    # username, password and the admin fields come from AbstractUser
    email = models.EmailField(unique=True)
    gets_news = models.BooleanField(default=True)  # emails about new expeditions
    collection_visible = models.BooleanField(default=True)  # can others see his cards
    rank = models.CharField(max_length=6, choices=Rank, default=Rank.BRONZE, db_default=Rank.BRONZE)

    USERNAME_FIELD = "email"  # members log in with their email
    REQUIRED_FIELDS = ["username"]

    class Meta:
        db_table = "members"

    def save(self, *args, **kwargs):
        self.email = self.email.lower()
        super().save(*args, **kwargs)


def new_token():
    return secrets.token_urlsafe(32)

class InviteQuerySet(models.QuerySet):
    def open(self):
        return self.filter(
            used_by=None,
            expires_at__gt=timezone.now(),
            failed_attempts__lt=settings.INVITE_MAX_GATE_ATTEMPTS,
        )


class Invite(models.Model):
    email = models.EmailField()
    token = models.CharField(max_length=64, unique=True, default=new_token)  # the secret part of the link
    invited_by = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="sent_invites")
    used_by = models.OneToOneField(Member, on_delete=models.CASCADE, null=True, related_name="invite")
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    failed_attempts = models.PositiveSmallIntegerField(default=0)

    objects = InviteQuerySet.as_manager()

    class Meta:
        db_table = "invites"
        constraints = [
            # only one unused invite per email
            models.UniqueConstraint(fields=["email"], condition=Q(used_by=None), name="uq_one_open_invite"),
        ]

    def save(self, *args, **kwargs):
        self.email = self.email.lower()
        super().save(*args, **kwargs)

class BalanceReason(models.TextChoices):
    START = "start"
    DAILY = "daily"
    INVEST = "invest"
    REFUND = "refund"
    REWARD = "reward"
    DUEL_STAKE = "duel_stake"
    DUEL_REFUND = "duel_refund"
    DUEL_WIN = "duel_win"


class BalanceChange(models.Model):
    # the balance of a member is the sum of all his changes
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="balance_changes")
    amount = models.IntegerField()
    reason = models.CharField(max_length=16, choices=BalanceReason)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "balance_changes"
