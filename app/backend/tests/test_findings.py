from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from findings.models import Finding, Type
from members.models import Member


class FindingsTests(APITestCase):
    def setUp(self):
        self.u1 = Member.objects.create_user(
            username="alice",
            email="alice@gmail.com",
            password="Pass1234",
        )
        self.u2 = Member.objects.create_user(
            username="bob",
            email="bob@gmail.com",
            password="Pass1234",
        )
        self.client.force_authenticate(user=self.u1)
        self.finding = Finding.objects.create(
            founder=self.u1,
            title="Old Coin",
            description="Found near the purple river",
            type=Type.RELIC,
            latitude="49.839700",
            longitude="24.029700",
            found_at=timezone.now(),
        )

    def test_list_findings(self):
        res = self.client.get(reverse("finding-list"))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

    def test_create_finding(self):
        data = {
            "title": "Stone Map",
            "description": "Old stone",
            "type": Type.DOCUMENT,
            "latitude": "49.840000",
            "longitude": "24.030000",
            "found_at": timezone.now().isoformat(),
        }
        res = self.client.post(reverse("finding-list"), data, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Finding.objects.count(), 2)

    def test_create_finding_invalid(self):
        res = self.client.post(reverse("finding-list"), {"title": ""}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_view_finding_detail(self):
        res = self.client.get(reverse("finding-detail", args=[self.finding.id]))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["title"], "Old Coin")

    def test_delete_own_finding(self):
        res = self.client.delete(reverse("finding-delete", args=[self.finding.id]))
        self.assertEqual(res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Finding.objects.filter(id=self.finding.id).exists())

    def test_delete_other_users_finding_forbidden(self):
        other_finding = Finding.objects.create(
            founder=self.u2,
            title="Bob Relic",
            type=Type.RELIC,
            latitude="49.839700",
            longitude="24.029700",
            found_at=timezone.now(),
        )
        res = self.client.delete(reverse("finding-delete", args=[other_finding.id]))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Finding.objects.filter(id=other_finding.id).exists())
