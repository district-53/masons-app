from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.test import override_settings
from rest_framework.test import APITransactionTestCase

from members.models import Member

PASSWORD = "S3cure-pass!42"
TEST_STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}


@override_settings(STORAGES=TEST_STORAGES)
class WipeTests(APITransactionTestCase):
    def setUp(self):
        Member.objects.create_user("owl", "owl@mason.org", PASSWORD)
        default_storage.save("cards/owl.webp", ContentFile(b"photo"))

    def press_button(self, password):
        return self.client.post("/api/auth/wipe/", {"password": password})

    def test_right_password_wipes_everything(self):
        self.client.login(email="owl@mason.org", password=PASSWORD)

        self.assertEqual(self.press_button(PASSWORD).status_code, 204)
        self.assertFalse(Member.objects.exists())
        self.assertFalse(default_storage.exists("cards/owl.webp"))

    def test_wrong_password_wipes_nothing(self):
        self.client.login(email="owl@mason.org", password=PASSWORD)

        self.assertEqual(self.press_button("wrong").status_code, 400)
        self.assertTrue(Member.objects.exists())
        self.assertTrue(default_storage.exists("cards/owl.webp"))

    def test_login_is_required(self):
        self.assertEqual(self.press_button(PASSWORD).status_code, 403)
        self.assertTrue(Member.objects.exists())
