from django.conf import settings

from gate.services import current_password
from notifications.email import send_email

def invite_link(invite):
    return f"{settings.FRONTEND_URL}/authorization/code?invite={invite.token}"


def send_invite_email(invite):
    send_email(invite.email, "invite",
        {
            "link": invite_link(invite),
            "password": current_password().value,
            "invited_by": invite.invited_by.username,
            "expires_at": invite.expires_at,
            "time_zone": settings.DAILY_PASSWORD_TIME_ZONE,
        },
    )
