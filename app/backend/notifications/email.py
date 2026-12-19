import logging

from django.template.loader import render_to_string

logger = logging.getLogger(__name__)


def render_email(template, context):
    folder = f"emails/{template}"
    subject = render_to_string(f"{folder}/subject.txt", context)
    html = render_to_string(f"{folder}/body.html", context)
    text = render_to_string(f"{folder}/body.txt", context)
    final_subject = " ".join(subject.split())
    return final_subject, html, text


def deliver(to, subject, html, text):
    logger.warning("Email to %s: %s\n%s", to, subject, text)


def send_email(to, template, context):
    subject, html, text = render_email(template, context)
    deliver(to, subject, html, text)
