"""Tests for the session auth API: register, login, logout, me, csrf."""

from unittest import mock, skipUnless

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from gate.permissions import HasGatePass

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
        # registration is behind the gate; these tests assume the pass is granted
        patcher = mock.patch("gate.permissions.has_pass", return_value=True)
        self.has_gate_pass = patcher.start()
        self.addCleanup(patcher.stop)

    def register(self, **overrides):
        return self.client.post(
            reverse("auth-register"), user_data(**overrides), format="json"
        )

    def test_register_creates_user_and_logs_in(self):
        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(set(response.data), {"id", "username", "email"})

        user = User.objects.get(pk=response.data["id"])
        self.assertNotEqual(user.password, PASSWORD)  # stored hashed
        self.assertTrue(user.check_password(PASSWORD))

        me = self.client.get(reverse("auth-me"))
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["id"], user.pk)

    def test_register_without_gate_pass_is_rejected(self):
        self.has_gate_pass.return_value = False

        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["detail"], HasGatePass.message)
        self.assertEqual(User.objects.count(), 0)

    def test_register_normalizes_email(self):
        response = self.register(email="  Ivan@Example.COM ")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["email"], "ivan@example.com")

    def test_register_rejects_duplicate_email_case_insensitive(self):
        make_user(username="other")

        response = self.register(email="IVAN@example.com")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)
        self.assertEqual(User.objects.count(), 1)

    def test_register_rejects_duplicate_username(self):
        make_user(email="other@example.com")

        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)

    def test_register_requires_email(self):
        payload = {"username": "ivan", "password": PASSWORD}

        response = self.client.post(reverse("auth-register"), payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_register_rejects_weak_password(self):
        response = self.register(password="12345678")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)
        self.assertEqual(User.objects.count(), 0)

    def test_register_rejects_password_similar_to_username(self):
        response = self.register(username="ivanpetrenko", password="ivanpetrenko1")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)


class LoginTests(APITestCase):
    def setUp(self):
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
