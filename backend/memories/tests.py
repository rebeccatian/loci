from unittest.mock import patch

from django.core.cache.backends.locmem import LocMemCache
from django.test import override_settings
from rest_framework.test import APIClient, APITestCase

from scrapbooks.models import Scrapbook
from scrapbooks.throttles import UnlockThrottle

from .models import Memory


@override_settings(PASSWORD_HASHERS=("django.contrib.auth.hashers.MD5PasswordHasher",))
class MemoryAccessTests(APITestCase):
    def setUp(self):
        cache = LocMemCache(self.id(), {})
        self.addCleanup(cache.clear)
        self.enterContext(patch.object(UnlockThrottle, "cache", cache))
        self.base = "/api/scrapbooks/trip"
        self.url = self.base + "/memories"
        self.privacy = self.base + "/privacy"
        self.guest = APIClient()
        self.data = {"place_id": "test", "memory_date": "2026-12-25"}
        created = self.client.post(
            "/api/scrapbooks", {"slug": "trip", "editor_pin": "0123"}, format="json"
        )
        self.assertEqual(created.status_code, 201)
        response = self.client.post(self.url, self.data, format="json")
        self.assertEqual(response.status_code, 201)
        self.detail = self.url + "/" + response.data["id"]

    def unlock(self, role, pin):
        return self.guest.post(
            self.base + "/unlock", {"role": role, "passcode": pin}, format="json"
        )

    def set_privacy(self, pin):
        response = self.client.put(self.privacy, {"viewer_pin": pin}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["is_private"], pin is not None)
        self.assertTrue(response.data["can_edit"])

    def assert_read_only(self):
        self.assertEqual(len(self.guest.get(self.url).json()), 1)
        self.assertEqual(
            self.guest.post(self.url, self.data, format="json").status_code, 403
        )
        self.assertEqual(
            self.guest.put(self.detail, self.data, format="json").status_code, 403
        )
        self.assertEqual(self.guest.delete(self.detail).status_code, 403)
        self.assertEqual(
            self.guest.put(
                self.privacy, {"viewer_pin": None}, format="json"
            ).status_code,
            403,
        )
        self.assertEqual(Memory.objects.count(), 1)

    def test_public_and_private_viewers_cannot_write(self):
        self.assert_read_only()
        self.set_privacy("4567")
        self.assertEqual(self.guest.get(self.url).status_code, 403)
        self.assertEqual(self.unlock("editor", "4567").status_code, 400)
        self.assertEqual(self.unlock("viewer", "4567").status_code, 200)
        self.assert_read_only()

    def test_editor_needs_only_editor_pin(self):
        self.set_privacy("4567")
        response = self.unlock("editor", "0123")
        self.assertTrue(response.data["can_edit"])
        self.assertTrue(response.data["can_view"])
        self.assertEqual(self.guest.get(self.url).status_code, 200)
        edited = self.guest.put(
            self.detail, {**self.data, "description": "updated"}, format="json"
        )
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(Memory.objects.get().description, "updated")
        self.assertEqual(self.guest.delete(self.detail).status_code, 204)
        self.assertFalse(Memory.objects.exists())

    def test_viewer_session_revoked_on_rotation_and_reuse(self):
        self.set_privacy("4567")
        self.assertEqual(self.unlock("viewer", "4567").status_code, 200)
        self.set_privacy("6789")
        self.assertEqual(self.guest.get(self.url).status_code, 403)
        self.set_privacy(None)
        self.assertEqual(self.guest.get(self.url).status_code, 200)
        self.set_privacy("4567")
        self.assertEqual(self.guest.get(self.url).status_code, 403)

    def test_invalid_privacy_requests(self):
        self.set_privacy("4567")
        for payload in (
            {},
            {"viewer_pin": "0123"},
            {"viewer_pin": ""},
            {"viewer_pin": "123"},
        ):
            self.assertEqual(
                self.client.put(self.privacy, payload, format="json").status_code, 400
            )
        self.assertTrue(Scrapbook.objects.get().check_viewer_pin("4567"))

    def test_list_and_create_are_scoped_to_the_url(self):
        other = self.client.post(
            "/api/scrapbooks", {"slug": "other", "editor_pin": "4321"}, format="json"
        )
        other_url = "/api/scrapbooks/other/memories"
        self.assertEqual(self.client.get(other_url).json(), [])
        payload = {
            **self.data,
            "place_id": "another-place",
            "description": "A second entry",
        }
        response = self.client.post(
            other_url,
            {**payload, "scrapbook": Scrapbook.objects.get(slug="trip").pk},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Memory.objects.get(pk=response.data["id"]).scrapbook_id, other.data["id"]
        )
        self.assertEqual(self.client.get(other_url).json(), [response.json()])
        self.assertEqual(
            [item["place_id"] for item in self.client.get(self.url).json()], ["test"]
        )

    def test_invalid_memory_fields_do_not_change_saved_entry(self):
        before = self.client.get(self.url).json()
        for field, value in (
            ("place_id", ""),
            ("memory_date", "invalid"),
            ("description", "a" * 251),
        ):
            with self.subTest(field=field):
                payload = {**self.data, field: value}
                self.assertEqual(
                    self.client.put(self.detail, payload, format="json").status_code,
                    400,
                )
                self.assertEqual(
                    self.client.post(self.url, payload, format="json").status_code, 400
                )
        self.assertEqual(self.client.get(self.url).json(), before)

    def test_editor_cannot_target_another_scrapbooks_memory(self):
        other = Scrapbook.objects.create(slug="other")
        memory = Memory.objects.create(scrapbook=other, **self.data)
        url = f"{self.url}/{memory.pk}"
        self.assertEqual(
            self.client.put(url, self.data, format="json").status_code, 404
        )
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertEqual(
            self.client.delete(
                f"/api/scrapbooks/other/memories/{memory.pk}"
            ).status_code,
            403,
        )
        self.assertEqual(Memory.objects.count(), 2)

    def test_csrf_required_for_editor_writes(self):
        browser = APIClient(enforce_csrf_checks=True)
        browser.cookies = self.client.cookies
        self.assertEqual(
            browser.put(
                self.privacy, {"viewer_pin": "4567"}, format="json"
            ).status_code,
            403,
        )
        self.assertEqual(
            browser.post(self.url, self.data, format="json").status_code, 403
        )
        self.assertEqual(
            browser.put(self.detail, self.data, format="json").status_code, 403
        )
        self.assertEqual(browser.delete(self.detail).status_code, 403)
        self.assertEqual(Memory.objects.count(), 1)

    def test_lock_clears_both_roles_for_one_scrapbook_only(self):
        self.set_privacy("4567")
        self.assertEqual(self.unlock("viewer", "4567").status_code, 200)
        self.assertEqual(self.unlock("editor", "0123").status_code, 200)
        self.guest.post(
            "/api/scrapbooks", {"slug": "other", "editor_pin": "1234"}, format="json"
        )
        self.assertEqual(self.guest.post(self.base + "/lock").status_code, 204)
        self.assertEqual(self.guest.get(self.url).status_code, 403)
        self.assertEqual(self.guest.delete(self.detail).status_code, 403)
        self.assertTrue(self.guest.get("/api/scrapbooks/other").data["can_edit"])
        self.assertTrue(self.client.get(self.base).data["can_edit"])

    def test_lock_public_scrapbook_keeps_public_viewing(self):
        self.assertEqual(self.client.post(self.base + "/lock").status_code, 204)
        self.assertEqual(self.client.get(self.url).status_code, 200)
        self.assertEqual(self.client.delete(self.detail).status_code, 403)

    def test_lock_requires_csrf(self):
        browser = APIClient(enforce_csrf_checks=True)
        browser.cookies = self.client.cookies
        self.assertEqual(browser.post(self.base + "/lock").status_code, 403)
        self.assertTrue(browser.get(self.base).data["can_edit"])
