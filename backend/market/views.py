"""
API endpoints (Stage 4 of the course notes).

Every endpoint follows the same recipe:
  1. Who is calling?          (auth.py)
  2. Are they allowed?        (role + ownership checks)
  3. Is the input valid?      (400 if not)
  4. Does the record exist?   (404 if not)
  5. Touch the database and answer with JSON.

Status codes used:  200 ok, 201 created, 400 bad input, 401 not logged in,
403 logged in but not allowed, 404 not found, 405 wrong method.
"""
import json
from decimal import Decimal, InvalidOperation
from functools import wraps

from django.db.models import Count, Q
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from . import auth
from .models import CATEGORIES, Listing, Message

MAX_PRICE = Decimal("1000000000")


# ---------------------------------------------------------------- helpers ---
class ApiError(Exception):
    def __init__(self, status, message, details=None):
        super().__init__(message)
        self.status, self.message, self.details = status, message, details


def api(view):
    """Turns ApiError / AuthError into clean JSON instead of an ugly HTML page."""

    @csrf_exempt  # we use tokens in a header, not cookies, so CSRF does not apply
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        try:
            return view(request, *args, **kwargs)
        except auth.AuthError as e:
            return JsonResponse({"error": e.message}, status=e.status)
        except ApiError as e:
            body = {"error": e.message}
            if e.details:
                body["details"] = e.details
            return JsonResponse(body, status=e.status)

    return wrapper


def require_role(request, *roles):
    profile = auth.get_profile_from_request(request)  # raises 401 if not logged in
    if roles and profile.role not in roles:
        raise ApiError(
            403,
            f"Your account is a '{profile.role}' account. "
            f"This action needs the role: {' or '.join(roles)}.",
        )
    return profile


def read_json(request):
    try:
        data = json.loads(request.body or b"{}")
    except (ValueError, UnicodeDecodeError):
        raise ApiError(400, "Request body must be valid JSON.")
    if not isinstance(data, dict):
        raise ApiError(400, "Request body must be a JSON object.")
    return data


def listing_json(l):
    return {
        "id": l.id,
        "title": l.title,
        "description": l.description,
        "category": l.category,
        "price": float(l.price),
        "seller_id": str(l.seller_id),
        "seller_name": l.seller_name,
        "image_url": l.image_url,
        "sold": l.sold,
        "created_at": l.created_at.isoformat(),
    }


def message_json(m):
    return {
        "id": m.id,
        "listing_id": m.listing_id,
        "listing_title": m.listing.title,
        "sender_id": str(m.sender_id),
        "sender_name": m.sender_name,
        "body": m.body,
        "created_at": m.created_at.isoformat(),
    }


def profile_json(p):
    return {
        "user_id": str(p.user_id),
        "email": p.email,
        "full_name": p.full_name,
        "role": p.role,
        "created_at": p.created_at.isoformat(),
    }


def validate_listing(data, partial=False):
    """Returns clean values. Raises 400 with one message per bad field."""
    errors, clean = {}, {}

    def present(key):
        return key in data

    if not partial or present("title"):
        title = data.get("title")
        if not isinstance(title, str) or not title.strip():
            errors["title"] = "Title is required."
        elif len(title.strip()) > 120:
            errors["title"] = "Title must be 120 characters or fewer."
        else:
            clean["title"] = title.strip()

    if not partial or present("price"):
        price = data.get("price")
        try:
            if isinstance(price, bool) or price is None or price == "":
                raise InvalidOperation
            value = Decimal(str(price))
            if not value.is_finite():
                raise InvalidOperation
        except (InvalidOperation, ValueError):
            errors["price"] = "Price must be a number."
        else:
            if value <= 0:
                errors["price"] = "Price must be greater than 0."
            elif value > MAX_PRICE:
                errors["price"] = "Price is too large."
            else:
                clean["price"] = value.quantize(Decimal("0.01"))

    if not partial or present("category"):
        category = data.get("category", "Other")
        if category not in CATEGORIES:
            errors["category"] = f"Category must be one of: {', '.join(CATEGORIES)}."
        else:
            clean["category"] = category

    if present("description"):
        d = data.get("description")
        if d is None:
            d = ""
        if not isinstance(d, str) or len(d) > 2000:
            errors["description"] = "Description must be text of 2000 characters or fewer."
        else:
            clean["description"] = d.strip()

    if present("image_url"):
        url = data.get("image_url") or ""
        if not isinstance(url, str) or len(url) > 500:
            errors["image_url"] = "Image URL must be text of 500 characters or fewer."
        elif url and not (url.startswith("http://") or url.startswith("https://") or url.startswith("/")):
            errors["image_url"] = "Image URL must start with http://, https:// or /."
        else:
            clean["image_url"] = url

    if partial and present("sold"):
        if not isinstance(data["sold"], bool):
            errors["sold"] = "Sold must be true or false."
        else:
            clean["sold"] = data["sold"]

    if errors:
        raise ApiError(400, "Some fields are not valid.", errors)
    if partial and not clean:
        raise ApiError(400, "Nothing to update. Send at least one field.")
    return clean


def get_int(request, name, default, minimum=1, maximum=None):
    raw = request.GET.get(name)
    if raw in (None, ""):
        return default
    try:
        value = int(raw)
    except ValueError:
        raise ApiError(400, f"'{name}' must be a whole number.")
    if value < minimum or (maximum and value > maximum):
        limit = f"between {minimum} and {maximum}" if maximum else f"at least {minimum}"
        raise ApiError(400, f"'{name}' must be {limit}.")
    return value


def optional_profile(request):
    """Like require_role, but anonymous visitors are fine (returns None)."""
    if not request.headers.get("Authorization"):
        return None
    try:
        return auth.get_profile_from_request(request)
    except auth.AuthError:
        return None


# -------------------------------------------------------------- endpoints ---
@api
def health(request):
    return JsonResponse({"status": "ok", "service": "isoko-api"})


@api
def me(request):
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    p = auth.get_profile_from_request(request)
    return JsonResponse(
        {"user_id": str(p.user_id), "email": p.email, "full_name": p.full_name, "role": p.role}
    )


@api
def listings(request):
    if request.method == "GET":
        page = get_int(request, "page", 1)
        page_size = get_int(request, "page_size", 8, 1, 50)
        qs = Listing.objects.filter(sold=False)  # RULE: sold items are hidden
        category = request.GET.get("category", "").strip()
        if category:
            if category not in CATEGORIES:
                raise ApiError(400, f"Unknown category '{category}'.")
            qs = qs.filter(category=category)
        q = request.GET.get("q", "").strip()
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(description__icontains=q))
        count = qs.count()
        total_pages = max(1, -(-count // page_size))
        start = (page - 1) * page_size
        return JsonResponse(
            {
                "count": count,
                "page": page,
                "page_size": page_size,
                "total_pages": total_pages,
                "results": [listing_json(l) for l in qs[start : start + page_size]],
            }
        )

    if request.method == "POST":
        profile = require_role(request, "seller")  # RULE: only sellers post
        clean = validate_listing(read_json(request))
        listing = Listing.objects.create(
            seller_id=profile.user_id,  # from the verified token, NEVER from the body
            seller_name=profile.full_name,
            **clean,
        )
        return JsonResponse(listing_json(listing), status=201)

    raise ApiError(405, "Use GET or POST.")


@api
def listing_detail(request, listing_id):
    if request.method == "GET":
        listing = Listing.objects.filter(pk=listing_id).first()
        profile = optional_profile(request)
        is_owner = bool(listing and profile and profile.user_id == listing.seller_id)
        if listing is None or (listing.sold and not is_owner):
            raise ApiError(404, "This listing does not exist or has been sold.")
        return JsonResponse(listing_json(listing))

    if request.method in ("PATCH", "DELETE"):
        profile = require_role(request, "seller")
        listing = Listing.objects.filter(pk=listing_id).first()
        if listing is None:
            raise ApiError(404, f"Listing {listing_id} was not found.")
        if listing.seller_id != profile.user_id:
            # RULE: only the seller can edit or delete.
            raise ApiError(403, "You can only edit or delete your own listings.")

        if request.method == "DELETE":
            listing.delete()
            return JsonResponse({"deleted": True, "id": listing_id})

        clean = validate_listing(read_json(request), partial=True)
        for field, value in clean.items():
            setattr(listing, field, value)
        listing.save()
        return JsonResponse(listing_json(listing))

    raise ApiError(405, "Use GET, PATCH or DELETE.")


@api
def my_listings(request):
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    profile = require_role(request, "seller")
    qs = Listing.objects.filter(seller_id=profile.user_id)  # includes sold items
    return JsonResponse({"results": [listing_json(l) for l in qs]})


@api
def listing_messages(request, listing_id):
    if request.method != "POST":
        raise ApiError(405, "Use POST.")
    profile = require_role(request, "buyer")  # RULE: only buyers contact sellers
    listing = Listing.objects.filter(pk=listing_id, sold=False).first()
    if listing is None:
        raise ApiError(404, "This listing does not exist or has been sold.")
    body = read_json(request).get("body")
    if not isinstance(body, str) or not body.strip():
        raise ApiError(400, "Some fields are not valid.", {"body": "Message cannot be empty."})
    if len(body.strip()) > 1000:
        raise ApiError(400, "Some fields are not valid.", {"body": "Message must be 1000 characters or fewer."})
    msg = Message.objects.create(
        listing=listing,
        sender_id=profile.user_id,
        sender_name=profile.full_name,
        body=body.strip(),
    )
    return JsonResponse(message_json(msg), status=201)


@api
def inbox(request):
    """Messages I sent, plus messages sent to listings I own."""
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    profile = require_role(request)
    qs = Message.objects.select_related("listing").filter(
        Q(sender_id=profile.user_id) | Q(listing__seller_id=profile.user_id)
    )
    results = []
    for m in qs[:100]:
        item = message_json(m)
        item["direction"] = "sent" if m.sender_id == profile.user_id else "received"
        results.append(item)
    return JsonResponse({"results": results})


@api
def analytics_by_category(request):
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    rows = (
        Listing.objects.filter(sold=False)
        .values("category")
        .annotate(total=Count("id"))
        .order_by("-total", "category")
    )
    return JsonResponse(
        {
            "results": [{"category": r["category"], "count": r["total"]} for r in rows],
            "total": sum(r["total"] for r in rows),
        }
    )


@api
def categories(request):
    return JsonResponse({"results": CATEGORIES})


# ------------------------------------------------------------ admin dashboard ---
@api
def admin_dashboard(request):
    """Admin-only stats overview."""
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    profile = require_role(request, "admin")
    total_users = Profile.objects.count()
    by_role = {}
    for role, _label in Profile._meta.get_field("role").choices:
        by_role[role] = Profile.objects.filter(role=role).count()
    total_listings = Listing.objects.count()
    active_listings = Listing.objects.filter(sold=False).count()
    sold_listings = Listing.objects.filter(sold=True).count()
    total_messages = Message.objects.count()
    return JsonResponse(
        {
            "users": {"total": total_users, "by_role": by_role},
            "listings": {"total": total_listings, "active": active_listings, "sold": sold_listings},
            "messages": total_messages,
        }
    )


@api
def admin_users(request):
    """Admin-only: list every profile."""
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    require_role(request, "admin")
    qs = Profile.objects.order_by("-created_at")
    return JsonResponse({"results": [profile_json(p) for p in qs]})


@api
def admin_listings(request):
    """Admin-only: every listing, including sold ones."""
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    require_role(request, "admin")
    qs = Listing.objects.order_by("-created_at", "-id")
    return JsonResponse({"results": [listing_json(l) for l in qs]})


@api
def admin_messages(request):
    """Admin-only: every message."""
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    require_role(request, "admin")
    qs = Message.objects.select_related("listing").order_by("-created_at", "-id")[:200]
    results = []
    for m in qs:
        item = message_json(m)
        item["direction"] = "all"
        results.append(item)
    return JsonResponse({"results": results})


@api
def sellers(request):
    """Public (logged-in) directory of all sellers, so buyers can find them."""
    if request.method != "GET":
        raise ApiError(405, "Use GET.")
    require_role(request)  # must be logged in, any role
    qs = Profile.objects.filter(role="seller").order_by("full_name", "email")
    return JsonResponse({"results": [profile_json(p) for p in qs]})
