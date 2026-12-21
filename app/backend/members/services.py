from django.db import transaction
from rest_framework.exceptions import ValidationError

from gate.services import next_password_change

from .emails import send_invite_email
from .models import Invite, Member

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


@transaction.atomic
def register_member(invite_id, username, password):
    invite = Invite.objects.open().select_for_update().filter(pk=invite_id).first()
    if invite is None:
        raise ValidationError("This invite is no longer valid.")

    member = Member.objects.create_user(username=username, email=invite.email, password=password)
    invite.used_by = member
    invite.save(update_fields=["used_by"])
    return member
