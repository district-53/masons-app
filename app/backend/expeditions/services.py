import random
from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from cards.models import CollectionItem
from cards.services import pick_random_card
from members.balance import change_balance
from members.models import BalanceReason

from .models import Expedition, Participant, RewardCard, Status

MIN_INVESTMENT = 10
REWARD_PERCENT = 20
PICK_TIME = timedelta(hours=24)
ACTIVE = [Status.OPEN, Status.FULL]


def lock_expedition(pk):
    return get_object_or_404(Expedition.objects.select_for_update(), pk=pk)


# Joining and leaving

def add_participant(expedition, member, investment):
    change_balance(member, -investment, BalanceReason.INVEST)
    Participant.objects.create(expedition=expedition, member=member, investment=investment)


def return_coins(participant):
    if participant.investment > 0:
        change_balance(participant.member, participant.investment, BalanceReason.REFUND)


def update_status(expedition):
    limit = expedition.max_members
    is_full = limit is not None and expedition.participants.count() >= limit
    expedition.status = Status.FULL if is_full else Status.OPEN
    expedition.save(update_fields=["status"])


@transaction.atomic
def create_expedition(leader, investment, fields):
    expedition = Expedition.objects.create(leader=leader, **fields)
    add_participant(expedition, leader, investment)
    update_status(expedition)
    return expedition


@transaction.atomic
def join_expedition(pk, member, investment):
    expedition = lock_expedition(pk)
    if expedition.status != Status.OPEN:
        raise ValidationError({"detail": f"Cannot join a {expedition.status} expedition."})
    if expedition.starts_at <= timezone.now():
        raise ValidationError({"detail": "The expedition has already started."})
    if expedition.participants.filter(member=member).exists():
        raise ValidationError({"detail": "You have already joined this expedition."})

    add_participant(expedition, member, investment)
    update_status(expedition)
    return expedition


@transaction.atomic
def leave_expedition(pk, member):
    expedition = lock_expedition(pk)
    participant = expedition.participants.filter(member=member).first()
    if expedition.leader == member:
        raise ValidationError({"detail": "The leader cannot leave their own expedition."})
    if expedition.status not in ACTIVE:
        raise ValidationError({"detail": f"Cannot leave a {expedition.status} expedition."})
    if participant is None:
        raise ValidationError({"detail": "You are not a participant of this expedition."})
    if expedition.starts_at <= timezone.now():
        raise ValidationError({"detail": "The expedition has already started."})

    return_coins(participant)
    participant.delete()
    update_status(expedition)
    return expedition


@transaction.atomic
def cancel_expedition(pk, member):
    expedition = lock_expedition(pk)
    if expedition.leader != member:
        raise PermissionDenied("Only the leader can cancel this expedition.")
    if expedition.status not in ACTIVE:
        raise ValidationError({"detail": f"Cannot cancel a {expedition.status} expedition."})

    for participant in expedition.participants.order_by("member_id"):
        return_coins(participant)
    expedition.status = Status.CANCELLED
    expedition.save(update_fields=["status"])
    return expedition


# Finishing and rewards

@transaction.atomic
def finish_expedition(pk):
    expedition = lock_expedition(pk)
    if expedition.status not in ACTIVE:
        return

    for participant in expedition.participants.order_by("member_id"):
        reward = participant.investment + participant.investment * REWARD_PERCENT // 100
        if reward > 0:
            change_balance(participant.member, reward, BalanceReason.REWARD)
        card = pick_random_card()
        if card:
            RewardCard.objects.create(expedition=expedition, card=card)

    expedition.status = Status.FINISHED
    expedition.pick_until = timezone.now() + PICK_TIME if get_picker(expedition) else None
    expedition.save(update_fields=["status", "pick_until"])


def get_picker(expedition):
    # the biggest investment first, then who joined earlier
    if not expedition.reward_cards.exists():
        return None
    return expedition.participants.filter(card_picked=False).order_by("-investment", "joined_at").first()


def give_card(expedition, participant, reward_card, now):
    CollectionItem.objects.create(member=participant.member, card=reward_card.card, expedition=expedition)
    reward_card.delete()
    participant.card_picked = True
    participant.save(update_fields=["card_picked"])

    # the next member gets his own 24 hours
    expedition.pick_until = now + PICK_TIME if get_picker(expedition) else None
    expedition.save(update_fields=["pick_until"])


@transaction.atomic
def pick_card(pk, member, reward_card_id):
    expedition = lock_expedition(pk)
    picker = get_picker(expedition)
    if picker is None or picker.member != member:
        raise ValidationError({"detail": "It is not your turn to pick a card."})

    reward_card = get_object_or_404(expedition.reward_cards, pk=reward_card_id)
    give_card(expedition, picker, reward_card, timezone.now())
    return expedition


@transaction.atomic
def give_late_cards(pk):
    expedition = lock_expedition(pk)
    while expedition.pick_until and expedition.pick_until <= timezone.now():
        reward_card = random.choice(list(expedition.reward_cards.all()))
        give_card(expedition, get_picker(expedition), reward_card, expedition.pick_until)


def update_expeditions():
    now = timezone.now()
    for expedition in Expedition.objects.filter(status__in=ACTIVE, ends_at__lte=now):
        finish_expedition(expedition.pk)
    for expedition in Expedition.objects.filter(pick_until__lte=now):
        give_late_cards(expedition.pk)
