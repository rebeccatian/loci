from django.core.management.base import BaseCommand

from memories.coordinates import cutoff
from memories.models import PlaceCoordinates


class Command(BaseCommand):
    help = "Delete expired Google Places coordinates."

    def handle(self, *args, **options):
        PlaceCoordinates.objects.filter(cached_at__lte=cutoff()).delete()
