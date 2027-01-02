from django.db import transaction
from django.utils import timezone
from datetime import timedelta
from rest_framework.exceptions import ValidationError

from cards.models import Card, CollectionItem
from members.balance import change_balance, get_balance
from members.models import Member, BalanceReason

from .models import Duel, DuelCard, DuelRound, DuelStatus

DUEL_ROUNDS = 5
MIN_COLLECTION_CARDS = 5
DUEL_STAKE = 10
DUEL_TIMEOUT = timedelta(days=3)


def card_power(card: Card) -> int:
    return card.attack + card.health


def _validate_deck_selection(member: Member, card_ids: list[int], total_rounds: int) -> list[Card]:
    if len(card_ids) != total_rounds:
        raise ValidationError(
            {"card_ids": f"You must pick exactly {total_rounds} cards for the duel."}
        )
    if len(set(card_ids)) != len(card_ids):
        raise ValidationError(
            {"card_ids": "Each card can only be picked once for a duel."}
        )

    total_owned = CollectionItem.objects.filter(member=member).count()
    if total_owned < MIN_COLLECTION_CARDS:
        raise ValidationError(
            {"detail": f"{member.username} needs at least {MIN_COLLECTION_CARDS} cards in their collection to duel."}
        )

    owned_ids = set(
        CollectionItem.objects.filter(member=member, card_id__in=card_ids).values_list(
            "card_id", flat=True
        )
    )
    missing = sorted(set(card_ids) - owned_ids)
    if missing:
        raise ValidationError(
            {"card_ids": f"These cards are not in your collection: {missing}."}
        )

    return list(Card.objects.filter(id__in=card_ids))

def cancel_expired_duels():
    deadline = timezone.now() - DUEL_TIMEOUT
    expired_duels = Duel.objects.filter(
        status=DuelStatus.ACTIVE,
        started_at__lt=deadline,
    )
    for duel in expired_duels:
        duel.status = DuelStatus.CANCELLED
        duel.finished_at = timezone.now()
        duel.save(update_fields=["status", "finished_at"])
        change_balance(duel.challenger, duel.stake, BalanceReason.DUEL_REFUND)
        change_balance(duel.opponent, duel.stake, BalanceReason.DUEL_REFUND)

@transaction.atomic
def create_duel(challenger: Member, opponent: Member, card_ids: list[int], total_rounds: int = DUEL_ROUNDS) -> Duel:
    if challenger.pk == opponent.pk:
        raise ValidationError({"opponent_id": "You cannot start a duel against yourself."})

    opponent_total = CollectionItem.objects.filter(member=opponent).count()
    if opponent_total < MIN_COLLECTION_CARDS:
        raise ValidationError(
            {"detail": f"{opponent.username} needs at least {MIN_COLLECTION_CARDS} cards in their collection to duel."}
        )

    cards = _validate_deck_selection(challenger, card_ids, total_rounds)

    if get_balance(challenger) < DUEL_STAKE:
        raise ValidationError({"detail": f"You need at least {DUEL_STAKE} coins to start a duel."})

    duel = Duel.objects.create(
        challenger=challenger,
        opponent=opponent,
        status=DuelStatus.PENDING,
        total_rounds=total_rounds,
        current_round=1,
        stake=DUEL_STAKE,
    )
    DuelCard.objects.bulk_create(
        [DuelCard(duel=duel, member=challenger, card=card) for card in cards]
    )
    change_balance(challenger, -DUEL_STAKE, BalanceReason.DUEL_STAKE)
    return duel


@transaction.atomic
def accept_duel(duel: Duel, opponent: Member, card_ids: list[int]) -> Duel:
    duel = Duel.objects.select_for_update().get(pk=duel.pk)
    if duel.opponent_id != opponent.pk:
        raise ValidationError({"detail": "Only the challenged opponent can accept this duel."})
    if duel.status != DuelStatus.PENDING:
        raise ValidationError({"detail": "This duel is no longer pending."})

    cards = _validate_deck_selection(opponent, card_ids, duel.total_rounds)

    if get_balance(opponent) < duel.stake:
        raise ValidationError({"detail": f"You need at least {duel.stake} coins to accept this duel."})

    DuelCard.objects.bulk_create(
        [DuelCard(duel=duel, member=opponent, card=card) for card in cards]
    )
    change_balance(opponent, -duel.stake, BalanceReason.DUEL_STAKE)
    duel.status = DuelStatus.ACTIVE
    duel.current_round = 1
    duel.started_at = timezone.now()
    duel.save(update_fields=["status", "current_round", "started_at"])
    return duel


@transaction.atomic
def decline_duel(duel: Duel, member: Member) -> Duel:
    duel = Duel.objects.select_for_update().get(pk=duel.pk)
    if member.pk not in (duel.challenger_id, duel.opponent_id):
        raise ValidationError({"detail": "You are not a participant of this duel."})
    if duel.status != DuelStatus.PENDING:
        raise ValidationError({"detail": "Only pending duels can be declined or cancelled."})

    duel.status = DuelStatus.CANCELLED
    duel.finished_at = timezone.now()
    duel.save(update_fields=["status", "finished_at"])
    change_balance(duel.challenger, duel.stake, BalanceReason.DUEL_REFUND)
    return duel


def _resolve_round(duel: Duel, duel_round: DuelRound) -> None:
    c_card = duel_round.challenger_card
    o_card = duel_round.opponent_card
    c_power = card_power(c_card)
    o_power = card_power(o_card)

    if c_power > o_power or (c_power == o_power and c_card.attack > o_card.attack):
        duel_round.winner = duel.challenger
        duel.challenger_score += 1
    elif o_power > c_power or (o_power == c_power and o_card.attack > c_card.attack):
        duel_round.winner = duel.opponent
        duel.opponent_score += 1
    else:
        duel_round.winner = None

    duel_round.resolved = True
    duel_round.save(update_fields=["winner", "resolved"])

    if duel.current_round >= duel.total_rounds:
        duel.status = DuelStatus.FINISHED
        duel.finished_at = timezone.now()
        if duel.challenger_score > duel.opponent_score:
            duel.winner = duel.challenger
            change_balance(duel.challenger, duel.stake * 2, BalanceReason.DUEL_WIN)
        elif duel.opponent_score > duel.challenger_score:
            duel.winner = duel.opponent
            change_balance(duel.opponent, duel.stake * 2, BalanceReason.DUEL_WIN)
        else:
            duel.winner = None
            change_balance(duel.challenger, duel.stake, BalanceReason.DUEL_REFUND)
            change_balance(duel.opponent, duel.stake, BalanceReason.DUEL_REFUND)
        duel.save(
            update_fields=[
                "challenger_score",
                "opponent_score",
                "status",
                "winner",
                "finished_at",
            ]
        )
    else:
        duel.current_round += 1
        duel.save(
            update_fields=["challenger_score", "opponent_score", "current_round"]
        )


@transaction.atomic
def play_round_card(duel: Duel, member: Member, card_id: int) -> Duel:
    duel = Duel.objects.select_for_update().get(pk=duel.pk)
    if duel.status != DuelStatus.ACTIVE:
        raise ValidationError({"detail": "This duel is not active."})
    if member.pk not in (duel.challenger_id, duel.opponent_id):
        raise ValidationError({"detail": "You are not a participant of this duel."})

    is_challenger = member.pk == duel.challenger_id
    duel_card = (
        DuelCard.objects.select_for_update()
        .select_related("card")
        .filter(duel=duel, member=member, card_id=card_id)
        .first()
    )
    if duel_card is None:
        raise ValidationError({"card_id": "This card is not in your duel deck."})
    if duel_card.played_round is not None:
        raise ValidationError({"card_id": "You have already played this card."})

    duel_round, _ = DuelRound.objects.select_for_update().get_or_create(
        duel=duel, round_number=duel.current_round
    )

    if is_challenger:
        if duel_round.challenger_card_id is not None:
            raise ValidationError({"detail": "You already played a card this round."})
        duel_round.challenger_card = duel_card.card
    else:
        if duel_round.opponent_card_id is not None:
            raise ValidationError({"detail": "You already played a card this round."})
        duel_round.opponent_card = duel_card.card

    duel_card.played_round = duel.current_round
    duel_card.save(update_fields=["played_round"])
    duel_round.save(update_fields=["challenger_card", "opponent_card"])

    if duel_round.challenger_card_id is not None and duel_round.opponent_card_id is not None:
        _resolve_round(duel, duel_round)

    return duel
