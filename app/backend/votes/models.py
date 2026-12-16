from django.db import models
from django.db.models import Q

from members.models import Member, Rank


class PollKind(models.TextChoices):
    PROMOTION = "promotion"
    EXPLORER = "explorer"
    EXCOMMUNICATION = "excommunication"


class PollStatus(models.TextChoices):
    OPEN = "open"
    PASSED = "passed"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class Poll(models.Model):
    kind = models.CharField(max_length=16, choices=PollKind)
    subject = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="polls_about")
    opened_by = models.ForeignKey(Member, on_delete=models.SET_NULL, null=True, related_name="polls_opened")
    target_rank = models.CharField(max_length=10, choices=Rank, null=True)  # only for promotions
    threshold_percent = models.PositiveSmallIntegerField()  # copied from settings
    status = models.CharField(max_length=10, choices=PollStatus, default=PollStatus.OPEN)
    opened_at = models.DateTimeField(auto_now_add=True)
    closes_at = models.DateTimeField()
    closed_at = models.DateTimeField(null=True)

    class Meta:
        db_table = "polls"
        constraints = [
            models.UniqueConstraint(fields=["kind", "subject"], condition=Q(status="open"), name="uq_one_open_poll"),
        ]


class Vote(models.Model):
    poll = models.ForeignKey(Poll, on_delete=models.CASCADE, related_name="votes")
    voter = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="votes")
    choice = models.BooleanField(null=True)  # empty until he votes
    voted_at = models.DateTimeField(null=True)

    class Meta:
        db_table = "votes"
        constraints = [
            models.UniqueConstraint(fields=["poll", "voter"], name="uq_one_vote_per_brother"),
        ]
