# Stubly – Event Ticket Booking System

A full-stack event ticket booking application built test-first for the Incubyte TDD kata.
Users register, browse and search upcoming events, book tickets and cancel bookings.
Admins add, edit and delete events and add seats.

| Layer    | Technology |
| -------- | ---------- |
| Backend  | Node.js, TypeScript, Express, SQLite (better-sqlite3), JWT, bcrypt, zod |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router |
| Testing  | Vitest, Supertest (API), React Testing Library (UI), V8 coverage |

![Events dashboard](docs/screenshots/02-events.png)

---

## Contents

- [Features](#features)
- [Business rules](#business-rules)
- [Running locally](#running-locally)
- [API reference](#api-reference)
- [Project structure and design](#project-structure-and-design)
- [Testing and test report](#testing-and-test-report)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Features

**Users**
- Register and log in (JWT, passwords hashed with bcrypt).
- A dashboard of upcoming events, soonest first.
- Search and filter by name, venue, category, date range and price range.
- Each event is shown as a ticket with a **Book** control to choose how many tickets to book. The button is disabled when the event is sold out or has already started.
- **My bookings**: every booking with its status, the total paid and a **Cancel** button while cancelling is still allowed.

**Admins**
- Add, edit and delete events.
- Add seats to an event.
- Admins cannot self-register. The admin account is created from environment variables when the server starts.

## Business rules

All of these are enforced by the API and covered by tests (`backend/tests`).

| Rule | Behaviour |
| ---- | --------- |
| Unique event code | Creating or updating an event with a code that already exists returns `409 DUPLICATE_EVENT_CODE`. Codes are stored upper-case, so `rock-1` and `ROCK-1` clash. |
| Ticket count | Must be a whole number ≥ 1 (`400 VALIDATION_ERROR`) and ≤ seats available (`409 NOT_ENOUGH_SEATS`). Seats are unchanged when a request is rejected. |
| No past events | An event cannot be booked once its start time has passed (`409 EVENT_STARTED`). New events must be scheduled in the future. |
| Booking record | Stores the user, event, number of tickets, ticket price at booking time, total price (price × tickets), booking time and status (`confirmed` / `cancelled`). Later price changes do not affect existing bookings. |
| Cancellation | Only the user who made the booking can cancel it (`403`), and only before the event starts (`409 EVENT_STARTED`). Cancelling sets the status to `cancelled`, records the time and returns the tickets to the event. A booking cannot be cancelled twice (`409 ALREADY_CANCELLED`). |
| No overselling | The seat decrement is a single conditional `UPDATE … WHERE seats_available >= ?` inside a transaction with the booking insert, so concurrent bookings cannot push seats below zero. |

Prices are stored as integer paise to avoid floating-point rounding errors.

---

## Running locally

### Prerequisites
- Node.js 20 or newer (developed on Node 22) and npm.
- No database server is needed: SQLite stores data in a file (`backend/data/events.db`), created automatically.

### 1. Backend (API on http://localhost:4000)

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run seed                # optional: creates the admin and 8 sample events
npm run dev                 # starts the API with auto-reload
```

Default admin login (change it in `.env`):

```
Email:    admin@example.com
Password: Admin@12345
```

Other scripts: `npm test`, `npm run test:coverage`, `npm run build` and then `npm start`.

### 2. Frontend (app on http://localhost:5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite forwards `/api` requests to `http://localhost:4000`, so no extra configuration is needed. For a separate production deployment, set `VITE_API_URL` (see `frontend/.env.example`) and set `CORS_ORIGIN` in the backend `.env`.

Other scripts: `npm test`, `npm run test:coverage`, `npm run build`.

### Environment variables (backend)

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `PORT` | `4000` | API port |
| `DATABASE_FILE` | `./data/events.db` | SQLite file location |
| `JWT_SECRET` | none (required) | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `CORS_ORIGIN` | `*` | Allowed frontend origin |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | see `.env.example` | Admin account created on start-up |

---

## API reference

Every endpoint except register and login needs `Authorization: Bearer <token>`.
Errors always have the shape `{ "error": { "code": "…", "message": "…" } }`.

| Method | Path | Access | Description |
| ------ | ---- | ------ | ----------- |
| POST | `/api/auth/register` | Public | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | User | Upcoming events, soonest first |
| GET | `/api/events/search` | User | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` (all optional; without `from`, only upcoming events are searched) |
| GET | `/api/events/:id` | User | One event |
| POST | `/api/events` | Admin | Create: `{ code, name, venue, category, dateTime, ticketPrice, seatsAvailable }` |
| PUT | `/api/events/:id` | Admin | Update any subset of the fields above |
| DELETE | `/api/events/:id` | Admin | Delete the event and its bookings |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | User | `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | User | Your bookings, newest first |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel your booking |

Categories: `concert`, `conference`, `sports`, `theatre`, `comedy`, `workshop`, `other`.

---

## Project structure and design

```
backend/
  src/
    app.ts            composition root: wires repositories → services → routes
    server.ts         reads .env, opens the database, seeds the admin, starts listening
    db/               SQLite connection and schema
    repositories/     SQL only (users, events, bookings)
    services/         business rules (auth, events, bookings), no HTTP knowledge
    routes/           thin Express handlers: validate input → call service → respond
    middleware/       JWT authentication, admin guard, error handler
    validation/       zod schemas for every request body and query
    errors/           AppError hierarchy mapped to HTTP status codes
  tests/              API tests written before each feature
frontend/
  src/
    api/              fetch client and one function per endpoint
    auth/             session context (token + user, persisted to localStorage)
    components/       EventTicket, BookingRow, SearchFilters, EventForm, …
    pages/            Events, My bookings, Login, Register, Event editor
    lib/              formatting and event-status rules (sold out, started, cancellable)
docs/                 screenshots and test output
prompts/              AI chat history for this assessment
```

Design decisions:
- **Layered backend (SOLID).** Each layer has one job, and dependencies are passed in through constructors (for example `new BookingService(bookingRepo, eventRepo, clock)`), so every piece can be replaced in tests.
- **Injectable clock.** "Now" is passed into the services, so rules like "cannot book a past event" are tested deterministically by moving the clock.
- **Real database in tests.** Tests run against SQLite with the same schema (in `:memory:` mode for isolation), so SQL, constraints and transactions are exercised as well.
- **Stable error codes.** The frontend shows the server's message and can branch on `error.code`.
- **UI.** Each event is drawn as an admission ticket with a perforated date stub. Ink navy and marigold palette, Bricolage Grotesque and Figtree (self-hosted). Responsive down to phone width, with keyboard focus styles and reduced-motion support.

---

## Testing and test report

```bash
cd backend  && npm test          # or npm run test:coverage
cd frontend && npm test          # or npm run test:coverage
```

| Suite | Tests | Statement coverage |
| ----- | ----- | ------------------ |
| Backend (API, business rules, repositories) | 83 passed | 99.7% |
| Frontend (components, pages, API client) | 43 passed | 88.2% |

The full reports, listing every test case plus coverage tables, are in
[`docs/backend-test-output.txt`](docs/backend-test-output.txt) and
[`docs/frontend-test-output.txt`](docs/frontend-test-output.txt). Run `npm run test:coverage`
to regenerate them, including an HTML report in each package's `coverage/` folder.

### TDD workflow
The history follows Red → Green → Refactor. Each feature starts with a `test:` commit containing
failing tests, followed by a `feat:` commit that makes them pass, plus `refactor:` commits where the
design was improved without changing behaviour. See `git log --oneline`.

---

## Screenshots

| | |
| --- | --- |
| Register ![Register](docs/screenshots/01-register.png) | Upcoming events ![Events](docs/screenshots/02-events.png) |
| Booking confirmation ![Booked](docs/screenshots/03-booked.png) | Search and filters ![Search](docs/screenshots/04-search.png) |
| My bookings and cancellation ![My bookings](docs/screenshots/05-my-bookings.png) | Admin controls ![Admin](docs/screenshots/06-admin-events.png) |
| Admin: add event ![Add event](docs/screenshots/07-admin-add-event.png) | Mobile ![Mobile](docs/screenshots/08-mobile.png) |

---

## My AI Usage

### Tools used
- **Claude (Anthropic)**, used through claude.ai in an agentic coding session.

### How I used it
- **Reading the brief and planning.** I gave Claude the assessment PDF and asked it to point out where submissions usually lose marks (commit history, booking and cancellation edge cases, concurrency, AI transparency) and to propose a stack. We chose Express + TypeScript + SQLite for the API and React + Vite + Tailwind for the UI.
- **Writing tests first.** For each feature, Claude wrote the failing tests (auth, event management, search, booking, cancellation, then the frontend components and pages). It ran them to confirm they failed and committed that red state before writing the implementation.
- **Generating the implementation.** Claude wrote the layered backend (repositories, services, routes, middleware, zod validation), the seed script and the React frontend, running the test suite after each step.
- **Design.** Claude proposed the ticket-stub visual concept and the palette, then took screenshots with Playwright to review and fix layout problems (a full-width hero band, filter alignment, fonts that failed to load).
- **Documentation.** Claude drafted this README, the test report and the screenshots.

Every commit made with AI help has a `Co-Authored-By: Claude` trailer.

### Reflection
AI made it possible to produce a complete, well-tested application very quickly, and the strict
test-first loop worked well with it. Because every rule was a test before it was code, it was easy
to check that the generated code did what the brief asked rather than taking it on trust. Edge cases
that are easy to forget (seats unchanged after a rejected booking, cancelling exactly at the start
time, two users racing for the last seats, prices changing after a booking) came up early because
they were written down as tests first.

The main lesson is that AI output still needs a human owner. I reviewed and ran the code locally
to make sure I can explain each design decision: why seats are decremented with a conditional
update inside a transaction, why money is stored in paise, why the clock is injected, and why
admins are seeded rather than allowed to self-register. The full, unedited conversation is in
[`prompts/`](prompts/).
