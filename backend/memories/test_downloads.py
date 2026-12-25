from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.core.cache.backends.locmem import LocMemCache
from django.test import override_settings
from rest_framework.test import APIClient, APITestCase

from scrapbooks.models import Scrapbook
from scrapbooks.throttles import UnlockThrottle

from .models import Memory, Photo
from .storage import PrivatePhotoStorage
from .test_photos import sample_upload


@override_settings(PASSWORD_HASHERS=("django.contrib.auth.hashers.MD5PasswordHasher",))
class PhotoDownloadTests(APITestCase):
    def setUp(self):
        self.enterContext(
            self.settings(MEDIA_ROOT=self.enterContext(TemporaryDirectory()))
        )
        cache = LocMemCache(self.id(), {})
        self.addCleanup(cache.clear)
        self.enterContext(patch.object(UnlockThrottle, "cache", cache))
        self.guest = APIClient()
        self.base = "/api/scrapbooks/trip"
        self.client.post(
            "/api/scrapbooks", {"slug": "trip", "editor_pin": "0123"}, format="json"
        )
        response = self.client.post(
            self.base + "/memories",
            {
                "place_id": "park",
                "memory_date": "2026-07-15",
                "photos": sample_upload(size=(900, 600)),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 201)
        metadata = response.json()["photos"][0]
        self.urls = (metadata["image_url"], metadata["thumbnail_url"])
        self.photo = Photo.objects.get()
        self.assertEqual(
            self.client.get(self.base + "/memories").json()[0]["photos"], [metadata]
        )

    def make_private(self, pin="5678"):
        response = self.client.put(
            self.base + "/privacy", {"viewer_pin": pin}, format="json"
        )
        self.assertEqual(response.status_code, 200)

    def unlock_viewer(self):
        response = self.guest.post(
            self.base + "/unlock", {"role": "viewer", "passcode": "5678"}, format="json"
        )
        self.assertEqual(response.status_code, 200)

    def assert_downloads(self, client):
        for url, field in zip(
            self.urls, (self.photo.image, self.photo.thumbnail), strict=True
        ):
            self.assertTrue(url.startswith(self.base + "/memories/"))
            self.assertNotIn(field.name, url)
            response = client.get(url, HTTP_ACCEPT="image/webp")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response["Content-Type"], "image/webp")
            self.assertIn("no-store", response["Cache-Control"])
            self.assertIn("private", response["Cache-Control"])
            self.assertEqual(response["Cross-Origin-Resource-Policy"], "same-origin")
            self.assertEqual(
                b"".join(response.streaming_content), Path(field.path).read_bytes()
            )

    def assert_locked(self):
        with patch.object(PrivatePhotoStorage, "open") as storage:
            for url in self.urls:
                for method in (self.guest.get, self.guest.head):
                    response = method(url)
                    self.assertEqual(response.status_code, 403)
                    self.assertIn("no-store", response["Cache-Control"])
            storage.assert_not_called()

    def test_public_link_checks_access_again_after_privacy_changes(self):
        self.assert_downloads(self.guest)
        self.make_private()
        self.assert_locked()
        self.assert_downloads(self.client)
        self.unlock_viewer()
        self.assert_downloads(self.guest)
        self.make_private("6789")
        self.assert_locked()

    def test_forgetting_access_blocks_direct_links(self):
        self.make_private()
        self.unlock_viewer()
        self.assertEqual(self.guest.post(self.base + "/lock").status_code, 204)
        self.assert_locked()

    def test_rejects_wrong_scrapbook_memory_and_variant(self):
        self.make_private()
        Scrapbook.objects.create(slug="other")
        other = Memory.objects.create(
            scrapbook=self.photo.memory.scrapbook,
            place_id="other",
            memory_date="2026-01-01",
        )
        for url in self.urls:
            self.assertEqual(
                self.guest.get(url.replace("/trip/", "/other/")).status_code, 404
            )
            wrong_memory = url.replace(str(self.photo.memory_id), str(other.pk))
            self.assertEqual(self.client.get(wrong_memory).status_code, 404)
            self.assertEqual(
                self.client.get(url.rsplit("/", 1)[0] + "/original").status_code, 404
            )
            self.assertEqual(self.client.post(url).status_code, 405)

    def test_missing_file_and_deleted_photo_return_404(self):
        self.photo.thumbnail.storage.delete(self.photo.thumbnail.name)
        self.assertEqual(self.client.get(self.urls[1]).status_code, 404)
        self.photo.delete()
        self.assertEqual(self.client.get(self.urls[0]).status_code, 404)
