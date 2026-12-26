from datetime import timedelta
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from members.balance import change_balance, get_balance
from members.models import BalanceReason, Member
from expeditions.models import Comment, Expedition, Kind, Participant, Status


class ExpeditionTests(APITestCase):
    def setUp(self):
        self.leader = Member.objects.create_user(
            username="leader", email="leader@test.com", password="password123"
        )
        self.user = Member.objects.create_user(
            username="member1", email="member1@test.com", password="password123"
        )
        self.other = Member.objects.create_user(
            username="member2", email="member2@test.com", password="password123"
        )
        change_balance(self.user, 100, BalanceReason.START)
        now = timezone.now()
        self.expedition = Expedition.objects.create(
            leader=self.leader,
            title="Test",
            description="Desc",
            kind=Kind.OTHER,
            status=Status.OPEN,
            latitude=49.8397,
            longitude=24.0297,
            starts_at=now + timedelta(days=1),
            ends_at=now + timedelta(days=2),
            max_members=2,
        )
        Participant.objects.create(expedition=self.expedition, member=self.leader)
        self.list_url = reverse("expedition-list")
        self.join_url = reverse("expedition-join", args=[self.expedition.id])
        self.leave_url = reverse("expedition-leave", args=[self.expedition.id])
        self.comment_url = reverse("expedition-comment", args=[self.expedition.id])
        self.cancel_url = reverse("expedition-cancel", args=[self.expedition.id])
        self.delete_url = reverse("expedition-delete", args=[self.expedition.id])

    def test_list_expeditions(self):
        self.assertEqual(self.client.get(self.list_url).status_code, status.HTTP_403_FORBIDDEN)
        self.client.force_authenticate(user=self.user)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["participants_count"], 1)
        self.assertFalse(response.data[0]["joined"])

    def test_join_success(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(self.join_url, {"investment": 10})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["joined"])
        self.assertEqual(response.data["participants_count"], 2)

    def test_join_twice_fails(self):
        self.client.force_authenticate(user=self.user)
        self.client.post(self.join_url, {"investment": 10})
        response = self.client.post(self.join_url, {"investment": 10})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_join_full_fails(self):
        Participant.objects.create(expedition=self.expedition, member=self.user)
        self.client.force_authenticate(user=self.other)
        response = self.client.post(self.join_url, {"investment": 10})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_join_finished_or_cancelled_fails(self):
        self.client.force_authenticate(user=self.user)
        for bad_status in [Status.FINISHED, Status.CANCELLED]:
            self.expedition.status = bad_status
            self.expedition.save()
            response = self.client.post(self.join_url, {"investment": 10})
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_leave_expedition(self):
        self.client.force_authenticate(user=self.user)
        self.assertEqual(
            self.client.post(self.leave_url).status_code, status.HTTP_400_BAD_REQUEST
        )
        self.client.post(self.join_url, {"investment": 10})
        response = self.client.post(self.leave_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["joined"])
        self.assertEqual(response.data["participants_count"], 1)

    def test_comments(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(self.comment_url, {"text": "Hi"})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["text"], "Hi")
        self.assertEqual(Comment.objects.count(), 1)
        get_response = self.client.get(self.comment_url)
        self.assertEqual(get_response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(get_response.data), 1)

    def test_full_status_on_join_and_reopen_on_leave(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(self.join_url, {"investment": 10})
        self.assertEqual(response.data["status"], Status.FULL)

        response = self.client.post(self.leave_url)
        self.assertEqual(response.data["status"], Status.OPEN)

    def test_leader_cannot_leave_expedition(self):
        self.client.force_authenticate(user=self.leader)
        response = self.client.post(self.leave_url)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cancel_expedition(self):
        self.client.force_authenticate(user=self.user)
        self.assertEqual(self.client.post(self.cancel_url).status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.leader)
        response = self.client.post(self.cancel_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], Status.CANCELLED)

    def test_delete_expedition(self):
        self.client.force_authenticate(user=self.user)
        self.assertEqual(self.client.delete(self.delete_url).status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.leader)
        response = self.client.delete(self.delete_url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Expedition.objects.filter(id=self.expedition.id).exists())

    def test_delete_returns_coins(self):
        self.client.force_authenticate(user=self.user)
        self.client.post(self.join_url, {"investment": 30})

        self.client.force_authenticate(user=self.leader)
        self.client.delete(self.delete_url)
        self.assertEqual(get_balance(self.user), 100)
