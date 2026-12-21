from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from cards.models import Card, CollectionItem, TradeItem, TradeRequest


User = get_user_model()


class TradeApiTests(APITestCase):
    def setUp(self):
        self.sender = User.objects.create_user(
            username="sender", email="sender@example.com", password="password"
        )
        self.receiver = User.objects.create_user(
            username="receiver", email="receiver@example.com", password="password"
        )
        self.sender_card = Card.objects.create(
            name="Sender card",
            description="A card offered by the sender",
            rarity="common",
            picture="sender.png",
        )
        self.receiver_card = Card.objects.create(
            name="Receiver card",
            description="A card offered by the receiver",
            rarity="rare",
            picture="receiver.png",
        )
        CollectionItem.objects.create(member=self.sender, card=self.sender_card)
        CollectionItem.objects.create(member=self.receiver, card=self.receiver_card)
        self.client.force_authenticate(self.sender)

    def create_trade(self, **overrides):
        payload = {
            "receiver": self.receiver.pk,
            "sender_items": [self.sender_card.pk],
            "receiver_items": [self.receiver_card.pk],
        }
        payload.update(overrides)
        return self.client.post("/api/trade/", payload, format="json")

    def test_create_trade_persists_both_sides_items(self):
        response = self.create_trade()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        trade = TradeRequest.objects.get(pk=response.data["id"])
        self.assertEqual(trade.sender, self.sender)
        self.assertEqual(trade.receiver, self.receiver)
        self.assertEqual(
            set(trade.trade_items.values_list("card_id", "offered")),
            {(self.sender_card.pk, True), (self.receiver_card.pk, False)},
        )
        self.assertEqual(
            response.data["sender_items"][0]["card"]["id"], self.sender_card.pk
        )
        self.assertEqual(
            response.data["receiver_items"][0]["card"]["id"], self.receiver_card.pk
        )

    def test_create_trade_rejects_cards_not_owned_by_the_expected_member(self):
        response = self.create_trade(sender_items=[self.receiver_card.pk])

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("sender_items", response.data)
        self.assertEqual(TradeRequest.objects.count(), 0)

    def test_create_trade_rejects_self_trade(self):
        response = self.create_trade(receiver=self.sender.pk)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("receiver", response.data)
        self.assertEqual(TradeRequest.objects.count(), 0)

    def test_accept_transfers_cards_and_marks_trade_accepted(self):
        trade = TradeRequest.objects.create(
            sender=self.sender, receiver=self.receiver, accepted=None
        )
        TradeItem.objects.create(
            trade_request=trade, card=self.sender_card, offered=True
        )
        TradeItem.objects.create(
            trade_request=trade, card=self.receiver_card, offered=False
        )
        self.client.force_authenticate(self.receiver)

        response = self.client.post(f"/api/trade/{trade.pk}/accept/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        trade.refresh_from_db()
        self.assertTrue(trade.accepted)
        self.assertTrue(
            CollectionItem.objects.filter(
                member=self.receiver, card=self.sender_card, expedition=None
            ).exists()
        )
        self.assertTrue(
            CollectionItem.objects.filter(
                member=self.sender, card=self.receiver_card, expedition=None
            ).exists()
        )
        self.assertFalse(
            CollectionItem.objects.filter(
                member=self.sender, card=self.sender_card
            ).exists()
        )
        self.assertFalse(
            CollectionItem.objects.filter(
                member=self.receiver, card=self.receiver_card
            ).exists()
        )

    def test_accept_fails_without_transferring_if_a_card_is_no_longer_owned(self):
        trade = TradeRequest.objects.create(
            sender=self.sender, receiver=self.receiver, accepted=None
        )
        TradeItem.objects.create(
            trade_request=trade, card=self.sender_card, offered=True
        )
        TradeItem.objects.create(
            trade_request=trade, card=self.receiver_card, offered=False
        )
        CollectionItem.objects.filter(
            member=self.sender, card=self.sender_card
        ).delete()
        self.client.force_authenticate(self.receiver)

        response = self.client.post(f"/api/trade/{trade.pk}/accept/")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        trade.refresh_from_db()
        self.assertIsNone(trade.accepted)
        self.assertTrue(
            CollectionItem.objects.filter(
                member=self.receiver, card=self.receiver_card
            ).exists()
        )
