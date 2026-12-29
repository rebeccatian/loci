import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import django
from django.conf import settings
from django.core.management import call_command

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
os.environ["DJANGO_ENV"] = "development"
for key in ("DB_NAME", "DB_USER", "DB_PASSWORD", "DB_HOST", "DB_PORT"):
    os.environ[key] = ""

if settings.PRODUCTION:
    raise RuntimeError("E2E requires local development settings")

with TemporaryDirectory(prefix="loci-e2e-") as root:
    settings.DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": Path(root) / "test.sqlite3",
        }
    }
    settings.MEDIA_ROOT = Path(root) / "photos"
    settings.CSRF_TRUSTED_ORIGINS = ["http://127.0.0.1:3011"]
    django.setup()
    call_command("migrate", verbosity=0)
    call_command("runserver", "127.0.0.1:8011", use_reloader=False)
