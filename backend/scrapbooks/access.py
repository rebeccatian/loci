from django.shortcuts import get_object_or_404
from django.utils.crypto import salted_hmac
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import SAFE_METHODS

from .models import Scrapbook


def _grant_key(scrapbook, role):
    return f"scrapbook_{scrapbook.pk}_{role}"


def _grant_value(scrapbook, role):
    # Replacing a PIN invalidates grants tied to its previous hash.
    pin_hash = (
        scrapbook.editor_pin_hash if role == "editor" else scrapbook.viewer_pin_hash
    )
    return salted_hmac(
        _grant_key(scrapbook, role), pin_hash, algorithm="sha256"
    ).hexdigest()


def grant_access(request, scrapbook, role):
    request.session[_grant_key(scrapbook, role)] = _grant_value(scrapbook, role)


def revoke_access(request, scrapbook):
    for role in ("editor", "viewer"):
        request.session.pop(_grant_key(scrapbook, role), None)


def _has_grant(request, scrapbook, role):
    return request.session.get(_grant_key(scrapbook, role)) == _grant_value(
        scrapbook, role
    )


def can_edit(request, scrapbook):
    return bool(scrapbook.editor_pin_hash) and _has_grant(request, scrapbook, "editor")


def can_view(request, scrapbook):
    return (
        not scrapbook.is_private
        or can_edit(request, scrapbook)
        or _has_grant(request, scrapbook, "viewer")
    )


def get_accessible_scrapbook(request, slug):
    scrapbook = get_object_or_404(Scrapbook, slug=slug)
    if request.method in SAFE_METHODS:
        if not can_view(request, scrapbook):
            raise PermissionDenied("This scrapbook is locked.")
    elif not can_edit(request, scrapbook):
        raise PermissionDenied("Editor access is required.")
    return scrapbook
