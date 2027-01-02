from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from cards.models import Card, CollectionItem
from duels.models import DuelStatus, Duel
from members.models import Member, BalanceChange, BalanceReason
from members.balance import change_balance, get_balance

class DuelApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.p1 = Member.objects.create_user(email="p1@test.com", username="p1", password="Password123!")
        self.p2 = Member.objects.create_user(email="p2@test.com", username="p2", password="Password123!")
        self.p3 = Member.objects.create_user(email="p3@test.com", username="p3", password="Password123!")
        change_balance(self.p1, 100, BalanceReason.START)
        change_balance(self.p2, 100, BalanceReason.START)

        self.p1_cards = []
        self.p2_cards = []
        for i in range(5):
            c1 = Card.objects.create(
                name=f"Hero Strong {i}",
                description="Strong card",
                rarity="rare",
                type="creature",
                attack=5 + i,
                health=5,
            )
            c2 = Card.objects.create(
                name=f"Hero Weak {i}",
                description="Weak card",
                rarity="common",
                type="creature",
                attack=2 + i,
                health=2,
            )
            CollectionItem.objects.create(member=self.p1, card=c1)
            CollectionItem.objects.create(member=self.p2, card=c2)
            self.p1_cards.append(c1)
            self.p2_cards.append(c2)

    def test_cannot_start_duel_with_less_than_five_cards(self):
        # p3 has 0 cards
        self.client.force_authenticate(user=self.p1)
        resp = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p3.id, "card_ids": [c.id for c in self.p1_cards]},
            format="json",
        )
        self.assertEqual(resp.status_code, 400)

    def test_full_five_round_duel_with_hidden_cards(self):
        # 1. Challenger creates duel
        self.client.force_authenticate(user=self.p1)
        create_resp = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": [c.id for c in self.p1_cards]},
            format="json",
        )
        self.assertEqual(create_resp.status_code, 201)
        duel_id = create_resp.data["id"]
        self.assertEqual(create_resp.data["status"], DuelStatus.PENDING)
        self.assertEqual(get_balance(self.p1), 90)

        # 2. Opponent accepts duel
        self.client.force_authenticate(user=self.p2)
        accept_resp = self.client.post(
            f"/api/duels/{duel_id}/accept/",
            {"card_ids": [c.id for c in self.p2_cards]},
            format="json",
        )
        self.assertEqual(accept_resp.status_code, 200)
        self.assertEqual(accept_resp.data["status"], DuelStatus.ACTIVE)
        self.assertEqual(get_balance(self.p2), 90)

        # 3. Play 5 rounds; verify hidden card before both play
        for r in range(5):
            self.client.force_authenticate(user=self.p1)
            play1 = self.client.post(
                f"/api/duels/{duel_id}/play/",
                {"card_id": self.p1_cards[r].id},
                format="json",
            )
            self.assertEqual(play1.status_code, 200)

            # Opponent views duel before playing: challenger's card MUST be hidden
            self.client.force_authenticate(user=self.p2)
            view_p2 = self.client.get(f"/api/duels/{duel_id}/")
            current_round = [rd for rd in view_p2.data["rounds"] if rd["round_number"] == r + 1][0]
            self.assertTrue(current_round["challenger_played"])
            self.assertIsNone(current_round["challenger_card"])

            play2 = self.client.post(
                f"/api/duels/{duel_id}/play/",
                {"card_id": self.p2_cards[r].id},
                format="json",
            )
            self.assertEqual(play2.status_code, 200)

        # 4. After round 5, duel is finished and p1 is the winner
        final_resp = self.client.get(f"/api/duels/{duel_id}/")
        self.assertEqual(final_resp.data["status"], DuelStatus.FINISHED)
        self.assertEqual(final_resp.data["winner"], self.p1.id)
        self.assertEqual(final_resp.data["challenger_score"], 5)
        self.assertEqual(final_resp.data["opponent_score"], 0)
        self.assertEqual(get_balance(self.p1), 110)
        self.assertEqual(get_balance(self.p2), 90)

    def test_cannot_create_or_accept_duel_without_coins(self):
        change_balance(self.p1, -95, BalanceReason.INVEST)
        self.client.force_authenticate(user=self.p1)
        resp = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": [c.id for c in self.p1_cards]},
            format="json",
        )
        self.assertEqual(resp.status_code, 400)

        change_balance(self.p1, 95, BalanceReason.REFUND)
        create_resp = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": [c.id for c in self.p1_cards]},
            format="json",
        )
        self.assertEqual(create_resp.status_code, 201)
        duel_id = create_resp.data["id"]

        change_balance(self.p2, -95, BalanceReason.INVEST)
        self.client.force_authenticate(user=self.p2)
        accept_resp = self.client.post(
            f"/api/duels/{duel_id}/accept/",
            {"card_ids": [c.id for c in self.p2_cards]},
            format="json",
        )
        self.assertEqual(accept_resp.status_code, 400)
        self.assertEqual(get_balance(self.p1), 90)
        self.assertEqual(get_balance(self.p2), 5)

    def test_decline_duel_refunds_challenger(self):
        self.client.force_authenticate(user=self.p1)
        create_resp = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": [c.id for c in self.p1_cards]},
            format="json",
        )
        self.assertEqual(create_resp.status_code, 201)
        duel_id = create_resp.data["id"]
        self.assertEqual(get_balance(self.p1), 90)

        self.client.force_authenticate(user=self.p2)
        decline_resp = self.client.post(f"/api/duels/{duel_id}/decline/", format="json")
        self.assertEqual(decline_resp.status_code, 200)
        self.assertEqual(decline_resp.data["status"], DuelStatus.CANCELLED)
        self.assertEqual(get_balance(self.p1), 100)
        self.assertEqual(get_balance(self.p2), 100)
        self.assertTrue(
            BalanceChange.objects.filter(
                member=self.p1,
                amount=10,
                reason=BalanceReason.DUEL_REFUND,
            ).exists()
        )

    def test_expired_duel_cancels_and_refunds_both(self):
        self.client.force_authenticate(user=self.p1)
        create_resp = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": [c.id for c in self.p1_cards]},
            format="json",
        )
        duel_id = create_resp.data["id"]

        self.client.force_authenticate(user=self.p2)
        self.client.post(
            f"/api/duels/{duel_id}/accept/",
            {"card_ids": [c.id for c in self.p2_cards]},
            format="json",
        )
        self.assertEqual(get_balance(self.p1), 90)
        self.assertEqual(get_balance(self.p2), 90)

        Duel.objects.filter(pk=duel_id).update(
            started_at=timezone.now() - timedelta(days=3, minutes=1)
        )
        detail_resp = self.client.get(f"/api/duels/{duel_id}/")
        self.assertEqual(detail_resp.data["status"], DuelStatus.CANCELLED)
        self.assertEqual(get_balance(self.p1), 100)
        self.assertEqual(get_balance(self.p2), 100)

    def test_active_duel_not_expired_before_timeout(self):
        self.client.force_authenticate(user=self.p1)
        create_resp = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": [c.id for c in self.p1_cards]},
            format="json",
        )
        duel_id = create_resp.data["id"]

        self.client.force_authenticate(user=self.p2)
        self.client.post(
            f"/api/duels/{duel_id}/accept/",
            {"card_ids": [c.id for c in self.p2_cards]},
            format="json",
        )

        Duel.objects.filter(pk=duel_id).update(
            started_at=timezone.now() - timedelta(days=2, hours=23)
        )
        detail_resp = self.client.get(f"/api/duels/{duel_id}/")
        self.assertEqual(detail_resp.data["status"], DuelStatus.ACTIVE)
        self.assertEqual(get_balance(self.p1), 90)
        self.assertEqual(get_balance(self.p2), 90)

    def test_duel_draw_refunds_both_players(self):
        draw_cards = []
        for i in range(5):
            c = Card.objects.create(
                name=f"Draw Card {i}",
                description="Equal card",
                rarity="common",
                type="creature",
                attack=5,
                health=5,
            )
            CollectionItem.objects.create(member=self.p1, card=c)
            CollectionItem.objects.create(member=self.p2, card=c)
            draw_cards.append(c)

        card_ids = [c.id for c in draw_cards]
        self.client.force_authenticate(user=self.p1)
        create_response = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": card_ids},
            format="json",
        )
        duel_id = create_response.data["id"]

        self.client.force_authenticate(user=self.p2)
        self.client.post(
            f"/api/duels/{duel_id}/accept/",
            {"card_ids": card_ids},
            format="json",
        )

        for card_id in card_ids:
            self.client.force_authenticate(user=self.p1)
            self.client.post(
                f"/api/duels/{duel_id}/play/",
                {"card_id": card_id},
                format="json",
            )
            self.client.force_authenticate(user=self.p2)
            self.client.post(
                f"/api/duels/{duel_id}/play/",
                {"card_id": card_id},
                format="json",
            )

        res = self.client.get(f"/api/duels/{duel_id}/")
        self.assertEqual(res.data["status"], DuelStatus.FINISHED)
        self.assertIsNone(res.data["winner"])
        self.assertEqual(get_balance(self.p1), 100)
        self.assertEqual(get_balance(self.p2), 100)

    def test_cannot_start_duel_with_card_not_owned(self):
        self.client.force_authenticate(user=self.p1)
        bad_cards = [c.id for c in self.p1_cards[:4]] + [self.p2_cards[0].id]
        res = self.client.post(
            "/api/duels/",
            {"opponent_id": self.p2.id, "card_ids": bad_cards},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
