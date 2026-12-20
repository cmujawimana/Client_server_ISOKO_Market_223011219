# Contract first: "Seller posts a listing"

Agree on this on paper with your partner BEFORE writing any code. Then compare it with what the
real server does (`backend/market/views.py`). Anything different is a conversation to have.

## Request

```
POST /api/listings/
Authorization: Bearer <Supabase access token>
Content-Type: application/json
```
```json
{
  "title": "City commuter bicycle",
  "category": "Sports",
  "price": 85000,
  "description": "Steel frame, 6 gears.",
  "image_url": "https://<project>.supabase.co/storage/v1/object/public/listing-images/<user-id>/bike.jpg"
}
```
`seller_id` is NOT in the request. The server takes it from the verified token.

## Success: 201 Created
```json
{
  "id": 11, "title": "City commuter bicycle", "description": "Steel frame, 6 gears.",
  "category": "Sports", "price": 85000.0,
  "seller_id": "7c1f0c52-....", "seller_name": "Claudine M.",
  "image_url": "https://.../bike.jpg", "sold": false,
  "created_at": "2026-11-22T09:00:00+00:00"
}
```

## Failures
| Status | When | Body |
|---|---|---|
| 400 | bad input (empty title, price <= 0, unknown category) | `{"error":"Some fields are not valid.","details":{"price":"Price must be greater than 0."}}` |
| 401 | no token, or expired token | `{"error":"Missing login token. Please log in first."}` |
| 403 | logged in, but the role is `buyer` | `{"error":"Your account is a 'buyer' account. This action needs the role: seller."}` |

## Fields
| Field | Type | Rule |
|---|---|---|
| title | text | required, 1-120 characters |
| price | number | required, greater than 0 |
| category | text | one of Electronics, Furniture, Clothing, Books, Home, Sports, Music, Other |
| description | text | optional, up to 2000 characters |
| image_url | text | optional, starts with http://, https:// or / |
