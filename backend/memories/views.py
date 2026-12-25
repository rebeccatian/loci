from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from rest_framework import generics, mixins

from scrapbooks.access import get_accessible_scrapbook

from .serializers import MemorySerializer


# mixin is a class that has reusable functionality that other clases can inherit
class ScrapbookMemoryMixin:
    def get_scrapbook(self):
        return get_accessible_scrapbook(
            self.request,
            self.kwargs["slug"],
        )

    def get_queryset(self):
        return self.get_scrapbook().memories.all()


@method_decorator(csrf_protect, name="dispatch")
@method_decorator(never_cache, name="dispatch")
class MemoryListCreateView(
    ScrapbookMemoryMixin,
    generics.ListCreateAPIView,
):
    serializer_class = MemorySerializer

    def perform_create(self, serializer):
        serializer.save(scrapbook=self.get_scrapbook())


@method_decorator(csrf_protect, name="dispatch")
class MemoryDetailView(
    ScrapbookMemoryMixin,
    mixins.DestroyModelMixin,
    generics.UpdateAPIView,
):
    serializer_class = MemorySerializer
    lookup_field = "id"
    http_method_names = ("put", "delete", "options")

    def delete(self, request, *args, **kwargs):
        return self.destroy(request, *args, **kwargs)
