import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APIClient, APITestCase

from .models import Memory, Photo
from .storage import PrivatePhotoStorage
from .test_photos import sample_upload


@override_settings(PASSWORD_HASHERS=("django.contrib.auth.hashers.MD5PasswordHasher",))
class MemoryUploadTests(APITestCase):
    def setUp(self):
        self.root = Path(self.enterContext(TemporaryDirectory()))
        self.enterContext(self.settings(MEDIA_ROOT=self.root))
        self.client = APIClient(enforce_csrf_checks=True)
        token = self.client.get("/api/csrf").json()["csrfToken"]
        self.client.credentials(HTTP_X_CSRFTOKEN=token)
        self.url = "/api/scrapbooks/photos/memories"
        self.fields = {"place_id": "location", "memory_date": "2026-07-15"}
        response = self.client.post(
            "/api/scrapbooks", {"slug": "photos", "editor_pin": "0123"}, format="json"
        )
        self.assertEqual(response.status_code, 201)

    def files(self):
        return {p for p in self.root.rglob("*") if p.is_file()}

    def create(self, count):
        response = self.client.post(
            self.url,
            {**self.fields, "photos": [sample_upload() for _ in range(count)]},
            format="multipart",
        )
        self.assertEqual(response.status_code, 201, response.data)
        return self.url + "/" + response.data["id"], response.json()["photos"]

    def test_browsable_upload_form(self):
        response = self.client.get(self.url, HTTP_ACCEPT="text/html")
        self.assertContains(response, 'type="file" name="photos" multiple')

    def test_upload_and_text_only_edit(self):
        url, photos = self.create(2)
        self.assertEqual(len(self.files()), 4)
        self.assertEqual([photo["position"] for photo in photos], [1, 2])
        self.assertEqual(
            set(photos[0]),
            {"id", "position", "original_filename", "image_url", "thumbnail_url"},
        )
        self.assertEqual(self.client.get(self.url).json()[0]["photos"], photos)
        response = self.client.put(
            url, {**self.fields, "description": "Edited"}, format="json"
        )
        self.assertEqual(response.json()["photos"], photos)
        response = self.client.put(
            url,
            {**self.fields, "photos": sample_upload(), "photo_order": ""},
            format="multipart",
        )
        self.assertEqual(response.json()["photos"][:2], photos)
        self.assertEqual(len(response.json()["photos"]), 3)

    def test_full_swap_replace_and_clear(self):
        url, photos = self.create(6)
        ids = [photo["id"] for photo in reversed(photos)]
        response = self.client.put(
            url, {**self.fields, "photo_order": ids}, format="json"
        )
        self.assertEqual([photo["id"] for photo in response.json()["photos"]], ids)
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.put(
                url,
                {
                    **self.fields,
                    "photos": sample_upload(),
                    "photo_order": json.dumps([ids[1], "new", ids[0]]),
                },
                format="multipart",
            )
        self.assertEqual(response.status_code, 200)
        result = response.json()["photos"]
        self.assertEqual([result[0]["id"], result[2]["id"]], [ids[1], ids[0]])
        self.assertNotIn(result[1]["id"], ids)
        self.assertEqual(len(self.files()), 6)
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.put(
                url, {**self.fields, "photo_order": []}, format="json"
            )
        self.assertEqual(response.json()["photos"], [])
        self.assertFalse(self.files())

    def test_bad_order_and_excess_photos_preserve_existing_files(self):
        url, photos = self.create(6)
        _, unrelated = self.create(1)
        before = self.files()
        for order in (
            [unrelated[0]["id"]],
            [photos[0]["id"]] * 2,
            ["new"],
            "invalid",
            [None],
        ):
            with self.subTest(order=order):
                response = self.client.put(
                    url, {**self.fields, "photo_order": order}, format="json"
                )
                self.assertEqual(response.status_code, 400)
        response = self.client.put(
            url, {**self.fields, "photos": sample_upload()}, format="multipart"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.files(), before)
        self.assertEqual(Photo.objects.count(), 7)

    def test_non_editor_cannot_upload_or_replace(self):
        url, _ = self.create(1)
        visitor = APIClient()
        with patch("memories.models.optimize_photo") as optimize:
            for send, target in ((visitor.post, self.url), (visitor.put, url)):
                response = send(
                    target,
                    {**self.fields, "photos": sample_upload()},
                    format="multipart",
                )
                self.assertEqual(response.status_code, 403)
            optimize.assert_not_called()

    def test_invalid_file_rejects_whole_memory(self):
        fake = SimpleUploadedFile("fake.jpg", b"bad", content_type="image/jpeg")
        response = self.client.post(
            self.url,
            {**self.fields, "photos": [sample_upload(), fake]},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Memory.objects.exists())
        self.assertFalse(self.files())

    def test_failed_second_upload_rolls_back_replacement(self):
        url, photos = self.create(1)
        before = self.files()
        save = PrivatePhotoStorage._save

        def fail_last(storage, name, content):
            if len(self.files()) == 5:
                raise OSError("Disk full")
            return save(storage, name, content)

        with (
            patch.object(PrivatePhotoStorage, "_save", fail_last),
            self.captureOnCommitCallbacks(execute=True),
        ):
            response = self.client.put(
                url,
                {
                    **self.fields,
                    "description": "changed",
                    "photos": [sample_upload(), sample_upload()],
                    "photo_order": json.dumps(["new", "new"]),
                },
                format="multipart",
            )
        self.assertEqual(response.status_code, 503)
        self.assertEqual(self.files(), before)
        self.assertEqual(self.client.get(self.url).json()[0]["photos"], photos)
        self.assertEqual(Memory.objects.get().description, "")
