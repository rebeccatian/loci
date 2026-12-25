from django.db import models


class Scrapbook(models.Model):
    slug = models.SlugField(
        max_length=100,
        unique=True,
        error_messages={
            "unique": "This name is already taken. Try something more unique!"
        },
    )
    # 128 is the max length django uses for its built-in user password field
    # leaves room for different hashing formats
    passcode_hash = models.CharField(max_length=128, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.slug
