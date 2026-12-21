import secrets
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.utils import timezone

from .models import DailyPassword


SESSION_KEY = "gate_pass_until"
INVITE_KEY = "gate_invite"
PASSWORD_BYTES = 3

def next_password_change():
    tz = ZoneInfo(settings.DAILY_PASSWORD_TIME_ZONE)
    now = timezone.now().astimezone(tz)
    change = datetime.combine(now.date(), time(hour=settings.DAILY_PASSWORD_CHANGE_HOUR), tzinfo=tz)
    if change <= now:
        change += timedelta(days=1)
    return change


def new_password_value():
    return secrets.token_hex(PASSWORD_BYTES).upper()


def current_password():
    password, _ = DailyPassword.objects.get_or_create(
        valid_until=next_password_change(),
        defaults={"value": new_password_value()},
    )
    return password


def check_password(raw):
    entered = raw.strip().upper()
    return secrets.compare_digest(entered, current_password().value)


def give_pass(session, invite):
    session[SESSION_KEY] = current_password().valid_until.isoformat()
    session[INVITE_KEY] = invite.pk


def has_pass(session):
    until = session.get(SESSION_KEY)
    return until is not None and datetime.fromisoformat(until) > timezone.now()

def pass_invite_id(session):
    return session.get(INVITE_KEY)
