"""
Database tables (Django calls them "models").

Each class becomes one table. `python manage.py makemigrations` turns these
classes into SQL, and `python manage.py migrate` runs that SQL on the database
(SQLite on your laptop, Postgres on Supabase when DATABASE_URL is set).
"""
import uuid

from django.db import models

CATEGORIES = [
    "Electronics",
    "Furniture",
    "Clothing",
    "Books",
    "Home",
    "Sports",
    "Music",
    "Other",
]
ROLES = [("seller", "Seller"), ("buyer", "Buyer"), ("admin", "Admin")]


class Profile(models.Model):
    """One row per signed-up person. Their role is decided here, on the server."""

    user_id = models.UUIDField(primary_key=True)  # the id Supabase Auth gave them
    email = models.CharField(max_length=254, default="")
    full_name = models.CharField(max_length=120, default="")
    role = models.CharField(max_length=10, choices=ROLES, default="buyer")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.full_name or self.email} ({self.role})"


class Listing(models.Model):
    title = models.CharField(max_length=120)  # NOT NULL by default in Django
    description = models.TextField(blank=True, default="")
    category = models.CharField(max_length=30, default="Other")
    price = models.DecimalField(max_digits=12, decimal_places=2)
    seller_id = models.UUIDField(db_index=True)  # Supabase user id of the seller
    seller_name = models.CharField(max_length=120, default="")
    image_url = models.CharField(max_length=500, blank=True, default="")
    sold = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return self.title


class Message(models.Model):
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="messages")
    sender_id = models.UUIDField()
    sender_name = models.CharField(max_length=120, default="")
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"Message {self.pk} on listing {self.listing_id}"
