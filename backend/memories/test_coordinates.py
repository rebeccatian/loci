from datetime import timedelta

from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from .models import PlaceCoordinates


@override_settings(PASSWORD_HASHERS=("django.contrib.auth.hashers.MD5PasswordHasher",))
class CoordinateTests(APITestCase):
    def setUp(self):
        self.client.post("/api/scrapbooks", {"slug": "trip", "editor_pin": "0123"})
        self.url = "/api/scrapbooks/trip/memories"
        self.fields = {"place_id": "park", "memory_date": "2026-07-15"}
        self.point = {"lat": 41.88, "lng": -87.62}
        self.entry = self.client.post(
            self.url,
            {**self.fields, "coordinates.lat": "41.88", "coordinates.lng": "-87.62"},
            format="multipart",
        ).json()
        self.detail = self.url + "/" + self.entry["id"]
        self.endpoint = self.detail + "/coordinates"

    def expire(self):
        PlaceCoordinates.objects.update(cached_at=timezone.now() - timedelta(days=29))

    def test_saved_coordinates_shared_only_in_scrapbook(self):
        self.assertEqual(self.entry["coordinates"], self.point)
        self.assertEqual(APIClient().get(self.url).json()[0]["coordinates"], self.point)
        self.assertEqual(
            self.client.post(self.url, self.fields).json()["coordinates"], self.point
        )
        self.client.post("/api/scrapbooks", {"slug": "other", "editor_pin": "0123"})
        other = self.client.post("/api/scrapbooks/other/memories", self.fields)
        self.assertIsNone(other.json()["coordinates"])

    def test_edit_does_not_extend_expiry(self):
        self.expire()
        response = self.client.put(self.detail, {**self.fields, "description": "new"})
        self.assertIsNone(response.json()["coordinates"])
        self.assertIsNone(self.client.get(self.url).json()[0]["coordinates"])
        call_command("purge_coordinates")
        self.assertFalse(PlaceCoordinates.objects.exists())

    def test_viewer_receives_only_cached_coordinates(self):
        self.expire()
        for _ in range(2):
            response = APIClient().get(self.endpoint)
            self.assertIsNone(response.json()["coordinates"])
        self.assertIsNone(
            self.client.get(self.url).json()[0]["coordinates"]
        )

    def test_cache_writes_require_editor_and_current_place(self):
        self.expire()
        data = {**self.point, "place_id": "park"}
        self.assertEqual(APIClient().put(self.endpoint, data).status_code, 403)
        self.assertEqual(
            self.client.put(self.endpoint, {**data, "place_id": "old"}).status_code, 404
        )
        self.assertEqual(
            self.client.put(self.endpoint, {**data, "lat": 91}).status_code, 400
        )
        self.assertEqual(
            self.client.put(self.endpoint, {**data, "lng": "NaN"}).status_code, 400
        )
        self.assertEqual(self.client.put(self.endpoint, data).status_code, 204)
        self.assertEqual(self.client.get(self.url).json()[0]["coordinates"], self.point)
