from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Scrapbook
from .serializers import (
    ScrapbookLookupSerializer,
    ScrapbookSerializer,
    ScrapbookUnlockSerializer,
)
from .throttles import UnlockThrottle


# only permits GET requests
@require_GET
# prevents cahing the token response
@never_cache
def csrf_token(request):
    return JsonResponse(
        {
            # generates a CSRF token and triggers setting the CSRF cookie
            "csrfToken": get_token(request)
        }
    )


# protects our write endpoints with csrf
# dispath() routes incoming requests to the appropriate HTTP method handler
@method_decorator(csrf_protect, name="dispatch")
# CreateAPIView is for POST requests
class ScrapbookCreateView(generics.CreateAPIView):
    serializer_class = ScrapbookSerializer

    # perform_create is a built in DRF hook that can customize what happens when a new record is saved
    def perform_create(self, serializer):
        scrapbook = serializer.save()

        if scrapbook.is_private:
            self.request.session[f"scrapbook_{scrapbook.id}_unlocked"] = True


# RetrieveAPIView retrieves a single record
class ScrapbookLookupView(generics.RetrieveAPIView):
    # the collection of db records that django can query and filter
    queryset = Scrapbook.objects.all()
    serializer_class = ScrapbookLookupSerializer
    # this does: Scrapbook.objects.get(slug='weekend-in-chicago')
    lookup_field = "slug"


@method_decorator(csrf_protect, name="dispatch")
# use APIView bc this is a custom operation not standard db operations like create and lookup
class ScrapbookUnlockView(APIView):
    throttle_classes = (UnlockThrottle,)

    def post(self, request, slug):
        scrapbook = get_object_or_404(Scrapbook, slug=slug)

        serializer = ScrapbookUnlockSerializer(
            data=request.data, context={"scrapbook": scrapbook}
        )
        # is_valid is a native DRF function that will stop execution and return 400 if not valid
        # so the incorrect PIN will never reach session update in the next step
        serializer.is_valid(raise_exception=True)

        # this is what stores the successful unlock in the current browser's session
        request.session[f"scrapbook_{scrapbook.id}_unlocked"] = True

        return Response(
            {
                "slug": scrapbook.slug,
                "is_unlocked": True,
            }
        )
