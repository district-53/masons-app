from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from members.models import Member
from config.validators import check_photo

class Type(models.TextChoices):
    RELIC = "relic"
    DOCUMENT = "document"
    SPECIMEN = "specimen"
    DEVICE = "device"
    UNKNOWN = "unknown"


class Finding(models.Model):
    founder = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="founder_findings")
    photo = models.ImageField(upload_to="findings/", blank=True, null=True, validators=[check_photo])
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    type = models.CharField(max_length=16, choices=Type, default=Type.UNKNOWN)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, validators=[MinValueValidator(-90), MaxValueValidator(90)])
    longitude = models.DecimalField(max_digits=9, decimal_places=6, validators=[MinValueValidator(-180), MaxValueValidator(180)])
    found_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "findings"
