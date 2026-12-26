from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import BalanceChange, BalanceReason, Member

START_COINS = 100
DAILY_COINS = 10


def get_balance(member):
    return member.balance_changes.aggregate(total=Sum("amount"))["total"] or 0


def lock_member(member):
    # other requests of this member wait here
    Member.objects.select_for_update().get(pk=member.pk)


@transaction.atomic
def change_balance(member, amount, reason):
    lock_member(member)
    if get_balance(member) + amount < 0:
        raise ValidationError({"detail": "Not enough coins."})
    return BalanceChange.objects.create(member=member, amount=amount, reason=reason)


@transaction.atomic
def give_login_coins(member):
    lock_member(member)
    changes = member.balance_changes
    if not changes.filter(reason=BalanceReason.START).exists():
        change_balance(member, START_COINS, BalanceReason.START)
    elif not changes.filter(reason=BalanceReason.DAILY, created_at__date=timezone.localdate()).exists():
        change_balance(member, DAILY_COINS, BalanceReason.DAILY)
