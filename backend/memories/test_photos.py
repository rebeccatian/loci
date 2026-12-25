from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.urls import reverse
from PIL import Image

from scrapbooks.models import Scrapbook

from .models import Memory, Photo
from .photos import MAX_BYTES, optimize_photo


def sample_upload(size=(80, 40), *, orientation=1, fmt="JPEG"):
    buffer = BytesIO()
    exif = Image.Exif()
    exif[274] = orientation
    exif[315] = "Private metadata"
    with Image.new("RGB", size, "blue") as image:
        image.save(buffer, format=fmt, exif=exif)
    return SimpleUploadedFile("trip.jpg", buffer.getvalue(), content_type="image/jpeg")


class PhotoTests(TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(TemporaryDirectory()))
        self.enterContext(self.settings(MEDIA_ROOT=self.root))
        self.memory = Memory.objects.create(
            scrapbook=Scrapbook.objects.create(slug="trip"),
            place_id="test",
            memory_date="2026-07-15",
        )

    def add_photo(self, position=1):
        photo = Photo(memory=self.memory, position=position)
        photo.set_upload(sample_upload())
        photo.save()
        return photo

    def files(self):
        return {f for f in self.root.rglob("*") if f.is_file()}

    def test_admin_saves_only_optimized_files(self):
        admin = get_user_model().objects.create_superuser(username="photo-admin")
        self.client.force_login(admin)
        response = self.client.post(
            reverse("admin:memories_photo_add"),
            {
                "memory": str(self.memory.pk),
                "position": "1",
                "upload": sample_upload((2400, 1200), orientation=6),
                "_save": "Save",
            },
        )
        self.assertEqual(response.status_code, 302)
        photo = self.memory.photos.get()
        self.assertEqual(photo.original_filename, "trip.jpg")
        self.assertEqual(
            self.files(), {Path(photo.image.path), Path(photo.thumbnail.path)}
        )
        for field, size in ((photo.image, (1000, 2000)), (photo.thumbnail, (200, 400))):
            self.assertNotIn("trip.jpg", field.name)
            with self.assertRaises(ValueError):
                _ = field.url
            with Image.open(field.path) as image:
                self.assertEqual(image.format, "WEBP")
                self.assertEqual(image.size, size)
                self.assertFalse(image.getexif())
        self.assertEqual(
            self.client.get(
                reverse("admin:memories_photo_change", args=[photo.pk])
            ).status_code,
            200,
        )

    def test_small_photos_are_not_enlarged(self):
        for fmt in ("JPEG", "PNG", "WEBP"):
            with self.subTest(fmt=fmt):
                for optimized in optimize_photo(sample_upload(fmt=fmt)):
                    with Image.open(optimized) as image:
                        self.assertEqual(image.size, (80, 40))
                        self.assertFalse(image.getexif())

    def test_jpeg_upload_is_accepted(self):
        display, thumbnail = optimize_photo(sample_upload(fmt="JPEG"))
        self.assertEqual(display.name, "display.webp")
        self.assertEqual(thumbnail.name, "thumbnail.webp")

    def test_invalid_uploads_write_nothing(self):
        invalid = SimpleUploadedFile("fake.jpeg", b"invalid", content_type="image/jpeg")
        large = sample_upload()
        large.size = MAX_BYTES + 1
        for upload in (invalid, large):
            with self.assertRaises(ValidationError):
                optimize_photo(upload)
        self.assertFalse(self.files())

    def test_order_and_failed_inserts_leave_no_extra_files(self):
        self.add_photo(6)
        self.add_photo(1)
        self.assertEqual(
            list(self.memory.photos.values_list("position", flat=True)), [1, 6]
        )
        original = self.files()
        for invalid in (0, 1, 7):
            with self.assertRaises(IntegrityError), transaction.atomic():
                self.add_photo(invalid)
            self.assertEqual(self.files(), original)

    def test_memory_deletion_removes_both_files_after_commit(self):
        self.add_photo()
        with self.captureOnCommitCallbacks(execute=True):
            self.memory.delete()
            self.assertEqual(len(self.files()), 2)
        self.assertFalse(self.files())
