from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from members.models import Member, Rank
from votings.models import Vote, Voting, VotingStatus


class VotingAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.bronze = Member.objects.create_user(
            email="bronze@example.com",
            username="bronze_user",
            password="password123",
            rank=Rank.BRONZE,
        )
        self.silver_1 = Member.objects.create_user(
            email="s1@example.com",
            username="silver_1",
            password="password123",
            rank=Rank.SILVER,
        )
        self.silver_2 = Member.objects.create_user(
            email="s2@example.com",
            username="silver_2",
            password="password123",
            rank=Rank.SILVER,
        )
        self.silver_3 = Member.objects.create_user(
            email="s3@example.com",
            username="silver_3",
            password="password123",
            rank=Rank.SILVER,
        )
        self.gold = Member.objects.create_user(
            email="gold@example.com",
            username="gold_user",
            password="password123",
            rank=Rank.GOLD,
        )

    def test_requires_authentication(self):
        self.assertEqual(self.client.get("/api/votings/").status_code, 403)
        self.assertEqual(self.client.post("/api/votings/create/").status_code, 403)
        self.assertEqual(self.client.post("/api/votings/yes/").status_code, 403)
        self.assertEqual(self.client.post("/api/votings/no/").status_code, 403)

    def test_create_voting_auto_votes_yes_and_sets_48h(self):
        self.client.force_authenticate(user=self.bronze)
        response = self.client.post("/api/votings/create/")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], VotingStatus.ACTIVE)

        voting = Voting.objects.get(pk=response.data["voting_id"])
        self.assertEqual(voting.member, self.bronze)
        self.assertEqual(voting.target_rank, Rank.SILVER)
        self.assertTrue(Vote.objects.filter(voting=voting, member=self.bronze, choice=True).exists())

        delta = voting.expires_at - voting.created_at
        self.assertAlmostEqual(delta.total_seconds(), 48 * 3600, delta=10)

    def test_only_one_active_voting_allowed(self):
        self.client.force_authenticate(user=self.bronze)
        self.assertEqual(self.client.post("/api/votings/create/").status_code, 201)

        self.client.force_authenticate(user=self.silver_1)
        response = self.client.post("/api/votings/create/")
        self.assertEqual(response.status_code, 409)

    def test_gold_cannot_create_voting(self):
        self.client.force_authenticate(user=self.gold)
        response = self.client.post("/api/votings/create/")
        self.assertEqual(response.status_code, 400)

    def test_get_voting_returns_voted_flag_and_eligible_counts(self):
        self.client.force_authenticate(user=self.bronze)
        self.client.post("/api/votings/create/")

        resp_candidate = self.client.get("/api/votings/")
        self.assertEqual(resp_candidate.status_code, 200)
        self.assertTrue(resp_candidate.data["voted"])
        # eligible for silver: 3 silver + 1 gold = 4, required 75% = 3
        self.assertEqual(resp_candidate.data["total_members"], 4)
        self.assertEqual(resp_candidate.data["required_votes"], 3)

        self.client.force_authenticate(user=self.silver_1)
        resp_other = self.client.get("/api/votings/")
        self.assertEqual(resp_other.status_code, 200)
        self.assertFalse(resp_other.data["voted"])

    def test_ineligible_rank_cannot_vote(self):
        other_bronze = Member.objects.create_user(
            email="bronze2@example.com",
            username="bronze_2",
            password="password123",
            rank=Rank.BRONZE,
        )
        self.client.force_authenticate(user=self.bronze)
        self.client.post("/api/votings/create/")

        self.client.force_authenticate(user=other_bronze)
        response = self.client.post("/api/votings/yes/")
        self.assertEqual(response.status_code, 403)

    def test_cannot_change_vote(self):
        self.client.force_authenticate(user=self.bronze)
        self.client.post("/api/votings/create/")

        self.client.force_authenticate(user=self.silver_1)
        self.assertEqual(self.client.post("/api/votings/no/").status_code, 200)
        self.assertEqual(self.client.post("/api/votings/yes/").status_code, 409)

    def test_voting_passes_and_promotes_member_when_threshold_reached(self):
        self.client.force_authenticate(user=self.bronze)
        self.client.post("/api/votings/create/")  # 1 yes (candidate)

        self.client.force_authenticate(user=self.silver_1)
        r1 = self.client.post("/api/votings/yes/")  # 2 yes
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r1.data["status"], VotingStatus.ACTIVE)

        self.client.force_authenticate(user=self.silver_2)
        r2 = self.client.post("/api/votings/yes/")  # 3 yes -> 75% of 4 reached
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2.data["status"], VotingStatus.PASSED)

        self.bronze.refresh_from_db()
        self.assertEqual(self.bronze.rank, Rank.SILVER)

    def test_voting_expires_after_deadline(self):
        self.client.force_authenticate(user=self.bronze)
        resp = self.client.post("/api/votings/create/")
        voting = Voting.objects.get(pk=resp.data["voting_id"])
        voting.expires_at = timezone.now() - timedelta(minutes=1)
        voting.save(update_fields=["expires_at"])

        get_resp = self.client.get("/api/votings/")
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(get_resp.data["status"], VotingStatus.EXPIRED)

    def test_auto_passes_when_no_eligible_voters_exist(self):
        Member.objects.filter(rank__in=[Rank.SILVER, Rank.GOLD]).delete()

        self.client.force_authenticate(user=self.bronze)
        response = self.client.post("/api/votings/create/")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], VotingStatus.PASSED)

        self.bronze.refresh_from_db()
        self.assertEqual(self.bronze.rank, Rank.SILVER)
