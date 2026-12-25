from django import forms
from django.contrib import admin

from .models import Memory, Photo


@admin.register(Memory)
class MemoryAdmin(admin.ModelAdmin):
    list_display = ("scrapbook", "memory_date", "description", "created_at")
    search_fields = ("scrapbook__slug", "description", "place_id")
    list_filter = ("memory_date",)
    readonly_fields = ("id", "created_at", "updated_at")
    list_select_related = ("scrapbook",)


class PhotoUploadForm(forms.ModelForm):
    upload = forms.FileField(
        help_text="JPEG, PNG or WebP up to 10 MiB. Only optimized copies are saved."
    )

    class Meta:
        model = Photo
        fields = ("memory", "position", "upload")

    def clean_upload(self):
        upload = self.cleaned_data["upload"]
        self.instance.set_upload(upload)
        return upload


@admin.register(Photo)
class PhotoAdmin(admin.ModelAdmin):
    form = PhotoUploadForm
    list_display = ("original_filename", "memory", "position", "created_at")
    list_select_related = ("memory__scrapbook",)
    search_fields = ("memory__scrapbook__slug", "original_filename")
    ordering = ("memory", "position")

    def get_fields(self, request, obj=None):
        if obj is None:
            return ("memory", "position", "upload")
        return ("memory", "position", "original_filename", "created_at", "id")

    def get_readonly_fields(self, request, obj=None):
        return self.get_fields(request, obj) if obj else ()

    def has_change_permission(self, request, obj=None):
        return False
