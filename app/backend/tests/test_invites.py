from datetime import datetime, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.test import TestCase
from django.utils import timezone
from members.models import Invite, Member
from members.services import next_password_change
from rest_framework.test import APITestCase

KYIV = ZoneInfo("Europe/Kyiv")


def at(day, hour, minute=0):
    return datetime(2026, 12, day, hour, minute, tzinfo=KYIV)


class NextPasswordChangeTests(TestCase):
    def test_evening_gives_next_midnight(self):
        with patch("django.utils.timezone.now", return_value=at(17, 23, 50)):
            self.assertEqual(next_password_change(), at(18, 0))

    def test_right_after_midnight_gives_the_next_one(self):
        with patch("django.utils.timezone.now", return_value=at(18, 0, 1)):
            self.assertEqual(next_password_change(), at(19, 0))


@patch("members.services.send_invite_email")
class CreateInviteTests(APITestCase):
    def setUp(self):
        self.jon = Member.objects.create_user("jon", "jon@example.com", "password")

    def test_member_invites(self, send):
        self.client.force_authenticate(self.jon)
        response = self.client.post("/api/invites/", {"email": "New@Example.com"})

        self.assertEqual(response.status_code, 201)
        invite = Invite.objects.get()
        self.assertEqual(invite.email, "new@example.com")
        self.assertEqual(invite.invited_by, self.jon)
        send.assert_called_once_with(invite)

    def test_token_is_not_in_the_answer(self, send):
        self.client.force_authenticate(self.jon)
        response = self.client.post("/api/invites/", {"email": "new@example.com"})

        self.assertEqual(set(response.data), {"email", "expires_at"})

    def test_invite_expires_with_the_daily_password(self, send):
        self.client.force_authenticate(self.jon)
        with patch("django.utils.timezone.now", return_value=at(17, 23, 50)):
            self.client.post("/api/invites/", {"email": "new@example.com"})

        self.assertEqual(Invite.objects.get().expires_at, at(18, 0))

    def test_guest_cannot_invite(self, send):
        response = self.client.post("/api/invites/", {"email": "new@example.com"})

        self.assertEqual(response.status_code, 403)
        self.assertFalse(Invite.objects.exists())
        send.assert_not_called()

    def test_cannot_invite_a_member(self, send):
        self.client.force_authenticate(self.jon)
        response = self.client.post("/api/invites/", {"email": "jon@example.com"})

        self.assertEqual(response.status_code, 400)
        send.assert_not_called()

    def test_bad_email(self, send):
        self.client.force_authenticate(self.jon)
        response = self.client.post("/api/invites/", {"email": "some_email"})

        self.assertEqual(response.status_code, 400)
        send.assert_not_called()

    def test_new_invite_replaces_the_old_one(self, send):
        self.client.force_authenticate(self.jon)
        self.client.post("/api/invites/", {"email": "new@example.com"})
        old_token = Invite.objects.get().token
        self.client.post("/api/invites/", {"email": "new@example.com"})

        self.assertEqual(Invite.objects.count(), 1)
        self.assertNotEqual(Invite.objects.get().token, old_token)


class CheckInviteTests(APITestCase):
    def setUp(self):
        self.jon = Member.objects.create_user("jon", "jon@example.com", "password")

    def invite(self, hours=24, used_by=None):
        return Invite.objects.create(
            email="new@example.com",
            invited_by=self.jon,
            expires_at=timezone.now() + timedelta(hours=hours),
            used_by=used_by,
        )

    def check(self, token):
        return self.client.get(f"/api/invites/{token}/")

    def test_open_invite_shows_its_email(self):
        response = self.check(self.invite().token)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "new@example.com")

    def test_used_invite(self):
        invite = self.invite(used_by=self.jon)
        response = self.check(invite.token)
        self.assertEqual(response.status_code, 404)

    def test_expired_invite(self):
        invite = self.invite(hours=-1)
        response = self.check(invite.token)
        self.assertEqual(response.status_code, 404)

    def test_unknown_token(self):
        response = self.check("not-a-real-token")
        self.assertEqual(response.status_code, 404)
