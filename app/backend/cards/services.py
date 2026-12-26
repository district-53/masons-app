import random

from .models import Card, Rarity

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
    # first pick the rarity, then any card of this rarity
    rarities = list({card.rarity for card in cards})
    weights = [RARITY_WEIGHTS[rarity] for rarity in rarities]
    rarity = random.choices(rarities, weights=weights)[0]
    return random.choice([card for card in cards if card.rarity == rarity])
