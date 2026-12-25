import uuid

from django.db import models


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
