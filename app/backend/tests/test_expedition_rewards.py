from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework.test import APITestCase

from cards.models import Card, CollectionItem
from expeditions.models import Expedition, Status
from members.balance import change_balance, get_balance
from members.models import BalanceReason, Member
from notifications.email import EmailNotSent


class ExpeditionRewardsTests(APITestCase):
    def setUp(self):
        for number in range(5):
            Card.objects.create(name=f"Card {number}", rarity="common", picture="card.webp")
        self.owl = self.create_member("owl")
        self.crow = self.create_member("crow")
        self.pinguin = self.create_member("pinguin")

        self.create(self.owl, investment=20)
        self.expedition = Expedition.objects.get()
        self.url = f"/api/expeditions/{self.expedition.id}/"

    def create_member(self, name):
        member = Member.objects.create_user(username=name, email=f"{name}@mason.org", password="x")
        change_balance(member, 100, BalanceReason.START)
        return member

    def post(self, member, url, data=None):
        self.client.force_authenticate(member)
        return self.client.post(url, data or {}, format="json")

    def create(self, member, **changes):
        now = timezone.now()
        data = {
            "title": "Old Mill", "latitude": 49, "longitude": 24, "max_members": 3, "investment": 10,
            "starts_at": now + timedelta(days=1), "ends_at": now + timedelta(days=3),
        }
        return self.post(member, "/api/expeditions/", data | changes)

    def move_time(self, **changes):
        Expedition.objects.filter(pk=self.expedition.pk).update(**changes)

    def finish(self):
        self.move_time(ends_at=timezone.now())
        return self.get()

    def get(self):
        self.client.force_authenticate(self.owl)
        return self.client.get(self.url).data

    # Coins

    def test_creating_and_joining_cost_coins(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})

        self.assertEqual(get_balance(self.owl), 80)
        self.assertEqual(get_balance(self.crow), 70)

    def test_investment_is_at_least_10_coins(self):
        self.assertEqual(self.create(self.owl, investment=9).status_code, 400)
        self.assertEqual(self.post(self.crow, self.url + "join/", {"investment": 9}).status_code, 400)
        self.assertEqual(self.post(self.crow, self.url + "join/").status_code, 400)

    def test_without_enough_coins_nothing_is_created(self):
        response = self.create(self.crow, investment=101)

        self.assertEqual((response.status_code, response.data["detail"]), (400, "Not enough coins."))
        self.assertEqual(Expedition.objects.count(), 1)

    def test_leaving_before_the_start_returns_the_coins(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        self.post(self.crow, self.url + "leave/")

        self.assertEqual(get_balance(self.crow), 100)

    def test_after_the_start_nobody_joins_or_leaves(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        self.move_time(starts_at=timezone.now())

        self.assertEqual(self.post(self.crow, self.url + "leave/").status_code, 400)
        self.assertEqual(self.post(self.pinguin, self.url + "join/", {"investment": 10}).status_code, 400)
        self.assertEqual(get_balance(self.crow), 70)

    def test_cancelling_returns_the_coins_to_everybody(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        self.post(self.owl, self.url + "cancel/")
        self.post(self.owl, self.url + "cancel/")  # the second time changes nothing

        self.assertEqual([get_balance(self.owl), get_balance(self.crow)], [100, 100])

    def test_a_broken_mailer_does_not_break_the_expedition(self):
        with patch("notifications.email.deliver", side_effect=EmailNotSent):
            self.assertEqual(self.create(self.crow).status_code, 201)

    # Dates

    def test_expedition_starts_in_the_future_and_lasts_a_day(self):
        now = timezone.now()

        self.assertEqual(self.create(self.owl, starts_at=now - timedelta(hours=1)).status_code, 400)
        self.assertEqual(self.create(self.owl, ends_at=now + timedelta(days=1, hours=1)).status_code, 400)

    def test_expedition_does_not_finish_before_its_end(self):
        self.assertEqual(self.get()["status"], Status.OPEN)
        self.assertEqual(get_balance(self.owl), 80)

    # Rewards

    def test_finishing_returns_the_investment_plus_20_percent(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        data = self.finish()
        self.get()  # the second request pays nothing

        self.assertEqual(data["status"], Status.FINISHED)
        self.assertEqual(len(data["reward_cards"]), 2)
        self.assertEqual([get_balance(self.owl), get_balance(self.crow)], [104, 106])

    def test_members_pick_cards_in_order_of_investment(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        self.post(self.pinguin, self.url + "join/", {"investment": 20})  # same as Owl, but later
        data = self.finish()

        for member in [self.crow, self.owl, self.pinguin]:
            self.assertEqual(data["picker"], member.id)
            reward_card = data["reward_cards"][0]
            data = self.post(member, self.url + "pick/", {"reward_card": reward_card["id"]}).data
            self.assertEqual(member.collection.get().card_id, reward_card["card"]["id"])

        self.assertEqual((data["picker"], data["pick_until"], data["reward_cards"]), (None, None, []))

    def test_member_cannot_pick_before_his_turn_or_twice(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        first, second = self.finish()["reward_cards"]

        self.assertEqual(self.post(self.owl, self.url + "pick/", {"reward_card": first["id"]}).status_code, 400)
        self.assertEqual(self.post(self.crow, self.url + "pick/", {"reward_card": first["id"]}).status_code, 200)
        self.assertEqual(self.post(self.crow, self.url + "pick/", {"reward_card": second["id"]}).status_code, 400)

    def test_member_gets_a_random_card_after_24_hours(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        self.finish()
        self.move_time(pick_until=timezone.now() - timedelta(hours=1))
        data = self.get()

        self.assertEqual(self.crow.collection.count(), 1)
        self.assertEqual(data["picker"], self.owl.id)  # now Owl has his own 24 hours

    def test_everybody_gets_a_card_when_nobody_comes_for_a_long_time(self):
        self.post(self.crow, self.url + "join/", {"investment": 30})
        self.finish()
        self.move_time(pick_until=timezone.now() - timedelta(days=10))
        self.get()

        self.assertEqual(CollectionItem.objects.count(), 2)
