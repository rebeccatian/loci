import re

from rest_framework import serializers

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
    passcode = PasscodeField(required=False)

    # inner config class that tells DRF which model to use and which fields to expose thru the API
    class Meta:
        model = Scrapbook
        fields = ("id", "slug", "passcode", "created_at")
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

    # override the create method to include passcode
    def create(self, validated_data):
        passcode = validated_data.pop("passcode", None)

        scrapbook = Scrapbook(**validated_data)

        if passcode is not None:
            scrapbook.set_passcode(passcode)

        scrapbook.save()
        return scrapbook


# for returning scrapbook access info
class ScrapbookLookupSerializer(serializers.ModelSerializer):
    # this will call get_is_unlocked bc DRF looks for a method with get_<field_name>()
    is_unlocked = serializers.SerializerMethodField()

    class Meta:
        model = Scrapbook
        fields = ("slug", "is_unlocked")

    # obj is the indiviual Scrapbook model instance being serialized
    def get_is_unlocked(self, obj):
        if not obj.is_private:
            return True

        request = self.context["request"]

        return request.session.get(
            f"scrapbook_{obj.id}_unlocked",
            False,
        )


class ScrapbookUnlockSerializer(serializers.Serializer):
    passcode = PasscodeField()

    def validate_passcode(self, value):
        # DRF passes additional info into a serializer thru its context dict like this:
        # serializer = ScrapbookUnlockSerializer(
        #     data=request.data,
        #     context={"scrapbook": scrapbook},
        # )
        scrapbook = self.context["scrapbook"]

        if not scrapbook.check_passcode(value):
            raise serializers.ValidationError("Incorrect PIN. Please try again.")

        return value
