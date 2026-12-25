from django.urls import path

from .views import MemoryDetailView, MemoryListCreateView, memory_photo

urlpatterns = [
    path(
        "scrapbooks/<slug:slug>/memories",
        MemoryListCreateView.as_view(),
        name="memory-list-create",
    ),
    path(
        "scrapbooks/<slug:slug>/memories/<uuid:id>",
        MemoryDetailView.as_view(),
        name="memory-detail",
    ),
    path(
        "scrapbooks/<slug:slug>/memories/<uuid:memory_id>/photos/<uuid:photo_id>/<str:variant>",
        memory_photo,
        name="memory-photo",
    ),
]
