from django.urls import path

from .views import ScrapbookCreateView, ScrapbookLookupView, ScrapbookUnlockView

urlpatterns = [
    # path(route, view, name)
    path(
        "scrapbooks",
        ScrapbookCreateView.as_view(),
        name="scrapbook-create",
    ),
    # <slug:slug> is a path converter: first slug is the URL param type, second slug is the param name passed to the view
    path(
        "scrapbooks/<slug:slug>", ScrapbookLookupView.as_view(), name="scrapbook-lookup"
    ),
    path(
        "scrapbooks/<slug:slug>/unlock",
        ScrapbookUnlockView.as_view(),
        name="scrapbook-unlock",
    ),
]
