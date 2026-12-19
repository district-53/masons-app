from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from expeditions.emails import expedition_details, send_expedition_cancelled_email, send_expedition_new_email
from expeditions.models import Expedition, Participant
from members.models import Member
from notifications.email import render_email


class ExpeditionEmailTests(TestCase):
    def setUp(self):
        self.leader = Member.objects.create_user("leader", "leader@example.com", "password")
        self.anna = Member.objects.create_user("anna", "anna@example.com", "password")
        self.bob = Member.objects.create_user("bob", "bob@example.com", "password", gets_news=False)
        self.expedition = Expedition.objects.create(
            leader=self.leader,
            title="Yeti in Carpathians",
            latitude=48.16,
            longitude=24.5,
            starts_at=timezone.now() + timedelta(days=1),
            ends_at=timezone.now() + timedelta(days=2),
        )

    def test_new_expedition_goes_to_members_with_news(self):
        with patch("expeditions.emails.send_email") as send:
            send_expedition_new_email(self.expedition)

        to, template, data = send.call_args.args
        self.assertEqual(send.call_count, 1)
        self.assertEqual((to, template), ("anna@example.com", "expedition_new"))
        self.assertTrue(data["link"].endswith(f"/expedition/{self.expedition.id}"))


    def test_cancelled_expedition_goes_to_participants(self):
        Participant.objects.create(expedition=self.expedition, member=self.leader)
        Participant.objects.create(expedition=self.expedition, member=self.bob)
        with patch("expeditions.emails.send_email") as send:
            send_expedition_cancelled_email(self.expedition)

        to, template, data = send.call_args.args
        self.assertEqual(send.call_count, 1)
        self.assertEqual((to, template), ("bob@example.com", "expedition_cancelled"))


    def test_all_templates_render(self):
        context = {
            **expedition_details(self.expedition),
            "name": "anna",
            "password": "12BE5D",
            "invited_by": "jon",
            "expires_at": timezone.now(),
        }
        for template in ["invite", "expedition_new", "expedition_cancelled"]:
            subject, html, text = render_email(template, context)
            self.assertTrue(subject)
            self.assertIn("District 53", html)
            self.assertTrue(text.strip())
