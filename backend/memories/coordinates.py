from datetime import timedelta
from math import isfinite

from django.utils import timezone
from rest_framework import serializers

from .models import PlaceCoordinates


class CoordinatesSerializer(serializers.Serializer):
    lat = serializers.FloatField(min_value=-90, max_value=90)
    lng = serializers.FloatField(min_value=-180, max_value=180)

    def validate(self, attrs):
        if not all(isfinite(value) for value in attrs.values()):
            raise serializers.ValidationError("Invalid coordinates.")
        return attrs


def cutoff():
    return timezone.now() - timedelta(days=28)


def cached_coordinates(scrapbook):
    return {
        place_id: {"lat": lat, "lng": lng}
        for place_id, lat, lng in PlaceCoordinates.objects.filter(
            scrapbook=scrapbook, cached_at__gt=cutoff()
        ).values_list("place_id", "lat", "lng")
    }


def store_coordinates(scrapbook, place_id, coordinates):
    PlaceCoordinates.objects.update_or_create(
        scrapbook=scrapbook, place_id=place_id, defaults=coordinates
    )
