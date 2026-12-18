from django.contrib.auth import authenticate, login, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from members.models import Member

User = get_user_model()

class MemberSerializer(serializers.ModelSerializer):

    class Meta:
        model = Member
        fields = ["id", "username", "email"]

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = Member
        fields = ["id", "username", "email", "password"]
        extra_kwargs = {"email": {"required": True, "allow_blank": False}}

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate(self, attrs):
        candidate = User(username=attrs.get("username"), email=attrs.get("email"))
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)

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