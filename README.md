# Production Order Dashboard

A small ERP module where a manufacturing manager can view, create and update production orders. Built for the SuDu AI Full Stack Developer pre-task.

![Dashboard with orders sorted by priority](docs/dashboard.png)

**Stack:** Vue 3, Pinia, Vite, Node.js, Express 5, SQLite, Jest, Vitest

## What it does

- Lists orders with Order ID, Product Name, Quantity, Status and Due Date
- Creates orders, with validation in the browser and again on the server
- Moves orders between Pending, In Progress and Completed
- Searches, filters, sorts and paginates on the server
- Works on phones and with a keyboard or screen reader

Optional features included: JWT sign-in and a priority score. The app is not deployed.

## Run it locally

You need Node.js 22.13 or newer.

```bash
npm install
npm run seed     # optional: adds 12 sample orders
npm run dev
```

Open http://localhost:5173 and sign in with `manager` / `manager123`.

To run it as a single process, the way it would run in production:

```bash
npm run build
npm start        # http://localhost:3000
```

Settings have working defaults. To change them, copy `server/.env.example` to `server/.env`. With `NODE_ENV=production`, the server refuses to start unless `JWT_SECRET` and `DEMO_PASSWORD` are set.

## API

Every `/api/orders` route needs an `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Returns a token for `{ username, password }` |
| GET | `/api/orders` | Lists orders. Query: `page`, `pageSize` (max 100), `status`, `search`, `sort` (`priority`, `dueDate`, `createdAt`) |
| POST | `/api/orders` | Creates an order from `{ productName, quantity, dueDate }` |
| PATCH | `/api/orders/:id` | Changes the status: `{ status }` |
| GET | `/api/health` | Health check, no token needed |

```bash
TOKEN=$(curl -s localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"manager","password":"manager123"}' | node -pe 'JSON.parse(fs.readFileSync(0)).token')

curl -s localhost:3000/api/orders -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"productName":"Drive shaft","quantity":25,"dueDate":"2030-01-31"}'
```

Errors always have the same shape. `details` names the fields that need fixing.

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Some fields are not valid.",
             "details": { "quantity": "Quantity must be a whole number greater than 0." } } }
```

| Status | When |
|---|---|
| 400 | Invalid input or malformed JSON |
| 401 | Missing, invalid or expired token |
| 404 | The order does not exist |
| 409 | The status change is not allowed, or someone else changed the order first |
| 429 | Too many failed sign-ins |

## Architecture

```
Browser                               Node.js process
┌──────────────────────────┐         ┌───────────────────────────────────────┐
│ Vue components           │         │ routes      read HTTP, validate input │
│   ↓ actions   ↑ state    │  JSON   │   ↓                                   │
│ Pinia stores             │ ──────→ │ service     business rules            │
│   ↓                      │ ←────── │   ↓                                   │
│ api/client.js (fetch)    │  + JWT  │ repository  all SQL → SQLite          │
└──────────────────────────┘         └───────────────────────────────────────┘
```

```
server/src/orders/   routes, validation, service, rules, repository
server/src/auth/     sign-in and token check
server/src/db/       schema.sql, connection, seed data
client/src/stores/   auth and orders state (Pinia)
client/src/components/
```

Each layer has one job. The service does not know about HTTP or SQL, so replacing SQLite means rewriting one file, `order.repository.js`.

## Technical choices

| Choice | Why |
|---|---|
| **SQLite** (`node:sqlite`) | It is built into Node.js, so there is no database server to install and nothing to compile. Node 22 prints an "experimental" warning for it. SQLite allows one writer at a time, which is why PostgreSQL is the first step when scaling. |
| **Express 5** | Small and widely known. |
| **Pinia** | The official Vue store. Order data lives in one place, so the form, filters and table cannot disagree. |
| **Hand-written validation** | There are only three fields. With more endpoints I would use a schema library such as Zod. |
| **No UI library** | One form and one table need about 200 lines of CSS. |
| **`helmet`, `express-rate-limit`** | Security headers, and a limit on password guessing. |
| **Jest and Vitest** | The brief suggests Jest for the backend. Vitest shares the Vite config, so it needs no separate setup for Vue files. |

**Priority score.** Each open order gets 0 to 100 points: up to 70 for urgency (rising over the last 30 days before the due date), up to 30 for quantity (full points at 1,000 units), and 5 more for each day overdue. The total stops at 100. It is a fixed rule, not a trained model, so a manager can always see why an order ranks high. The weights are in `order.rules.js`.

**Two managers, one order.** A status change only succeeds if the order still has the status the server just read. Otherwise the API returns 409 and the dashboard reloads the list.

## Scalability

Already in place:

- The server returns one page at a time, never the whole table.
- Indexes cover sorting by due date, with or without a status filter.
- The API keeps no session in memory, so several copies can run behind a load balancer if they share a `JWT_SECRET` and a database. The sign-in limiter counts per process and would need a shared store such as Redis.

I measured the list query on a development machine (median of 30 runs, first page of 10):

| Sort | 10,000 orders | 100,000 orders |
|---|---|---|
| Due date | 0.1 ms | 0.4 ms |
| Priority | 2.2 ms | 24.1 ms |

Sorting by priority slows down as the table grows, because the score depends on today's date and is calculated for every matching row.

What I would do next, in order:

1. **Move to PostgreSQL** with connection pooling, once several API copies need to write.
2. **Store the priority score** in an indexed column, refreshed by a nightly job and on every change.
3. **Use cursor pagination**, since high page numbers get slower with `OFFSET`.
4. **Cache** the first pages in Redis for a few seconds, if reads far outnumber writes.

### Towards microservices

I would keep one application until a team or a load problem calls for a split. Orders would be the first service to move out, because `server/src/orders` already depends on nothing but a database and a clock.

1. **Order service** owns the orders table. Other services use its API, never its tables.
2. **Events** such as `OrderCreated` and `OrderStatusChanged` go to a broker (RabbitMQ or Kafka), so inventory and scheduling can react without the order service calling them. An outbox table saves the event in the same transaction as the order, so neither is lost.
3. **API gateway** checks tokens and routes requests. Tokens would switch from a shared secret to a public/private key pair, so services can verify tokens but not create them.
4. **Tracing** with a request ID across services, to follow one order from start to finish.

## Testing

```bash
npm test
```

| Suite | What it covers |
|---|---|
| **Backend, 41 tests (Jest)** | Order creation and validation, status rules, stale updates, listing, priority score, tokens, sign-in limit, time zones |
| **Frontend, 11 tests (Vitest)** | Order table, confirmation before completing, form errors, slow search responses, reload after a conflict |

**Strategy.** Most backend tests send real HTTP requests to the app with an in-memory SQLite database. They check validation, rules and SQL together, and still run in about a second. "Today" is passed in as a fixed date, so tests give the same result on any day. Frontend tests focus on behaviour that is easy to break: what the user sees, and what happens when the server is slow or says no.

**Not covered.** There is no automated browser test in this repository. I would add Playwright for one full path (sign in, create, start, complete).

## How this helps SuDu AI's goal

Every day, production managers check lists, work out which job is most urgent, and pass on status updates. This dashboard does the first part of that work for them: it ranks open orders by due date and size, flags late ones, and stops common mistakes such as a wrong date or a skipped step. That turns a daily sorting exercise into a quick check. It also records orders in a clean, consistent form, which AI agents need before they can take over routine steps such as rescheduling a late order or alerting a supplier. That is how a simple screen like this supports the goal of automating 80% of routine operations, while people keep the decisions that need judgement.

## Assumptions

- There is one role, the manufacturing manager, with one demo account set in the environment. A real system needs a users table with hashed passwords and roles.
- Orders move Pending → In Progress → Completed. An order in progress can go back to Pending. Completed is final, so the dashboard asks for confirmation.
- A new order cannot be due in the past. "Today" follows Malaysian time (`BUSINESS_TIMEZONE`).
- Quantity is a whole number of units, up to 1,000,000.
- Order IDs are stored as numbers and shown as `PO-00001`.
- Editing or deleting orders was not requested, so it is not included.

## AI Usage Log

I used **Claude** (Anthropic, model Claude Opus 5.6) for this task. Claude also helped me read the brief.

### 1. First version of the project

**Prompt** (original in Thai):

> ทำโปรเจคเลย

This means "go ahead and build the project". Claude already had the full pre-task brief in the same conversation, and had proposed the scope: all required features plus JWT sign-in and the priority score.

**Output:** the first version of everything in this repository: backend, frontend, tests, sample data and this README. Claude also ran the tests, checked the app in a real browser and measured the query times shown above. The files as first uploaded are the full output.

**Problems Claude found while testing its own output, and fixed:**

- The table overflowed its panel on tablet-sized screens, so the card layout now starts at 900 px.
- The status buttons wrapped onto two lines on desktop, so one label was shortened.
- The first SQLite package (`better-sqlite3`) had to be compiled during a clean install, so it was replaced with the version built into Node.js.
- `npm run dev` crashed when there was no `.env` file, because Node's watch mode tried to watch the missing file. The app now loads `.env` itself.
- A default security header would have stopped Safari from loading the app over plain `http://localhost`, so it was turned off.

**How I used it:** as the starting point for this submission. My follow-up change is described below.

### 2. Overdue orders rank higher

**Prompt** (original in Thai):

> ให้แก้ตรงไหนบรรทัดใน ใน ไหน ก๊อปมาเลย เดะไปแก้

This means "tell me which lines to change and I will make the edit".

**Output:** Claude pointed out that late orders earned no extra points, and suggested the code and tests for 5 points per day overdue.

**How I used it:** I applied the change to the scoring rule, the SQL and the tests myself.
