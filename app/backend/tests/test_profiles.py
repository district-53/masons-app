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

    def test_members_search_is_partial_and_case_insensitive(self):
        self.ivan.first_name = "Ivan"
        self.ivan.last_name = "Petrenko"
        self.ivan.save()
        self.client.force_authenticate(self.jon)

        response = self.client.get("/api/members/?search=iv")

        self.assertEqual(response.status_code, 200)
        self.assertEqual([member["id"] for member in response.data], [self.ivan.pk])

    def test_members_list_returns_all_members_without_search(self):
        self.client.force_authenticate(self.jon)

        response = self.client.get("/api/members/")

        self.assertEqual(response.status_code, 200)
        self.assertCountEqual(
            [member["id"] for member in response.data],
            [self.jon.pk, self.ivan.pk],
        )

    def test_new_member_is_bronze(self):
        self.assertEqual(self.jon.rank, "bronze")

    def test_rank_is_in_the_profile_and_the_members_list(self):
        self.ivan.rank = "gold"
        self.ivan.save()
        self.client.force_authenticate(self.jon)

        profile = self.client.get(f"/api/member/{self.ivan.pk}/")
        members = self.client.get("/api/members/?search=ivan")

        self.assertEqual(profile.data["rank"], "gold")
        self.assertEqual(members.data[0]["rank"], "gold")

    def test_member_cannot_change_his_rank(self):
        self.client.force_authenticate(self.jon)

        self.client.post("/api/auth/me/", {"email": "jon@example.com", "rank": "gold"}, format="json")

        self.jon.refresh_from_db()
        self.assertEqual(self.jon.rank, "bronze")
