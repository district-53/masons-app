from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from cards.models import Card, CollectionItem, Rarity
from expeditions.models import Expedition, Kind, Participant, Status
from members.models import Member


class CardsAndCollectionTests(APITestCase):
    def setUp(self):
        self.leader = Member.objects.create_user(
            username="leader", email="leader@test.com", password="password123"
        )
        self.member = Member.objects.create_user(
            username="member1", email="member1@test.com", password="password123"
        )
        self.other = Member.objects.create_user(
            username="member2", email="member2@test.com", password="password123", collection_visible=False
        )
        self.common_card = Card.objects.create(
            name="Common Card", description="Basic", rarity=Rarity.COMMON, picture="common.png"
        )
        self.legendary_card = Card.objects.create(
            name="Legendary Card", description="Rare", rarity=Rarity.LEGENDARY, picture="legendary.png"
        )
        now = timezone.now()
        self.expedition = Expedition.objects.create(
            leader=self.leader,
            title="Test Expedition",
            description="Desc",
            kind=Kind.OTHER,
            status=Status.OPEN,
            latitude=49.84,
            longitude=24.03,
            starts_at=now + timedelta(days=1),
            ends_at=now + timedelta(days=2),
            max_members=5,
        )
        Participant.objects.create(expedition=self.expedition, member=self.leader)
        Participant.objects.create(expedition=self.expedition, member=self.member)

    def test_card_list_returns_cards(self):
        self.client.force_authenticate(user=self.member)
        response = self.client.get(reverse("card-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_visible_collection_returns_items(self):
        CollectionItem.objects.create(member=self.leader, card=self.common_card)
        self.client.force_authenticate(user=self.member)
        url = reverse("member-collection", args=[self.leader.id])
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_hidden_collection_forbidden_for_others_but_ok_for_owner(self):
        self.client.force_authenticate(user=self.member)
        url = reverse("member-collection", args=[self.other.id])
        self.assertEqual(self.client.get(url).status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.other)
        self.assertEqual(self.client.get(url).status_code, status.HTTP_200_OK)
