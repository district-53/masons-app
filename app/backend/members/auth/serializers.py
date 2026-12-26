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

class EditSerializer(serializers.ModelSerializer):
    oldPassword = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )
    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )

    class Meta:
        model = Member
        fields = [
            "username", "email", "first_name", "last_name",
            "oldPassword", "password", "gets_news", "collection_visible",
        ]
        extra_kwargs = {"email": {"required": True, "allow_blank": False}}

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exclude(id=self.instance.id).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate(self, attrs):
        old_password = attrs.get("oldPassword", "")
        new_password = attrs.get("password", "")

        if old_password and not new_password:
            raise serializers.ValidationError({
                "password": "Enter a new password."
            })

        if new_password:
            if not old_password:
                raise serializers.ValidationError({
                    "oldPassword": "Enter your current password."
                })
            if not self.instance.check_password(old_password):
                raise serializers.ValidationError({
                    "oldPassword": "Current password is incorrect."
                })

            candidate = User(
                username=attrs.get("username", self.instance.username),
                email=attrs.get("email", self.instance.email),
                first_name=attrs.get("first_name", self.instance.first_name),
                last_name=attrs.get("last_name", self.instance.last_name),
            )
            try:
                validate_password(new_password, user=candidate)
            except DjangoValidationError as exc:
                raise serializers.ValidationError({
                    "password": list(exc.messages)
                }) from exc

        return attrs

    def update(self, instance, validated_data):
        validated_data.pop("oldPassword", None)
        new_password = validated_data.pop("password", "")

        instance = super().update(instance, validated_data)
        if new_password:
            instance.set_password(new_password)
            instance.save(update_fields=["password"])

        return instance

class DeleteAccountSerializer(serializers.Serializer):
    password = serializers.CharField(
        write_only=True, trim_whitespace=False, style={"input_type": "password"}
    )

    def validate_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Password is incorrect.")
        return value
