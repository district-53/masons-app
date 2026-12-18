from django.db import transaction

from gate.services import next_password_change

from .emails import send_invite_email
from .models import Invite

def count_failed_attempt(invite):
    Invite.objects.filter(pk=invite.pk).update(failed_attempts=invite.failed_attempts + 1)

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
