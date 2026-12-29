from typing import ClassVar

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies: ClassVar = [
        ("memories", "0004_allow_photo_position_swaps"),
        ("scrapbooks", "0003_dual_pins"),
    ]

    operations: ClassVar = [
        migrations.CreateModel(
            name="PlaceCoordinates",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("place_id", models.TextField()),
                ("lat", models.FloatField()),
                ("lng", models.FloatField()),
                ("cached_at", models.DateTimeField(auto_now=True, db_index=True)),
                (
                    "scrapbook",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        to="scrapbooks.scrapbook",
                    ),
                ),
            ],
            options={
                "constraints": [
                    models.UniqueConstraint(
                        fields=("scrapbook", "place_id"), name="unique_scrapbook_place"
                    )
                ],
            },
        ),
    ]
