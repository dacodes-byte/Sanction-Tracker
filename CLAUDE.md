# Sanction Tracker — Project Guide for Claude Code

## What this is
**Sanction Tracker** is a web system for student organizations at Davao Oriental State University (DOrSU).
Org officers post **dues and sanctions** (membership dues, event fees, uniform fees, absence/late sanctions)
with amounts and due dates, then record who has paid (with an official receipt / OR number).
Members can look up their own status by student ID. It replaces paper lists and GC messages,
and ends "nagbayad na ako!" disputes.

This is the ITPFE 1 (Web Systems and Technologies 2) final project. It is graded on the GitHub repo,
the documentation PDF and AI_LOG.md. The student must be able to **explain every line**, so keep code
simple, readable and commented where the logic is not obvious. Prefer clarity over cleverness.

## Hard rules
- Front end: **HTML, CSS, vanilla JavaScript only** (ES modules, `type="module"`). No React, no jQuery, no bundler.
  A CSS framework is NOT used; write plain CSS.
- Server (from Activity 5): Node.js + Express with **ES modules** (`"type": "module"` in package.json).
- Database (Activity 6): **SQLite** (a single database file, no cloud account) through **better-sqlite3**
  (team choice at Activity 6). Always use parameterized queries (`?` / `@name` placeholders), never
  string-built SQL. Auth: bcrypt + JWT; secrets (`JWT_SECRET`) only in `.env`.
  (Changed from MongoDB Atlas + Mongoose by team decision at Activity 5.)
- Build **in activity order** (1 → 6). Do NOT add features from a later activity early.
  Each activity ends with a commit and a Git tag (`activity-1` … `activity-6`) — only when the user says so.
- Never commit `.env`. Commit `.env.example` instead.
- Money is always Philippine peso, formatted with `Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })`.
- Dates are formatted with `Intl.DateTimeFormat('en-PH', ...)`.
- The system only **records** payments. No real payment API, no GCash/Maya/bank integration, no money
  through the app. (Team decision after A6: members may *submit* an online payment's method, amount and
  reference number; it stays **Pending** until the fee's owner checks it by hand and confirms or rejects it.)
- Privacy (RA 10173): store only student name, student ID and payment data. Members see payment status
  and only their OWN online submissions, never other students' reference numbers.

## Users and roles
| Role | Can do |
|---|---|
| Officer | Create / edit / delete their own fees, record and delete payments on their own fees, confirm or reject online submissions on their own fees |
| Member | Browse fees, search by name or student ID to see payment status and balance; submit online payments (GCash, Maya, Bank transfer) for checking |
Only the officer who created a fee may change it, its payments or its submissions → otherwise **403**.
Only members submit online payments (officers → **403**).

## Data (final shape, Activity 6)
- **users**: name, email (required, unique), passwordHash (required), role (`officer` | `member`), orgName
- **fees**: title, description, category (`Membership Due` | `Event Fee` | `Uniform` | `Sanction` | `Other`),
  amount (> 0), dueDate, penaltyPerDay (default 0), penaltyCap (default 0 = no cap),
  gcashAccount / mayaAccount / bankAccount (optional text; empty = method not accepted),
  allowQuantity (boolean, only for `Uniform` | `Other` = item fees such as merch; stored 0/1), owner → users
- **payments**: fee → fees, studentName, studentId (format `YYYY-NNNN`, e.g. `2024-0123`),
  amountPaid (> 0), paidDate, orNumber, recordedBy → users
- **payment_submissions** (online, manual verification): fee → fees, submittedBy → users, studentName, studentId,
  method (`GCash` | `Maya` | `Bank transfer`), quantity (1–20; always 1 unless the fee allows quantity),
  amount (must equal fee amount × quantity exactly, compared in centavos), referenceNumber (unique among non-rejected,
  case-insensitive), status (`Pending` | `Confirmed` | `Rejected`), rejectReason, payment → payments (set on Confirm)
Relationship: one officer has many fees; one fee has many payments and many submissions.
In SQLite these are tables. Ids are `INTEGER PRIMARY KEY` (whole numbers — the A5 API already uses them).
Columns are snake_case (`password_hash`, `due_date`, `or_number`…). "→" means a foreign key:
`fees.owner REFERENCES users(id)` and `payments.fee_id REFERENCES fees(id) ON DELETE CASCADE`
(`PRAGMA foreign_keys = ON`). or_number is UNIQUE (case-insensitive: `COLLATE NOCASE`).
`server/store.js` turns rows into the same camelCase JSON as before (plus `ownerId`, `ownerName`),
so the front end barely changes.

In Activities 1–4 there is no server: data lives in `model.js` state, seeded from sample data and saved to localStorage.
In Activity 5 the data lives in server memory (`server/store.js`, seeded from `server/sampleData.js`).
Activity 6 replaces `store.js` with SQLite, keeping the same async function names so the controllers barely change.

## Pure business rules (Activity 2) — `public/js/logic.js`, NO DOM code
- `computeBalance(amountDue, payments)` → remaining balance (never below 0)
- `computePenalty(dueDate, paidDate, ratePerDay, cap)` → late penalty in PHP
- `getPaymentStatus(amountDue, totalPaid, dueDate, today)` → `"Paid" | "Partial" | "Unpaid" | "Overdue"`
- `summarizeCollection(fee, payments)` → `{ collected, percent, paidCount }`
- `validateFee(data)` / `validatePayment(data)` → cleaned data
- `validateSubmission(data, fee)` → `{ studentName, studentId, method, quantity, amount, referenceNumber }` (reference required,
  amount must be exactly `expectedTotal(fee.amount, quantity)`, quantity > 1 only if `fee.allowQuantity`;
  amount > 0, method in `PAYMENT_METHODS`); `validateConfirmation` (OR number) / `validateRejection` (reason);
  `acceptedMethods(fee)` → the methods whose account details are filled in
Every function validates its inputs and **throws an Error with a clear message** for invalid values.
The UI calls them inside `try/catch` and shows the message to the user.
Formatting helpers (`formatPeso`, `formatDate`) live in `public/js/format.js`.

## Folder structure (grow it per activity)
```
sanction-tracker/
  public/                 front end (served by Express from Activity 5)
    index.html            fee list (home)
    fee.html              fee detail + payments
    fee-form.html         create / edit fee
    login.html  register.html
    css/style.css
    js/
      logic.js            pure functions (A2)
      format.js           Intl helpers (A2)
      config.js           constants (API URL, etc.)
      model.js            state + data access (A3; uses fetch from A5)
      controller.js       wires model and views (A3)
      views/View.js       base class: render, update, renderError, renderSpinner, renderMessage
      views/*.js          FeeListView, FeeDetailView, FeeFormView, PaymentFormView, SearchView, SummaryView, AuthView
    media/                logo, hero image (.webp), guide video (.mp4) + captions (.vtt)
  server.js               (A5+) entry point: middleware order, routers, listen
  server/                 (A5+) routes/, controllers/, middleware/, httpError.js, store.js, sampleData.js
                          (A6) db.js (opens SQLite, creates tables), seed.js (fills sample data)
  data/                   (A6) the SQLite file, e.g. sanction-tracker.db — NOT committed (.gitignore)
  docs/                   final PDF, screenshots
  requests.http           (A5+) tests for every endpoint incl. failure cases
  AI_LOG.md  README.md  .env.example  .gitignore  package.json
```
Multi-page app: each HTML page has `<body data-page="list|detail|form|login|register">`;
`controller.js` reads `document.body.dataset.page` and initialises only what that page needs.

## MVC rules (Activity 3) — must hold from then on
- `model.js` holds application state and all data access. It never touches the DOM.
- Every view `extends View`. Views expose `addHandler…(handler)` methods (publisher–subscriber).
- **Views never import or call the model.** Only the controller talks to both.
- Use targeted DOM updates (`update()` / changing one row or one progress bar) so typed form input is not lost.
- No stray global variables. One responsibility per module. Consistent naming (camelCase functions, PascalCase classes).

## API (Activity 5; auth added in Activity 6)
| Method | Endpoint | Auth | Success | Errors |
|---|---|---|---|---|
| GET | /api/fees?search=&category=&page=&limit= | No | 200 | 400 |
| GET | /api/fees/:id (includes payments) | No | 200 | 400, 404 |
| POST | /api/fees | Officer | 201 | 400, 401, 403 |
| PUT | /api/fees/:id | Owner | 200 | 400, 401, 403, 404 |
| DELETE | /api/fees/:id | Owner | 204 | 401, 403, 404 |
| POST | /api/fees/:id/payments | Owner | 201 | 400, 401, 403, 404 |
| DELETE | /api/payments/:id | Owner | 204 | 401, 403, 404 |
| GET | /api/fees/:id/submissions | Yes (owner: all; others: their own) | 200 | 400, 401, 404 |
| POST | /api/fees/:id/submissions | Member | 201 | 400, 401, 403, 404, 409 (reference used) |
| POST | /api/submissions/:id/confirm | Owner of the fee | 200 | 400, 401, 403, 404, 409 (already reviewed / OR used) |
| POST | /api/submissions/:id/reject | Owner of the fee | 200 | 400, 401, 403, 404, 409 (already reviewed) |
| POST | /api/auth/register | No | 201 | 400, 409 |
| POST | /api/auth/login | No | 200 | 400, 401 |
| GET | /api/auth/me | Yes | 200 | 401 |
Middleware order: `express.json()` → request logger → `express.static('public')` → `/api` routers → 404 handler → error handler.
All route handlers are `async` with `try/catch` (or an asyncHandler) passing errors to `next(err)`.
Server must re-validate everything (reuse the same rules as logic.js) — client validation is not security.

## Design system
Palette (from the team's chosen palette):
```css
--orange:   #F44A22;  /* primary: buttons, active states, "Overdue" badge, focus ring on dark areas */
--orange-ink:#A82E15; /* orange for SMALL text, key numbers and focus ring on light areas */
--midnight: #161616;  /* header/nav background, headings, body text */
--silver:   #FEF8E8;  /* page background */
--grey:     #E4E2E3;  /* cards, table stripes */
--stone:    #A8AAAC;  /* decorative borders and dividers, disabled — NOT for text or input borders */
--muted:    #55585B;  /* secondary text, input borders (stone is too light) */
```
Accessibility: text on orange buttons is **midnight (#161616)**, not white (white on this orange is ~3.6:1, too low for small text).
Contrast (measured, Activity 4 review): plain orange is only 2.8:1 on grey, so never use it for text or the focus ring
on cards. orange-ink was #C2361A until A4, but that was 4.25:1 on grey (fails 4.5:1); #A82E15 is 5.3:1 on grey and
6.5:1 on silver. On midnight backgrounds use plain orange (5:1), not orange-ink (2.6:1).
Inputs are white (not grey) with a muted border, because forms sit inside grey cards (A1 decision).
Status badges: Paid = midnight on grey with a check icon; Partial = midnight on silver with orange border;
Unpaid = midnight on grey; Overdue = midnight on orange. Never rely on color alone — always show the word.

Look and feel: professional, clean, easy to understand for non-technical officers.
- Big, clear numbers (amount, collected, balance). One primary action per screen.
- Font: system UI stack or one Google Font (e.g. "Inter" or "Plus Jakarta Sans"), 16px base, generous spacing.
- Mobile-first responsive (most students use phones). Cards on mobile, table on desktop.
- Plain labels in English with short helper text; Filipino flavor allowed in friendly copy (e.g. empty states).
- Visible focus styles, labels on every input, inline error messages under fields, `aria-live` for errors.

## Git workflow
- Small commits with clear messages: `feat(a2): add computePenalty with input validation`.
- At the end of each activity (when the user confirms): commit, then
  `git tag activity-N` and `git push origin main --tags`.
- Before tagging, remind the user to take the screenshot for that activity and to add AI_LOG entries.

## AI_LOG.md
The user writes and approves AI_LOG entries (they must be honest and in the team's words).
When useful, draft a suggested entry at the end of a task in this format, for the user to edit:
`| # | Date | Member | Activity | Tool | What we asked | What the AI gave | Kept/Changed/Rejected | Why |`
Point out moments where an AI suggestion was wrong or rejected — the documentation needs at least one.

## When finishing each task
Give a short plain-language explanation of the key code (what each block does) so the user can explain it,
and list which rubric requirement(s) it satisfies and in which file.
