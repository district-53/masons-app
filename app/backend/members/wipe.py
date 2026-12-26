import logging

from django.core.management import call_command
from django.core.files.storage import default_storage

logger = logging.getLogger(__name__)

def wipe_database():
    call_command("flush", interactive=False)


def wipe_photos():
    folders = [""]
    while folders:
        folder = folders.pop()
        subfolders, files = default_storage.listdir(folder)
        for name in files:
            path = "/".join([folder, name]).lstrip("/")
            default_storage.delete(path)
        for name in subfolders:
            path = "/".join([folder, name]).lstrip("/")
            folders.append(path)


def wipe_everything():
    wipe_database()
    try:
        wipe_photos()
    except Exception:
        logger.exception("ERROR: photos were not wiped, run wipe_photos() again")
