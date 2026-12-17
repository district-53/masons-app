from django.core.management import call_command
from django.test import TestCase
from members.models import Member
from expeditions.models import Expedition
from cards.models import Card, CollectionItem


class SeedTest(TestCase):
    def test_seed(self):
        call_command("seed")
        self.assertEqual(Member.objects.count(), 3)
        self.assertEqual(Expedition.objects.count(), 3)
        self.assertEqual(Card.objects.count(), 3)
        self.assertEqual(CollectionItem.objects.count(), 3)

        call_command("seed")
        self.assertEqual(Member.objects.count(), 3)
        self.assertEqual(Expedition.objects.count(), 3)
        self.assertEqual(Card.objects.count(), 3)
        self.assertEqual(CollectionItem.objects.count(), 3)
        