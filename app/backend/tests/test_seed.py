from django.core.management import call_command
from django.test import TestCase

from cards.card_list import CARDS
from cards.models import Card, CollectionItem
from expeditions.models import Expedition
from members.models import Invite, Member


class SeedTest(TestCase):
    def test_seed(self):
        call_command("seed")
        self.assertEqual(Member.objects.count(), 3)
        self.assertEqual(Expedition.objects.count(), 8)
        self.assertEqual(Card.objects.count(), len(CARDS))
        self.assertEqual(CollectionItem.objects.count(), 17)

        call_command("seed")
        self.assertEqual(Member.objects.count(), 3)
        self.assertEqual(Expedition.objects.count(), 8)
        self.assertEqual(Card.objects.count(), len(CARDS))
        self.assertEqual(CollectionItem.objects.count(), 17)
        self.assertTrue(Invite.objects.open().filter(email="test@example.com").exists())
