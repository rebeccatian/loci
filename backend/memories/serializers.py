from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.urls import reverse
from rest_framework import serializers
from rest_framework.exceptions import APIException, NotFound

from .coordinates import CoordinatesSerializer, cached_coordinates, store_coordinates
from .models import Memory, Photo


class PhotoSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    def get_image_url(self, photo):
        return self._url(photo, "display")

    def get_thumbnail_url(self, photo):
        return self._url(photo, "thumbnail")

    @staticmethod
    def _url(photo, variant):
        # Relative URLs keep browser requests on the same origin as the session.
        return reverse(
            "memory-photo",
            kwargs={
                "slug": photo.memory.scrapbook.slug,
                "memory_id": photo.memory_id,
                "photo_id": photo.pk,
                "variant": variant,
            },
        )

    class Meta:
        model = Photo
        fields = ("id", "position", "original_filename", "image_url", "thumbnail_url")


class PhotoListField(serializers.ListField):
    """Accept repeated multipart photo files and return only ordered metadata."""

    def to_representation(self, value):
        return PhotoSerializer(value.all(), many=True).data


class PhotoOrderField(serializers.JSONField):
    def get_value(self, data):
        # The browsable API submits an empty textarea when no order was given.
        if hasattr(data, "getlist") and data.get(self.field_name) == "":
            return serializers.empty
        return super().get_value(data)


class MemoryConflict(APIException):
    status_code = 409
    default_detail = "This entry changed elsewhere."


class PhotoStorageError(APIException):
    status_code = 503
    default_detail = "Unable to store these photos. Please try again."


def arrange_photos(existing, uploads, order):
    # A normal text-only edit must never remove photos.
    if order is None:
        order = [str(photo.pk) for photo in existing] + ["new"] * len(uploads)
    if not isinstance(order, list) or len(order) > 6:
        raise serializers.ValidationError(
            {"photo_order": "Use a list of up to six photos."}
        )
    if order.count("new") != len(uploads):
        raise serializers.ValidationError(
            {"photo_order": "Include one 'new' entry per uploaded file."}
        )

    remaining = {str(photo.pk): photo for photo in existing}
    incoming = iter(uploads)
    ordered = []
    for item in order:
        if item == "new":
            ordered.append(next(incoming))
        elif isinstance(item, str) and item in remaining:
            ordered.append(remaining.pop(item))
        else:
            raise serializers.ValidationError(
                {
                    "photo_order": "Each saved photo must belong to this memory and appear only once."
                }
            )
    return ordered, list(remaining.values())


class MemorySerializer(serializers.ModelSerializer):
    coordinates = CoordinatesSerializer(required=False)

    expected_updated_at = serializers.DateTimeField(required=False, write_only=True)
    photos = PhotoListField(
        child=serializers.FileField(),
        required=False,
        max_length=6,
        style={"template": "memories/photo_input.html"},
    )
    photo_order = PhotoOrderField(
        required=False,
        write_only=True,
        help_text='Optional JSON array of saved photo IDs and one "new" per upload. Leave blank to append.',
    )

    class Meta:
        model = Memory
        fields = (
            "id",
            "place_id",
            "coordinates",
            "memory_date",
            "description",
            "created_at",
            "updated_at",
            "expected_updated_at",
            "photos",
            "photo_order",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def to_representation(self, instance):
        if "coordinates" not in self.context:
            self.context["coordinates"] = cached_coordinates(instance.scrapbook)
        return {
            **super().to_representation(instance),
            "coordinates": self.context["coordinates"].get(instance.place_id),
        }

    def validate(self, attrs):
        files = attrs.get("photos", [])
        if not files and "photo_order" not in attrs:
            return attrs

        existing = self.instance.photos.all() if self.instance else []
        arrange_photos(existing, files, attrs.get("photo_order"))
        prepared = []
        for upload in files:
            photo = Photo()
            try:
                photo.set_upload(upload)
            except DjangoValidationError as exc:
                raise serializers.ValidationError({"photos": exc.messages}) from exc
            prepared.append(photo)
        attrs["photos"] = prepared
        return attrs

    def create(self, validated_data):
        return self._save_memory(None, validated_data)

    def update(self, instance, validated_data):
        return self._save_memory(instance, validated_data)

    def _save_memory(self, instance, data):
        coordinates = data.pop("coordinates", None)
        expected = data.pop("expected_updated_at", None)
        uploads = data.pop("photos", [])
        order = data.pop("photo_order", None)
        saved_uploads = []
        try:
            with transaction.atomic():
                if instance is None:
                    memory = super().create(data)
                else:
                    # Recheck ownership and order under a row lock before writing.
                    try:
                        memory = Memory.objects.select_for_update().get(
                            pk=instance.pk, scrapbook_id=instance.scrapbook_id
                        )
                    except Memory.DoesNotExist as exc:
                        raise NotFound() from exc
                    if expected is not None and memory.updated_at != expected:
                        raise MemoryConflict()
                    memory = super().update(memory, data)

                if coordinates and (
                    instance is None or instance.place_id != memory.place_id
                ):
                    store_coordinates(memory.scrapbook, memory.place_id, coordinates)
                if uploads or order is not None:
                    self._sync_photos(memory, uploads, order, saved_uploads)
                return memory
        except Exception as exc:
            # SQL rollback cannot remove files from earlier successful inserts.
            for photo in saved_uploads:
                for field in (photo.image, photo.thumbnail):
                    field.storage.delete(field.name)
            if isinstance(exc, OSError):
                raise PhotoStorageError() from exc
            raise

    @staticmethod
    def _sync_photos(memory, uploads, order, saved_uploads):
        ordered, removed = arrange_photos(
            memory.photos.select_for_update(), uploads, order
        )
        if removed:
            memory.photos.filter(pk__in=[photo.pk for photo in removed]).delete()
        moved = []
        for position, photo in enumerate(ordered, start=1):
            if photo.position != position:
                photo.position = position
                if photo.memory_id is not None:
                    moved.append(photo)
        if moved:
            Photo.objects.bulk_update(moved, ["position"])
        for photo in uploads:
            photo.memory = memory
            photo.save()
            saved_uploads.append(photo)
