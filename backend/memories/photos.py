from io import BytesIO

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps

MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 50_000_000
DISPLAY_SIZE = 2000
THUMBNAIL_SIZE = 400


def _webp(image, name):
    output = BytesIO()
    image.save(output, format="WEBP", quality=85)
    return ContentFile(output.getvalue(), name=name)


def optimize_photo(upload):
    """Return two metadata-free WebPs. The original never enters photo storage."""
    if upload.size > MAX_BYTES:
        raise ValidationError("Each photo must be 10 MiB or smaller.")

    upload.seek(0)
    try:
        with Image.open(upload, formats=("JPEG", "PNG", "WEBP")) as image:
            if image.width * image.height > MAX_PIXELS:
                raise ValidationError("Choose a photo with at most 50 megapixels.")
            # JPEG/MPO files can expose multiple embedded pictures without
            # being an animated image in the upload flow. Pillow's animation
            # flag is meaningful for PNG and WebP here, so keep accepting JPEG.
            if image.format in {"PNG", "WEBP"} and getattr(image, "is_animated", False):
                raise ValidationError("Choose a still photo instead of an animation.")

            # Both limits are square, so we can downsample before rotating.
            image.thumbnail((DISPLAY_SIZE, DISPLAY_SIZE), Image.Resampling.LANCZOS)
            oriented = ImageOps.exif_transpose(image)
            mode = "RGBA" if oriented.has_transparency_data else "RGB"
            with oriented.convert(mode) as optimized:
                optimized.info.clear()
                display = _webp(optimized, "display.webp")
                optimized.thumbnail(
                    (THUMBNAIL_SIZE, THUMBNAIL_SIZE), Image.Resampling.LANCZOS
                )
                return display, _webp(optimized, "thumbnail.webp")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
        raise ValidationError("Choose a valid JPEG, PNG or WebP photo.") from exc
