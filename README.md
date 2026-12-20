# Isoko: Second-Hand Goods Marketplace (Project #43)

A three-tier web app for your Client–Server module.

| Tier | Tool | Folder | Job |
|---|---|---|---|
| Client | Next.js (React) | `frontend/` | Pages, forms, buttons, photo upload |
| Server | Django (Python) | `backend/` | Rules, checks, who is allowed |
| Data | Supabase | (online) | Postgres tables, login (Auth), photo files (Storage) |

```
isoko/
├── backend/          Django API   (manage.py lives here)
│   ├── config/       settings.py, urls.py
│   └── market/       models.py, views.py, auth.py, urls.py, tests.py, management/commands/seed.py
├── frontend/         Next.js site (app/ = pages, lib/ = API helper, public/images = the 10 pictures)
├── supabase/setup.sql   one-time Supabase setup (photo bucket + security)
└── docs/             API_CONTRACT.md, PROJECT_NOTES.md
```

You need: **Python 3.10+** and **Node.js 18+** (check with `python --version` and `node --version`; on Mac/Linux use `python3`).

---

## 1. Run it in 10 minutes (no Supabase needed yet)

This first run proves the whole chain works: browser → Django → database. You can browse the 10 sample items with pictures, search, filter, page through and see the stats. Login and photo upload come in section 2.

### Terminal 1: the Django server
```bash
cd isoko/backend

# 1. make a private box for this project's Python packages (do this once)
python -m venv venv

# 2. switch it on (do this every time you open a new terminal)
#    Windows (PowerShell):   venv\Scripts\Activate.ps1
#    Windows (cmd):          venv\Scripts\activate.bat
#    Mac / Linux:            source venv/bin/activate

# 3. install the packages (once)
pip install -r requirements.txt

# 4. create the database tables, then insert the 10 sample rows
python manage.py migrate
python manage.py seed

# 5. start the server
python manage.py runserver
```
Open <http://localhost:8000/api/listings/>. You should see JSON. That is your API. Leave this terminal running.

> Windows PowerShell says "running scripts is disabled"? Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use the `cmd` line instead.

### Terminal 2: the Next.js site
```bash
cd isoko/frontend
npm install          # once, takes a minute
npm run dev
```
Open <http://localhost:3000>. You should see Isoko with 9 items and their pictures (the 10th sample item is marked as sold, so the rule "sold items are hidden" is already visible).

---

## 2. Connect Supabase (login, photo upload, cloud database)

1. Go to <https://supabase.com>, create an account and a **New project**. Save the database password.
2. **Project Settings → API**: copy the **Project URL** and the **anon / publishable key**.
3. Put them in two files (both already exist, just fill them):
   - `backend/.env` → `SUPABASE_URL=...` and `SUPABASE_ANON_KEY=...`
   - `frontend/.env.local` → `NEXT_PUBLIC_SUPABASE_URL=...` and `NEXT_PUBLIC_SUPABASE_ANON_KEY=...`
4. **Store the tables in Supabase** (project requirement): click **Connect** at the top of the dashboard, choose **Session pooler**, and copy the string. Paste it in `backend/.env` as `DATABASE_URL=...` (replace `[YOUR-PASSWORD]` with your password; if it has symbols like `@` or `#`, change the password to letters and numbers to avoid trouble). Then in Terminal 1:
   ```bash
   python manage.py migrate      # creates the tables IN SUPABASE
   python manage.py seed         # inserts the 10 sample rows IN SUPABASE
   ```
   Check it: Supabase → **Table Editor** → `market_listing` shows 10 rows.
5. **SQL Editor → New query**: paste all of `supabase/setup.sql` and press **Run**. This creates the `listing-images` photo bucket and locks the tables so only Django can touch them.
6. For class use, turn off email confirmation so sign-up logs you in immediately: **Authentication → Sign In / Providers → Email → turn off "Confirm email"**.
7. Restart both servers (Ctrl+C, then run again) because they only read the `.env` files at start.

Now try it: **Log in → Sign up** twice, once as a **seller** and once as a **buyer** (use a private window for the second one).
- Seller: *Sell an item* → upload a photo → *Post listing* → *My listings* (edit, mark sold, delete).
- Buyer: open any item → **Contact seller** → write a message. The seller sees it under **Messages**.

---

## 3. Django for a first-timer

### The big idea
Django is a Python program that waits for requests, decides what to do, talks to the database and sends back an answer. You wrote nothing about sockets or SQL: Django gives you those.

A request travels like this:
```
Browser ──► config/urls.py ──► market/urls.py ──► market/views.py ──► market/models.py ──► database
 (GET /api/listings/)   "which function?"      "the function"        "the tables"
Browser ◄────────────────────── JSON answer ◄───────────────────────────────────────────┘
```

### What each file does
| File | Purpose | When you edit it |
|---|---|---|
| `manage.py` | The remote control. Every command starts with `python manage.py ...` | never |
| `config/settings.py` | Settings: database, allowed websites (CORS), apps | rarely; it reads `.env` for you |
| `config/urls.py` | First router: sends `/api/...` to the `market` app | rarely |
| `market/urls.py` | List of addresses and which function answers each | when you add an endpoint |
| `market/models.py` | The tables as Python classes | when you add a column |
| `market/views.py` | The functions that answer requests: your rules live here | most of the time |
| `market/auth.py` | Checks the login token with Supabase | rarely |
| `market/tests.py` | Automatic checks | when you add a rule |
| `market/migrations/` | Auto-written history of table changes | never by hand |

### The commands you will actually use
| Command | What it does |
|---|---|
| `python manage.py runserver` | Start the server (auto-reloads when you save a file) |
| `python manage.py makemigrations` | After you change `models.py`: write the change as a migration |
| `python manage.py migrate` | Apply migrations: create/alter the real tables |
| `python manage.py seed` | Insert the 10 sample rows (`--reset` starts again) |
| `python manage.py test` | Run the 9 tests |
| `python manage.py createsuperuser` | Make an admin login for <http://localhost:8000/admin/> |

### Try these small changes (the best way to learn)
1. **Add a column.** In `models.py` add `location = models.CharField(max_length=60, blank=True, default="")` to `Listing`. Run `makemigrations`, then `migrate`. Open `/admin/`: the column is there. (Send it from the form by adding it to `validate_listing` and to `ListingForm.js`.)
2. **Add an endpoint.** In `views.py` write a function decorated with `@api` that returns `JsonResponse({"hello": "world"})`, add `path("hello/", views.hello)` in `market/urls.py`, and open `/api/hello/`.
3. **Read the log.** Keep Terminal 1 visible and click around the site. Every line like `"GET /api/listings/?page=1 HTTP/1.1" 200` is one request and its status code.
4. **Look at the data.** `python manage.py createsuperuser`, then visit `/admin/` to see listings, messages and profiles.

---

## 4. How the rules are enforced (where to point at in your demo)

| Rule from the assignment | Where it lives |
|---|---|
| Only the seller can edit or delete | `views.py` → `listing_detail`: compares `listing.seller_id` with the id from the verified token → **403** |
| Sold items are hidden | `views.py` → `listings` filters `sold=False`; `listing_detail` returns **404** to everyone except the owner |
| 400 for bad input | `validate_listing()` in `views.py`, one message per bad field |
| 404 for missing records | `listing_detail`, `listing_messages` |
| Roles `seller` / `buyer` | `require_role()`; the role is saved once in the `Profile` table, so changing it in the browser changes nothing |
| Token → Django checks who you are | `auth.py` sends the token to Supabase `/auth/v1/user` |
| Analytics: listings per category | `GET /api/analytics/listings-per-category/` and the **Stats** page |
| Pagination | `GET /api/listings/?page=2&page_size=4` |

> Your spec lists `listings(title, price, seller_id, image_url, sold)`. I added `category` (needed for the analytics endpoint), plus `description` and `created_at`.

### API reference
| Method and address | Who | Result |
|---|---|---|
| `GET /api/listings/?page=&page_size=&category=&q=` | anyone | paged list, sold hidden |
| `POST /api/listings/` | seller | 201 / 400 / 401 / 403 |
| `GET /api/listings/<id>/` | anyone | 200 / 404 |
| `PATCH /api/listings/<id>/` | owner seller | 200 / 400 / 403 / 404 |
| `DELETE /api/listings/<id>/` | owner seller | 200 / 403 / 404 |
| `GET /api/my/listings/` | seller | own listings including sold |
| `POST /api/listings/<id>/messages/` | buyer | 201 / 400 / 403 / 404 |
| `GET /api/messages/` | logged in | messages sent and received |
| `GET /api/analytics/listings-per-category/` | anyone | counts per category |
| `GET /api/me/` | logged in | your id, name, role |

Test with curl (no login needed for these):
```bash
curl http://localhost:8000/api/listings/
curl "http://localhost:8000/api/listings/?category=Furniture"
curl -i http://localhost:8000/api/listings/9999/                       # 404
curl -i -X POST http://localhost:8000/api/listings/ -d '{}'             # 401
```

---

## 5. The class activities

Everything is prepared in `docs/`:
- **Contract first**: `docs/API_CONTRACT.md` is the agreed JSON for "seller posts a listing".
- **Mock first**: set `NEXT_PUBLIC_USE_MOCK=true` in `frontend/.env.local`, restart, then set it back to `false` and list what changed (`docs/PROJECT_NOTES.md`).
- **Break it on purpose**: log in as a seller, open **Break it** in the menu, try to edit listing 1 (the sample items belong to demo sellers, never to you). The server answers **403**; the page shows a clear message. The same page prints the curl command so you can repeat the attack without any browser.
- **Checkpoint question** ("why on the server?"): a model answer is in `docs/PROJECT_NOTES.md`.

## 6. Tests
```bash
cd backend
python manage.py test
```
Nine tests: success, bad input, wrong role, not the owner, missing record, no login, hidden sold items, messaging, pagination and analytics. They use a fake Supabase, so they run offline.

---

## 7. Common problems

| Message | Fix |
|---|---|
| `python` not found | Use `python3` (Mac/Linux) or reinstall Python and tick "Add to PATH" (Windows) |
| `No module named django` | The venv is not active. Run the activate line again (you should see `(venv)` in the prompt) |
| Site says "Cannot reach the server at http://localhost:8000" | Terminal 1 is not running, or `NEXT_PUBLIC_API_URL` is wrong |
| Browser console: CORS error | Add your site address to `CORS_ALLOWED_ORIGINS` in `backend/.env`, restart Django |
| "Server is not connected to Supabase yet" (503) | Fill `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `backend/.env`, restart Django |
| Login page says Supabase is not connected | Fill `frontend/.env.local`, restart `npm run dev` |
| "Invalid login credentials" | Wrong password, or the email was never confirmed (see section 2, step 6) |
| Log in works but menu shows no role / "Django did not answer" | Django not running, or `SUPABASE_URL` in `backend/.env` is for a different project than the frontend |
| `migrate` hangs or says "network is unreachable" | You used the *Direct* connection. Use the **Session pooler** string |
| "password authentication failed" | Wrong password in `DATABASE_URL`, reset it in Supabase → Project Settings → Database |
| Upload failed / bucket not found | Run `supabase/setup.sql` (section 2, step 5) |
| Port 3000 or 8000 busy | Close the old terminal, or `python manage.py runserver 8001` and update `NEXT_PUBLIC_API_URL` |
| You changed `.env` and nothing happened | Stop and restart the server |

---

## 8. Deploy (stretch goal: "a friend opens your link")

Free plans change, so check each provider's page first.

**Django → Render.com** (New → Web Service → connect your GitHub repo)
- Root directory: `backend`
- Build command: `pip install -r requirements.txt && python manage.py migrate`
- Start command: `gunicorn config.wsgi`
- Environment variables: `DJANGO_SECRET_KEY` (long random text), `DJANGO_DEBUG=false`, `DJANGO_ALLOWED_HOSTS=your-api.onrender.com`, `CORS_ALLOWED_ORIGINS=https://your-site.vercel.app`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL`

**Next.js → Vercel.com** (Add New → Project → pick the repo)
- Root directory: `frontend`
- Environment variables: `NEXT_PUBLIC_API_URL=https://your-api.onrender.com`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Then in Supabase → **Authentication → URL Configuration**, set the Site URL to your Vercel address.

Order: deploy Django first, copy its address into Vercel, deploy Vercel, copy the Vercel address back into Django's `CORS_ALLOWED_ORIGINS`.

## 9. Security checklist (graded)
- [x] Keys only in `.env` files, never in Git (`.gitignore` already excludes them). Only the *anon* key is used. **Never put the Supabase `service_role` key in the frontend.**
- [x] User id comes from the verified token, not from the request body
- [x] Input validated on the server; ownership and role checked on every write
- [x] Tables locked from the browser with Row Level Security (`supabase/setup.sql`)
- [x] CORS allows only your own site
- [x] Django ORM only: no SQL built from strings
- [x] React escapes text, so `<script>` typed into a title is shown as text, not run
- [ ] Before going live: `DJANGO_DEBUG=false` and a new `DJANGO_SECRET_KEY`
