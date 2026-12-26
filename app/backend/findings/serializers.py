from rest_framework import serializers
from .models import Finding


class FindingSerializer(serializers.ModelSerializer):
    founder_username = serializers.CharField(source="founder.username", read_only=True)

    class Meta:
        model = Finding
        fields = [
            "id",
            "founder",
            "founder_username",
            "photo",
            "title",
            "description",
            "type",
            "latitude",
            "longitude",
            "found_at",
            "created_at",
        ]
        read_only_fields = ["id", "founder", "created_at"]


