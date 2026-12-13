# 📚 Library Management System

A full-stack library platform where patrons browse and search a book catalog, build a reading list, request to borrow books, and book study spaces, while librarians manage loans, fines and bookings from an admin area.

**🌐 Live app:** `<https://library-management-system-abmiha.vercel.app/>`
**🔌 Live API:** `<https://library-management-system-134l.onrender.com>`
**📦 Repository:** https://github.com/Abdurohmanworku/library-management-system

> Demo accounts: **librarian** `librarian@library.test` / **patron** `patron@library.test`, both with password `Password123!`.
> The API runs on a free hosting plan, so the first request after a quiet period can take about 30–60 seconds while it wakes up.

---

## 🌍 Why this project: UN Sustainable Development Goals

| SDG | How the project supports it |
|---|---|
| **SDG 4: Quality Education** (lifelong learning for all) | A searchable catalog, a personal reading list, and a borrowing workflow that puts books in learners' hands. Bookable study rooms give students a quiet place to learn. |
| **SDG 10: Reduced Inequalities** | Libraries give free access to knowledge and space regardless of income. The system makes that access fair and transparent: every patron uses the same request flow, availability is visible, and double-booking is impossible, so a room is never lost to a clash. |

---

## ✨ Features

**For patrons**
- Browse a responsive book catalog with **live search** (title or author, debounced), **genre filter**, **sorting** and skeleton loading states
- Book detail pages with availability
- **Reading list** that persists in the browser, and is merged into your account when you log in
- **Request to borrow** every book on your reading list in one click, and track each request's status, due date and fine
- **Book study spaces** with date and time pickers, instant conflict feedback, and cancellation
- Register and log in with **JWT authentication**; protected pages redirect to login and return you afterwards

**For librarians**
- Admin screens to **approve, reject and check in** borrow requests
- **Automatic late fines** calculated on return
- View and cancel any **space booking**, filtered by space and status
- Role-protected catalog management (create, update and delete books and genres)

**Engineering highlights**
- **Role-based access control**: `PATRON` and `LIBRARIAN`, enforced on the server by guards (the UI only hides links)
- **Server-side booking conflict check** inside a Serializable transaction, so two people can't take the same slot
- **Stock-safe borrowing**: a conditional update stops the last copy being handed out twice
- Passwords hashed with **bcrypt**; login **rate-limited**; DTO validation on every write endpoint; a consistent error format
- **89 automated tests** (54 unit, 35 end-to-end) covering the riskiest logic

---

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Context API + `useReducer`, plain CSS (light and dark mode) |
| Backend | NestJS 11, TypeScript, Passport JWT, class-validator, `@nestjs/throttler`, bcrypt |
| Database | PostgreSQL (hosted) with Prisma ORM and migrations |
| Testing | Jest, ts-jest, Supertest |
| CI / Hosting | GitHub Actions, Render (API), Vercel (client) |

---

## 🖼️ Screenshots

| Catalog | Book detail |
|---|---|
| ![Catalog](docs/screenshots/catalog.png) | ![Book detail](docs/screenshots/book-detail.png) |

| Reading list | Space booking (conflict message) |
|---|---|
| ![Reading list](docs/screenshots/reading-list.png) | ![Space booking](docs/screenshots/space-booking.png) |

| Admin: borrow requests | Admin: bookings |
|---|---|
| ![Admin loans](docs/screenshots/admin-loans.png) | ![Admin bookings](docs/screenshots/admin-bookings.png) |

---

## 🗂️ Project structure

```
library-management-system/
├── api/                      NestJS backend
│   ├── prisma/               schema.prisma, migrations, seed.ts
│   ├── src/
│   │   ├── auth/             register, login, JWT strategy, roles guard
│   │   ├── users/            GET /users/profile
│   │   ├── genres/           genre CRUD
│   │   ├── books/            catalog CRUD, search, filter, pagination
│   │   ├── borrow-requests/  borrowing workflow + fine calculator
│   │   ├── bookings/         space bookings + conflict check
│   │   └── spaces/           bookable spaces
│   └── test/                 end-to-end tests
├── client/                   React frontend (Vite)
│   └── src/
│       ├── components/       Navbar, BookGrid, BookCard, SearchBar, ProtectedRoute, ...
│       ├── context/          AuthContext, ReadingListContext
│       └── pages/            Home, BookDetail, Login, Register, ReadingList,
│                             SpaceBooking, MyRequests, Admin pages
├── docs/                     Postman collection, screenshots
├── .github/workflows/        CI pipeline
├── DEPLOYMENT.md
└── CONTRIBUTIONS.md
```

---

## 🚀 Getting started locally

**Prerequisites:** Node.js 20+ and a PostgreSQL database (a free hosted one from Neon, Supabase or Railway works well).

### 1. Clone

```bash
git clone https://github.com/Abdurohmanworku/library-management-system.git
cd library-management-system
```

### 2. Backend

```bash
cd api
npm install
cp .env.example .env     # on Windows PowerShell: Copy-Item .env.example .env
```

Edit `api/.env`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string used to sign tokens (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `CLIENT_URL` | *(production)* Deployed frontend origin(s) allowed by CORS; leave empty locally |
| `LOAN_PERIOD_DAYS` | *(optional)* Default loan length, 14 |
| `FINE_RATE_PER_DAY` | *(optional)* Late fee per day, 0.50 |

Then create the tables, load demo data, and start the server:

```bash
npx prisma migrate dev
npx prisma db seed
npm run start:dev        # http://localhost:3000
```

### 3. Frontend

```bash
cd ../client
npm install
```

`client/.env` points at the API (`VITE_API_URL=http://localhost:3000`). Then:

```bash
npm run dev              # http://localhost:5173
```

### 4. Run the tests

```bash
cd api
npm test                 # unit tests
npm run test:e2e         # end-to-end tests (no database needed)
```

---

## 🔌 API overview

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Public (login is rate-limited) |
| GET | `/users/profile` | Logged in |
| GET | `/genres`, `/genres/:id` | Public |
| POST / PATCH / DELETE | `/genres`, `/genres/:id` | Librarian |
| GET | `/books?genreId=&search=&page=&limit=` | Public |
| GET | `/books/:id` | Public |
| POST / PATCH / DELETE | `/books`, `/books/:id` | Librarian |
| POST | `/borrow-requests` `{ "bookIds": [1,2] }` | Logged in |
| GET | `/borrow-requests/mine` | Logged in |
| GET | `/borrow-requests?status=` | Librarian |
| PATCH | `/borrow-requests/:id` (`APPROVED`, `REJECTED`, `RETURNED`) | Librarian |
| GET | `/spaces`, `/spaces/:id` | Public |
| POST | `/bookings` | Logged in |
| GET | `/bookings/mine` | Logged in |
| GET | `/bookings?spaceId=&status=` | Librarian |
| PATCH | `/bookings/:id/cancel` | Owner or librarian |

A ready-made Postman collection is in [`docs/postman_collection.json`](docs/postman_collection.json).

---

## 🧠 Schema Decisions

**Why `Book` references `Genre` instead of embedding it.**
Each `Book` stores a `genreId` foreign key (`@relation`) pointing to a row in the `Genre` table, rather than copying the genre's name or fields inside the book record.

- **Single source of truth.** A genre such as "Science Fiction" exists once. Renaming it or editing its description is one `UPDATE`, instead of rewriting every book that embedded it. Embedding invites typos and drift ("Sci-Fi", "SciFi", "Science fiction").
- **Genres are shared, not owned.** Many books belong to one genre, and genres have their own lifecycle (a genre can exist before it has any books). That is a one-to-many relationship, which relational databases model with foreign keys.
- **Integrity enforced by the database.** The foreign key prevents a book from pointing at a non-existent genre. `onDelete: Restrict` blocks deleting a genre that still has books, so the catalog never ends up with orphans.
- **Efficient queries both ways.** "All books in a genre" is an indexed lookup (`@@index([genreId])`), and Prisma's `include: { genre: true }` loads related data without duplicating it.
- **Trade-off.** Reading a book with its genre needs a join (or a second query). For a catalog that is read-heavy but where genre data changes occasionally, consistency matters more than avoiding that join.

**Other decisions**

- `Role` is a Prisma `enum` (`PATRON`, `LIBRARIAN`), so invalid roles are rejected by the database. It defaults to `PATRON` (least privilege), and the API never lets a user choose their own role at registration.
- `isbn` and `User.email` are `@unique` to prevent duplicate catalog entries and accounts.
- **Prisma vs. a document database.** In MongoDB I would have been tempted to embed the genre (or even reviews) inside each book document for a single fast read. In Prisma I had to define the schema up front and express relationships explicitly with foreign keys and `@relation`. It felt stricter and more verbose at first, but the database now guarantees consistency, and the generated TypeScript client gives type-safe queries across relations.

### Borrowing, fines and bookings

- **One `BorrowRequest` row per book.** A reading list with 3 books becomes 3 requests, so each loan has its own status, due date, return date and fine. They are created in one transaction: all or nothing.
- **Status lifecycle (`BorrowStatus`).** `PENDING → APPROVED → RETURNED`, or `PENDING → REJECTED`. The service rejects any other transition. `APPROVED` means the book is checked out.
- **Stock stays correct.** Approving decrements `Book.availableCopies` with a conditional update (`availableCopies > 0`), so the last copy cannot be handed out twice. Returning increments it again.
- **`fineAmount` is a `Decimal(8,2)`**, not a float, because it is money. It comes from the pure function `calculateFine(dueDate, returnDate, ratePerDay)`: returning on the due date is free, and each full calendar day late adds the daily rate.
- **`Booking` stores real timestamps** for a `Space`. Two bookings overlap when each starts before the other ends, so `POST /bookings` looks for a confirmed booking with `startTime < newEnd` and `endTime > newStart` and answers **409 Conflict** if one exists. The check and the insert run in one Serializable transaction, so simultaneous requests for the same slot cannot both succeed.
- **History is protected.** `onDelete: Restrict` on `BorrowRequest.book` and `Booking.space` means a book or space with history cannot be deleted by accident.

---

## ✅ Testing

| Type | Where | What it covers |
|---|---|---|
| Unit | `api/src/**/*.spec.ts` (54 tests) | Fine calculator, booking overlap and cancellation rules, borrow status transitions and stock, password hashing and login, role guard, catalog query building |
| End-to-end | `api/test/*.e2e-spec.ts` (35 tests) | The real app (guards, pipes, controllers, services) driven over HTTP: auth and rate limit, role protection of write routes, search/filter/pagination, double-booking prevention, the full borrow, approve, late-return and fine flow |

The e2e tests run against an in-memory database replacement, so they need no setup and run in CI on every push.

---

## 🚢 Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for the steps taken and the problems solved. In short: the API runs on Render, the client on Vercel, and the data in a hosted PostgreSQL database.

## 👥 Team

See [CONTRIBUTIONS.md](CONTRIBUTIONS.md).
