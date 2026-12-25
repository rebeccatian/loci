from django.contrib.auth.hashers import check_password, make_password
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
    viewer_pin_hash = models.CharField(max_length=128, blank=True)
    editor_pin_hash = models.CharField(max_length=128)
    created_at = models.DateTimeField(auto_now_add=True)

    # @property lets me access a method like an attribute like scrapbook.is_private
    @property
    def is_private(self):
        return bool(self.viewer_pin_hash)

    def set_editor_pin(self, pin):
        self.editor_pin_hash = make_password(pin)

    def set_viewer_pin(self, pin):
        self.viewer_pin_hash = make_password(pin) if pin is not None else ""

    def check_editor_pin(self, pin):
        return bool(self.editor_pin_hash) and check_password(pin, self.editor_pin_hash)

    def check_viewer_pin(self, pin):
        return self.is_private and check_password(pin, self.viewer_pin_hash)

    def __str__(self):
        return self.slug
