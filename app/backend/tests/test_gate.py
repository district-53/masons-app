from datetime import datetime, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from gate.models import DailyPassword
from gate.services import current_password, next_password_change
from members.emails import send_invite_email
from members.models import Invite, Member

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


class DailyPasswordTests(TestCase):
    def test_same_password_all_day(self):
        with patch("django.utils.timezone.now", return_value=at(17, 9)):
            first = current_password()
        with patch("django.utils.timezone.now", return_value=at(17, 23)):
            second = current_password()

        self.assertEqual(first, second)
        self.assertEqual(DailyPassword.objects.count(), 1)

    def test_new_password_after_midnight(self):
        with patch("django.utils.timezone.now", return_value=at(17, 23, 59)):
            yesterday = current_password()
        with patch("django.utils.timezone.now", return_value=at(18, 0, 1)):
            today = current_password()

        self.assertNotEqual(yesterday.pk, today.pk)
        self.assertEqual(today.valid_until, at(19, 0))



class GateTests(APITestCase):
    def setUp(self):
        self.jon = Member.objects.create_user("jon", "jon@example.com", "password")
        self.invite = Invite.objects.create(
            email="new@example.com", invited_by=self.jon, expires_at=timezone.now() + timedelta(hours=24)
        )

    def enter(self, password=None, invite=None):
        return self.client.post(
            "/api/gate/",
            {"invite": invite or self.invite.token, "password": password or current_password().value},
        )

    def attempts(self):
        self.invite.refresh_from_db()
        return self.invite.failed_attempts

    def test_right_password_lets_in(self):
        response = self.enter()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"passed": True})
        self.assertEqual(self.client.get(f"/api/invites/{self.invite.token}/").status_code, 200)

    def test_wrong_password(self):
        response = self.enter(password="WRONG")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["detail"], "Wrong password.")
        self.assertEqual(self.attempts(), 1)
        self.assertEqual(self.client.get(f"/api/invites/{self.invite.token}/").status_code, 403)

    def test_three_wrong_passwords_close_the_invite(self):
        for _ in range(3):
            self.enter(password="WRONG1")

        self.assertEqual(self.attempts(), 3)
        self.assertEqual(self.enter().status_code, 404)

    def test_no_invite(self):
        response = self.client.post("/api/gate/", {"password": current_password().value})

        self.assertEqual(response.status_code, 404)

    def test_used_invite(self):
        self.invite.used_by = self.jon
        self.invite.save()

        self.assertEqual(self.enter().status_code, 404)

    def test_expired_invite(self):
        self.invite.expires_at = timezone.now() - timedelta(minutes=1)
        self.invite.save()

        self.assertEqual(self.enter().status_code, 404)

    def test_pass_ends_at_midnight(self):
        with patch("django.utils.timezone.now", return_value=at(17, 23, 50)):
            self.invite.expires_at = at(19, 0)
            self.invite.save()
            self.enter()
        with patch("django.utils.timezone.now", return_value=at(18, 0, 5)):
            response = self.client.get(f"/api/invites/{self.invite.token}/")

        self.assertEqual(response.status_code, 403)

    def test_member_needs_no_pass(self):
        self.client.force_authenticate(self.jon)

        self.assertEqual(self.client.get(f"/api/invites/{self.invite.token}/").status_code, 200)

    def test_member_is_not_a_guest(self):
        self.client.force_authenticate(self.jon)

        self.assertEqual(self.client.get(f"/api/invites/{self.invite.token}/").status_code, 403)


class InviteEmailTests(TestCase):
    def test_email_has_the_gate_link_and_the_password(self):
        jon = Member.objects.create_user("jon", "jon@example.com", "password")
        invite = Invite.objects.create(
            email="new@example.com", invited_by=jon, expires_at=timezone.now() + timedelta(hours=24)
        )
        with patch("members.emails.send_email") as send:
            send_invite_email(invite)

        to, template, data = send.call_args.args
        self.assertEqual((to, template), ("new@example.com", "invite"))
        self.assertTrue(data["link"].endswith(f"/authorization/code?invite={invite.token}"))
        self.assertEqual(data["password"], current_password().value)
