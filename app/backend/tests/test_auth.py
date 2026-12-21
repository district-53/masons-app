"""Tests for the session auth API: register, login, logout, me, csrf."""
from datetime import timedelta
from unittest import skipUnless

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from gate.services import current_password
from members.models import Invite
from django.core.cache import cache


User = get_user_model()

PASSWORD = "S3cure-pass!42"
# SessionAuthentication answers 403 to anonymous users;
# 401 is accepted too in case token auth is added later.
UNAUTHENTICATED = (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN)


def user_data(**overrides):
    data = {"username": "ivan", "email": "ivan@example.com", "password": PASSWORD}
    data.update(overrides)
    return data


def make_user(**overrides):
    return User.objects.create_user(**user_data(**overrides))


class RegisterTests(APITestCase):
    def setUp(self):
        self.jon = make_user(username="jon", email="jon@example.com")
        self.invite = Invite.objects.create(
            email="ivan@example.com", invited_by=self.jon, expires_at=timezone.now() + timedelta(hours=24)
        )

    def pass_gate(self):
        self.client.post("/api/gate/", {"invite": self.invite.token, "password": current_password().value})

    def register(self, **overrides):
        data = {"username": "ivan", "password": PASSWORD}
        data.update(overrides)
        return self.client.post(
            reverse("auth-register"), data, format="json"
        )

    def test_register_creates_user_and_logs_in(self):
        self.pass_gate()
        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(set(response.data), {"id", "username", "email"})

        user = User.objects.get(pk=response.data["id"])
        self.assertNotEqual(user.password, PASSWORD)  # stored hashed
        self.assertTrue(user.check_password(PASSWORD))

        me = self.client.get(reverse("auth-me"))
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["id"], user.pk)

    def test_email_comes_from_the_invite(self):
        self.pass_gate()
        response = self.register(email="other@example.com")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["email"], "ivan@example.com")

    def test_register_closes_the_invite(self):
        self.pass_gate()
        response = self.register()

        self.invite.refresh_from_db()
        self.assertEqual(self.invite.used_by_id, response.data["id"])

    def test_register_without_gate_pass_is_rejected(self):
        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(User.objects.filter(username="ivan").exists())

    def test_member_cannot_register(self):
        self.pass_gate()
        self.register()

        response = self.register(username="ivan2")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["detail"], "You are already a member.")

    def test_used_invite_cannot_register_again(self):
        other = APIClient()
        other.post("/api/gate/", {"invite": self.invite.token, "password": current_password().value})
        self.pass_gate()
        self.register()

        response = other.post(reverse("auth-register"), {"username": "ivan2", "password": PASSWORD}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(username="ivan2").exists())

    def test_expired_invite_cannot_register(self):
        self.pass_gate()
        self.invite.expires_at = timezone.now() - timedelta(minutes=1)
        self.invite.save()

        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(username="ivan").exists())
    
    def test_register_rejects_duplicate_username(self):
        make_user(email="other@example.com")
        self.pass_gate()

        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)

    def test_register_rejects_weak_password(self):
        self.pass_gate()
        response = self.register(password="12345678")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)
        self.assertFalse(User.objects.filter(username="ivan").exists())

    def test_register_rejects_password_similar_to_username(self):
        self.pass_gate()
        response = self.register(username="ivanpetrenko", password="ivanpetrenko1")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)


class LoginTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = make_user()
        self.login_value = getattr(self.user, User.USERNAME_FIELD)

    def login(self, login_value, password):
        payload = {User.USERNAME_FIELD: login_value, "password": password}
        return self.client.post(reverse("auth-login"), payload, format="json")

    def test_login_success(self):
        response = self.login(self.login_value, PASSWORD)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.user.pk)
        self.assertNotIn("password", response.data)

        me = self.client.get(reverse("auth-me"))
        self.assertEqual(me.status_code, status.HTTP_200_OK)

    @skipUnless(User.USERNAME_FIELD == "email", "only for login by email")
    def test_login_email_ignores_case_and_spaces(self):
        response = self.login("  IVAN@Example.com ", PASSWORD)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_login_wrong_password(self):
        response = self.login(self.login_value, "wrong-password")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["non_field_errors"], ["Invalid credentials."])

        me = self.client.get(reverse("auth-me"))
        self.assertIn(me.status_code, UNAUTHENTICATED)

    def test_login_unknown_user(self):
        response = self.login("nobody@example.com", PASSWORD)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["non_field_errors"], ["Invalid credentials."])

    def test_login_inactive_user(self):
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])

        response = self.login(self.login_value, PASSWORD)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_is_limited(self):
        for _ in range(5):
            self.login(self.login_value, "wrong-password")

        response = self.login(self.login_value, PASSWORD)

        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    def test_login_requires_password(self):
        payload = {User.USERNAME_FIELD: self.login_value}

        response = self.client.post(reverse("auth-login"), payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)


class SessionTests(APITestCase):
    def setUp(self):
        self.user = make_user()

    def test_me_requires_authentication(self):
        response = self.client.get(reverse("auth-me"))

        self.assertIn(response.status_code, UNAUTHENTICATED)

    def test_me_returns_current_user(self):
        self.client.force_login(self.user)

        response = self.client.get(reverse("auth-me"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data,
            {"id": self.user.pk, "username": "ivan", "email": "ivan@example.com"},
        )

    def test_logout_ends_session(self):
        self.client.force_login(self.user)

        response = self.client.post(reverse("auth-logout"))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        me = self.client.get(reverse("auth-me"))
        self.assertIn(me.status_code, UNAUTHENTICATED)

    def test_logout_requires_authentication(self):
        response = self.client.post(reverse("auth-logout"))

        self.assertIn(response.status_code, UNAUTHENTICATED)


class CsrfTests(APITestCase):
    def test_csrf_endpoint_sets_cookie(self):
        response = self.client.get(reverse("auth-csrf"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("csrftoken", response.cookies)

    def test_logged_in_requests_require_csrf_token(self):
        client = APIClient(enforce_csrf_checks=True)
        client.force_login(make_user())

        response = client.post(reverse("auth-logout"))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        client.get(reverse("auth-csrf"))
        token = client.cookies["csrftoken"].value
        response = client.post(reverse("auth-logout"), HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
