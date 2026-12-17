from datetime import timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone
from members.models import Member
from expeditions.models import Expedition, Kind, Status
from cards.models import Card, CollectionItem, Rarity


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

        card1, _ = Card.objects.get_or_create(
            name="Carpathian Yeti",
            defaults={
                "description": "Legendary mountain creature",
                "rarity": Rarity.LEGENDARY,
                "picture": "https://static.wikia.nocookie.net/villains/images/0/09/Yeti.jpeg/revision/latest",
            },
        )

        card2, _ = Card.objects.get_or_create(
            name="Waterfall Ghost",
            defaults={
                "description": "Rare valley spirit",
                "rarity": Rarity.RARE,
                "picture": "https://upload.wikimedia.org/wikipedia/en/0/0d/Brown_lady.jpg",
            },
        )

        card3, _ = Card.objects.get_or_create(
            name="Kitsune",
            defaults={
                "description": "Japanese fox yokai",
                "rarity": Rarity.RARE,
                "picture": "https://upload.wikimedia.org/wikipedia/commons/2/27/Yoshitoshi_-_100_Aspects_of_the_Moon_-_91.jpg",
            },
        )

        CollectionItem.objects.get_or_create(
            expedition=e1,
            member=m1,
            defaults={"card": card1},
        )

        CollectionItem.objects.get_or_create(
            expedition=e2,
            member=m2,
            defaults={"card": card2},
        )

        CollectionItem.objects.get_or_create(
            expedition=e3,
            member=m3,
            defaults={"card": card3},
        )
        