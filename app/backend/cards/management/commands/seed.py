import urllib.request
from datetime import timedelta
from decimal import Decimal

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone

from cards.card_list import CARDS
from cards.models import Card, CollectionItem
from cards.stories import STORIES
from expeditions.models import Expedition, Kind, Status
from members.models import Member
from members.services import create_invite
from notifications.email import EmailNotSent


class Command(BaseCommand):
    def handle(self, *args, **options):
        now = timezone.now()

        m1, c1 = Member.objects.get_or_create(
            email="owl@mason.org",
            defaults={
                "username": "ObsidianOwl_01",
                "first_name": "Oleh",
                "last_name": "Owl",
                "gets_news": True,
                "collection_visible": True,
                "is_active": True,
                "is_staff": False,
                "is_superuser": False,
            },
        )
        if c1:
            m1.set_password("Pass1234")
            m1.save()

        m2, c2 = Member.objects.get_or_create(
            email="pinguin@mason.org",
            defaults={
                "username": "SilverPinguin_13",
                "first_name": "Marta",
                "last_name": "Pinguin",
                "gets_news": False,
                "collection_visible": True,
                "is_active": True,
                "is_staff": False,
                "is_superuser": False,
            },
        )
        if c2:
            m2.set_password("Pass1234")
            m2.save()

        m3, c3 = Member.objects.get_or_create(
            email="crow@mason.org",
            defaults={
                "username": "IronCrow_07",
                "first_name": "Taras",
                "last_name": "Crow",
                "gets_news": True,
                "collection_visible": True,
                "is_active": True,
                "is_staff": False,
                "is_superuser": False,
            },
        )
        if c3:
            m3.set_password("Pass1234")
            m3.save()

        e1, _ = Expedition.objects.get_or_create(
            title="Yeti in Carpathians",
            defaults={
                "leader": m1,
                "description": "Seen near Hoverla",
                "kind": Kind.CREATURE,
                "status": Status.FINISHED,
                "latitude": Decimal("48.1602"),
                "longitude": Decimal("24.5000"),
                "starts_at": now - timedelta(days=5),
                "ends_at": now - timedelta(days=4),
                "max_members": 5,
            },
        )

        e2, _ = Expedition.objects.get_or_create(
            title="Lauterbrunnen Ghost",
            defaults={
                "leader": m2,
                "description": "Ghostly figure near the waterfall",
                "kind": Kind.CREATURE,
                "status": Status.OPEN,
                "latitude": Decimal("46.5997"),
                "longitude": Decimal("7.9086"),
                "starts_at": now + timedelta(days=1),
                "ends_at": now + timedelta(days=2),
                "max_members": 4,
            },
        )

        e3, _ = Expedition.objects.get_or_create(
            title="Kyoto Yokai",
            defaults={
                "leader": m3,
                "description": "Spirit spotted in an old forest",
                "kind": Kind.CREATURE,
                "status": Status.OPEN,
                "latitude": Decimal("35.0117"),
                "longitude": Decimal("135.7683"),
                "starts_at": now + timedelta(days=3),
                "ends_at": now + timedelta(days=4),
                "max_members": 6,
            },
        )

        e4, _ = Expedition.objects.get_or_create(
            title="Blood Moon Phenomenon",
            defaults={
                "leader": m1,
                "description": "Unexplained light anomaly recorded at midnight",
                "kind": Kind.PHENOMENON,
                "status": Status.OPEN,
                "latitude": Decimal("51.1789"),
                "longitude": Decimal("-1.8262"),
                "starts_at": now + timedelta(days=2),
                "ends_at": now + timedelta(days=3),
                "max_members": 6,
            },
        )

        e5, _ = Expedition.objects.get_or_create(
            title="Ancient Amulet of Egypt",
            defaults={
                "leader": m2,
                "description": "Found buried near an old oasis temple",
                "kind": Kind.ARTIFACT,
                "status": Status.OPEN,
                "latitude": Decimal("25.6872"),
                "longitude": Decimal("32.6396"),
                "starts_at": now,
                "ends_at": now + timedelta(days=5),
                "max_members": 5,
            },
        )

        e6, _ = Expedition.objects.get_or_create(
            title="Lost Crypt of Prague",
            defaults={
                "leader": m3,
                "description": "Hidden underground passage beneath the old square",
                "kind": Kind.PLACE,
                "status": Status.OPEN,
                "latitude": Decimal("50.0755"),
                "longitude": Decimal("14.4378"),
                "starts_at": now,
                "ends_at": now + timedelta(days=3),
                "max_members": 4,
            },
        )

        e7, _ = Expedition.objects.get_or_create(
            title="Unidentified Signal",
            defaults={
                "leader": m1,
                "description": "Strange radio burst captured in the desert",
                "kind": Kind.OTHER,
                "status": Status.OPEN,
                "latitude": Decimal("37.2431"),
                "longitude": Decimal("-115.7930"),
                "starts_at": now + timedelta(days=1),
                "ends_at": now + timedelta(days=2),
                "max_members": 3,
            },
        )

        def save_picture(card, url, filename):
            if card.picture:
                return
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=15) as resp:
                card.picture.save(filename, ContentFile(resp.read()), save=True)

        SAMPLE_PICTURES = {
            "Carpathian Yeti": (
                "https://upload.wikimedia.org/wikipedia/commons/3/3f/Abominable_Snowman.JPG",
                "yeti.jpg",
            ),
            "Waterfall Ghost": (
                "https://upload.wikimedia.org/wikipedia/en/0/0d/Brown_lady.jpg",
                "ghost.jpg",
            ),
            "Kitsune": (
                "https://upload.wikimedia.org/wikipedia/commons/2/27/Yoshitoshi_-_100_Aspects_of_the_Moon_-_91.jpg",
                "kitsune.jpg",
            ),
        }

        for name, type, rarity, attack, health, _picture, description in CARDS:
            card, _ = Card.objects.update_or_create(
                name=name,
                defaults={
                    "type": type,
                    "rarity": rarity,
                    "attack": attack,
                    "health": health,
                    "description": description,
                    "story": STORIES[name],
                },
            )
            if name in SAMPLE_PICTURES:
                save_picture(card, *SAMPLE_PICTURES[name])

        card1 = Card.objects.get(name="Carpathian Yeti")
        card2 = Card.objects.get(name="Waterfall Ghost")
        card3 = Card.objects.get(name="Kitsune")

        CollectionItem.objects.get_or_create(
            expedition=e1,
            member=m1,
            defaults={"card": card1},
        )

        for exp in (e2, e4, e5, e6):
            CollectionItem.objects.get_or_create(
                expedition=exp,
                member=m2,
                defaults={"card": card2},
            )

        for exp in (e3, e7):
            CollectionItem.objects.get_or_create(
                expedition=exp,
                member=m3,
                defaults={"card": card3},
            )
        if not Member.objects.filter(email="test@example.com").exists():
            try:
                create_invite("test@example.com", m1)
            except EmailNotSent:
                self.stderr.write("The mailer did not answer: run 'python manage.py seed' again.")
