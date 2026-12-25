from django.contrib import admin

from .models import Scrapbook


# @ is a python decorator
@admin.register(Scrapbook)
class ScrapbookAdmin(admin.ModelAdmin):
    # determines which columns appear in the dashboard
    list_display = ("id", "slug", "created_at", "private")
    # enables searching
    search_fields = ("slug",)
    # displays the newest one first
    ordering = ("-created_at",)
    # prevents manually entering raw PINs into the hash field
    exclude = ("passcode_hash",)
    # lets me see these fields in the admin
    readonly_fields = ("id", "created_at", "private")

    @admin.display(boolean=True, description="Private")
    def private(self, obj):
        return obj.is_private
