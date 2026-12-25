from django import forms
from django.contrib import admin

from .models import Scrapbook


class ScrapbookAdminForm(forms.ModelForm):
    editor_pin = forms.RegexField(
        regex=r"\A[0-9]{4}\Z",
        strip=False,
        widget=forms.PasswordInput,
        help_text="Enter four digits. Changing this PIN revokes previous editor sessions.",
    )

    class Meta:
        model = Scrapbook
        fields = ("slug", "editor_pin")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["editor_pin"].required = not self.instance.editor_pin_hash

    def clean_editor_pin(self):
        pin = self.cleaned_data["editor_pin"]
        if pin and self.instance.check_viewer_pin(pin):
            raise forms.ValidationError("Choose a PIN different from the viewer PIN.")
        return pin

    def save(self, commit=True):
        if pin := self.cleaned_data.get("editor_pin"):
            self.instance.set_editor_pin(pin)
        return super().save(commit=commit)


@admin.register(Scrapbook)
class ScrapbookAdmin(admin.ModelAdmin):
    # determines which columns appear in the dashboard
    list_display = ("id", "slug", "created_at", "private")
    # enables searching
    search_fields = ("slug",)
    # displays the newest one first
    ordering = ("-created_at",)
    # prevents manually entering raw PINs into the hash field
    form = ScrapbookAdminForm
    exclude = ("editor_pin_hash", "viewer_pin_hash")
    # lets me see these fields in the admin
    readonly_fields = ("id", "created_at", "private")

    @admin.display(boolean=True, description="Private")
    def private(self, obj):
        return obj.is_private
