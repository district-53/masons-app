from unittest.mock import MagicMock, patch

from django.core.management import call_command
from django.test import TestCase

from cards.card_list import CARDS
from cards.models import Card, CollectionItem
from expeditions.models import Expedition
from members.models import Invite, Member


class SeedTest(TestCase):
    @patch("cards.management.commands.seed.urllib.request.urlopen")
    def test_seed(self, mock_urlopen):
        mock_response = MagicMock()
        mock_response.read.return_value = b"fake-image"
        mock_urlopen.return_value.__enter__.return_value = mock_response

        call_command("seed")
        self.assertEqual(Member.objects.count(), 3)
        self.assertEqual(Expedition.objects.count(), 7)
        self.assertEqual(Card.objects.count(), len(CARDS))
        self.assertEqual(CollectionItem.objects.count(), 7)

        call_command("seed")
        self.assertEqual(Member.objects.count(), 3)
        self.assertEqual(Expedition.objects.count(), 7)
        self.assertEqual(Card.objects.count(), len(CARDS))
        self.assertEqual(CollectionItem.objects.count(), 7)
        self.assertTrue(Invite.objects.open().filter(email="test@example.com").exists())
