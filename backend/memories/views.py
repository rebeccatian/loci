from functools import cached_property

from django.http import FileResponse, HttpResponseForbidden, HttpResponseNotFound
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_safe
from rest_framework import generics, mixins
from rest_framework.response import Response
from rest_framework.views import APIView

from scrapbooks.access import can_view, get_accessible_scrapbook
from scrapbooks.models import Scrapbook

from .coordinates import CoordinatesSerializer, cutoff, store_coordinates
from .models import Photo, PlaceCoordinates
from .serializers import MemorySerializer


# mixin is a class that has reusable functionality that other clases can inherit
class ScrapbookMemoryMixin:
    @cached_property
    def scrapbook(self):
        return get_accessible_scrapbook(
            self.request,
            self.kwargs["slug"],
        )

    def get_queryset(self):
        return self.scrapbook.memories.prefetch_related("photos")


@method_decorator(csrf_protect, name="dispatch")
@method_decorator(never_cache, name="dispatch")
class MemoryListCreateView(
    ScrapbookMemoryMixin,
    generics.ListCreateAPIView,
):
    serializer_class = MemorySerializer

    def create(self, request, *args, **kwargs):
        # Authorize before the serializer decodes any images.
        self.check_object_permissions(request, self.scrapbook)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(scrapbook=self.scrapbook)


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


@never_cache
@require_safe
def memory_photo(request, slug, memory_id, photo_id, variant):
    # Check the scrapbook before revealing whether a private photo exists.
    try:
        scrapbook = Scrapbook.objects.get(slug=slug)
    except Scrapbook.DoesNotExist:
        return HttpResponseNotFound()
    if not can_view(request, scrapbook):
        return HttpResponseForbidden()

    if variant not in ("display", "thumbnail"):
        return HttpResponseNotFound()
    try:
        photo = Photo.objects.get(
            pk=photo_id, memory_id=memory_id, memory__scrapbook=scrapbook
        )
        field = photo.image if variant == "display" else photo.thumbnail
        stream = field.open("rb")
    except (Photo.DoesNotExist, FileNotFoundError):
        return HttpResponseNotFound()

    response = FileResponse(
        stream, content_type="image/webp", filename=f"{variant}.webp"
    )
    response["Cross-Origin-Resource-Policy"] = "same-origin"
    return response


@method_decorator(csrf_protect, name="dispatch")
@method_decorator(never_cache, name="dispatch")
class MemoryCoordinatesView(ScrapbookMemoryMixin, APIView):
    def get(self, request, slug, id):
        memory = get_object_or_404(self.scrapbook.memories, pk=id)
        coordinates = (
            PlaceCoordinates.objects.filter(
                scrapbook=self.scrapbook,
                place_id=memory.place_id,
                cached_at__gt=cutoff(),
            )
            .values("lat", "lng")
            .first()
        )
        return Response({"place_id": memory.place_id, "coordinates": coordinates})

    def put(self, request, slug, id):
        memory = get_object_or_404(
            self.scrapbook.memories, pk=id, place_id=request.data.get("place_id")
        )
        serializer = CoordinatesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not PlaceCoordinates.objects.filter(
            scrapbook=self.scrapbook, place_id=memory.place_id, cached_at__gt=cutoff()
        ).exists():
            store_coordinates(
                self.scrapbook, memory.place_id, serializer.validated_data
            )
        return Response(status=204)
