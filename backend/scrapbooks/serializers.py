import re

from rest_framework import serializers

from .access import can_edit, can_view
from .models import Scrapbook


class PasscodeField(serializers.RegexField):
    # **kwargs stands for keyword args. it allows a function to accept any number of named args
    # and turns it into a dict
    def __init__(self, **kwargs):
        super().__init__(
            regex=r"\A[0-9]{4}\Z",
            write_only=True,
            trim_whitespace=False,
            error_messages={"invalid": "PIN must contain exactly four digits"},
            **kwargs,
        )


# for creation
class ScrapbookSerializer(serializers.ModelSerializer):
    editor_pin = PasscodeField()

    # inner config class that tells DRF which model to use and which fields to expose thru the API
    class Meta:
        model = Scrapbook
        fields = ("id", "slug", "editor_pin", "created_at")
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

    def create(self, validated_data):
        pin = validated_data.pop("editor_pin")
        scrapbook = Scrapbook(**validated_data)
        scrapbook.set_editor_pin(pin)
        scrapbook.save()
        return scrapbook


class ScrapbookLookupSerializer(serializers.ModelSerializer):
    can_view = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = Scrapbook
        fields = ("slug", "is_private", "can_view", "can_edit")

    def get_can_view(self, obj):
        return can_view(self.context["request"], obj)

    def get_can_edit(self, obj):
        return can_edit(self.context["request"], obj)


class ScrapbookUnlockSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=("viewer", "editor"))
    passcode = PasscodeField()

    def validate(self, attrs):
        scrapbook = self.context["scrapbook"]
        check_pin = (
            scrapbook.check_editor_pin
            if attrs["role"] == "editor"
            else scrapbook.check_viewer_pin
        )
        if not check_pin(attrs["passcode"]):
            raise serializers.ValidationError(
                {"passcode": "Incorrect PIN. Please try again."}
            )
        return attrs


class ScrapbookPrivacySerializer(serializers.Serializer):
    # An explicit null disables privacy. Omitting the field is an error.
    viewer_pin = PasscodeField(allow_null=True)

    def validate_viewer_pin(self, value):
        if value is not None and self.instance.check_editor_pin(value):
            raise serializers.ValidationError(
                "Choose a different PIN from the editor PIN."
            )
        return value

    def update(self, instance, validated_data):
        instance.set_viewer_pin(validated_data["viewer_pin"])
        instance.save(update_fields=("viewer_pin_hash",))
        return instance
