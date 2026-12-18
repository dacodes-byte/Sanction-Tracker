<!--
  DRAFT for the ITPFE 1 documentation PDF.
  The official template was not in the repo, so the section titles below are our best match.
  Rename them to the exact template titles before exporting to PDF.
  Every "📷 SCREENSHOT" line marks where a picture goes. The images that already exist are linked;
  the one marked "TO TAKE" still needs to be captured.
-->

# Sanction Tracker

**A dues and sanctions tracker for DOrSU student organizations**

ITPFE 1 — Web Systems and Technologies 2 · Final Project
Davao Oriental State University

| | |
|---|---|
| Team | _[Team name / members — see Section 11]_ |
| Instructor | _[Instructor name]_ |
| Date submitted | _[Date]_ |
| GitHub repository | https://github.com/dacodes-byte/Sanction-Tracker |

---

## 1. Introduction

Every student organization in DOrSU collects money: membership dues, event fees, uniform fees and
sanctions for being absent or late at events. Most orgs still track this on paper lists and in group
chat messages. Lists get lost, names are copied wrong, and members often say *"nagbayad na ako!"*
("I already paid!") when there is no record to check.

**Sanction Tracker** is a web system that replaces the paper list. Org officers post each fee with
its amount and due date. When a student pays, the officer records the payment together with the
number on the **official receipt (OR number)**. Anyone can open a fee and see who has paid, who paid
only part, and who is overdue, so disputes can be settled by looking at the record.

The system **only records** payments. It does not take money online: there is no GCash, Maya or bank
connection. Members who paid by GCash, Maya or bank transfer can *tell* the officer by submitting the
reference number. The officer checks their own app and confirms or rejects it by hand (Section 7.7).

## 2. Objectives

1. Let officers post fees and sanctions with an amount, a due date and an optional late penalty.
2. Let officers record payments with the student's name, student ID and OR number, so every
   payment can be traced back to a paper receipt.
3. Compute each student's balance, late penalty and status (**Paid, Partial, Unpaid, Overdue**) automatically.
4. Let members check payment status without asking an officer.
5. Make sure only the officer who posted a fee can change it or its payments.
6. Let members report a GCash, Maya or bank payment with its reference number, so the officer can check
   it and record it without meeting the student in person.
7. Work well on phones, because most students use their phones.
8. Respect the Data Privacy Act (RA 10173): store only the student's name, student ID and payment data.

## 3. Scope and Users

| Role | What they can do |
|---|---|
| **Officer** | Register and log in. Create fees (with optional GCash, Maya and bank details). Edit or delete **their own** fees. Record and delete payments on **their own** fees. Confirm or reject online submissions on **their own** fees. |
| **Member** | Register and log in. Browse all fees and see each student's payment status and balance. Submit an online payment (method, quantity for item fees, amount, reference number) and see its status. Cannot change fees or payments. |
| **Visitor** (not logged in) | Browse fees and payment status, the same as a member. |

**Inside the scope:** fees, payments, penalties, status, search and filter, login and ownership, and
online payment *submissions* that the officer checks by hand.

**Outside the scope:** taking money through the app (no payment API or e-wallet connection),
checking reference numbers automatically, sending reminders by SMS or email, printing receipts,
and storing any other student data (address, phone number, grades).

## 4. Tools and Technologies

| Part | What we used | Why |
|---|---|---|
| Front end | HTML, CSS, vanilla JavaScript (ES modules) | Required by the course; no frameworks, so we understand every line |
| Server | Node.js + Express 5 (ES modules) | Serves the pages and the REST API from one place |
| Database | SQLite through `better-sqlite3` | One file, no cloud account, data survives a restart |
| Passwords | `bcrypt` | Stores only a slow, salted hash of each password |
| Login | JSON Web Tokens (`jsonwebtoken`) | The browser keeps a signed token and sends it with each request |
| Testing the API | `requests.http` with the VS Code **REST Client** extension | Every endpoint, success and failure |
| Version control | Git and GitHub, one tag per activity | Shows the project step by step |
| AI assistant | Claude Code | See Section 12 and `AI_LOG.md` |

## 5. System Design

### 5.1 Pages

The app is a multi-page app. Each page loads only `js/controller.js`, and the `<body data-page="…">`
attribute tells the controller which page it is on.

| Page | File | `data-page` |
|---|---|---|
| Fee list (home), with search and category filter | `index.html` | `list` |
| Fee detail: summary, payments table, record-payment form | `fee.html` | `detail` |
| Create / edit a fee | `fee-form.html` | `form` |
| Log in | `login.html` | `login` |
| Register | `register.html` | `register` |

### 5.2 MVC (Model–View–Controller)

```
  user clicks / types
        │
        ▼
   View  ──(addHandler… calls the handler)──►  Controller  ──►  Model  ──fetch──►  Express API  ──►  SQLite
        ▲                                         │
        └──────────── render() / update() ◄───────┘
```

- **Model** (`model.js`) keeps the app state and does all data access (fetch). It never touches the page.
- **Views** (`views/*.js`) draw HTML. Every view `extends View`. Views **never import the model**.
- **Controller** (`controller.js`) is the only file that imports both, and connects them.

Views report user actions with the publisher–subscriber pattern. The view only says "the form was
submitted"; the controller decides what that means:

```js
// FormView.js (shortened) — the view calls the controller's function after its own checks pass
addHandlerSubmit(handler) {
  this._form.addEventListener('submit', async (event) => {
    event.preventDefault();                       // stop the page from reloading
    if (!validateForm(this._form, this._rules)) return;
    button.disabled = true;                        // no double saving
    try { await handler(this.getData()); }
    finally { button.disabled = false; }
  });
}

// controller.js — the controller subscribes
paymentFormView.addHandlerSubmit((data) => controlAddPayment(feeId, data));
```

To avoid wiping what the user typed, the base `View` has an `update()` method that only changes the
text and attributes that are different, instead of redrawing everything:

```js
newElements.forEach((newEl, i) => {
  const currentEl = currentElements[i];
  if (newEl.isEqualNode(currentEl)) return;   // same → leave it alone
  // ...copy only the changed text and attributes
});
```

### 5.3 Folder structure

```
Sanction-Tracker/
  public/                 front end (served by Express)
    *.html                5 pages
    css/style.css
    js/  logic.js  format.js  validate.js  config.js  model.js  controller.js
         views/  View.js  FormView.js  NavView.js  FeeListView.js  FeeDetailView.js
                 SummaryView.js  PaymentListView.js  PaymentFormView.js  FeeFormView.js  AuthView.js
                 AccountDetailsView.js  SubmissionFormView.js  SubmissionListView.js  SubmissionReviewView.js
  server.js               starts Express (middleware order, routers)
  server/                 db.js  seed.js  store.js  sampleData.js  passwords.js  tokens.js  httpError.js
                          routes/  controllers/  middleware/
  requests.http           API tests
  docs/                   this document, REVIEW.md, screenshots
```

### 5.4 Design and accessibility

Colors come from the team palette. We measured the contrast of every pair we use:

| Name | Color | Used for |
|---|---|---|
| orange | `#F44A22` | Buttons, "Overdue" badge, focus ring on dark areas |
| orange-ink | `#A82E15` | Small orange text and focus ring on light areas (5.3:1 on grey) |
| midnight | `#161616` | Header, headings, body text, text on orange buttons |
| silver | `#FEF8E8` | Page background |
| grey | `#E4E2E3` | Cards, table stripes |
| muted | `#55585B` | Secondary text, input borders |

- Text on orange buttons is midnight, not white (white on this orange is too low-contrast).
- Status is never shown by color alone: every badge also shows the word (Paid, Partial, Unpaid, Overdue).
- Every input has a label, errors appear under the field, and messages use `aria-live`.
- Mobile first: cards on phones, a table on wider screens. Forms are one column on phones and two
  columns on laptops (see 7.10).

📷 **SCREENSHOT** — fee list on a phone and on a desktop: ![Fee list](Screenshots/a1-fee-list.png)

## 6. Database Design

The database has three tables. Column names use `snake_case`; the API turns them into `camelCase` JSON.

**users**

| Column | Type | Rule |
|---|---|---|
| id | INTEGER | Primary key |
| name | TEXT | Required |
| email | TEXT | Required, unique (upper/lower case does not matter) |
| password_hash | TEXT | bcrypt hash, never the real password |
| role | TEXT | `officer` or `member` |
| org_name | TEXT | Required for officers |

**fees**

| Column | Type | Rule |
|---|---|---|
| id | INTEGER | Primary key |
| title, description | TEXT | Title required |
| category | TEXT | Membership Due, Event Fee, Uniform, Sanction or Other |
| amount | REAL | Greater than 0 |
| due_date | TEXT | `YYYY-MM-DD` |
| penalty_per_day, penalty_cap | REAL | 0 or more (cap 0 = no cap) |
| gcash_account, maya_account, bank_account | TEXT | Optional; empty = this fee does not take that method |
| allow_quantity | INTEGER | 1 = students may buy more than one (only Uniform or Other fees); 0 = one per student |
| owner | INTEGER | **Foreign key → users(id)** |

**payments**

| Column | Type | Rule |
|---|---|---|
| id | INTEGER | Primary key |
| fee_id | INTEGER | **Foreign key → fees(id), ON DELETE CASCADE** |
| student_name | TEXT | Required |
| student_id | TEXT | Format `YYYY-NNNN`, e.g. `2024-0123` |
| amount_paid | REAL | Greater than 0 |
| paid_date | TEXT | `YYYY-MM-DD` |
| or_number | TEXT | Unique (upper/lower case does not matter) |
| recorded_by | INTEGER | Foreign key → users(id) |

**payment_submissions** (online payments waiting to be checked)

| Column | Type | Rule |
|---|---|---|
| id | INTEGER | Primary key |
| fee_id | INTEGER | **Foreign key → fees(id), ON DELETE CASCADE** |
| submitted_by | INTEGER | Foreign key → users(id): the member who sent it |
| student_name, student_id | TEXT | Same rules as payments |
| method | TEXT | GCash, Maya or Bank transfer |
| quantity | INTEGER | 1 or more (always 1 unless the fee allows quantity) |
| amount | REAL | Exactly the fee amount × quantity |
| reference_number | TEXT | Unique among Pending and Confirmed (case does not matter) |
| status | TEXT | Pending (start), Confirmed or Rejected |
| reject_reason | TEXT | Filled in when rejected |
| payment_id | INTEGER | Foreign key → payments(id): the payment made on Confirm |

**Relationships:** one officer has many fees; one fee has many payments and many submissions.

```
users 1 ──< fees 1 ──< payments
                    1 ──< payment_submissions ──(on Confirm)──> payments
```

Part of `server/db.js`:

```sql
CREATE TABLE IF NOT EXISTS payments (
  id           INTEGER PRIMARY KEY,
  fee_id       INTEGER NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
  ...
  amount_paid  REAL    NOT NULL CHECK (amount_paid > 0),
  or_number    TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  recorded_by  INTEGER NOT NULL REFERENCES users(id)
);
```

- `PRAGMA foreign_keys = ON` makes SQLite really check the foreign keys.
- `ON DELETE CASCADE` deletes a fee's payments when the fee is deleted.
- `COLLATE NOCASE` means `OR-0001` and `or-0001` count as the same OR number.

`npm run seed` fills the database with sample data: one officer, one member, 6 fees and 11 payments.
All names and student IDs are made up.

## 7. Features and Development (per activity)

We built the project in six activities. Each one ends with a Git tag, so the teacher can open the
project exactly as it was at that step.

| Activity | What we built | Git tag |
|---|---|---|
| A1 — HTML, CSS, forms | 5 semantic pages, mobile-first CSS, sample data, image and video with captions, form checks | [activity-1](https://github.com/dacodes-byte/Sanction-Tracker/tree/activity-1) |
| A2 — JavaScript logic | Pure business rules in `logic.js`, money and date formatting with `Intl` | [activity-2](https://github.com/dacodes-byte/Sanction-Tracker/tree/activity-2) |
| A3 — MVC | Model, views, controller; forms save data; HTML escaping | [activity-3](https://github.com/dacodes-byte/Sanction-Tracker/tree/activity-3) |
| A4 — Review and clean-up | 11 problems found and fixed, `docs/REVIEW.md` | [activity-4](https://github.com/dacodes-byte/Sanction-Tracker/tree/activity-4) |
| A5 — REST API | Express server, CRUD API, middleware, `requests.http`; model uses `fetch` | [activity-5](https://github.com/dacodes-byte/Sanction-Tracker/tree/activity-5) |
| A6 — Database and login | SQLite, bcrypt, JWT, owner-only changes (403), seed script | [activity-6](https://github.com/dacodes-byte/Sanction-Tracker/tree/activity-6) |
| After A6 — Online payment option | Members submit GCash, Maya or bank reference numbers; the owner confirms or rejects | _[not tagged yet — add the link if we tag it]_ |

### 7.1 Activity 1 — Pages and forms

We wrote five semantic HTML pages (`header`, `nav`, `main`, `section`, `footer`) and one mobile-first
stylesheet. Forms check each field before sending and show the error under the field.

📷 **SCREENSHOT** — form showing errors under the fields: ![Form errors](Screenshots/a1-form-errors.png)

### 7.2 Activity 2 — Business rules in JavaScript

All the rules live in `public/js/logic.js` as **pure functions** (no page code). Each one checks its
inputs and **throws an Error** with a clear message; the page catches it and shows the message.

```js
// Late penalty: days late × rate per day, but not more than the cap (0 = no cap)
export const computePenalty = (dueDate, paidDate, ratePerDay, cap = 0) => {
  const dueDay = toDayNumber(dueDate, 'Due date');
  const paidDay = toDayNumber(paidDate, 'Paid date');
  requireNonNegative(ratePerDay, 'Penalty per day');
  requireNonNegative(cap, 'Penalty cap');

  const daysLate = Math.max(0, paidDay - dueDay); // on time → 0 days late
  const penalty = daysLate * ratePerDay;
  return roundMoney(cap > 0 ? Math.min(penalty, cap) : penalty);
};

// Fully paid wins; otherwise past the due date is Overdue; otherwise Partial or Unpaid
export const getPaymentStatus = (amountDue, totalPaid, dueDate, today) => {
  ...
  if (roundMoney(totalPaid) >= roundMoney(amountDue)) return 'Paid';
  if (isPastDue) return 'Overdue';
  if (totalPaid > 0) return 'Partial';
  return 'Unpaid';
};
```

Money is always shown as Philippine peso, and dates in the Philippine format:

```js
const pesoFormatter = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
export const formatPeso = (amount) => pesoFormatter.format(amount);   // 250 → "₱250.00"
```

📷 **SCREENSHOT** — fee page with balance, penalty and status badges: ![Fee status](Screenshots/a2-fee-status.png)

### 7.3 Activity 3 — MVC and saving data

We split the code into model, views and controller (see Section 5.2). Forms now save data. Everything
a user types is escaped before it is put into the page, so a title like `<img onerror=…>` shows as
plain text and does not run:

```js
export const escapeHTML = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
```

📷 **SCREENSHOT** — recording a payment (the summary updates, the form keeps working): ![Record payment](Screenshots/a3-record-payment.png)

### 7.4 Activity 4 — Code review

See Section 9.

📷 **SCREENSHOT** — `docs/REVIEW.md` before/after table: ![Review](Screenshots/a4-review.png)

### 7.5 Activity 5 — Express REST API

`server.js` adds the middleware in this order:

```js
app.use(express.json());                                  // 1. read JSON bodies
app.use(logger);                                          // 2. log each request
app.use(express.static(path.join(import.meta.dirname, 'public'))); // 3. send the pages
app.use('/api/fees', feeRoutes);                          // 4. the API
app.use('/api/payments', paymentRoutes);
app.use('/api/auth', authRoutes);
app.use(notFound);                                        // 5. nothing matched → 404
app.use(errorHandler);                                    // 6. every error → JSON
```

Every handler is `async` and passes errors to `next(error)`. The server checks all data again with the
**same** `logic.js` functions the browser uses, because checks in the browser are not security.
Only `model.js` had to change on the front end: it now uses `fetch` instead of localStorage.

📷 **SCREENSHOT** — API response for `GET /api/fees`: ![API fees](Screenshots/a5-api-fees.png)

### 7.6 Activity 6 — Database and login

The in-memory data was replaced by SQLite (Section 6), and we added accounts:

- **Register / log in** → the server answers with a JWT. The browser saves it and sends
  `Authorization: Bearer <token>` with every request.
- **`requireAuth`** answers **401** when the token is missing, fake or expired.
- **`requireOfficer`** answers **403** when a member tries to create a fee.
- **`requireOwnFee`** answers **403** when an officer tries to change someone else's fee:

```js
// Find the fee (404) and check that the logged-in user created it (403)
export const requireOwnFee = async (id, user) => {
  const fee = await requireFee(id);
  if (fee.ownerId !== user.id) {
    throw httpError(403, 'Only the officer who posted this fee can change it or its payments.');
  }
  return fee;
};
```

The pages also hide Edit, Delete and the payment form from anyone who is not the owner. On the home page,
officers see **"Post a new fee"** in the hero, while members and visitors see **"View my dues"**, which
scrolls down to the "Current dues and sanctions" list (`HeroView.js`). The "New fee" menu link and the
"Post the first fee" button are also shown to officers only. That is only
for a clean screen; the server is what really blocks them.

📷 **SCREENSHOT** — fee page logged in as the officer (Edit / Delete visible): ![Officer](Screenshots/a6-officer-login.png)

📷 **SCREENSHOT** — the same fee page logged in as the member (no Edit / Delete, message instead of the form): ![Member](Screenshots/a6-member-view.png)

📷 **SCREENSHOT** — the Register page: ![Register page](Screenshots/a6-register.png)

### 7.7 After Activity 6 — Online payment option (manual verification)

Many students pay by GCash or Maya, not cash. We added a way to report those payments **without**
connecting to any payment service. No money goes through the app; it only keeps a record.

1. On the fee form, the officer can type the org's **GCash, Maya and bank details**. An empty box means
   the fee does not take that method.
2. On the fee page, a member sees **"Where to send"**, pays in their own app, then submits the method,
   amount and **reference number**. It starts as **Pending**.
3. The officer who owns the fee sees **"Online payments to check"**. After finding the reference number
   in their own app, they either **Confirm** it (and give the OR number they issue; it becomes a normal
   payment) or **Reject** it with a reason the member can read.

The rules are in `logic.js`, as a pure function that throws, the same as the other rules:

```js
export const PAYMENT_METHODS = ['GCash', 'Maya', 'Bank transfer'];

export const validateSubmission = (data, fee) => {
  ...
  const method = cleanText(data.method);
  if (!PAYMENT_METHODS.includes(method)) {
    throw new Error(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}.`);
  }
  const amount = toNumber(data.amount);
  requirePositive(amount, 'Amount');                     // amount > 0
  const total = expectedTotal(fee.amount, quantity);     // see 7.8
  if (Math.round(amount * 100) !== Math.round(total * 100)) {
    throw new Error(`Amount must be exactly ${formatPeso(total)}...`);
  }
  const referenceNumber = cleanText(data.referenceNumber);
  if (referenceNumber === '') throw new Error('Reference number is required.');
  ...
};
```

A reference number can be used only once. The database checks this too, with a *partial* unique index.
Rejected submissions do not count, so a member can fix a mistake and send the same reference again:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_reference
  ON payment_submissions(reference_number COLLATE NOCASE) WHERE status <> 'Rejected';
```

Confirming does two things: it records a payment and marks the submission Confirmed. They run in **one
transaction**, so if the OR number is already used, nothing changes:

```js
const confirmTransaction = db.transaction((submission, orNumber, reviewerId) => {
  // 1. INSERT INTO payments ... (copied from the submission, with the OR number)
  // 2. UPDATE payment_submissions SET status = 'Confirmed', payment_id = ... WHERE id = ...
});
```

Who may do what: only **members** can submit (an officer gets **403**), and only the **officer who owns
the fee** can confirm or reject (anyone else gets **403**). Confirming or rejecting twice gives **409**.
A member sees only their own submissions, never other students' reference numbers.

📷 **SCREENSHOT** — fee page as the member: "Where to send", the submit form and "Your submissions": ![Pay online as a member](Screenshots/online-member.png)

📷 **SCREENSHOT** — fee page as the officer: "Online payments to check" with Confirm / Reject: ![Online payments to check](Screenshots/online-review.png)

### 7.8 Quantity for item fees, and the new student ID format

**Quantity.** Some fees are items, like an org shirt or a lanyard, and a student may want two. On the
fee form the officer can tick **Allow quantity**. The box only works for **Uniform** and **Other** (merch)
fees; for dues, event fees and sanctions it is disabled, and the server refuses it too (400).

On the Pay online form, a fee that allows quantity shows a **Quantity** box, and the form shows
**"Total to send: ₱900.00 (₱450.00 × 2)"** while the member types. The amount sent must be **exactly**
amount × quantity, not one centavo more or less. Fees without quantity count as quantity 1, so their
amount must be exactly the fee amount.

We compare money in whole **centavos**, because computers store decimals like 0.1 slightly wrong
(in JavaScript, `0.1 * 3` is `0.30000000000000004`):

```js
export const expectedTotal = (feeAmount, quantity) => {
  requirePositive(feeAmount, 'Fee amount');
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Quantity must be a whole number of 1 or more.');
  return (Math.round(feeAmount * 100) * quantity) / 100;   // 450 × 2 → 90000 centavos → 900
};
```

The same `validateSubmission` runs in the browser (`model.js`) and on the server
(`submissionController.js`), so a wrong total gets **400** even if someone skips the form. The quantity
is saved with the submission, and the officer sees "Quantity: 2 (₱450.00 each)" before confirming.

**Student ID.** The format changed from YYYY-NNNNN to **YYYY-NNNN** (e.g. `2024-0123`):

```js
export const STUDENT_ID_PATTERN = /^\d{4}-\d{4}$/; // year, dash, 4 digits
```

Older database files had IDs like `2024-01234`. All of them had a 0 after the dash, so when the server
starts, `db.js` drops that 0 (`2024-01234` → `2024-1234`) and nothing is lost.

📷 **SCREENSHOT — TO TAKE** — Pay online form for the polo shirt with Quantity 2 and "Total to send: ₱900.00 (₱450.00 × 2)": `Screenshots/quantity-total.png`

📷 **SCREENSHOT** — fee form with "Allow quantity" ticked (Uniform): ![Allow quantity on the fee form](Screenshots/quantity-fee-form.png)

### 7.9 Home page for first-time visitors

We redesigned the home page (`index.html`) so a first-time visitor understands the system quickly.
The API did not change; everything is worked out in the browser from the fees the page already loads.

- **Hero.** A clearer headline ("Know who has paid, without the paper list.") and one line on what the
  system does. The buttons depend on who is looking:

  | Who | Hero buttons |
  |---|---|
  | Visitor (not logged in) | **Log in**, **Create account**, and a "See current dues" link |
  | Member | **View my dues** (scrolls down to the fee list) |
  | Officer | **Post a new fee** and **See all fees** |

- **How it works.** Three numbered steps: an officer posts a fee, students pay (in person or by GCash,
  Maya or bank transfer), and the officer confirms. It is shown only to visitors and hidden after login.
- **Summary cards** (logged-in users only): fees posted, due soon (within 7 days) and past due date.
  Officers also see how many fees they posted.
- **Easier fee cards.** Each card has a due status badge (**Open**, **Due soon** or **Past due**) next
  to the category, and a short line under the due date such as "tomorrow" or "18 days ago".

The rules are pure functions in `logic.js` (no page code), so they can be tested on their own:

```js
export const getFeeDueStatus = (dueDate, today) => {
  const days = daysUntilDue(dueDate, today);
  if (days < 0) return 'Past due';
  if (days <= DUE_SOON_DAYS) return 'Due soon'; // DUE_SOON_DAYS = 7
  return 'Open';
};
```

"In 3 days" comes from `Intl.RelativeTimeFormat` in `format.js`. The page uses three new views,
`HeroView`, `HowItWorksView` and `HomeSummaryView`. Like every view they extend `View` and never
import the model; the controller tells them who is logged in.

We wrote **Past due** on fee cards, not "Overdue". In our app "Overdue" means a *student* still owes
money. A fee past its due date may already be fully paid, so "Overdue" on the whole fee would be wrong.

📷 **SCREENSHOT** — home page as a visitor on a laptop (hero buttons, How it works, fee cards with badges): ![Home page for a visitor](Screenshots/home-visitor.png)

📷 **SCREENSHOT** — home page as a member on a phone (View my dues, summary cards): ![Home page for a member on a phone](Screenshots/home-member-phone.png)

### 7.10 Desktop forms and editing the due date

On phones every form is one column. From **900px** (laptop width) the forms look like desktop website
forms: the form card is wider (880px instead of 560px) and related fields sit side by side.

| Form | Side by side on a laptop | Full width |
|---|---|---|
| Post / edit fee | Title + Category, Amount + Due date, Per day late + Maximum penalty, GCash + Maya | Allow quantity, Description, Bank transfer |
| Record a payment | Student name + Student ID, Amount paid + Date paid | OR number |
| Pay online | Student name + Student ID, Payment method + Reference number, Quantity + Amount sent | "Total to send" line |
| Register | Full name + Email, I am a… + Organization name, Password + Confirm password | — |
| Log in | Email + Password | — |

Each pair is wrapped in a `.field-row`, a CSS grid that only gets two columns on wide screens:

```css
.field-row { display: grid; gap: 0 var(--space-3); }   /* phone: one column */

@media (min-width: 900px) {
  .form-page { max-width: 880px; }
  .field-row { grid-template-columns: 1fr 1fr; }        /* laptop: two columns */
}
```

We moved each hint (for example "Format: YYYY-NNNN") from above its box to **under** it. If only one
box in a pair has a hint, the two boxes still line up. On a laptop, the record-payment form now sits
under the payments table instead of in a narrow side column, so it has room for two columns.

**Editing the due date.** We checked that the owner can change a fee's due date with **Edit**. Members
see the new date, the new badge (Open, Due soon or Past due) and "in 2 days" the next time they open
or reload the page. The fee page only showed the date, so we added the same badge and "in 3 days"
under it (`SummaryView.js`, using `getFeeDueStatus` and `daysUntilDue` from `logic.js`).

📷 **SCREENSHOT** — the edit fee form on a laptop (two columns): ![Fee form on a laptop](Screenshots/forms-laptop.png)

📷 **SCREENSHOT** — the same form on a phone (one column): ![Fee form on a phone](Screenshots/forms-phone.png)

## 8. API Documentation

Base URL: `http://localhost:3000/api`. Errors always come back as `{ "error": "message" }`.

| Method | Endpoint | Login needed | Success | Errors |
|---|---|---|---|---|
| GET | `/api/fees?search=&category=&page=&limit=` | No | 200 | 400 |
| GET | `/api/fees/:id` (includes payments) | No | 200 | 400, 404 |
| POST | `/api/fees` | Officer | 201 | 400, 401, 403 |
| PUT | `/api/fees/:id` | Owner | 200 | 400, 401, 403, 404 |
| DELETE | `/api/fees/:id` (also deletes its payments) | Owner | 204 | 400, 401, 403, 404 |
| POST | `/api/fees/:id/payments` | Owner of the fee | 201 | 400, 401, 403, 404, 409 |
| DELETE | `/api/payments/:id` | Owner of the fee | 204 | 400, 401, 403, 404 |
| POST | `/api/auth/register` | No | 201 | 400, 409 |
| POST | `/api/auth/login` | No | 200 | 400, 401 |
| GET | `/api/auth/me` | Yes | 200 | 401 |
| GET | `/api/fees/:id/submissions` | Yes (owner: all; others: their own) | 200 | 400, 401, 404 |
| POST | `/api/fees/:id/submissions` | Member | 201 | 400, 401, 403, 404, 409 |
| POST | `/api/submissions/:id/confirm` | Owner of the fee | 200 | 400, 401, 403, 404, 409 |
| POST | `/api/submissions/:id/reject` | Owner of the fee | 200 | 400, 401, 403, 404, 409 |

What the status codes mean in our app:

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | OK / created / deleted (no body) |
| 400 | The data is wrong (e.g. amount 0, student ID `23-1234`, broken JSON) |
| 401 | Not logged in, or the token is fake or expired |
| 403 | Logged in, but not allowed (a member, or not the owner of the fee) |
| 404 | No fee or payment with that id, or an unknown route |
| 409 | The OR number, email or reference number is already used, or the submission was already confirmed/rejected |

Example request from `requests.http` (a 403 case):

```http
### 403 — another officer cannot edit this fee
PUT {{baseUrl}}/fees/{{createFee.response.body.$.id}}
Content-Type: application/json
Authorization: Bearer {{registerOtherOfficer.response.body.$.token}}

{ "title": "Taken over", "category": "Other", "amount": 1, "dueDate": "2027-02-15" }
```

## 9. Testing and Code Review

### 9.1 API tests (`requests.http`)

`requests.http` has **81 requests** covering every endpoint, with both success and failure cases
(400, 401, 403, 404, 409), including 26 for online payments and 7 for quantity. Run them from top to
bottom in VS Code with REST Client. All 81 return the
expected status code, also when run a second time.

📷 **SCREENSHOT** — REST Client showing a 403 response: ![REST Client 403 response](Screenshots/a6-requests-403.png)

### 9.2 Other checks we ran

| Activity | What we tested | Result |
|---|---|---|
| A2 | Business rules in `logic.js` (normal values and invalid values that must throw) | 34 / 34 pass |
| A4 | Model checks + browser checks (create, edit, delete, errors, focus, escaping) | 19 / 19 and 33 / 33 pass |
| A5 | API status codes; browser test through the server | 27 / 27 and 34 / 34 pass |
| A6 | API with login: 401, 403, 404, 409, ownership | 49 / 49 pass |
| A6 | Data is still there after restarting the server | Pass |
| A6 | Browser test as visitor, member, officer and a second officer | 34 / 34 pass, no console errors |
| Online pay | API: submit, list, confirm, reject, 401 / 403 / 409, account details | 39 / 39 pass |
| Online pay | Browser test: visitor, member submits, owner confirms and rejects, phone width | 37 / 37 pass, no console errors |
| Online pay | Upgrading an older database file (the 3 new fee columns are added, data kept) | Pass |
| Quantity | API: exact total, centavos off, quantity 0 / 2.5, quantity on a one-per-student fee, Sanction with quantity | 21 / 21 pass |
| Quantity | Browser test: checkbox follows the category, live total, wrong amount refused, officer sees quantity | 26 / 26 pass, no console errors |
| Student ID | Old 5-digit IDs refused (400); older database IDs converted on start | Pass |
| Home page | Browser test as visitor, member and officer at phone (375 px) and laptop (1280 px) width: right buttons, steps, summary numbers match the badges, nothing wider than the screen | 23 / 23 pass, no console errors |
| Forms | All 5 forms at 1280, 900, 899 and 375 px: pairs side by side and lined up on laptops, stacked on phones, long fields full width, errors under the right field; officer moves a due date 3 times and the member sees the new date and badge on the home page and fee page | 75 / 75 pass, no console errors |

### 9.3 Code review (Activity 4)

In Activity 4 we reviewed all our code against CLAUDE.md and the rubric and fixed 11 real problems,
each in its own commit. The full table is in [`docs/REVIEW.md`](REVIEW.md). Some examples:

| Problem (before) | Fix (after) | Commit |
|---|---|---|
| Small orange text was only 4.25:1 on grey cards (needs 4.5:1) | New `--orange-ink` #A82E15 (5.3:1) | `9705f19` |
| After deleting a payment, keyboard focus jumped to the top of the page | Focus moves to the "Payments recorded" heading | `5793358` |
| The page showed a change even when saving had failed | Save first, then change the state | `e2abd5a` |
| The controller read `model.state` directly (breaks MVC) | `state` is private; added `model.getFees()` | `c4b24a8` |
| The same category-tag code was copied in two views | Moved to `views/helpers.js` | `e630c3c` |

## 10. Security and Privacy

| Risk | What we did |
|---|---|
| Stolen passwords | Only bcrypt hashes are stored (10 rounds, with salt). The hash is never sent to the browser. |
| Guessing which emails have accounts | Login gives the same message, "Wrong email or password.", for both cases. |
| Fake or changed tokens | Tokens are signed with `JWT_SECRET` and expire after 1 day. Any change makes them invalid (401). |
| Changing someone else's fee | The server checks the owner on every change (403), even if the buttons are hidden. |
| SQL injection | Every query uses `?` / `@name` placeholders; we never build SQL from user text. |
| Cross-site scripting (XSS) | Everything a user types is escaped with `escapeHTML` before it goes into the page. |
| Secrets in GitHub | `JWT_SECRET` is in `.env`, which is in `.gitignore`. Only `.env.example` is committed. The database file is not committed either. |
| Data Privacy Act (RA 10173) | We store only the student's name, student ID and payment data. Sample data uses made-up names and account numbers. A member sees only their own online submissions, not other students' reference numbers. |
| Fake online payment claims | A submission is never counted until the owner checks it in their own GCash, Maya or bank app and confirms it. The page reminds members that the org never asks for a PIN or OTP. |

**Known limits:** a token stays valid until it expires (there is no server-side logout), the guide
video and hero photo are still placeholders, and there is no "forgot password" feature. Reference
numbers are checked by a person, not automatically, and a confirmed payment's date is the day the member
submitted it. Online payments must be the exact amount, so a member cannot pay part of a fee (or a late
penalty) online; the officer records those by hand.

## 11. Team Members and Contributions

| Member | Role | Contributions |
|---|---|---|
| _[Name]_ | _[Role]_ | _[What they did]_ |
| _[Name]_ | _[Role]_ | _[What they did]_ |
| _[Name]_ | _[Role]_ | _[What they did]_ |

## 12. AI Use and Reflection

We used **Claude Code** as a coding assistant in every activity. All entries are in
[`AI_LOG.md`](../AI_LOG.md). We did not accept the AI's output blindly: we tested it, read it, and
changed it when it was wrong or did not fit our project.

| Activity | What the AI gave | What we did | Why |
|---|---|---|---|
| A1 | Pages and CSS with grey inputs (from our design notes) | **Changed** to white inputs | Grey inputs disappeared inside grey cards |
| A2 | `summarizeCollection` with an extra `today` argument | **Kept** after checking | A pure function should not read the clock |
| A3 | A 7-column payments table | **Changed** to 6 columns (Date + OR = "Receipt") | It was too cramped on a laptop |
| A4 | Review of our code | **Found its own mistake**: an A1 comment said orange was fine for a number, but it was only 2.78:1 | We measured the contrast and changed the color |
| A5 | Async fetch model | **Changed** the controller too | `fetch` is async, so not only the model could change |
| A6 | A comment saying better-sqlite3 rejects extra values | **Rejected** | We tested it and it was wrong |
| Online pay | Two rules we did not ask for: rejected reference numbers can be reused, and Confirm needs an OR number | **Kept** | Reusing a rejected reference lets a member fix a mistake; the OR number keeps every payment traceable to a receipt |
| Quantity | A warning that the exact-amount rule stops partial and penalty payments online | **Kept** the exact-amount rule | Partial payments are recorded by the officer in person |
| Home page | Due status badges for each fee card | **Changed** "Overdue" to "Past due" | "Overdue" means a student still owes; a fee past its due date may already be fully paid |
| Forms | A test saying the fee page did not show the new due date | **Rejected** the test, not the app | The test looked in the wrong part of the page; the date was there, only the badge was missing, which we then added |

**What we learned:** the AI is fast at writing code, but it can be confidently wrong (wrong comments,
wrong contrast claims). Testing each claim ourselves and reading every line was the only way to be
sure, and it is also why we can now explain the code.

## 13. Signatures

| Name | Signature | Date |
|---|---|---|
| _[Member name]_ | ______________________ | ________ |
| _[Member name]_ | ______________________ | ________ |
| _[Member name]_ | ______________________ | ________ |
| _[Instructor]_ | ______________________ | ________ |
