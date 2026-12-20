import json
import urllib.error
from unittest.mock import patch

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from members.models import Invite, Member
from notifications.email import EmailNotSent, deliver


@override_settings(MAILER_URL="http://mailer:8080")
class MailerTests(TestCase):
    @patch("notifications.email.urllib.request.urlopen")
    def test_email_goes_to_mailer(self, urlopen):
        deliver("new@example.com", "Invite", "<p>Hi</p>", "Hi")

        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, "http://mailer:8080/send")
        self.assertEqual(json.loads(request.data)["to"], "new@example.com")

    @patch("notifications.email.urllib.request.urlopen", side_effect=urllib.error.URLError("refused"))
    def test_mailer_down_raises(self, urlopen):
        with self.assertRaises(EmailNotSent):
            deliver("new@example.com", "Invite", "<p>Hi</p>", "Hi")

    @patch("notifications.email.urllib.request.urlopen", side_effect=urllib.error.URLError("refused"))
    def test_invite_is_not_saved_when_email_fails(self, urlopen):
        member = Member.objects.create_user("jon", "jon@example.com", "password")
        client = APIClient()
        client.force_authenticate(member)

        response = client.post("/api/invites/", {"email": "new@example.com"})

        self.assertEqual(response.status_code, 502)
        self.assertFalse(Invite.objects.exists())
