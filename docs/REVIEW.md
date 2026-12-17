# Activity 4 — Code Review and Clean-up

**Date:** 2026-12-18 · **Reviewed:** everything in `public/` at tag `activity-3`
**Checked against:** CLAUDE.md (MVC rules, design system, accessibility, error handling) and the course rubric.

## How we reviewed
- Read every HTML, CSS and JS file again from top to bottom.
- Searched for leftover references to deleted files, exports that nothing imports, and CSS classes not used anywhere.
- Calculated the colour contrast of every palette pair the pages actually use (WCAG formula).
- Checked that every value put into `innerHTML` is either escaped with `escapeHTML` or produced by our own code (numbers, dates, status words).
- After the fixes: ran 19 model checks (Node, fake localStorage) and 33 browser checks (headless Chrome: create, edit, delete, errors, focus, escaping). All pass.

## Problems found and fixed

| # | Area | Problem (before) | Fix (after) | Commit |
|---|---|---|---|---|
| 1 | Accessibility | Small orange text (`--orange-ink` #C2361A) was **4.25:1** on grey cards and table rows; normal text needs 4.5:1. The orange "Collected so far" number was **2.78:1** on its grey card; large text needs 3:1. | `--orange-ink` changed to #A82E15 (5.3:1 on grey, 6.5:1 on silver). The key number uses `--orange-ink`. | `9705f19` |
| 2 | Accessibility | The orange focus ring was **2.78:1** against grey cards, so keyboard users could barely see which input had focus (non-text contrast needs 3:1). | The focus ring is `--orange-ink` on light areas and bright orange on the dark header, hero and footer (5:1). | `2c41ea9` |
| 3 | Accessibility | After deleting a payment, the button that had focus was removed in the redraw, so keyboard focus jumped back to the top of the page. | After a delete, focus moves to the "Payments recorded" heading (`tabindex="-1"`). | `5793358` |
| 4 | Accessibility | The "fee not found" page had no `<h1>`, only a short message. | `FeeDetailView.renderError` shows an `<h1>`, the message and a "Back to all fees" button. | `e7465da` |
| 5 | Accessibility | The hint "Leave both at 0 if there is no late penalty" was not linked to its inputs, so screen readers never read it. | The hint has an id, and both penalty inputs point to it with `aria-describedby`. | `8dd7094` |
| 6 | Error handling | `model.js` changed `state` first and saved to localStorage second. If saving failed (storage full or blocked), the page still showed the change, although it was never saved. | New `save(fees, payments)` writes to localStorage first and only then changes `state`. A failed save leaves everything as it was. | `e2abd5a` |
| 7 | MVC | `state` was exported, and the controller read `model.state.fees` directly instead of going through the model's data-access functions. | `state` is private to `model.js`. The controller uses the new `model.getFees()`. | `c4b24a8` |
| 8 | Duplicate code | The category-tag markup (`category === 'Sanction' ? …`) was copied in `FeeListView` and `FeeDetailView`. | It moved into `views/helpers.js` as `categoryTagHTML()`, which both views use. | `e630c3c` |
| 9 | Duplicate code | `initDetailPage` repeated the same 3 lines (show error, hide list, hide form) in two places. | They are now one function, `showDetailError(message)`. | `041d31b` |
| 10 | Validation consistency | The Student name and OR number inputs had no `maxlength`, although `validatePayment` allows at most 100 and 30 characters. An officer could type a long value and only see the error after submitting. | `maxlength="100"` and `maxlength="30"` added, matching logic.js (title and description already had theirs). | `6e97689` |
| 11 | Unused code / comments | `ORG_NAME` in `data.js` was exported but never used. Three comments still described the Activity 1–2 page scripts that no longer exist. | `ORG_NAME` removed. Comments in `data.js`, `logic.js` and `validate.js` updated. | `d12fffa` |

## Checked, no change needed
| Area | What we checked | Result |
|---|---|---|
| MVC | Does any view import `model.js`? Does `model.js` touch the DOM? | No view imports the model. `model.js` has no DOM code (the only "document" is in a comment). |
| MVC | Does every view extend `View` and report actions through `addHandler…`? | Yes. Form views extend `FormView`, which extends `View`. |
| HTML escaping | Is every user-typed value escaped before `innerHTML`? | Yes. The values left unescaped are numbers, formatted dates, fixed status words, or text that was already escaped. Tested with a title containing `<img onerror>`. |
| Naming | camelCase functions and variables, PascalCase classes and view files, `addHandler…` and `control…` names | Consistent. |
| Unused CSS | Classes in `style.css` that no HTML or JS uses | None. The `badge--…` classes look unused but are built in code (`badge--${status}`). |
| Money and dates | Is every amount and date formatted with `Intl`? | Yes, only through `formatPeso` and `formatDate` in `format.js`. |
| Error handling | Does every controller action that can fail have a `try/catch` that shows the message? | Yes. |

## Known limits we decided to keep
- **Header and footer HTML are repeated on all 5 pages.** Without a server or build tool there is no simple way to share HTML. Inserting it with JavaScript would hide the navigation when JavaScript fails.
- **Field rules exist twice:** once as friendly messages in the form views, and again in `logic.js`. This is on purpose. The view rules give instant help under each field, and the `logic.js` rules are the real check that the server will reuse in Activity 5. Problem #10 made the limits match.
- **If deleting a payment fails, the error replaces the table** until the page is reloaded. This can only happen if the payment was already deleted in another tab, so we kept it simple.
- **The orange-ink colour now differs from CLAUDE.md** (#C2361A → #A82E15) because of problem #1. The design notes should be updated to match.
