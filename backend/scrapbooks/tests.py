from unittest.mock import patch

from django.contrib.auth.hashers import make_password
from django.core.cache.backends.locmem import LocMemCache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from .models import Scrapbook
from .throttles import UnlockThrottle


class ScrapbookCreateTests(APITestCase):
    def setUp(self):
        self.url = reverse("scrapbook-create")

    def test_create_scrapbook(self):
        response = self.client.post(
            self.url, {"slug": "summer-2026", "editor_pin": "0123"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Scrapbook.objects.count(), 1)
        self.assertEqual(Scrapbook.objects.get().slug, "summer-2026")
        self.assertNotIn("viewer_pin_hash", response.data)
        self.assertFalse(Scrapbook.objects.get().is_private)

    def test_duplicate_slug(self):
        Scrapbook.objects.create(slug="summer-2026")

        response = self.client.post(
            self.url, {"slug": "summer-2026", "editor_pin": "0123"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Scrapbook.objects.count(), 1)

    def test_invalid_slug(self):
        for slug in ["HelloWorld", "my_scrapbook", "api", "create", "admin", ""]:
            with self.subTest(slug=slug):
                response = self.client.post(
                    self.url, {"slug": slug, "editor_pin": "0123"}, format="json"
                )

            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertIn("slug", response.data)

        self.assertEqual(Scrapbook.objects.count(), 0)

    def test_creator_gets_editor_access(self):
        response = self.client.post(
            self.url,
            {"slug": "private-trip", "editor_pin": "0123"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        scrapbook = Scrapbook.objects.get(slug="private-trip")

        self.assertFalse(scrapbook.is_private)
        self.assertNotEqual(scrapbook.editor_pin_hash, "0123")
        self.assertTrue(scrapbook.check_editor_pin("0123"))
        self.assertFalse(scrapbook.check_editor_pin("9999"))

        self.assertEqual(
            set(response.data),
            {"id", "slug", "created_at"},
        )

        lookup_url = reverse(
            "scrapbook-lookup",
            kwargs={"slug": scrapbook.slug},
        )

        creator = self.client.get(lookup_url)
        self.assertTrue(creator.data["can_edit"])

        visitor = APIClient().get(lookup_url)
        self.assertFalse(visitor.data["can_edit"])

    def test_invalid_passcode(self):
        for pin in ["123", "12345", "12ab", " 0123", "0123 ", "", None]:
            with self.subTest(pin=pin):
                response = self.client.post(
                    self.url,
                    {"slug": "private-trip", "editor_pin": pin},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_400_BAD_REQUEST,
                )
                self.assertIn("editor_pin", response.data)
                self.assertFalse(Scrapbook.objects.exists())

    def test_editor_pin_required(self):
        response = self.client.post(self.url, {"slug": "trip"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("editor_pin", response.data)
        self.assertFalse(Scrapbook.objects.exists())


class ScrapbookLookupTests(APITestCase):
    def setUp(self):
        self.url = reverse("scrapbook-lookup", kwargs={"slug": "summer-2026"})

    def test_public_scrapbook(self):
        Scrapbook.objects.create(slug="summer-2026")

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data,
            {
                "slug": "summer-2026",
                "can_view": True,
                "can_edit": False,
                "is_private": False,
            },
        )

    def test_locked_scrapbook(self):
        Scrapbook.objects.create(
            slug="summer-2026", viewer_pin_hash=make_password("1234")
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data,
            {
                "slug": "summer-2026",
                "can_view": False,
                "can_edit": False,
                "is_private": True,
            },
        )

    def test_missing_scrapbook(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class ScrapbookUnlockTests(APITestCase):
    def setUp(self):
        Scrapbook.objects.create(
            slug="trip",
            viewer_pin_hash=make_password("0123"),
        )

        self.unlock_url = reverse("scrapbook-unlock", kwargs={"slug": "trip"})
        self.lookup_url = reverse("scrapbook-lookup", kwargs={"slug": "trip"})

    def test_correct_pin(self):
        response = self.client.post(
            self.unlock_url,
            {"role": "viewer", "passcode": "0123"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data,
            {
                "slug": "trip",
                "can_view": True,
                "can_edit": False,
                "is_private": True,
            },
        )

        lookup = self.client.get(self.lookup_url)
        self.assertTrue(lookup.data["can_view"])

        other_client = APIClient()
        other_lookup = other_client.get(self.lookup_url)
        self.assertFalse(other_lookup.data["can_view"])

    def test_incorrect_pin(self):
        response = self.client.post(
            self.unlock_url,
            {"role": "viewer", "passcode": "9999"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("passcode", response.data)

        lookup = self.client.get(self.lookup_url)
        self.assertFalse(lookup.data["can_view"])

    def test_unlock_only_affects_one_scrapbook(self):
        Scrapbook.objects.create(
            slug="other",
            viewer_pin_hash=make_password("0123"),
        )

        response = self.client.post(
            self.unlock_url,
            {"role": "viewer", "passcode": "0123"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        other_url = reverse("scrapbook-lookup", kwargs={"slug": "other"})

        lookup = self.client.get(other_url)
        self.assertFalse(lookup.data["can_view"])


class ScrapbookCsrfTests(APITestCase):
    def setUp(self):
        # DRF disables CSRF checks on its default test client.
        self.client = APIClient(enforce_csrf_checks=True)
        self.token_url = reverse("csrf-token")
        self.create_url = reverse("scrapbook-create")
        self.origin = "http://localhost:3000"

    def get_token(self):
        response = self.client.get(self.token_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.json()["csrfToken"]

    def test_create_requires_matching_csrf_token(self):
        self.get_token()
        other_token = APIClient().get(self.token_url).json()["csrfToken"]

        for headers in ({}, {"HTTP_X_CSRFTOKEN": other_token}):
            with self.subTest(missing_token=not headers):
                response = self.client.post(
                    self.create_url,
                    {"slug": "trip", "editor_pin": "4321"},
                    format="json",
                    HTTP_ORIGIN=self.origin,
                    **headers,
                )
                self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
                self.assertFalse(Scrapbook.objects.exists())

    def test_create_with_valid_csrf_token(self):
        response = self.client.post(
            self.create_url,
            {"slug": "trip", "editor_pin": "4321"},
            format="json",
            HTTP_ORIGIN=self.origin,
            HTTP_X_CSRFTOKEN=self.get_token(),
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Scrapbook.objects.filter(slug="trip").exists())

    def test_create_rejects_untrusted_origin_with_valid_token(self):
        response = self.client.post(
            self.create_url,
            {"slug": "trip", "editor_pin": "4321"},
            format="json",
            HTTP_ORIGIN="https://untrusted.example",
            HTTP_X_CSRFTOKEN=self.get_token(),
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(Scrapbook.objects.exists())

    def test_unlock_requires_csrf_token_even_with_correct_pin(self):
        Scrapbook.objects.create(slug="trip", viewer_pin_hash=make_password("0123"))
        unlock_url = reverse("scrapbook-unlock", kwargs={"slug": "trip"})
        lookup_url = reverse("scrapbook-lookup", kwargs={"slug": "trip"})
        token = self.get_token()

        response = self.client.post(
            unlock_url,
            {"role": "viewer", "passcode": "0123"},
            format="json",
            HTTP_ORIGIN=self.origin,
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(self.client.get(lookup_url).data["can_view"])

        response = self.client.post(
            unlock_url,
            {"role": "viewer", "passcode": "0123"},
            format="json",
            HTTP_ORIGIN=self.origin,
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(self.client.get(lookup_url).data["can_view"])


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class ScrapbookThrottleTests(APITestCase):
    def setUp(self):
        # Database rollbacks don't reset DRF's request history.
        cache = LocMemCache(self.id(), {})
        self.addCleanup(cache.clear)
        self.enterContext(patch.object(UnlockThrottle, "cache", cache))
        self.clock = self.enterContext(
            patch.object(UnlockThrottle, "timer", return_value=1000)
        )
        Scrapbook.objects.create(slug="trip", viewer_pin_hash=make_password("0123"))
        self.lookup_url = reverse("scrapbook-lookup", kwargs={"slug": "trip"})

    def unlock(self, pin, *, slug="trip", ip="192.0.2.1"):
        return self.client.post(
            reverse("scrapbook-unlock", kwargs={"slug": slug}),
            {"role": "viewer", "passcode": pin},
            format="json",
            REMOTE_ADDR=ip,
        )

    def exhaust_limit(self):
        for _ in range(5):
            self.assertEqual(
                self.unlock("9999").status_code, status.HTTP_400_BAD_REQUEST
            )

    def test_sixth_attempt_cannot_unlock_even_with_correct_pin(self):
        self.exhaust_limit()
        response = self.unlock("0123")
        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(response["Retry-After"], "60")
        lookup = self.client.get(self.lookup_url, REMOTE_ADDR="192.0.2.1")
        self.assertEqual(lookup.status_code, status.HTTP_200_OK)
        self.assertFalse(lookup.data["can_view"])

    def test_unlock_available_after_one_minute(self):
        self.exhaust_limit()
        self.clock.return_value += 59
        self.assertEqual(
            self.unlock("0123").status_code, status.HTTP_429_TOO_MANY_REQUESTS
        )
        self.clock.return_value += 1
        self.assertEqual(self.unlock("0123").status_code, status.HTTP_200_OK)
        self.assertTrue(self.client.get(self.lookup_url).data["can_view"])

    def test_limit_is_independent_per_scrapbook(self):
        Scrapbook.objects.create(slug="other", viewer_pin_hash=make_password("0123"))
        self.exhaust_limit()
        self.assertEqual(
            self.unlock("0123", slug="other").status_code, status.HTTP_200_OK
        )

    def test_limit_is_independent_per_ip(self):
        self.exhaust_limit()
        self.assertEqual(
            self.unlock("0123", ip="192.0.2.2").status_code, status.HTTP_200_OK
        )
