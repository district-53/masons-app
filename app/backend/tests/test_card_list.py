from collections import Counter
from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase

from cards.card_list import CARDS
from cards.models import Card
from cards.services import pick_random_card
from cards.stories import STORIES
from members.models import Member


class CardListTests(TestCase):
    def test_rarities_are_spread(self):
        rarities = Counter(card[2] for card in CARDS)

        self.assertEqual(rarities, {"common": 50, "rare": 27, "epic": 16, "legendary": 7})

    @patch("urllib.request.urlopen")
    def test_all_seeded_cards_are_valid(self, mock_urlopen):
        mock_urlopen.return_value.__enter__.return_value.read.return_value = b"fake-img"
        call_command("seed")

        for card in Card.objects.all():
            card.full_clean()  # checks the type, the rarity and the length of the text

    @patch("urllib.request.urlopen")
    def test_member_reads_the_story_in_the_collection(self, mock_urlopen):
        mock_urlopen.return_value.__enter__.return_value.read.return_value = b"fake-img"
        call_command("seed")
        self.client.force_login(Member.objects.get(email="owl@mason.org"))

        card = self.client.get("/api/member/me/").json()["cards"][0]

        self.assertEqual(card["story"], STORIES["Carpathian Yeti"])

    @patch("urllib.request.urlopen")
    def test_legendary_cards_are_about_5_percent(self, mock_urlopen):
        mock_urlopen.return_value.__enter__.return_value.read.return_value = b"fake-img"
        call_command("seed")

        picked = Counter(pick_random_card().rarity for _ in range(1000))

        self.assertGreater(picked["common"], picked["rare"])
        self.assertGreater(picked["legendary"], 15)
