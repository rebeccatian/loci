from django.db import models
from django.contrib.auth.hashers import check_password, make_password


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

    # @property lets me access a method like an attribute like scrapbook.is_private
    @property
    def is_private(self):
        return bool(self.passcode_hash)

    # applies the supplied PIN and assigns the result to the model instance (defined above)
    def set_passcode(self, passcode):
        self.passcode_hash = make_password(passcode)

    # see if the passcode passed in matches the saved hash
    def check_passcode(self, passcode):
        return self.is_private and check_password(passcode, self.passcode_hash)

    def __str__(self):
        return self.slug
