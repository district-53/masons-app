#For now every email is only written to the log.
#In the future we will send them through the mailer service.

import logging
from django.conf import settings
logger = logging.getLogger(__name__)


def send(to, template, data):
    logger.warning("Email to %s, template %s: %s", to, template, data)


def invite_link(invite):
    return f"{settings.FRONTEND_URL}/invite/{invite.token}"


def send_invite_email(invite):
    send(invite.email, "invite",
        {
            "link": invite_link(invite),
            "invited_by": invite.invited_by.username,
            "expires_at": invite.expires_at.isoformat(),
        },
    )
