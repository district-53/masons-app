import random

from django.db import transaction

from .models import Card, CollectionItem, Rarity

RARITY_WEIGHTS = {
    Rarity.COMMON: 60,
    Rarity.RARE: 25,
    Rarity.EPIC: 10,
    Rarity.LEGENDARY: 5,
}


def pick_random_card():
    cards = list(Card.objects.all())
    if not cards:
        return None
    weights = []
    for card in cards:
        weights.append(RARITY_WEIGHTS.get(card.rarity, 1))
    return random.choices(cards, weights=weights, k=1)[0]


@transaction.atomic
def reward_expedition_participants(expedition):
    participants = expedition.participants.select_related("member")
    rewards = []
    for participant in participants:
        if CollectionItem.objects.filter(expedition=expedition, member=participant.member).exists():
            continue
        card = pick_random_card()
        if card is None:
            break
        item = CollectionItem.objects.create(
            member=participant.member,
            card=card,
            expedition=expedition,
        )
        rewards.append(item)
    return rewards
