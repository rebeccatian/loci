import re

from rest_framework import serializers

from .models import Scrapbook


# for creation
class ScrapbookSerializer(serializers.ModelSerializer):
    # inner config class that tells DRF which model to use and which fields to expose thru the API
    class Meta:
        model = Scrapbook
        # exclude passcode_hash since we never want to expose that thru the api
        fields = ("id", "slug", "created_at")
        read_only_fields = ("id", "created_at")

    # this is where we define loci specific validation rules
    # DRF auto recognizes methods following this naming convention validate_<field_name>
    def validate_slug(self, value):
        if not re.fullmatch(r"[a-z0-9-]+", value):
            raise serializers.ValidationError(
                "Only lowercase letters, numbers, and hyphens are allowed."
            )

        if value in ("api", "create", "admin"):
            raise serializers.ValidationError("This scrapbook name is taken")

        return value


# for returning scrapbook access info
class ScrapbookLookupSerializer(serializers.ModelSerializer):
    # this will call get_is_locked bc DRF looks for a method with get_<field_name>()
    is_locked = serializers.SerializerMethodField()

    class Meta:
        model = Scrapbook
        fields = ("slug", "is_locked")

    # obj is the indiviual Scrapbook model instance being serialized
    def get_is_locked(self, obj):
        # basically checks if obj.passcode_hash exists
        return bool(obj.passcode_hash)
