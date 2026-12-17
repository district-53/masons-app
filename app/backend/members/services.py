from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from .emails import send_invite_email
from .models import Invite


def next_password_change():
    tz = ZoneInfo(settings.DAILY_PASSWORD_TIME_ZONE)
    now = timezone.now().astimezone(tz)
    change = datetime.combine(now.date(), time(hour=settings.DAILY_PASSWORD_CHANGE_HOUR), tzinfo=tz)
    if change <= now:
        change += timedelta(days=1)
    return change


@transaction.atomic
def create_invite(email, invited_by):
    email = email.lower()
    Invite.objects.filter(email=email, used_by=None).delete()

    invite = Invite.objects.create(
        email=email,
        invited_by=invited_by,
        expires_at=next_password_change(),
    )

    send_invite_email(invite)
    return invite
