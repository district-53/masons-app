from rest_framework.test import APITestCase

from members.models import Member


class ProfileTests(APITestCase):
    def setUp(self):
        self.jon = Member.objects.create_user("jon", "jon@example.com", "password")
        self.ivan = Member.objects.create_user("ivan", "ivan@example.com", "password")

    def test_profiles_need_login(self):
        self.assertEqual(self.client.get("/api/member/me/").status_code, 403)
        self.assertEqual(self.client.get(f"/api/member/{self.ivan.pk}/").status_code, 403)

    def test_other_profile_has_no_email(self):
        self.client.force_authenticate(self.jon)

        response = self.client.get(f"/api/member/{self.ivan.pk}/")

        self.assertEqual(response.status_code, 200)
        self.assertNotIn("email", response.data)

    def test_hidden_collection_is_not_shown(self):
        self.ivan.collection_visible = False
        self.ivan.save()
        self.client.force_authenticate(self.jon)

        response = self.client.get(f"/api/member/{self.ivan.pk}/")

        self.assertEqual(response.data["cards"], [])
