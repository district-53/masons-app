from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from config.validators import check_photo


class PhotoValidatorTests(TestCase):
    def test_valid_photo(self):
        file = SimpleUploadedFile("photo.jpg", b"123", content_type="image/jpeg")
        check_photo(file)

    def test_file_too_large(self):
        file = SimpleUploadedFile(
            "big.jpg",
            b"1" * (5 * 1024 * 1024 + 1),
            content_type="image/jpeg",
        )
        with self.assertRaises(ValidationError):
            check_photo(file)

    def test_wrong_file_type(self):
        file = SimpleUploadedFile("notes.txt", b"hello", content_type="text/plain")
        with self.assertRaises(ValidationError):
            check_photo(file)
