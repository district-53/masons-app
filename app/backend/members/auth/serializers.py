from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from members.models import Invite, Member
from members.services import register_member

User = get_user_model()

class MemberSerializer(serializers.ModelSerializer):

    class Meta:
        model = Member
        fields = ["id", "username", "email"]

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = Member
        fields = ["id", "username", "password"]

    def validate(self, attrs):
        invite = Invite.objects.open().filter(pk=self.context["invite_id"]).first()
        if invite is None:
            raise serializers.ValidationError("This invite is no longer valid.")

        candidate = User(username=attrs.get("username"), email=invite.email)
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)}) from exc
        return attrs

    def create(self, validated_data):
        return register_member(self.context["invite_id"], **validated_data)

class LoginSerializer(serializers.Serializer):
    """
    Login field = User.USERNAME_FIELD:
    "username" for the standard Django User, "email" if your user model logs in by email.
    """

    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def get_fields(self):
        fields = super().get_fields()
        fields[User.USERNAME_FIELD] = serializers.CharField()
        return fields

    def validate(self, attrs):
        login_value = attrs[User.USERNAME_FIELD].strip()
        if User.USERNAME_FIELD == "email":
            login_value = login_value.lower()

        user = authenticate(
            request=self.context.get("request"),
            username=login_value,
            password=attrs["password"],
        )

        if user is None:
            raise serializers.ValidationError("Invalid credentials.")
        attrs["user"] = user
        return attrs
