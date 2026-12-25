from django.core.exceptions import ValidationError


def check_photo(file):
    if file.size > 5 * 1024 * 1024:
        raise ValidationError("Max file size is 5 MB.")
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise ValidationError("Only JPEG, PNG, and WebP allowed.")
