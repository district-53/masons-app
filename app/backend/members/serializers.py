from rest_framework import serializers
from .models import Invite, Member


class InviteCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        value = value.lower()
        if Member.objects.filter(email=value).exists():
            raise serializers.ValidationError("This person is already a member.")
        return value


class InviteSerializer(serializers.ModelSerializer):

    class Meta:
        model = Invite
        fields = ["email", "expires_at"]
