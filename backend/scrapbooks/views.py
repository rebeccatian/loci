from rest_framework import generics

from .models import Scrapbook
from .serializers import ScrapbookLookupSerializer, ScrapbookSerializer


# CreateAPIView is for POST requests
class ScrapbookCreateView(generics.CreateAPIView):
    serializer_class = ScrapbookSerializer


# RetrieveAPIView retrieves a single record
class ScrapbookLookupView(generics.RetrieveAPIView):
    # the collection of db records that django can query and filter
    queryset = Scrapbook.objects.all()
    serializer_class = ScrapbookLookupSerializer
    # this does: Scrapbook.objects.get(slug='weekend-in-chicago')
    lookup_field = "slug"
