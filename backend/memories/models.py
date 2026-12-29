import uuid
from functools import partial

from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models, transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .photos import optimize_photo


class Memory(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    # !important! this is what links our db tables
    # one to many relationship: one scrapbook to many memories
    scrapbook = models.ForeignKey(
        "scrapbooks.Scrapbook",
        on_delete=models.CASCADE,
        # lets me access the relationship in both directions and reference memories like this `scrapbook.memories.all()`
        related_name="memories",
    )

    place_id = models.TextField()

    memory_date = models.DateField()
    description = models.CharField(max_length=250, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "memories"
        ordering = ("-memory_date", "-created_at")

    def __str__(self):
        return f"{self.scrapbook.slug} - {self.memory_date}"


def photo_path(instance, filename):
    return f"photos/{instance.memory_id}/{instance.pk}/{filename}"


class Photo(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    memory = models.ForeignKey(Memory, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField(upload_to=photo_path, editable=False)
    thumbnail = models.ImageField(upload_to=photo_path, editable=False)
    original_filename = models.CharField(max_length=255, editable=False)
    position = models.PositiveSmallIntegerField(
        validators=(MinValueValidator(1), MaxValueValidator(6)),
        help_text="Choose an unused position from 1 to 6.",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("position",)
        constraints = (
            models.CheckConstraint(
                condition=models.Q(position__range=(1, 6)), name="photo_position_range"
            ),
            models.UniqueConstraint(
                fields=("memory", "position"),
                name="unique_memory_photo_position",
                # Check after the entire bulk update so two occupied slots can swap.
                deferrable=models.Deferrable.IMMEDIATE,
            ),
        )

    def __str__(self):
        return self.original_filename

    def set_upload(self, upload):
        self.image, self.thumbnail = optimize_photo(upload)
        self.original_filename = upload.name

    def save(self, *args, **kwargs):
        if not self.image or not self.thumbnail:
            raise ValidationError("Both optimized photo sizes are required.")
        uploads = [
            field for field in (self.image, self.thumbnail) if not field._committed
        ]
        try:
            super().save(*args, **kwargs)
        except Exception:
            # A database failure can happen after the storage backend wrote files.
            for field in uploads:
                if field._committed:
                    field.storage.delete(field.name)
            raise


@receiver(post_delete, sender=Photo)
def delete_photo_files(sender, instance, **kwargs):
    # Also handles cascade deletion when a memory or scrapbook is removed.
    for field in (instance.image, instance.thumbnail):
        transaction.on_commit(
            partial(field.storage.delete, field.name),
            using=kwargs["using"],
            robust=True,
        )


class PlaceCoordinates(models.Model):
    scrapbook = models.ForeignKey("scrapbooks.Scrapbook", on_delete=models.CASCADE)
    place_id = models.TextField()
    lat = models.FloatField()
    lng = models.FloatField()
    cached_at = models.DateTimeField(auto_now=True, db_index=True)

    class Meta:
        constraints = (
            models.UniqueConstraint(
                fields=("scrapbook", "place_id"), name="unique_scrapbook_place"
            ),
        )
