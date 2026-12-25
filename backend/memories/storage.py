from django.core.files.storage import FileSystemStorage
from storages.backends.s3 import S3Storage


class PrivatePhotoStorage(FileSystemStorage):
    def url(self, name):
        raise ValueError("Private photos require an authorized download endpoint.")


class PrivateBucketStorage(S3Storage):
    # Django checks the current scrapbook session on every photo request.
    def url(self, name, parameters=None, expire=None, http_method=None):
        raise ValueError("Private photos require an authorized download endpoint.")
