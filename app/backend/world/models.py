from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from members.models import Member


class World(models.TextChoices):
    EARTH = "earth"
    MARS = "mars"


class Place(models.Model):
    """Shared fields for map entries and expeditions. It has no table of its own."""

    world = models.CharField(max_length=8, choices=World, default=World.EARTH)
    latitude = models.DecimalField(
        max_digits=9, decimal_places=6, validators=[MinValueValidator(-90), MaxValueValidator(90)]
    )
    longitude = models.DecimalField(
        max_digits=9, decimal_places=6, validators=[MinValueValidator(-180), MaxValueValidator(180)]
    )

    class Meta:
        abstract = True


class EntryKind(models.TextChoices):
    CREATURE = "creature"
    PHENOMENON = "phenomenon"
    ARTIFACT = "artifact"
    PLACE = "place"
    OTHER = "other"


class MapEntry(Place):
    author = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="map_entries")
    expedition = models.ForeignKey(
        "expeditions.Expedition", on_delete=models.SET_NULL, null=True, related_name="map_entries"
    )
    item_id = models.UUIDField(null=True)  # id from the vault
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    kind = models.CharField(max_length=16, choices=EntryKind)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "map_entries"


class EntryPhoto(models.Model):
    entry = models.ForeignKey(MapEntry, on_delete=models.CASCADE, related_name="photos")
    photo = models.OneToOneField("media.Photo", on_delete=models.CASCADE, related_name="map_entry")
    position = models.PositiveSmallIntegerField(default=1)

    class Meta:
        db_table = "entry_photos"
        constraints = [
            models.UniqueConstraint(fields=["entry", "position"], name="uq_entry_photo_position"),
        ]


class EntryReview(models.Model):
    entry = models.ForeignKey(MapEntry, on_delete=models.CASCADE, related_name="reviews")
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="entry_reviews")
    is_approved = models.BooleanField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "entry_reviews"
        constraints = [
            models.UniqueConstraint(fields=["entry", "member"], name="uq_one_review_per_brother"),
        ]
