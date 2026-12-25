from typing import ClassVar

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies: ClassVar = [("scrapbooks", "0002_alter_scrapbook_slug")]

    operations: ClassVar = [
        migrations.RenameField(
            model_name="scrapbook",
            old_name="passcode_hash",
            new_name="viewer_pin_hash",
        ),
        # Existing scrapbooks remain read-only until an admin assigns an editor PIN.
        migrations.AddField(
            model_name="scrapbook",
            name="editor_pin_hash",
            field=models.CharField(max_length=128, default=""),
            preserve_default=False,
        ),
    ]
