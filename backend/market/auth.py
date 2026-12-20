"""
Who is calling?  (Stage 6 of the course notes)

The browser logs in with Supabase and receives an access token. It sends that
token to us in the header   Authorization: Bearer <token>.
We ask Supabase "is this token real, and whose is it?". If yes we get the user
back. We never trust a user id or role that arrives in the request body.
"""
import time
import uuid

import requests
from django.conf import settings

from .models import Profile

_cache = {}  # token -> (expires_at, user_json); avoids asking Supabase on every click
CACHE_SECONDS = 30


class AuthError(Exception):
    def __init__(self, message, status=401):
        super().__init__(message)
        self.message = message
        self.status = status


def fetch_supabase_user(token):
    """Ask Supabase to verify the token. Tests replace this function with a fake."""
    if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
        raise AuthError(
            "Server is not connected to Supabase yet. Fill SUPABASE_URL and "
            "SUPABASE_ANON_KEY in backend/.env and restart Django.",
            status=503,
        )
    try:
        resp = requests.get(
            f"{settings.SUPABASE_URL}/auth/v1/user",
            headers={"Authorization": f"Bearer {token}", "apikey": settings.SUPABASE_ANON_KEY},
            timeout=8,
        )
    except requests.RequestException:
        raise AuthError("Could not reach Supabase to check your login.", status=503)
    if resp.status_code != 200:
        raise AuthError("Your login is invalid or has expired. Please log in again.")
    return resp.json()


def get_profile_from_request(request):
    header = request.headers.get("Authorization", "")
    if not header.lower().startswith("bearer ") or len(header) < 15:
        raise AuthError("Missing login token. Please log in first.")
    token = header[7:].strip()

    now = time.time()
    cached = _cache.get(token)
    if cached and cached[0] > now:
        user = cached[1]
    else:
        user = fetch_supabase_user(token)
        _cache[token] = (now + CACHE_SECONDS, user)
        if len(_cache) > 500:
            _cache.clear()

    meta = user.get("user_metadata") or {}
    user_id = uuid.UUID(str(user["id"]))  # compare real UUIDs, not strings
    profile = Profile.objects.filter(pk=user_id).first()
    if profile is None:
        # First visit: the role the person picked at sign-up is stored ONCE.
        # After that the database is the source of truth, so editing the
        # metadata later cannot upgrade a buyer into a seller.
        wanted = meta.get("role")
        profile = Profile.objects.create(
            user_id=user_id,
            email=user.get("email") or "",
            full_name=(meta.get("full_name") or (user.get("email") or "").split("@")[0])[:120],
            role=wanted if wanted in ("seller", "buyer", "admin") else "buyer",
        )
    return profile
