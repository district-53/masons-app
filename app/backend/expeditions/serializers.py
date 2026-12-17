from rest_framework import serializers
from .models import Expedition


class ExpeditionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expedition
        fields = [
            "id",
            "title",
            "description",
            "kind",
            "status",
            "latitude",
            "longitude",
            "starts_at",
            "ends_at",
            "max_members",
        ]
