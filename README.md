# Sanction Tracker

A web system for DOrSU student organizations to post dues and sanctions, record who has paid (with OR number), and let members check their own payment status by student ID.
Members can also tell the officer they paid by GCash, Maya or bank transfer; the officer checks it and confirms or rejects it. No money goes through the app.

> ITPFE 1 — Web Systems and Technologies 2 · Final Project

## Team

| Name | Role |
|---|---|
| _Member 1_ | _Role_ |
| _Member 2_ | _Role_ |
| _Member 3_ | _Role_ |

## How to run

You need **Node.js 22.9 or newer** (`node --version`).

1. Install the packages (first time only):

   ```bash
   npm install
   ```

2. Create your `.env` file (first time only). Copy `.env.example` to `.env`, then replace
   `JWT_SECRET` with a long random value. This command prints one:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   `.env` holds secrets, so it is in `.gitignore` and is **never committed**. The server will not
   start without `JWT_SECRET`.

3. Fill the database with sample data. Run this the first time, and whenever you want to reset the data:

   ```bash
   npm run seed
   ```

   **Warning:** this deletes everything in the database and starts again from the sample data.

4. Start the server:

   ```bash
   npm start
   ```

   Then open **http://localhost:3000**. The same server sends the pages and answers the API at `/api`.

### Demo accounts (created by `npm run seed`)

| Role | Email | Password | Can do |
|---|---|---|---|
| Officer | `officer@sanction.test` | `officer123` | Owns all the sample fees: can edit them, delete them, record payments, and confirm or reject online payments |
| Member | `member@sanction.test` | `member123` | Can view fees and payment status, and submit online payments (GCash, Maya, bank) for checking |

You can also make new accounts on the **Register** page. An officer can only change the fees that
they posted themselves.

### Online payments (manual verification)

The app never takes money. On a fee page a member sees the org's GCash, Maya or bank details (the officer
types them on the fee form), pays in their own app, then submits the method, amount and **reference number**.
The submission is **Pending** until the officer who owns the fee checks their own app and either
**confirms** it (with the OR number they issue; it becomes a normal recorded payment) or **rejects** it
with a reason the member can read. A reference number can only be used once (rejected ones can be sent again).

The amount sent must be **exactly** the fee amount (no partial online payments). Item fees (Uniform or
Other, e.g. merch) can tick **Allow quantity**: the member then picks a quantity and must send exactly
amount × quantity; the form shows the total to send as they type.

Student IDs use the format **YYYY-NNNN** (e.g. `2024-0123`).

If your `data/sanction-tracker.db` was made before these features, the server adds the new columns and
changes old 5-digit student IDs (e.g. `2024-01234` → `2024-1234`) when it starts; run `npm run seed` to
also get the sample online submissions.

### Notes

- The data is stored in a **SQLite** file (`data/sanction-tracker.db`; change it with `DB_FILE` in `.env`).
  It stays after a restart. The `data/` folder is not committed.
- Passwords are stored only as **bcrypt** hashes. Logging in returns a **JWT** that expires after
  `JWT_EXPIRES_IN` (default 1 day).
- `npm run dev` does the same as `npm start`, but restarts the server automatically when you save a file.
- Live Server does not work: the pages need the API, so always use `npm start`.

## API

| Method | Endpoint | Login needed | Success | Errors |
|---|---|---|---|---|
| GET | `/api/fees?search=&category=&page=&limit=` | No | 200 | 400 |
| GET | `/api/fees/:id` (includes payments) | No | 200 | 400, 404 |
| POST | `/api/fees` | Officer | 201 | 400, 401, 403 |
| PUT | `/api/fees/:id` | Owner | 200 | 400, 401, 403, 404 |
| DELETE | `/api/fees/:id` (also deletes its payments) | Owner | 204 | 400, 401, 403, 404 |
| POST | `/api/fees/:id/payments` | Owner of the fee | 201 | 400, 401, 403, 404, 409 (OR number already used) |
| DELETE | `/api/payments/:id` | Owner of the fee | 204 | 400, 401, 403, 404 |
| GET | `/api/fees/:id/submissions` | Yes (owner: all; others: their own) | 200 | 400, 401, 404 |
| POST | `/api/fees/:id/submissions` | Member | 201 | 400, 401, 403, 404, 409 (reference used) |
| POST | `/api/submissions/:id/confirm` | Owner of the fee | 200 | 400, 401, 403, 404, 409 (already reviewed / OR used) |
| POST | `/api/submissions/:id/reject` | Owner of the fee | 200 | 400, 401, 403, 404, 409 (already reviewed) |
| POST | `/api/auth/register` | No | 201 | 400, 409 (email already used) |
| POST | `/api/auth/login` | No | 200 | 400, 401 |
| GET | `/api/auth/me` | Yes | 200 | 401 |

To send the login, put the token from `register` or `login` in a header: `Authorization: Bearer <token>`.
**401** means you are not logged in, or the token is wrong or expired. **403** means you are logged in
but may not do this: you are a member, or the fee belongs to another officer.

Errors always come back as `{ "error": "message" }`.
Every request, including the failure cases, is in [`requests.http`](requests.http)
(open it in VS Code with the **REST Client** extension and click "Send Request").

## AI use

See [AI_LOG.md](AI_LOG.md).

## Media files to replace

The repo ships with placeholders. Drop in the real files:

| File | What to put there |
|---|---|
| `public/media/hero.webp` | Hero photo (about 1280×840, under 200 KB). Then change `src="media/hero.svg"` to `src="media/hero.webp"` in `index.html` **and update the `alt` text** to describe the real photo. |
| `public/media/guide.mp4` | Done: intro + screen recording of the real site with a Taglish voice-over (edge-tts, fil-PH-BlessicaNeural) + outro (H.264/AAC, 1280×720, 62 s). The intro and outro sources are kept in `video-src/`, which is not committed. |
| `public/media/guide.vtt` | Done: English captions for the whole video. |
| `public/media/guide-poster.webp` | Done: a still frame from the intro. |
