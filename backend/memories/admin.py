from django.contrib import admin

from .models import Memory


@admin.register(Memory)
class MemoryAdmin(admin.ModelAdmin):
    list_display = ("scrapbook", "memory_date", "description", "created_at")
    search_fields = ("scrapbook__slug", "description", "place_id")
    list_filter = ("memory_date",)
    readonly_fields = ("id", "created_at", "updated_at")
    list_select_related = ("scrapbook",)
