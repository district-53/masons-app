import json
import logging
import urllib.error
import urllib.request

from django.conf import settings
from django.template.loader import render_to_string

logger = logging.getLogger(__name__)

class EmailNotSent(Exception):
    pass

def render_email(template, context):
    folder = f"emails/{template}"
    subject = render_to_string(f"{folder}/subject.txt", context)
    html = render_to_string(f"{folder}/body.html", context)
    text = render_to_string(f"{folder}/body.txt", context)
    final_subject = " ".join(subject.split())
    return final_subject, html, text


def deliver(to, subject, html, text):
    if not settings.MAILER_URL:
        logger.warning("Email to %s: %s\n%s", to, subject, text)
        return

    request = urllib.request.Request(
        f"{settings.MAILER_URL}/send",
        data=json.dumps({"to": to, "subject": subject, "html": html, "text": text}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=10):
            pass
    except (urllib.error.URLError, TimeoutError) as error:
        raise EmailNotSent(f"The mailer did not send the email to {to}") from error



def send_email(to, template, context):
    subject, html, text = render_email(template, context)
    deliver(to, subject, html, text)
