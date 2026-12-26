from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from cards.models import Card, CollectionItem, TradeItem, TradeRequest
from expeditions.models import Comment, Expedition, Participant
from members.models import Invite, Member
from members.services import create_invite, register_member

URL = "/api/auth/me/"
PASSWORD = "Str0ng!Pass"


class DeleteAccountTests(TestCase):
    def setUp(self):
        self.member = Member.objects.create_user("leaver", "leaver@example.com", PASSWORD)
        self.other = Member.objects.create_user("other", "other@example.com", PASSWORD)
        self.client = APIClient()
        self.client.login(email="leaver@example.com", password=PASSWORD)

    def expedition(self, leader):
        now = timezone.now()
        return Expedition.objects.create(
            leader=leader, title="Trip", latitude=50, longitude=30,
            starts_at=now, ends_at=now + timedelta(days=1),
        )

    def delete(self, password=PASSWORD):
        return self.client.delete(URL, {"password": password}, format="json")

    def test_requires_login(self):
        response = APIClient().delete(URL, {"password": PASSWORD}, format="json")
        self.assertIn(response.status_code, (401, 403))
        self.assertEqual(Member.objects.count(), 2)

    def test_wrong_or_missing_password_keeps_account(self):
        self.assertEqual(self.delete("wrong").status_code, 400)
        self.assertEqual(self.delete("").status_code, 400)
        self.assertEqual(self.client.delete(URL).status_code, 400)
        self.assertTrue(Member.objects.filter(pk=self.member.pk).exists())

    def test_deletes_only_own_data(self):
        card = Card.objects.create(name="Card", description="d", rarity="common", picture="p.png")
        trip = self.expedition(self.other)
        for m in (self.member, self.other):
            CollectionItem.objects.create(member=m, card=card, expedition=trip)
            Participant.objects.create(member=m, expedition=trip)
            Comment.objects.create(author=m, expedition=trip, text="hi")
        for sender, receiver in ((self.member, self.other), (self.other, self.member)):
            trade = TradeRequest.objects.create(sender=sender, receiver=receiver)
            TradeItem.objects.create(trade_request=trade, card=card, offered=True)
        expires = timezone.now() + timedelta(days=1)
        Invite.objects.create(email="new@example.com", invited_by=self.member, expires_at=expires)
        Invite.objects.create(
            email=self.other.email, invited_by=self.member, used_by=self.other, expires_at=expires
        )

        self.assertEqual(self.delete().status_code, 204)

        self.assertEqual(list(Member.objects.all()), [self.other])
        self.assertEqual(CollectionItem.objects.get().member, self.other)
        self.assertEqual(Participant.objects.get().member, self.other)
        self.assertEqual(Comment.objects.get().author, self.other)
        self.assertFalse(TradeRequest.objects.exists())
        self.assertFalse(TradeItem.objects.exists())
        self.assertFalse(Invite.objects.exists())
        self.assertTrue(Card.objects.filter(pk=card.pk).exists())

    def test_session_ends_and_login_stops_working(self):
        second_device = APIClient()
        second_device.login(email="leaver@example.com", password=PASSWORD)

        self.assertEqual(self.delete().status_code, 204)

        self.assertIn(self.client.get(URL).status_code, (401, 403))
        self.assertIn(second_device.get(URL).status_code, (401, 403))
        self.assertFalse(APIClient().login(email="leaver@example.com", password=PASSWORD))

    @patch("members.services.next_password_change", return_value=timezone.now() + timedelta(days=1))
    @patch("members.services.send_invite_email")
    def test_same_email_can_register_again(self, _send, _change):
        email = "again@example.com"
        first = register_member(create_invite(email, self.other).pk, "again", PASSWORD)
        self.client.force_login(first)
        self.assertEqual(self.delete().status_code, 204)

        second = register_member(create_invite(email, self.other).pk, "again", PASSWORD)
        self.assertNotEqual(second.pk, first.pk)
        self.assertEqual(second.email, email)
