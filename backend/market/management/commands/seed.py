"""
python manage.py seed          -> inserts 10 sample listings (+3 messages) if the table is empty
python manage.py seed --reset  -> deletes listings/messages first, then inserts them again
"""
import uuid
from decimal import Decimal

from django.core.management.base import BaseCommand

from market.models import Listing, Message

# Fixed fake ids for the demo sellers/buyer. No real account owns these rows,
# so when you log in you CANNOT edit them. That is exactly what you need for the
# "break it on purpose" challenge.
AMANI = uuid.UUID("00000000-0000-4000-8000-000000000001")
GRACE = uuid.UUID("00000000-0000-4000-8000-000000000002")
JEAN = uuid.UUID("00000000-0000-4000-8000-000000000003")
BUYER = uuid.UUID("00000000-0000-4000-8000-0000000000b1")

SAMPLES = [
    ("City commuter bicycle", "Sports", 85000, AMANI, "Amani K.", "/images/bicycle.svg",
     "Steel frame, 6 gears, new tyres last month. Great for Kigali hills.", False),
    ("Three-seater sofa", "Furniture", 150000, GRACE, "Grace U.", "/images/sofa.svg",
     "Grey fabric, very comfortable. Small mark on one arm, hidden with a cushion.", False),
    ("Smartphone, 64 GB", "Electronics", 120000, JEAN, "Jean P.", "/images/phone.svg",
     "Works perfectly, screen protector on since day one. Charger included.", False),
    ("Secondary school textbooks (set of 6)", "Books", 25000, GRACE, "Grace U.", "/images/books.svg",
     "S4 science and maths books. Clean pages, no torn covers.", False),
    ("Adjustable desk lamp", "Home", 12000, AMANI, "Amani K.", "/images/lamp.svg",
     "Bends to any angle. Warm bulb included.", False),
    ("Running sneakers, size 42", "Clothing", 30000, JEAN, "Jean P.", "/images/sneakers.svg",
     "Worn a handful of times. Very light and comfortable.", False),
    ("Acoustic guitar", "Music", 70000, AMANI, "Amani K.", "/images/guitar.svg",
     "Six steel strings, good tone. Comes with a soft bag.", False),
    ("School backpack", "Clothing", 15000, GRACE, "Grace U.", "/images/backpack.svg",
     "Strong zips, padded straps, fits a laptop up to 15 inches.", False),
    ("Electric kettle, 1.7 L", "Home", 18000, JEAN, "Jean P.", "/images/kettle.svg",
     "Boils fast, auto switch-off. Used for one year.", False),
    ("Wooden dining chair", "Furniture", 20000, AMANI, "Amani K.", "/images/chair.svg",
     "Solid wood, sturdy. Four available, price is per chair.", True),  # sold -> hidden
]


class Command(BaseCommand):
    help = "Insert sample marketplace data."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="delete existing data first")

    def handle(self, *args, **opts):
        if opts["reset"]:
            Message.objects.all().delete()
            Listing.objects.all().delete()
        if Listing.objects.exists():
            self.stdout.write("Listings already exist. Use --reset to start again.")
            return
        created = []
        for title, cat, price, sid, sname, img, desc, sold in SAMPLES:
            created.append(
                Listing.objects.create(
                    title=title, category=cat, price=Decimal(price), seller_id=sid,
                    seller_name=sname, image_url=img, description=desc, sold=sold,
                )
            )
        for listing, text in [
            (created[0], "Hello! Is the bicycle still available? Can I see it on Saturday?"),
            (created[1], "Is the sofa price negotiable?"),
            (created[2], "Does the phone have any scratches on the back?"),
        ]:
            Message.objects.create(listing=listing, sender_id=BUYER, sender_name="Demo Buyer", body=text)
        self.stdout.write(self.style.SUCCESS(f"Inserted {len(created)} listings and 3 messages."))
