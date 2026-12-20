from rest_framework import serializers
from .models import Comment, Expedition
from members.models import Member


class CommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(
        source="author.username", read_only=True
    )

    class Meta:
        model = Comment
        fields = ["id", "author", "author_username", "text", "created_at"]
        read_only_fields = ["id", "author", "author_username", "created_at"]


class ExpeditionSerializer(serializers.ModelSerializer):
    leader_username = serializers.CharField(
        source="leader.username", read_only=True
    )
    participants_count = serializers.IntegerField(
        source="participants.count", read_only=True
    )
    joined = serializers.SerializerMethodField()
    comments = CommentSerializer(many=True, read_only=True)

    class Meta:
        model = Expedition
        fields = [
            "id",
            "leader",
            "leader_username",
            "title",
            "description",
            "kind",
            "status",
            "latitude",
            "longitude",
            "starts_at",
            "ends_at",
            "max_members",
            "participants_count",
            "joined",
            "comments",
            "created_at",
        ]
        read_only_fields = ["id", "leader", "leader_username", "created_at"]

    def get_joined(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.participants.filter(member=request.user).exists()
