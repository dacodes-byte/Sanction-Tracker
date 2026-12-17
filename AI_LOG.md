# AI Log

Record of how AI tools were used in this project. Entries are written and approved by the team.

| # | Date | Member | Activity | Tool | What we asked | What the AI gave | Kept/Changed/Rejected | Why |
|---|---|---|---|---|---|---|---|---|
| 1 | 2026-12-18 | Miques Vajay Malintad | A1 | Claude Code | Build Activity 1 pages, CSS, sample data, form validation | 5 HTML pages, a mobile-first stylesheet, a shared validate.js, placeholder media | Changed | Our design notes said grey input backgrounds, but inside grey cards the inputs disappeared, so we used white inputs with darker borders for contrast |
| 2 | 2026-12-18 | Miques Vajay Malintad | A2 | Claude Code | Create logic.js with pure functions (balance, penalty, status, summary, validation) that throw errors, and use them in the pages with try/catch | logic.js with 8 exported functions, two-step form validation, a balance/status column and a progress bar on the fee page | Changed | We asked for summarizeCollection(fee, payments), but the AI added a "today" argument because the penalty depends on the current date and a pure function should not read the clock. We checked the penalty rule (it runs until the fee amount is fully paid) against how our org charges penalties before keeping it. |
