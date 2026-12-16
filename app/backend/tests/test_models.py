from datetime import timedelta

from django.db import IntegrityError, transaction
from django.test import TestCase
from django.utils import timezone

from cards.models import Card, CollectionItem
from expeditions.models import Expedition, Participant
from members.models import Invite, Member


class ModelTests(TestCase):
    def setUp(self):
        self.tomorrow = timezone.now() + timedelta(days=1)
        self.anna = Member.objects.create_user("anna", "Anna@example.com", "pass")
        self.expedition = Expedition.objects.create(
            leader=self.anna,
            title="Find the Yeti",
            latitude=27.98,
            longitude=86.92,
            starts_at=timezone.now(),
            ends_at=self.tomorrow,
        )

    def refused(self, create, **fields):
        """The database must refuse this row."""
        with self.assertRaises(IntegrityError), transaction.atomic():
            create(**fields)

    def test_login_with_email(self):
        self.assertEqual(self.anna.email, "anna@example.com")
        self.assertTrue(self.client.login(username="anna@example.com", password="pass"))

    def test_email_is_unique(self):
        self.refused(Member.objects.create_user, username="other", email="ANNA@example.com", password="pass")

    def test_one_open_invite_per_email(self):
        fields = {"email": "new@example.com", "invited_by": self.anna, "expires_at": self.tomorrow}
        invite = Invite.objects.create(**fields)
        self.refused(Invite.objects.create, **fields)
        invite.used_by = self.anna
        invite.save()
        Invite.objects.create(**fields)

    def test_join_only_once(self):
        Participant.objects.create(expedition=self.expedition, member=self.anna)
        self.refused(Participant.objects.create, expedition=self.expedition, member=self.anna)

    def test_one_card_for_each_expedition(self):
        yeti = Card.objects.create(name="Yeti", description="Big", rarity="legendary", picture="yeti.png")
        fields = {"member": self.anna, "card": yeti, "expedition": self.expedition}
        CollectionItem.objects.create(**fields)
        self.refused(CollectionItem.objects.create, **fields)
