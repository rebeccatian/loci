from django.urls import path

from .views import MemoryDetailView, MemoryListCreateView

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
]
