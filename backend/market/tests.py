"""
Run with:  python manage.py test

Supabase is replaced by a fake, so tests run offline and instantly.
Covers: success, bad input, wrong role, not-the-owner, missing record, hidden sold items.
"""
import uuid
from unittest.mock import patch

from django.test import TestCase

from .models import Listing

SELLER1, SELLER2, BUYER1 = (str(uuid.uuid4()) for _ in range(3))
FAKE_USERS = {
    "token-seller-1": {"id": SELLER1, "email": "s1@example.com", "user_metadata": {"role": "seller", "full_name": "Seller One"}},
    "token-seller-2": {"id": SELLER2, "email": "s2@example.com", "user_metadata": {"role": "seller", "full_name": "Seller Two"}},
    "token-buyer-1": {"id": BUYER1, "email": "b1@example.com", "user_metadata": {"role": "buyer", "full_name": "Buyer One"}},
}


def fake_fetch(token):
    from .auth import AuthError
    if token in FAKE_USERS:
        return FAKE_USERS[token]
    raise AuthError("Your login is invalid or has expired. Please log in again.")


@patch("market.auth.fetch_supabase_user", side_effect=fake_fetch)
class ApiTests(TestCase):
    def setUp(self):
        self.listing = Listing.objects.create(
            title="Old bike", price=50000, seller_id=SELLER1, seller_name="Seller One", category="Sports"
        )

    def call(self, method, url, token=None, data=None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}-padding-padding"} if token else {}
        if token in FAKE_USERS:
            headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"}
        kwargs = {"content_type": "application/json", **headers}
        if data is not None:
            kwargs["data"] = data
        return getattr(self.client, method)(url, **kwargs)

    # 1) success
    def test_seller_can_create_listing(self, _):
        r = self.call("post", "/api/listings/", "token-seller-1",
                      {"title": "Radio", "price": 8000, "category": "Electronics"})
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["seller_id"], SELLER1)  # taken from token, not body

    # 2) bad input
    def test_bad_input_returns_400(self, _):
        r = self.call("post", "/api/listings/", "token-seller-1", {"title": "", "price": -5})
        self.assertEqual(r.status_code, 400)
        self.assertIn("title", r.json()["details"])
        self.assertIn("price", r.json()["details"])

    # 3) wrong role
    def test_buyer_cannot_create_listing(self, _):
        r = self.call("post", "/api/listings/", "token-buyer-1", {"title": "Radio", "price": 8000})
        self.assertEqual(r.status_code, 403)

    # 4) editing someone else's listing (the break-it challenge)
    def test_cannot_edit_someone_elses_listing(self, _):
        r = self.call("patch", f"/api/listings/{self.listing.id}/", "token-seller-2", {"price": 1})
        self.assertEqual(r.status_code, 403)
        self.listing.refresh_from_db()
        self.assertEqual(float(self.listing.price), 50000.0)

    # 5) missing record
    def test_missing_listing_returns_404(self, _):
        r = self.call("patch", "/api/listings/99999/", "token-seller-1", {"price": 10})
        self.assertEqual(r.status_code, 404)

    # 6) sold items are hidden
    def test_sold_items_are_hidden(self, _):
        r = self.call("patch", f"/api/listings/{self.listing.id}/", "token-seller-1", {"sold": True})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.call("get", "/api/listings/").json()["count"], 0)
        self.assertEqual(self.call("get", f"/api/listings/{self.listing.id}/").status_code, 404)
        owner = self.call("get", f"/api/listings/{self.listing.id}/", "token-seller-1")
        self.assertEqual(owner.status_code, 200)

    # 7) no login at all
    def test_no_token_returns_401(self, _):
        r = self.call("post", "/api/listings/", None, {"title": "X", "price": 5})
        self.assertEqual(r.status_code, 401)

    # 8) buyer contacts seller
    def test_buyer_can_message_seller(self, _):
        r = self.call("post", f"/api/listings/{self.listing.id}/messages/", "token-buyer-1", {"body": "Still available?"})
        self.assertEqual(r.status_code, 201)
        inbox = self.call("get", "/api/messages/", "token-seller-1").json()["results"]
        self.assertEqual(len(inbox), 1)
        self.assertEqual(inbox[0]["direction"], "received")

    # 9) pagination + analytics
    def test_pagination_and_analytics(self, _):
        for i in range(10):
            Listing.objects.create(title=f"Item {i}", price=1000, seller_id=SELLER1, category="Home")
        page = self.call("get", "/api/listings/?page=2&page_size=4").json()
        self.assertEqual(page["page"], 2)
        self.assertEqual(len(page["results"]), 4)
        self.assertEqual(page["total_pages"], 3)
        self.assertEqual(self.call("get", "/api/listings/?page=abc").status_code, 400)
        stats = self.call("get", "/api/analytics/listings-per-category/").json()
        self.assertEqual(stats["results"][0], {"category": "Home", "count": 10})
