# Project notes: Second-Hand Goods Marketplace (#43)

Fill in the blanks while you work. This is your "process evidence" for the grade.

## 1. Mock first
1. Set `NEXT_PUBLIC_USE_MOCK=true` in `frontend/.env.local`, restart `npm run dev`. The list and detail pages run on fake data from `lib/mock.js`.
2. Set it back to `false`. List what changed:
   - [ ] The fake data had no `total_pages`, `count`, `page` (real API adds pagination)
   - [ ] Real prices come as numbers, dates as ISO text
   - [ ] Loading and error states appeared because the network is slow and can fail
   - [ ] (add your own)

## 2. Break it on purpose (edit someone else's listing)
Log in as a SELLER, open **Break it** in the menu, id = 1, body `{"price": 1}`, press the red button.

| What I did | What the server returned |
|---|---|
| PATCH listing 1 (not mine) | **403** `{"error":"You can only edit or delete your own listings."}` |
| PATCH listing 99999 | **404** `{"error":"Listing 99999 was not found."}` |
| PATCH with body `{"price": -5}` on my own listing | **400** `{"details":{"price":"Price must be greater than 0."}}` |
| PATCH with no login (curl without Authorization) | **401** `{"error":"Missing login token. Please log in first."}` |
| Log in as BUYER and POST a listing | **403** role error |

The fix is already in `views.py` (ownership check) and `lib/api.js` (`explain()` turns the status into a clear message for the user). Write in your own words what the user now sees.

## 3. Checkpoint answer: why enforce the rule on the server and not only in the browser?
- The browser belongs to the user. Anyone can open DevTools, edit the page, or skip the page and call the API with curl or Postman.
- The **Break it** page and its curl command prove it: the Edit button is hidden for other people's items, yet the request still reaches Django. Only the server's check (403) stopped it.
- The server is the one place the user cannot change, so validation, ownership and roles must be checked there. Browser checks only make the screen friendlier.
- The id of the user comes from the verified token, never from the request body, otherwise someone could write another person's id.

## 4. Whiteboard trace: "buyer clicks Contact seller"
1. **Client**: Next.js sends `POST /api/listings/3/messages/` with `Authorization: Bearer <token>`.
2. **Django**: asks Supabase "whose token is this?", finds the role `buyer`, validates the body, finds listing 3.
3. **Database (Supabase Postgres)**: INSERT row into `market_message`.
4. **Response**: `201` + JSON, the client shows "Message sent".
Keep the Django terminal visible: you see `POST /api/listings/3/messages/ HTTP/1.1" 201`.

## 5. Predict the status code
| Action | My prediction | Actual |
|---|---|---|
| Buyer clicks Contact seller | | 201 |
| Seller tries to message | | 403 |
| Buyer messages a sold item | | 404 |
| Empty message | | 400 |

## 6. Stretch goals
- [x] Pagination: `GET /api/listings/?page=2&page_size=4`
- [x] Role checks: `require_role()` in `views.py`
- [x] 5+ Django tests: `python manage.py test` (9 included: success, bad input, wrong role, not owner, 404, 401, hidden sold items, messages, pagination)
- [ ] Deploy the Next.js frontend (see README, section 8)
