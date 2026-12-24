from datetime import timedelta

from django.core.cache import cache
from rest_framework.exceptions import ValidationError
from rest_framework.test import APITestCase

from members.balance import change_balance, get_balance, give_login_coins
from members.models import BalanceChange, BalanceReason, Member

PASSWORD = "S3cure-pass!42"


class BalanceTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.member = Member.objects.create_user(username="owl", email="owl@mason.org", password=PASSWORD)

    def log_in(self):
        return self.client.post("/api/auth/login/", {"email": "owl@mason.org", "password": PASSWORD})

    def test_first_login_gives_start_coins(self):
        self.log_in()

        self.assertEqual(self.client.get("/api/balance/").data, {"balance": 100})

    def test_daily_coins_come_once_a_day(self):
        give_login_coins(self.member)
        self.log_in()
        self.log_in()

        self.assertEqual(get_balance(self.member), 110)

    def test_daily_coins_come_again_the_next_day(self):
        give_login_coins(self.member)
        give_login_coins(self.member)
        for change in BalanceChange.objects.all():
            change.created_at -= timedelta(days=1)
            change.save()

        self.log_in()

        self.assertEqual(get_balance(self.member), 120)

    def test_change_is_saved_with_amount_and_reason(self):
        change_balance(self.member, 100, BalanceReason.START)

        change = BalanceChange.objects.get()
        self.assertEqual((change.member, change.amount, change.reason), (self.member, 100, "start"))

    def test_balance_cannot_go_below_zero(self):
        change_balance(self.member, 100, BalanceReason.START)

        with self.assertRaises(ValidationError):
            change_balance(self.member, -101, BalanceReason.START)

        self.assertEqual(get_balance(self.member), 100)

    def test_all_coins_can_be_spent(self):
        change_balance(self.member, 100, BalanceReason.START)
        change_balance(self.member, -100, BalanceReason.START)

        self.assertEqual(get_balance(self.member), 0)

    def test_balance_needs_login(self):
        self.assertEqual(self.client.get("/api/balance/").status_code, 403)

    def test_history_shows_newest_change_first(self):
        self.log_in()
        self.log_in()

        history = self.client.get("/api/balance/history/").data

        self.assertEqual([change["amount"] for change in history], [10, 100])

    def test_history_shows_only_my_changes(self):
        crow = Member.objects.create_user(username="crow", email="crow@mason.org", password=PASSWORD)
        change_balance(crow, 500, BalanceReason.START)
        self.log_in()

        history = self.client.get("/api/balance/history/").data

        self.assertEqual([change["amount"] for change in history], [100])
