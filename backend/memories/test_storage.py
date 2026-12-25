from io import BytesIO

from botocore.response import StreamingBody
from botocore.stub import Stubber
from django.core.files.base import ContentFile
from django.test import SimpleTestCase

from .storage import PrivateBucketStorage


class BucketStorageTests(SimpleTestCase):
    def setUp(self):
        self.storage = PrivateBucketStorage(
            bucket_name="test-photos",
            access_key="test",
            secret_key="test",
            region_name="auto",
            endpoint_url="https://storage.example.com",
            addressing_style="virtual",
            signature_version="s3v4",
        )
        self.stub = self.enterContext(Stubber(self.storage.connection.meta.client))
        self.key = "photos/memory/photo/display.webp"
        self.params = {"Bucket": "test-photos", "Key": self.key}

    def test_no_direct_url(self):
        with self.assertRaises(ValueError):
            self.storage.url(self.key)

    def test_missing_photo(self):
        self.stub.add_client_error(
            "head_object", "404", http_status_code=404, expected_params=self.params
        )
        with self.assertRaises(FileNotFoundError):
            self.storage.open(self.key)
        self.stub.assert_no_pending_responses()

    def test_save_read_and_delete(self):
        data = b"sample"
        self.stub.add_response("put_object", {})
        self.stub.add_response("head_object", {"ContentLength": len(data)}, self.params)
        self.stub.add_response("head_object", {"ContentLength": len(data)}, self.params)
        self.stub.add_response(
            "get_object",
            {
                "Body": StreamingBody(BytesIO(data), len(data)),
                "ContentLength": len(data),
            },
            self.params,
        )
        self.stub.add_response("delete_object", {}, self.params)
        self.assertEqual(self.storage.save(self.key, ContentFile(data)), self.key)
        with self.storage.open(self.key) as photo:
            self.assertEqual(photo.read(), data)
        self.storage.delete(self.key)
        self.stub.assert_no_pending_responses()
