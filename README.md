# Sanction Tracker

A web system for DOrSU student organizations to post dues and sanctions, record who has paid (with OR number), and let members check their own payment status by student ID.

> ITPFE 1 — Web Systems and Technologies 2 · Final Project

## Team

| Name | Role |
|---|---|
| _Member 1_ | _Role_ |
| _Member 2_ | _Role_ |
| _Member 3_ | _Role_ |

## How to run

You need **Node.js 22.9 or newer** (`node --version`).

```bash
npm install     # first time only: downloads Express
npm start       # starts the server
```

Then open **http://localhost:3000**. The same server sends the pages and answers the API at `/api`.

- `npm run dev` does the same, but restarts the server automatically when you save a file.
- To use another port, copy `.env.example` to `.env` and change `PORT`.
- Data is kept **in memory** for now (Activity 5): restarting the server resets it to the sample data.
  A SQLite database is added in Activity 6.
- Live Server no longer works: the pages need the API, so always use `npm start`.

## API

| Method | Endpoint | Success | Errors |
|---|---|---|---|
| GET | `/api/fees?search=&category=&page=&limit=` | 200 | 400 |
| GET | `/api/fees/:id` (includes payments) | 200 | 400, 404 |
| POST | `/api/fees` | 201 | 400 |
| PUT | `/api/fees/:id` | 200 | 400, 404 |
| DELETE | `/api/fees/:id` (also deletes its payments) | 204 | 400, 404 |
| POST | `/api/fees/:id/payments` | 201 | 400, 404, 409 (OR number already used) |
| DELETE | `/api/payments/:id` | 204 | 400, 404 |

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
| `public/media/guide.mp4` | 1-minute screen recording of the app (H.264 MP4, 720p). |
| `public/media/guide.vtt` | Already written; edit the timings and lines to match what you say in the video. |
| `public/media/guide-poster.svg` | Optional: replace with a still frame from the video. |
