from datetime import timedelta

from django.db import IntegrityError, transaction
from django.test import TestCase
from django.utils import timezone

from expeditions.models import Expedition, ExpeditionMember
from members.models import Invite, Member, PositionTerm
from votes.models import Vote, Poll
from world.models import MapEntry


class ModelTests(TestCase):
    def setUp(self):
        self.tomorrow = timezone.now() + timedelta(days=1)
        self.pasha = self.member("pasha")
        self.maria = self.member("maria")

    def member(self, name, **fields):
        return Member.objects.create_user(name, f"{name}@example.com", "pass", **fields)

    def refused(self, create, **fields):
        """The database must refuse this row."""
        with self.assertRaises(IntegrityError), transaction.atomic():
            create(**fields)

    def test_password_is_hashed(self):
        self.assertNotEqual(self.pasha.password, "pass")
        self.assertTrue(self.pasha.check_password("pass"))

    def test_only_one_architect(self):
        self.member("first", rank="architect")
        self.refused(self.member, name="second", rank="architect")

    def test_email_is_unique_in_any_letter_case(self):
        self.refused(Member.objects.create, username="other", email="PASHA@example.com")

    def test_gold_is_never_negative(self):
        self.refused(self.member, name="poor", gold_balance=-1)

    def test_one_open_invite_per_email(self):
        invite = {"invited_by": self.pasha, "expires_at": self.tomorrow}
        Invite.objects.create(email="new@example.com", token_hash="a", **invite)
        self.refused(Invite.objects.create, email="NEW@example.com", token_hash="b", **invite)

    def test_one_inquisitor_but_many_explorers(self):
        term = PositionTerm.objects.create(member=self.pasha, position="inquisitor")
        self.refused(PositionTerm.objects.create, member=self.maria, position="inquisitor")
        term.ends_at = self.tomorrow
        term.save()
        PositionTerm.objects.create(member=self.maria, position="inquisitor")
        PositionTerm.objects.create(member=self.pasha, position="explorer")
        PositionTerm.objects.create(member=self.maria, position="explorer")

    def test_one_open_poll_and_one_vote(self):
        fields = {
            "kind": "promotion",
            "target_rank": "silver",
            "subject": self.pasha,
            "threshold_percent": 80,
            "closes_at": self.tomorrow,
        }
        poll = Poll.objects.create(**fields)
        self.refused(Poll.objects.create, **fields)

        Vote.objects.create(poll=poll, voter=self.maria)
        self.refused(Vote.objects.create, poll=poll, voter=self.maria)

        poll.status = "rejected"
        poll.save()
        Poll.objects.create(**fields)

    def test_expedition_and_deleted_member(self):
        place = {"latitude": 27.98, "longitude": 86.92}
        expedition = Expedition.objects.create(
            explorer=self.pasha, title="Yeti", starts_at=timezone.now(), ends_at=self.tomorrow, **place
        )
        ExpeditionMember.objects.create(expedition=expedition, member=self.pasha)
        self.refused(ExpeditionMember.objects.create, expedition=expedition, member=self.pasha)
        MapEntry.objects.create(author=self.pasha, expedition=expedition, title="Yeti", kind="creature", **place)

        self.pasha.delete()

        self.assertFalse(MapEntry.objects.exists())
        self.assertIsNone(Expedition.objects.get().explorer)
