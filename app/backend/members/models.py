import uuid

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models import Q


class Rank(models.TextChoices):
    BRONZE = "bronze"
    SILVER = "silver"
    GOLD = "gold"
    ARCHITECT = "architect"


class MemberManager(BaseUserManager):
    def create_user(self, username, email, password, **fields):
        member = self.model(username=username, email=email, **fields)
        member.set_password(password)  # saves the hash, not the password
        member.save()
        return member


class Member(AbstractBaseUser):
    # password and last_login come from AbstractBaseUser
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    username = models.CharField(max_length=32, unique=True)
    email = models.EmailField(unique=True)
    rank = models.CharField(max_length=10, choices=Rank, default=Rank.BRONZE)
    gold_balance = models.PositiveIntegerField(default=20)
    collection_visible = models.BooleanField(default=True)
    photo = models.ForeignKey("media.Photo", on_delete=models.SET_NULL, null=True, related_name="+")
    invited_by = models.ForeignKey("self", on_delete=models.SET_NULL, null=True, related_name="invited_members")
    joined_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email"]
    objects = MemberManager()

    class Meta:
        db_table = "members"
        constraints = [
            models.UniqueConstraint(fields=["rank"], condition=Q(rank="architect"), name="uq_one_architect"),
        ]

    def save(self, *args, **kwargs):
        self.email = self.email.lower()
        super().save(*args, **kwargs)


class Invite(models.Model):
    email = models.EmailField()
    token_hash = models.CharField(max_length=64, unique=True)
    invited_by = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="sent_invites")
    used_by = models.OneToOneField(Member, on_delete=models.CASCADE, null=True, related_name="used_invite")
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = "invites"
        constraints = [
            models.UniqueConstraint(fields=["email"], condition=Q(used_by=None), name="uq_one_open_invite"),
        ]

    def save(self, *args, **kwargs):
        self.email = self.email.lower()
        super().save(*args, **kwargs)


class Position(models.TextChoices):
    INQUISITOR = "inquisitor"
    EXPLORER = "explorer"


class PositionTerm(models.Model):
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="position_terms")
    position = models.CharField(max_length=10, choices=Position)
    starts_at = models.DateTimeField(auto_now_add=True)
    ends_at = models.DateTimeField(null=True)

    class Meta:
        db_table = "position_terms"
        constraints = [
            models.UniqueConstraint(
                fields=["position"], condition=Q(position="inquisitor", ends_at=None), name="uq_one_inquisitor"
            ),
            models.UniqueConstraint(
                fields=["member", "position"], condition=Q(ends_at=None), name="uq_one_open_term"
            ),
        ]


class Architect(models.Model):
    member = models.ForeignKey(Member, on_delete=models.SET_NULL, null=True, related_name="architect_terms")
    name = models.CharField(max_length=32)
    photo = models.ForeignKey("media.Photo", on_delete=models.SET_NULL, null=True, related_name="+")
    started_at = models.DateField()
    ended_at = models.DateField(null=True)

    class Meta:
        db_table = "architects"
