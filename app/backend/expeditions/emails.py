import logging

from django.conf import settings

from members.models import Member
from notifications.email import EmailNotSent, send_email

logger = logging.getLogger(__name__)


def send_or_log(member, template, details):
    try:
        send_email(member.email, template, {**details, "name": member.username})
    except EmailNotSent:
        logger.warning("Email %s was not sent to member %s", template, member.pk)


def expedition_details(expedition):
    return {
        "title": expedition.title,
        "kind": expedition.get_kind_display(),
        "description": expedition.description,
        "leader": expedition.leader.username,
        "starts_at": expedition.starts_at,
        "ends_at": expedition.ends_at,
        "time_zone": settings.DAILY_PASSWORD_TIME_ZONE,
        "link": f"{settings.FRONTEND_URL}/expedition/{expedition.id}",
        "map_link": f"{settings.FRONTEND_URL}/map",
    }


def send_expedition_new_email(expedition):
    details = expedition_details(expedition)
    members = Member.objects.filter(gets_news=True).exclude(pk=expedition.leader_id)
    for member in members:
        send_or_log(member, "expedition_new", details)


def send_expedition_cancelled_email(expedition):
    details = expedition_details(expedition)
    for participant in expedition.participants.exclude(member_id=expedition.leader_id).select_related("member"):
        send_or_log(participant.member, "expedition_cancelled", details)
